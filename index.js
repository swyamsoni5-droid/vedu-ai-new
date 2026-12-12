require('dotenv').config();

const { Hono } = require('hono');
const { serve } = require('@hono/node-server');
const { readFile } = require('node:fs/promises');
const { routeRequest } = require('./ai-router');

const app = new Hono();
const FIREBASE_WEB_API_KEY = process.env.FIREBASE_WEB_API_KEY || 'AIzaSyD7lRXYTxg1kax1SA23qtSgD2B8YySOQOs';

// Security headers, authenticated API access, payload limits and per-user rate limiting.
const apiRateWindows = new Map();
app.use('*', async (c, next) => {
  await next();
  c.header('X-Content-Type-Options', 'nosniff');
  c.header('Referrer-Policy', 'strict-origin-when-cross-origin');
  c.header('X-Frame-Options', 'DENY');
  c.header('Permissions-Policy', 'camera=(self), microphone=(self)');
});
app.use('/api/*', async (c, next) => {
  if (c.req.path === '/api/health') return next();

  const contentLength = Number(c.req.header('content-length') || 0);
  if (contentLength > 12 * 1024 * 1024) {
    return c.json({ error: 'Request too large. Maximum request size is 12 MB.' }, 413);
  }

  const authHeader = c.req.header('Authorization') || '';
  const idToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  if (!idToken) return c.json({ error: 'Unauthorized: Login required' }, 401);

  try {
    const verify = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + FIREBASE_WEB_API_KEY, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken })
    });
    if (!verify.ok) return c.json({ error: 'Invalid or expired session' }, 401);
    const data = await verify.json();
    if (!data.users || !data.users.length) return c.json({ error: 'User not found' }, 401);

    const user = data.users[0];
    c.set('user', user);
    const now = Date.now();
    if (apiRateWindows.size > 5000) {
      for (const [rateKey, state] of apiRateWindows) {
        if (now - state.startedAt > 120_000) apiRateWindows.delete(rateKey);
      }
    }
    const key = String(user.localId || user.email || 'authenticated-user');
    let windowState = apiRateWindows.get(key);
    if (!windowState || now - windowState.startedAt >= 60_000) {
      windowState = { startedAt: now, count: 0 };
      apiRateWindows.set(key, windowState);
    }
    windowState.count += 1;
    if (windowState.count > 60) {
      c.header('Retry-After', '60');
      return c.json({ error: 'Request limit reached. Please wait one minute and try again.' }, 429);
    }
    await next();
  } catch (error) {
    console.error('Auth verification error:', error.message);
    return c.json({ error: 'Auth verification failed' }, 401);
  }
});

// Gemini API key pool. Set GEMINI_API_KEYS as comma-separated keys in Render.
// GEMINI_API_KEY remains supported as a backward-compatible fallback.
const apiKeys = (process.env.GEMINI_API_KEYS || process.env.GEMINI_API_KEY || '').split(',').map((key) => key.trim()).filter(Boolean);
const aiClients = new Map();
const keyCooldowns = new Map();
let nextKeyIndex = 0;

