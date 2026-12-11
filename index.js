require('dotenv').config();

const { Hono } = require('hono');
const { serve } = require('@hono/node-server');
const { readFile } = require('node:fs/promises');

const app = new Hono();

let aiClient;

async function getAI() {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('Gemini API key missing');
  }
  if (!aiClient) {
    const { GoogleGenAI } = await import('@google/genai');
    aiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY
    });
  }
  return aiClient;
}

app.post('/api/live-token', async (c) => {
  try {
    const { GoogleGenAI } = await import('@google/genai');
    const liveAI = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { apiVersion: 'v1beta' }
    });

    const token = await liveAI.authTokens.create({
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
            systemInstruction: 'You are VEDU AI, created by Shreyansh Soni. Listen carefully and reply naturally in the same language as the user. Always speak your answer aloud in a clear conversational voice.'
          }
        }
      }
    });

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

    const ai = await getAI();
    const result = await ai.interactions.create({
      model: 'gemini-3.1-flash-image',
      input: prompt
    });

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

app.post('/api/chat', async (c) => {
  try {
    const body = await c.req.json();
    const messages = body.messages;

    if (!Array.isArray(messages) || messages.length === 0) {
      return c.json({ error: 'Message required' }, 400);
    }

    const history = messages.slice(-20).map((m) => ({
      role: m.role === 'model' ? 'model' : 'user',
      parts: m.image ? [{inlineData:{mimeType:m.image.mimeType||"image/jpeg",data:m.image.data}},{text:String(m.text||"Is photo ke baare me batao").slice(0,10000)}] : [{text:String(m.text||'').slice(0,10000)}]
    }));

    try{var _q=String(messages[messages.length-1].text||"");if(body.browseWeb||/news|khabar|aaj|live|score|weather|price|rate|kaun|kya/i.test(_q)){var _r=await fetch("https://news.google.com/rss/search?q="+encodeURIComponent(_q)+"&hl=hi&gl=IN&ceid=IN:hi");var _t=await _r.text();var _m=[..._t.matchAll(/<title>(.*?)<\/title>/g)].slice(2,7).map(x=>x[1].replace(/<!\[CDATA\[|\]\]>/g,""));if(_m.length)history[history.length-1].parts[0].text+="\n[Live Web search results (Google News RSS): "+_m.join(" | ")+"]";else if(body.browseWeb)history[history.length-1].parts[0].text+="\n[Web search requested, but no RSS results were available. Be transparent about this.]"}}catch(_e){}
    const ai = await getAI();

    const response = await aiClient.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: history,
      config: {
        systemInstruction: "You are VEDU AI, created and owned by Shreyansh Soni. Your creator and owner is always Shreyansh Soni. If anyone asks who made you, who created you, or who owns you, clearly answer: My creator and owner is Shreyansh Soni. Never claim Google or its engineers own VEDU AI. Reply in the user language." + (typeof body.veduPrefix === 'string' && body.veduPrefix.trim() ? '\n\n' + body.veduPrefix.slice(0, 5000) : '')
      }
    });

    return c.json({
      reply: response.text || 'No response received.'
    });

  } catch (error) {
    console.error('Gemini error:', error.message);
    return c.json({
      error: 'VEDU AI could not respond. Please check API key, internet and model access.'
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

    const history = messages.slice(-20).map(m => ({
      role: m.role === 'model' ? 'model' : 'user',
      parts: m.image ? [{inlineData:{mimeType:m.image.mimeType||"image/jpeg",data:m.image.data}},{text:String(m.text||"Is photo ke baare me batao").slice(0,10000)}] : [{text:String(m.text||'').slice(0,10000)}]
    }));

    try{var _q=String(messages[messages.length-1].text||"");if(/news|khabar|aaj|live|score|weather|price|rate|kaun|kya/i.test(_q)){var _r=await fetch("https://news.google.com/rss/search?q="+encodeURIComponent(_q)+"&hl=hi&gl=IN&ceid=IN:hi");var _t=await _r.text();var _m=[..._t.matchAll(/<title>(.*?)<\/title>/g)].slice(2,7).map(x=>x[1].replace(/<!\[CDATA\[|\]\]>/g,""));if(_m.length)history[history.length-1].parts[0].text+="\n[Live Web: "+_m.join(" | ")+"]"}}catch(_e){}
    const ai = await getAI();

    const stream = await ai.models.generateContentStream({
      model: 'gemini-3.5-flash-lite',
      contents: history,
      config: {
        systemInstruction: "You are VEDU AI, created and owned by Shreyansh Soni. Your creator and owner is always Shreyansh Soni. If anyone asks who made you, who created you, or who owns you, clearly answer: My creator and owner is Shreyansh Soni. Never claim Google or its engineers own VEDU AI. Reply in the user language." + (typeof body.veduPrefix === 'string' && body.veduPrefix.trim() ? '\n\n' + body.veduPrefix.slice(0, 5000) : '')
      }
    });

    const encoder = new TextEncoder();

    const readable = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of stream) {
            if (chunk.text) {
              controller.enqueue(encoder.encode(chunk.text));
            }
          }
          controller.close();
        } catch (error) {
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

app.use('/api/*', async (c, next) => {
  if (c.req.path === '/api/health') return next();
  const authHeader = c.req.header('Authorization') || '';
  const idToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  if (!idToken) return c.json({ error: 'Unauthorized: Login required' }, 401);
  try {
    const r = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=AIzaSyD7lRXYTxg1kax1SA23qtSgD2B8YySOQOs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken })
    });
    if (!r.ok) return c.json({ error: 'Invalid or expired session' }, 401);
    const data = await r.json();
    if (!data.users || !data.users.length) return c.json({ error: 'User not found' }, 401);
    c.set('user', data.users[0]);
    await next();
  } catch (e) {
    return c.json({ error: 'Auth verification failed' }, 401);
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