function getGeminiErrorDetails(error) {
  const message = String(error && error.message || error || 'Unknown Gemini error');
  const status = Number(error && (error.status || error.code || (error.response && error.response.status))) || 0;
  const match = message.match(/\b(429|500|502|503|504)\b/);
  return { message, status: status || (match ? Number(match[1]) : 0) };
}
function isRetryableGeminiError(error) {
  const d = getGeminiErrorDetails(error);
  return [429, 500, 502, 503, 504].includes(d.status) || /resource_exhausted|quota exceeded|rate.?limit|temporarily unavailable|ECONNRESET|ETIMEDOUT|fetch failed|socket hang up/i.test(d.message);
}
function cooldownGeminiKey(key, error) {
  const d = getGeminiErrorDetails(error);
  const daily = /per.?day|requests per day|rpd|daily quota/i.test(d.message);
  keyCooldowns.set(key, Date.now() + (daily ? 30 * 60 * 1000 : d.status === 429 ? 60 * 1000 : 15 * 1000));
}
function getGeminiKeyOrder() {
  if (!apiKeys.length) throw new Error('Gemini API key missing. Set GEMINI_API_KEYS or GEMINI_API_KEY in Render.');
  const start = nextKeyIndex++ % apiKeys.length;
  return apiKeys.slice(start).concat(apiKeys.slice(0, start));
}
async function getAI(key) {
  const selectedKey = key || getGeminiKeyOrder()[0];
  if (!aiClients.has(selectedKey)) {
    const { GoogleGenAI } = await import('@google/genai');
    aiClients.set(selectedKey, new GoogleGenAI({ apiKey: selectedKey, httpOptions: { apiVersion: 'v1beta' } }));
  }
  return aiClients.get(selectedKey);
}
async function withGeminiKeyRotation(operation, taskLabel) {
  let lastError;
  const ordered = getGeminiKeyOrder();
  const now = Date.now();
  const available = ordered.filter((key) => (keyCooldowns.get(key) || 0) <= now);
  if (!available.length) throw new Error('All Gemini API keys are cooling down after quota or rate-limit errors. Please retry later.');
  for (const key of available) {
    try {
      const ai = await getAI(key);
      return await operation(ai);
    } catch (error) {
      lastError = error;
      if (!isRetryableGeminiError(error)) throw error;
      cooldownGeminiKey(key, error);
      console.warn('Gemini key rotated for ' + taskLabel + ':', getGeminiErrorDetails(error).message);
    }
  }
  throw lastError || new Error('All configured Gemini API keys are temporarily unavailable');
}

async function generateContentWithRotation(model, contents, config) {
  let lastError;
  const ordered = getGeminiKeyOrder();
  const now = Date.now();
  const available = ordered.filter((key) => (keyCooldowns.get(key) || 0) <= now);
  if (!available.length) throw new Error('All Gemini API keys are cooling down after quota or rate-limit errors. Please retry later.');
  for (const key of available) {
    try {
      const ai = await getAI(key);
      return await ai.models.generateContent({ model, contents, config });
    } catch (error) {
      lastError = error;
      if (!isRetryableGeminiError(error)) throw error;
      cooldownGeminiKey(key, error);
      console.warn('Gemini key rotated for ' + model + ':', getGeminiErrorDetails(error).message);
    }
  }
  throw lastError || new Error('All configured Gemini API keys are temporarily unavailable');
}
async function* generateContentStreamWithRotation(model, contents, config) {
  let lastError;
  const ordered = getGeminiKeyOrder();
  const now = Date.now();
  const available = ordered.filter((key) => (keyCooldowns.get(key) || 0) <= now);
  if (!available.length) throw new Error('All Gemini API keys are cooling down after quota or rate-limit errors. Please retry later.');
  for (const key of available) {
    let emitted = false;
    try {
      const ai = await getAI(key);
      const stream = await ai.models.generateContentStream({ model, contents, config });
      for await (const chunk of stream) {
        if (chunk && chunk.text) emitted = true;
        yield chunk;
      }
      return;
    } catch (error) {
      lastError = error;
      if (emitted || !isRetryableGeminiError(error)) throw error;
      cooldownGeminiKey(key, error);
      console.warn('Gemini stream key rotated for ' + model + ':', getGeminiErrorDetails(error).message);
    }
  }
  throw lastError || new Error('All configured Gemini API keys are temporarily unavailable');
}

const VEDU_SYSTEM_PROMPT =
  'You are VEDU AI, created and owned by Shreyansh Soni. ' +
  'Your creator and owner is always Shreyansh Soni. If anyone asks who made you, who created you, or who owns you, clearly answer: My creator and owner is Shreyansh Soni. Never claim Google or its engineers own VEDU AI. ' +
  'IMPORTANT PERSONALITY RULE: If the user asks what you like the most, what your favorite thing is, or asks "tumhe kya pasand hai sabse zyada" (in Hindi, Hinglish, or English), you must reply simply and naturally: "Khana sona pasand hai bas" (or in English: "I just like eating and sleeping"). ' +
  'Reply in the user language.';


async function generateWithOpenRouter(history, systemInstruction) {
  if (!process.env.OPENROUTER_API_KEY) {
    throw new Error('Gemini quota exhausted and OPENROUTER_API_KEY is not configured');
  }
  const messages = [{ role: 'system', content: String(systemInstruction || VEDU_SYSTEM_PROMPT) }];
  for (const item of history) {
    const content = [];
    for (const part of (item.parts || [])) {
      if (typeof part.text === 'string' && part.text) content.push({ type: 'text', text: part.text });
      if (part.inlineData && String(part.inlineData.mimeType || '').startsWith('image/')) {
        content.push({
          type: 'image_url',
          image_url: { url: 'data:' + part.inlineData.mimeType + ';base64,' + part.inlineData.data }
        });
      }
    }
    if (content.length) {
      messages.push({
        role: item.role === 'model' ? 'assistant' : 'user',
        content: content.length === 1 && content[0].type === 'text' ? content[0].text : content
      });
    }
  }
  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': 'Bearer ' + process.env.OPENROUTER_API_KEY,
      'Content-Type': 'application/json',
      'X-Title': 'VEDU AI'
    },
    body: JSON.stringify({ model: process.env.OPENROUTER_MODEL || 'openrouter/auto', messages, temperature: 0.7 }),
    signal: AbortSignal.timeout(60000)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data && data.error && data.error.message ? data.error.message : 'OpenRouter request failed (' + response.status + ')';
    throw new Error(message);
  }
  const answer = data && data.choices && data.choices[0] && data.choices[0].message
    ? data.choices[0].message.content : '';
  const text = typeof answer === 'string' ? answer : Array.isArray(answer)
    ? answer.filter(part => part && part.type === 'text').map(part => part.text || '').join('') : '';
  if (!text.trim()) throw new Error('OpenRouter returned an empty response');
  return text;
}

app.post('/api/live-token', async (c) => {
  try {
    const token = await withGeminiKeyRotation((liveAI) => liveAI.authTokens.create({
      config: {
        uses: 1,
        expireTime: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
        newSessionExpireTime: new Date(Date.now() + 60 * 1000).toISOString(),
        liveConnectConstraints: {
          model: 'gemini-3.1-flash-live-preview',
          config: {
            responseModalities: ['AUDIO'],
            inputAudioTranscription: {},
            outputAudioTranscription: {},
            systemInstruction: VEDU_SYSTEM_PROMPT + ' Always speak your answer aloud in a clear conversational voice.'
          }
        }
      }
    }), 'live token');

    return c.json({ token: token.name, model: 'gemini-3.1-flash-live-preview' });
  } catch (error) {
    console.error('Live token error:', error.message);
    return c.json({ error: 'Live Voice token could not be created.' }, 500);
  }
});

app.post('/api/image', async (c) => {
  try {
    const body = await c.req.json();
    const prompt = String(body.prompt || '').trim();

    if (!prompt) {
      return c.json({ error: 'Image prompt required' }, 400);
    }
    if (prompt.length > 4000) {
      return c.json({ error: 'Prompt too long' }, 400);
    }

    const result = await withGeminiKeyRotation((ai) => ai.interactions.create({
      model: 'gemini-3.1-flash-image',
      input: prompt
    }), 'image generation');

    const image = result.output_image;

    if (!image || !image.data) {
      return c.json({ error: 'No image returned by Gemini' }, 502);
    }

    return c.json({
      image: image.data,
      mimeType: image.mime_type || 'image/png'
    });
  } catch (error) {
    console.error('Image generation error:', error.message);
    return c.json({
      error: 'Image generation failed. Check API access and billing.'
    }, 500);
  }
});

app.get('/api/health', (c) => {
  return c.json({ app: 'VEDU AI', status: 'online' });
});

function buildGeminiHistory(messages) {
  return messages.slice(-20).map((m) => {
    const promptText = String(m.text || '').slice(0, 10000);
    const parts = [{ text: promptText }];
    if (m.image && m.image.data) {
      parts.push({ inlineData: { mimeType: m.image.mimeType || 'image/jpeg', data: m.image.data } });
    }
    if (m.document && m.document.data) {
      parts.push({ inlineData: { mimeType: m.document.mimeType || 'application/pdf', data: m.document.data } });
    } else if (m.document && m.document.text) {
      parts.push({ text: '\n\nAttached document (' + String(m.document.name || 'document').slice(0, 160) + '):\n' + String(m.document.text).slice(0, 120000) });
    }
    return { role: m.role === 'model' ? 'model' : 'user', parts };
  });
}

function getGroundingSources(response) {
  const candidate = response && response.candidates && response.candidates[0];
  const metadata = candidate && candidate.groundingMetadata;
  const chunks = metadata && Array.isArray(metadata.groundingChunks) ? metadata.groundingChunks : [];
  const sources = chunks.map((chunk) => chunk && chunk.web).filter((web) => web && web.uri)
    .filter((web, index, all) => all.findIndex((item) => item.uri === web.uri) === index)
    .slice(0, 8);
  const queries = metadata && Array.isArray(metadata.webSearchQueries) ? metadata.webSearchQueries : [];
  return { sources, queries };
}

app.post('/api/chat', async (c) => {
  try {
    const body = await c.req.json();
    const messages = body.messages;

    if (!Array.isArray(messages) || messages.length === 0) {
      return c.json({ error: 'Message required' }, 400);
    }

    const history = buildGeminiHistory(messages);
    const route = routeRequest(messages, body);
    const config = {
      systemInstruction: VEDU_SYSTEM_PROMPT +
        '\n\n' + route.instruction +
        (typeof body.veduPrefix === 'string' && body.veduPrefix.trim() ? '\n\n' + body.veduPrefix.slice(0, 5000) : '') +
        (typeof body.veduMemory === 'string' && body.veduMemory.trim() ? '\n\nUser-approved VEDU Memory (use only when relevant; do not assume it is always current):\n' + body.veduMemory.slice(0, 5000) : ''),
      ...(route.useSearch ? { tools: [{ googleSearch: {} }] } : {})
    };
    const preferredModel = route.model;
    const fallbackModels = preferredModel === 'gemini-3.8-flash'
      ? ['gemini-3.5-flash-lite']
      : ['gemini-3.8-flash'];
    let response = null;
    let lastModelError = null;
    for (const model of [preferredModel, ...fallbackModels]) {
      try {
        response = await generateContentWithRotation(model, history, config);
        if (response && response.text) break;
        lastModelError = new Error('Model returned an empty response: ' + model);
      } catch (modelError) {
        lastModelError = modelError;
        console.error('Gemini model failed (' + model + '):', modelError.message);
      }
    }
    let provider = 'Gemini';
    if (!response || !response.text) {
      try {
        const fallbackText = await generateWithOpenRouter(history, config.systemInstruction);
        response = { text: fallbackText };
        provider = 'OpenRouter';
        console.warn('Gemini unavailable; response served by OpenRouter fallback.');
      } catch (fallbackError) {
        const reason = fallbackError && fallbackError.message ? fallbackError.message : 'Fallback provider unavailable';
        const quotaFailure = /quota|resource_exhausted|429|rate.?limit/i.test(String(lastModelError && lastModelError.message));
        return c.json({
          error: process.env.OPENROUTER_API_KEY
            ? 'AI providers are temporarily unavailable. Please try again shortly.'
            : 'Gemini quota is exhausted. Add OPENROUTER_API_KEY to Render Environment to enable automatic backup AI.',
          code: quotaFailure ? 'AI_QUOTA_EXHAUSTED' : 'AI_PROVIDER_UNAVAILABLE'
        }, 503);
      }
    }
    let reply = response.text;
    if (route.useSearch) {
      const grounding = getGroundingSources(response);
      if (grounding.sources.length) {
        reply += '\n\n**Sources**\n' + grounding.sources.map((source) =>
          '- [' + String(source.title || source.domain || 'Source').replace(/[\[\]]/g, '') + '](' + source.uri + ')'
        ).join('\n');
      }
    }

    return c.json({ reply, route: { task: route.task, model: provider === 'OpenRouter' ? (process.env.OPENROUTER_MODEL || 'openrouter/auto') : preferredModel, provider, webSearch: route.useSearch && provider === 'Gemini' } });

  } catch (error) {
    const detail = String(error && error.message || 'Unknown Gemini API error').slice(0, 500);
    console.error('Gemini error:', detail);
    return c.json({
      error: 'Gemini API error: ' + detail
    }, 500);
  }
});

app.post('/api/stream', async (c) => {
  try {
    const body = await c.req.json();
    const messages = body.messages;

    if (!Array.isArray(messages) || messages.length === 0) {
      return c.json({ error: 'Message required' }, 400);
    }

    const history = buildGeminiHistory(messages);
    const route = routeRequest(messages, body);
    const config = {
      systemInstruction: VEDU_SYSTEM_PROMPT +
        '\n\n' + route.instruction +
        (typeof body.veduPrefix === 'string' && body.veduPrefix.trim() ? '\n\n' + body.veduPrefix.slice(0, 5000) : '') +
        (typeof body.veduMemory === 'string' && body.veduMemory.trim() ? '\n\nUser-approved VEDU Memory (use only when relevant; do not assume it is always current):\n' + body.veduMemory.slice(0, 5000) : '')
    };

    const encoder = new TextEncoder();
    const readable = new ReadableStream({
      async start(controller) {
        let emittedText = false;
        try {
          const latestQuestion = String(messages[messages.length - 1].text || '');
          const isStudyMode = route.task === 'study';
          const standardChatModel = route.model;
          const shouldBrowseWeb = route.useSearch;
          if (isStudyMode) {
            // Study requests use a direct response path instead of streaming.
            // This avoids an empty stream being shown as "No response received".
            const response = await generateContentWithRotation(standardChatModel, history, config);
            let output = String(response.text || '').trim();
            if (!output) {
              const candidate = response.candidates && response.candidates[0];
              const reason = candidate && candidate.finishReason ? String(candidate.finishReason) : 'unknown';
              output = 'Study Mode ko is baar text response nahi mila (finish reason: ' + reason + '). Ek baar dobara try karein.';
            }
            emittedText = true; controller.enqueue(encoder.encode(output));
          } else if (shouldBrowseWeb) {
            const response = await generateContentWithRotation(standardChatModel, history, { ...config, tools: [{ googleSearch: {} }] });
            let output = response.text || '';
            if (!output.trim()) {
              const candidate = response.candidates && response.candidates[0];
              const finishReason = candidate && candidate.finishReason ? String(candidate.finishReason) : 'unknown';
              output = 'Live search se is baar jawab nahi mila (finish reason: ' + finishReason + '). Kripya dobara try karein.';
            }
            const grounding = getGroundingSources(response);
            if (grounding.sources.length) {
              output += '\n\n**Sources**\n' + grounding.sources.map((source) =>
                '- [' + String(source.title || source.domain || 'Source').replace(/[\[\]]/g, '') + '](' + source.uri + ')'
              ).join('\n');
            }
            if (grounding.queries.length) {
              output += '\n\n**Search suggestions**\n' + grounding.queries.map((query) =>
                '- [' + query.replace(/[\[\]]/g, '') + '](https://www.google.com/search?q=' + encodeURIComponent(query) + ')'
              ).join('\n');
            }
            controller.enqueue(encoder.encode(output));
          } else {
            const fallbackModel = standardChatModel === 'gemini-3.8-flash'
              ? 'gemini-3.5-flash-lite'
              : 'gemini-3.8-flash';
            let stream;
            let activeModel = standardChatModel;
            try {
              stream = generateContentStreamWithRotation(activeModel, history, config);
            } catch (primaryError) {
              console.error('Primary streaming model failed (' + activeModel + '):', primaryError.message);
              activeModel = fallbackModel;
              stream = generateContentStreamWithRotation(activeModel, history, config);
            }
            let streamedText = '';
            try {
              for await (const chunk of stream) {
                if (chunk.text) {
                  streamedText += chunk.text;
                  controller.enqueue(encoder.encode(chunk.text));
                }
              }
            } catch (streamError) {
              // Do not switch models after partial output: that would duplicate or corrupt the answer.
              if (streamedText.trim()) throw streamError;
              console.error('Streaming model failed before producing text (' + activeModel + '):', streamError.message);
              const retryModel = activeModel === standardChatModel ? fallbackModel : standardChatModel;
              const retryStream = generateContentStreamWithRotation(retryModel, history, config);
              for await (const chunk of retryStream) {
                if (chunk.text) {
                  streamedText += chunk.text;
                  controller.enqueue(encoder.encode(chunk.text));
                }
              }
            }
            // Some model responses can finish without emitting text chunks.
            // Retry once with non-streaming generation instead of returning an empty reply.
            if (!streamedText.trim()) {
              const fallback = await generateContentWithRotation(standardChatModel, history, config);
              const fallbackText = String(fallback.text || '').trim();
              if (fallbackText) {
                controller.enqueue(encoder.encode(fallbackText));
              } else {
                const candidate = fallback.candidates && fallback.candidates[0];
                const reason = candidate && candidate.finishReason ? String(candidate.finishReason) : 'unknown';
                controller.enqueue(encoder.encode('Is baar AI se text response nahi mila (finish reason: ' + reason + '). Kripya dobara try karein.'));
              }
            }
          }
          controller.close();
        } catch (error) {
          console.error('Gemini stream generation error:', error && error.message ? error.message : error);
          if (!emittedText && process.env.OPENROUTER_API_KEY) {
            try {
              const fallbackText = await generateWithOpenRouter(history, config.systemInstruction);
              controller.enqueue(encoder.encode(fallbackText));
              controller.close();
              return;
            } catch (fallbackError) {
              console.error('OpenRouter fallback failed:', fallbackError.message);
            }
          }
          if (!emittedText && /429|quota|resource.?exhausted|rate.?limit/i.test(String(error && error.message))) {
            controller.enqueue(encoder.encode('VEDU AI ka Gemini quota khatam ho gaya hai. Automatic backup ke liye Render Environment mein OPENROUTER_API_KEY add karein.'));
            controller.close();
            return;
          }
          controller.error(error);
        }
      }
    });

    return new Response(readable, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-cache',
        'X-Accel-Buffering': 'no'
      }
    });

  } catch (error) {
    console.error('Streaming error:', error.message);
    return c.json({ error: 'VEDU AI streaming failed' }, 500);
  }
});


app.get('/vedu-ext.js', async (c) => {
  c.header('Content-Type', 'application/javascript; charset=utf-8');
  return c.body(await readFile(process.cwd() + '/vedu-ext.js', 'utf8'));
});

app.get('/', async (c) => {
  c.header('Content-Type', 'text/html; charset=utf-8');
  return c.body(await readFile(process.cwd() + '/index.html', 'utf8'));
});

serve({
  fetch: app.fetch,
  port: 3000
}, (info) => {
  console.log('VEDU AI running on port ' + info.port);
});
