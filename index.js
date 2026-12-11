require('dotenv').config();

const { Hono } = require('hono');
const { serve } = require('@hono/node-server');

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

// 1. Auth Middleware registered BEFORE protected /api/* routes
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

app.get('/api/health', (c) => {
  return c.json({ app: 'VEDU AI', status: 'online' });
});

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

function buildGeminiParts(m) {
  const userText = String(m.text || '').slice(0, 15000);
  if (m.docText) {
    return [{ text: '[Attached File: ' + String(m.docName || 'document') + ']\n' + String(m.docText).slice(0, 20000) + '\n\nUser Question: ' + (userText || 'Summarize this file.') }];
  }
  if (m.image && m.image.data) {
    return [
      { inlineData: { mimeType: m.image.mimeType || 'image/jpeg', data: m.image.data } },
      { text: userText || 'Is file/photo ke baare me batao' }
    ];
  }
  return [{ text: userText }];
}

app.post('/api/chat', async (c) => {
  try {
    const body = await c.req.json();
    const messages = body.messages;

    if (!Array.isArray(messages) || messages.length === 0) {
      return c.json({ error: 'Message required' }, 400);
    }

    const history = messages.slice(-20).map((m) => ({
      role: m.role === 'model' ? 'model' : 'user',
      parts: buildGeminiParts(m)
    }));

    try {
      const _q = String(messages[messages.length - 1].text || '');
      if (body.browseWeb || /news|khabar|aaj|live|score|weather|price|rate|kaun|kya/i.test(_q)) {
        const _r = await fetch('https://news.google.com/rss/search?q=' + encodeURIComponent(_q) + '&hl=hi&gl=IN&ceid=IN:hi');
        const _t = await _r.text();
        const _m = [..._t.matchAll(/<title>(.*?)<\/title>/g)].slice(2, 7).map((x) => x[1].replace(/<!\[CDATA\[|\]\]>/g, ''));
        const lastPart = history[history.length - 1].parts[history[history.length - 1].parts.length - 1];
        if (_m.length) {
          lastPart.text += '\n[Live Web search results (Google News RSS): ' + _m.join(' | ') + ']';
        } else if (body.browseWeb) {
          lastPart.text += '\n[Web search requested, but no RSS results were available. Be transparent about this.]';
        }
      }
    } catch (_e) {}

    const ai = await getAI();

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: history,
      config: {
        systemInstruction: 'You are VEDU AI, created and owned by Shreyansh Soni. Your creator and owner is always Shreyansh Soni. If anyone asks who made you, who created you, or who owns you, clearly answer: My creator and owner is Shreyansh Soni. Never claim Google or its engineers own VEDU AI. Reply in the user language.' + (typeof body.veduPrefix === 'string' && body.veduPrefix.trim() ? '\n\n' + body.veduPrefix.slice(0, 5000) : '')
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

    const history = messages.slice(-20).map((m) => ({
      role: m.role === 'model' ? 'model' : 'user',
      parts: buildGeminiParts(m)
    }));

    try {
      const _q = String(messages[messages.length - 1].text || '');
      if (body.browseWeb || /news|khabar|aaj|live|score|weather|price|rate|kaun|kya/i.test(_q)) {
        const _r = await fetch('https://news.google.com/rss/search?q=' + encodeURIComponent(_q) + '&hl=hi&gl=IN&ceid=IN:hi');
        const _t = await _r.text();
        const _m = [..._t.matchAll(/<title>(.*?)<\/title>/g)].slice(2, 7).map((x) => x[1].replace(/<!\[CDATA\[|\]\]>/g, ''));
        const lastPart = history[history.length - 1].parts[history[history.length - 1].parts.length - 1];
        if (_m.length) {
          lastPart.text += '\n[Live Web: ' + _m.join(' | ') + ']';
        } else if (body.browseWeb) {
          lastPart.text += '\n[Web search requested, but no RSS results were available. Be transparent about this.]';
        }
      }
    } catch (_e) {}

    const ai = await getAI();

    const stream = await ai.models.generateContentStream({
      model: 'gemini-3.5-flash-lite',
      contents: history,
      config: {
        systemInstruction: 'You are VEDU AI, created and owned by Shreyansh Soni. Your creator and owner is always Shreyansh Soni. If anyone asks who made you, who created you, or who owns you, clearly answer: My creator and owner is Shreyansh Soni. Never claim Google or its engineers own VEDU AI. Reply in the user language.' + (typeof body.veduPrefix === 'string' && body.veduPrefix.trim() ? '\n\n' + body.veduPrefix.slice(0, 5000) : '')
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

app.get('/vedu-ext.js', async (c) => {
  c.header('Content-Type', 'application/javascript; charset=utf-8');
  const { readFile } = await import('node:fs/promises');
  return c.body(await readFile(process.cwd() + '/vedu-ext.js', 'utf8'));
});

app.get('/', (c) => c.html(String.raw`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>VEDU AI</title>
<style>
*{box-sizing:border-box}
html,body{margin:0;height:100%;overflow:hidden;background:#16171d;color:#eceef2;font-family:Arial,sans-serif}
body{background-image:radial-gradient(circle at 50% 0%,rgba(66,133,244,0.08),rgba(155,114,203,0.05) 45%,#16171d 85%)}
.app{height:100dvh;display:flex;overflow:hidden}
.main{flex:1;display:flex;flex-direction:column;min-width:0;width:100%}

/* Top Header */
.top{height:58px;display:flex;align-items:center;padding:0 16px;border-bottom:1px solid rgba(255,255,255,0.08);gap:12px;background:rgba(22,23,29,0.9);backdrop-filter:blur(12px);z-index:20}
@supports (padding-top: env(safe-area-inset-top)) {
  .top{height:calc(58px + env(safe-area-inset-top));min-height:calc(58px + env(safe-area-inset-top));padding-top:env(safe-area-inset-top)}
}
.menu{display:none;background:none;color:#eceef2;border:0;font-size:23px;cursor:pointer;padding:4px 8px}
.topname{font-size:17px;font-weight:700;background:linear-gradient(90deg,#8ab4f8,#c58af9,#f28b82);-webkit-background-clip:text;-webkit-text-fill-color:transparent}

/* Sidebar */
.sidebar{width:280px;max-width:86vw;background:#1c1d24;padding:20px 16px 16px;display:flex;flex-direction:column;flex-shrink:0;border-right:1px solid rgba(255,255,255,0.08);z-index:100901}
.vedu-side-head{display:flex;align-items:center;justify-content:space-between;margin:0 2px 18px}
.vedu-side-head .logo{font-size:23px;font-weight:700;padding:6px 4px;color:#f1f1f1;letter-spacing:-0.4px}
.vedu-side-close{display:none;width:36px;height:36px;border:1px solid #414141;border-radius:50%;background:transparent;color:#ddd;font-size:22px;cursor:pointer;align-items:center;justify-content:center}
.sidebar .new{display:flex;align-items:center;gap:12px;background:#282a34;border:1px solid #414454;border-radius:13px;padding:12px 14px;font-size:15px;color:#eee;cursor:pointer;width:100%;text-align:left}
.sidebar .new:hover{background:#323544}
.vedu-side-section{display:flex;flex-direction:column;gap:3px;margin-top:16px}
.vedu-side-link{width:100%;display:flex;align-items:center;gap:14px;min-height:44px;padding:8px 12px;border:0;border-radius:10px;background:transparent;color:#e5e5e5;text-align:left;font-size:14.5px;font-weight:500;cursor:pointer}
.vedu-side-link:hover,.vedu-side-link:active{background:rgba(138,180,248,0.12);color:#fff}
.vedu-side-ico{width:22px;height:22px;flex:0 0 22px;display:grid;place-items:center;color:#c9cdd8}
.vedu-side-ico svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.vedu-side-divider{height:1px;background:rgba(255,255,255,0.09);margin:14px 4px 12px}
.sidebar .history{margin:0 4px 8px;color:#9aa0a6;font-size:12px;font-weight:600;letter-spacing:.3px}
.history-list{display:flex;flex-direction:column;gap:5px;flex:1;min-height:60px;overflow-y:auto;padding-right:2px}
.history-row{display:flex;align-items:center;gap:4px;width:100%;position:relative}
.history-item{flex:1;min-width:0;background:transparent;color:#d6d8df;border:1px solid transparent;border-radius:10px;padding:10px 11px;text-align:left;font-size:13.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;cursor:pointer}
.history-item:hover,.history-item.active{background:rgba(138,180,248,0.13);color:#fff;border-color:rgba(167,139,250,0.3)}
.history-menu-btn{background:transparent;border:0;color:#9aa0a6;font-size:19px;padding:5px 8px;border-radius:8px;cursor:pointer}
.history-menu-btn:hover{background:#2d2f3a;color:#fff}
.history-dropdown{display:none;position:absolute;right:4px;top:36px;z-index:100950;background:#2a2c36;border:1px solid #484b5c;border-radius:11px;padding:5px;min-width:130px;box-shadow:0 8px 24px rgba(0,0,0,0.6)}
.history-dropdown button{display:block;width:100%;padding:9px 10px;background:transparent;border:0;border-radius:7px;color:#eee;text-align:left;font-size:13px;cursor:pointer}
.history-dropdown button:hover{background:rgba(255,255,255,0.1)}

.vedu-side-bottom{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:auto;padding:12px 2px 0;border-top:1px solid rgba(255,255,255,0.09);position:relative}
.vedu-side-chat{display:flex;align-items:center;gap:9px;background:#3b82f6;color:#fff;border:0;border-radius:24px;padding:10px 18px;font-size:14px;font-weight:600;cursor:pointer}
.vedu-side-chat .vedu-side-ico{color:#fff}
.vedu-side-account{width:40px;height:40px;border-radius:50%;border:2px solid #7c85e0;background:#2d3246;color:#fff;font-size:15px;font-weight:700;cursor:pointer;display:grid;place-items:center;overflow:hidden;padding:0}
.vedu-side-account img{width:100%;height:100%;object-fit:cover}

/* Profile Card inside Sidebar Bottom */
#gemini-profile-menu{display:none;position:absolute;bottom:54px;right:0;width:248px;max-width:calc(100vw - 40px);background:#232530;border:1px solid #3f4254;border-radius:18px;padding:16px;box-shadow:0 12px 34px rgba(0,0,0,0.75);color:#e3e3e3;text-align:center;z-index:100960}
#gemini-profile-menu.open{display:block}
#gemini-menu-email{font-size:12px;color:#b8bcc8;margin-bottom:10px;word-break:break-all}
#gemini-menu-avatar{width:52px;height:52px;border-radius:50%;margin:0 auto 8px;background:linear-gradient(135deg,#4285f4,#9b72cb);color:#fff;font-size:20px;font-weight:600;display:flex;align-items:center;justify-content:center;overflow:hidden}
#gemini-menu-avatar img{width:100%;height:100%;object-fit:cover}
#gemini-menu-name{font-size:15px;font-weight:600;margin-bottom:12px;color:#fff}
#gemini-signout-btn{width:100%;padding:9px 12px;border-radius:999px;border:1px solid #4c4f61;background:#303342;color:#f3f4f6;font-size:13.5px;font-weight:500;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px}
#gemini-signout-btn:hover{background:#3c4052}

/* Messages & Chat Area */
.messages{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;scroll-behavior:smooth;padding:18px 18px 175px;display:flex;flex-direction:column;align-items:stretch}
.welcome{width:100%;max-width:760px;margin:14vh auto 20px;text-align:center}
.welcome h1{font-size:28px;font-weight:700;background:linear-gradient(90deg,#8ab4f8,#c58af9,#f28b82);-webkit-background-clip:text;-webkit-text-fill-color:transparent;margin:0 0 8px}
.welcome p{color:#9aa0a6;margin:0}
#chat.chat{width:100%;max-width:760px;margin:0 auto;display:flex;flex-direction:column;align-items:stretch;gap:4px}
#chat .msg{padding:12px 16px;margin:8px 0;border-radius:18px;line-height:1.65;font-size:15.5px;white-space:pre-wrap;overflow-wrap:anywhere}
#chat .msg.user{align-self:flex-end;width:fit-content;max-width:min(84%,560px);background:linear-gradient(135deg,#252b3b,#2d263b);border:1px solid rgba(197,138,249,0.28);border-radius:20px 20px 5px 20px;color:#f1f3f5}
#chat .msg.bot{align-self:stretch;width:100%;max-width:100%;background:transparent;padding:8px 4px;color:#e8eaed}

.vedu-thinking{display:inline-flex;align-items:center;gap:9px;padding:7px 12px;border:1px solid rgba(177,157,255,.22);border-radius:12px;background:rgba(150,130,220,.08);color:#d7caff;font-size:13px}
.vedu-thinking-dots{display:inline-flex;gap:3px}
.vedu-thinking-dots i{width:4px;height:4px;border-radius:50%;background:#c6b3ff;opacity:.35;animation:veduThinkDot 1.1s ease-in-out infinite}
.vedu-thinking-dots i:nth-child(2){animation-delay:.18s}.vedu-thinking-dots i:nth-child(3){animation-delay:.36s}
@keyframes veduThinkDot{0%,80%,100%{opacity:.25;transform:translateY(0)}40%{opacity:1;transform:translateY(-3px)}}

/* Message Action Bar */
.message-actions{position:relative;display:flex;align-items:center;flex-wrap:wrap;gap:5px;margin:2px 0 20px 2px}
.message-actions button{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-width:34px;height:34px;padding:0 8px;border-radius:10px;border:1px solid transparent;background:transparent;color:#aeb2c0;font-size:12.5px;cursor:pointer}
.message-actions button:hover{background:#2c2e3a;color:#fff}
.message-actions button.active{color:#d4c2ff;background:rgba(130,112,230,.22);border-color:#7c72d8}
.message-actions button.regen{padding:0 11px;border-radius:18px;background:rgba(107,82,135,.25);border:1px solid rgba(170,145,205,.3);color:#d8c8f2;font-weight:600}
.message-actions svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.85;stroke-linecap:round;stroke-linejoin:round}
.message-more-menu{position:absolute;right:0;top:calc(100% + 6px);z-index:10050;width:205px;max-width:calc(100vw - 32px);display:flex;flex-direction:column;gap:2px;padding:6px;background:#232530;border:1px solid #44475a;border-radius:13px;box-shadow:0 10px 28px rgba(0,0,0,0.65)}
.message-more-menu button{width:100%;min-height:38px;padding:8px 11px;justify-content:flex-start;border-radius:8px;color:#e7e8ef;font-size:13px;text-align:left}
.branch-note{font-size:11px;color:#9aa4bc;padding:6px 2px;border-bottom:1px solid rgba(255,255,255,.08);margin-bottom:8px}

/* Bottom Composer */
.bottom{position:fixed;bottom:0;left:280px;right:0;padding:8px 16px calc(14px + env(safe-area-inset-bottom,0px));background:linear-gradient(transparent,#16171d 28%);z-index:30}
.browse-mode-badge{max-width:760px;margin:0 auto 6px;padding:6px 12px;border:1px solid rgba(135,160,235,.3);border-radius:12px;color:#c9d7ff;background:rgba(52,66,105,.25);font-size:12px;align-items:center;gap:6px}
.img-preview-bar{display:none;align-items:center;gap:10px;padding:8px 12px;background:#1e1f26;border-radius:14px;margin:0 auto 8px;max-width:760px;border:1px solid #393c4a;color:#eceef2}
.img-preview-bar.show{display:flex}
.img-preview-bar img{width:46px;height:46px;object-fit:cover;border-radius:8px}
.img-remove-btn{background:#33353f;color:#fff;border:0;border-radius:50%;width:26px;height:26px;cursor:pointer;margin-left:auto}
.chat-img-thumb{max-width:220px;border-radius:12px;display:block;margin-bottom:6px}
.doc-chip{display:inline-flex;align-items:center;gap:6px;padding:6px 10px;border-radius:10px;background:rgba(138,180,248,0.14);border:1px solid rgba(138,180,248,0.3);color:#c2e7ff;font-size:12.5px;margin-bottom:6px}

.inputbox{max-width:760px;margin:0 auto;background:#1e1f24;border:1px solid #3c3f4d;border-radius:28px;padding:6px 8px;display:flex;align-items:center;gap:6px;box-shadow:0 4px 18px rgba(0,0,0,0.4)}
.inputbox:focus-within{border-color:#7c85e0}
#input{flex:1 1 auto;min-width:0;background:transparent;border:0;outline:0;color:#eceef2;font-size:16px;line-height:22px;padding:8px 6px;height:40px;max-height:130px;resize:none;font-family:inherit}
#input::placeholder{color:#9aa0a6}
.plus-wrap{position:relative;flex:0 0 auto}
.plus-btn,.voice-launch,.send,.stop-button{width:40px;height:40px;min-width:40px;border-radius:50%;border:0;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0}
.plus-btn,.voice-launch{background:transparent;color:#c4c7c5}
.plus-btn:hover,.voice-launch:hover{background:rgba(255,255,255,0.08)}
.send{background:#a8c7fa;color:#062e6f;font-weight:700}
.send:hover{background:#d3e3fd}
.send:disabled{opacity:.45}
.stop-button{background:#383a45;color:#fff;display:none}
.note{text-align:center;color:#8e918f;font-size:11px;margin-top:6px}

/* Attach Menu */
.attach-menu{display:none;position:absolute;left:0;bottom:52px;width:min(270px,calc(100vw - 36px));padding:8px;gap:4px;grid-template-columns:1fr;background:#252732;border:1px solid #434659;border-radius:20px;box-shadow:0 14px 38px rgba(0,0,0,0.6);z-index:10050}
.attach-menu.open{display:grid}
.attach-item{display:flex;align-items:center;gap:12px;width:100%;min-height:48px;padding:8px 10px;border:0;border-radius:13px;background:transparent;color:#f0f0f3;font-size:14.5px;font-weight:500;text-align:left;cursor:pointer}
.attach-item:hover,.attach-item:active{background:rgba(255,255,255,0.08)}
.attach-icon{display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:50%;background:#363948;color:#f4f4f6}
.attach-icon svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.attach-glow-label{margin-left:auto;padding:2px 7px;border-radius:6px;font-size:9.5px;font-weight:700;color:#fff;background:linear-gradient(110deg,#4285f4,#9b72cb)}

/* Voice Screen */
.voice-screen{position:fixed;inset:0;z-index:100980;background:#16171d;color:#fff;display:none;flex-direction:column;padding:calc(20px + env(safe-area-inset-top,0px)) 18px calc(18px + env(safe-area-inset-bottom,0px))}
.voice-screen.open{display:flex}
.voice-head{display:flex;justify-content:space-between;align-items:center;font-size:18px;font-weight:600}
.voice-center{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:15px}
.voice-orb{width:112px;height:112px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:#2b2438;box-shadow:0 0 0 12px #1f1a29,0 0 35px #594078;animation:voicePulse 2s infinite ease-in-out}
@keyframes voicePulse{50%{transform:scale(1.06);box-shadow:0 0 0 18px #1f1a29,0 0 48px #7655a0}}
.gemini-waves{display:flex;align-items:center;justify-content:center;gap:6px;height:50px}
.gemini-waves span{width:6px;height:14px;border-radius:10px;background:linear-gradient(180deg,#4285f4,#9b72cb,#d96570);animation:gemWave 0.9s infinite ease-in-out}
.gemini-waves span:nth-child(2){animation-delay:.15s}.gemini-waves span:nth-child(3){animation-delay:.3s}.gemini-waves span:nth-child(4){animation-delay:.45s}.gemini-waves span:nth-child(5){animation-delay:.6s}
@keyframes gemWave{0%,100%{height:12px;opacity:.6}50%{height:44px;opacity:1}}
.voice-status{font-size:18px;color:#d8c7f2;font-weight:600;text-align:center}
.voice-sub{font-size:13px;color:#aaa;text-align:center;max-width:90%}
.voice-controls{display:flex;justify-content:center;gap:24px;margin:12px 0 22px}
.voice-controls button{width:50px;height:50px;border-radius:50%;border:0;display:flex;align-items:center;justify-content:center;font-size:20px;background:#34313a;color:#fff;cursor:pointer}
.voice-controls .voice-mic{background:#514064}
.voice-controls .voice-mic.active{background:linear-gradient(135deg,#4285f4,#9b72cb,#d96570)}
.voice-inputbox{display:flex;align-items:center;gap:8px;background:#25242c;border:1px solid #51445e;border-radius:24px;padding:6px 10px;max-width:760px;width:100%;margin:0 auto}
.voice-inputbox textarea{flex:1;min-width:0;color:#fff;background:transparent;border:0;outline:0;resize:none;font-size:15px;padding:8px;max-height:90px}
.voice-inputbox button{width:38px;height:38px;border:0;border-radius:50%;background:#ddd5f2;color:#24202c;font-size:18px;cursor:pointer}

/* Header Tools & Modals */
#vedu-header-tools{margin-left:auto;display:flex;align-items:center;gap:8px;position:relative}
#vedu-header-more{width:36px;height:36px;border-radius:50%;border:1px solid #393b45;background:rgba(35,36,45,.88);color:#e7e7ee;display:grid;place-items:center;font-size:20px;cursor:pointer}
#vedu-header-menu{display:none;position:absolute;right:0;top:44px;width:min(280px,calc(100vw - 24px));max-height:70dvh;overflow:auto;padding:8px;background:#242630;border:1px solid #414454;border-radius:18px;box-shadow:0 16px 42px rgba(0,0,0,0.7);z-index:100500}
#vedu-header-menu.open{display:block}
#vedu-header-menu button{width:100%;display:flex;align-items:center;gap:14px;min-height:46px;padding:10px 12px;background:transparent;border:0;border-radius:10px;color:#e8e8ef;text-align:left;font-size:14px;cursor:pointer}
#vedu-header-menu button:hover{background:#343746}
#vedu-header-menu svg{width:20px;height:20px;flex:0 0 20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}

#vedu-tool-modal,#vedu-side-modal,.vedu-plugins-modal{display:none;position:fixed;inset:0;z-index:100920;background:rgba(0,0,0,0.72);align-items:center;justify-content:center;padding:18px}
#vedu-tool-modal.open,#vedu-side-modal.open,.vedu-plugins-modal.open{display:flex}
#vedu-tool-card,#vedu-side-modal .side-modal-card,.vedu-plugins-card{width:100%;max-width:420px;max-height:78dvh;overflow:auto;background:#21232d;border:1px solid #434657;border-radius:18px;padding:18px;color:#eee;box-shadow:0 18px 50px rgba(0,0,0,0.75)}
#vedu-tool-card h3,#vedu-side-modal h3{font-size:17px;font-weight:600;margin:0 0 12px}
#vedu-tool-card input{width:100%;background:#15161d;border:1px solid #484a57;border-radius:11px;padding:11px;color:#fff;font-size:14.5px;outline:none}
.vedu-tool-result,.side-modal-row{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 4px;border-bottom:1px solid rgba(255,255,255,0.08);font-size:13.5px}
#vedu-side-modal button{background:#303342;color:#eee;border:1px solid #4c5064;border-radius:10px;padding:8px 12px;cursor:pointer}
#vedu-side-modal button:hover{background:#3d4154}
#vedu-tool-close{float:right;background:transparent;border:0;color:#bbb;font-size:22px;cursor:pointer}

/* Light Theme Complete Overrides */
body.vedu-light{background:#f6f7f9!important;background-image:none!important;color:#1f2328!important}
body.vedu-light .top{background:#ffffff!important;border-bottom:1px solid #e1e4e8!important}
body.vedu-light .menu,body.vedu-light #vedu-header-more{color:#1f2328!important;background:#f0f2f5!important;border-color:#d0d7de!important}
body.vedu-light .sidebar{background:#ffffff!important;border-right:1px solid #e1e4e8!important;color:#1f2328!important}
body.vedu-light .vedu-side-head .logo,body.vedu-light .vedu-side-link,body.vedu-light .history-item{color:#1f2328!important}
body.vedu-light .vedu-side-ico{color:#424a53!important}
body.vedu-light .sidebar .new{background:#f0f2f5!important;border-color:#d0d7de!important;color:#1f2328!important}
body.vedu-light .messages{background:#f6f7f9!important}
body.vedu-light #chat .msg.bot{color:#1f2328!important}
body.vedu-light #chat .msg.user{background:#e8f0fe!important;border-color:#c2d7fa!important;color:#111827!important}
body.vedu-light .bottom{background:linear-gradient(transparent,#f6f7f9 28%)!important}
body.vedu-light .inputbox{background:#ffffff!important;border-color:#d0d7de!important;box-shadow:0 2px 10px rgba(0,0,0,0.08)!important}
body.vedu-light #input{color:#1f2328!important}
body.vedu-light .plus-btn,body.vedu-light .voice-launch{color:#424a53!important}

/* Mobile Responsive Drawer */
.sidebar-backdrop{display:none}
@media(max-width:650px){
  .menu{display:block}
  .vedu-side-close{display:flex}
  .bottom{left:0}
  .sidebar{
    position:fixed;top:0;bottom:0;left:0;
    width:min(295px,85vw);height:100dvh;
    padding-top:calc(18px + env(safe-area-inset-top,0px));
    padding-bottom:calc(16px + env(safe-area-inset-bottom,0px));
    transform:translateX(-105%);visibility:hidden;
    transition:transform .22s ease,visibility .22s ease;
  }
  .sidebar.open{transform:translateX(0);visibility:visible;box-shadow:12px 0 36px rgba(0,0,0,0.5)}
  .sidebar-backdrop{display:block;position:fixed;inset:0;background:rgba(0,0,0,0.52);opacity:0;visibility:hidden;pointer-events:none;z-index:100900;transition:opacity .22s ease}
  body.sidebar-open .sidebar-backdrop{opacity:1;visibility:visible;pointer-events:auto}
}
</style>
</head>
<body>
<div class="app">
<aside class="sidebar" id="sidebar">
  <div class="vedu-side-head">
    <div class="logo">VEDU AI</div>
    <button class="vedu-side-close" type="button" onclick="closeSidebar()" aria-label="Close sidebar">×</button>
  </div>
  <button class="new" type="button" onclick="newChat()"><span class="vedu-side-ico"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></span>New chat</button>
  <div class="vedu-side-section">
    <button class="vedu-side-link" type="button" onclick="veduSidebarAction('images')"><span class="vedu-side-ico"><svg viewBox="0 0 24 24"><rect x="3" y="3" width="14" height="14" rx="2"/><path d="m5 15 4-4 3 3 2-2 3 3"/><path d="M9 7h.01"/><path d="M8 19h12a1 1 0 0 0 1-1V8"/></svg></span>Images</button>
    <button class="vedu-side-link" type="button" onclick="veduSidebarAction('library')"><span class="vedu-side-ico"><svg viewBox="0 0 24 24"><path d="M4 5a2 2 0 0 1 2-2h3v18H6a2 2 0 0 1-2-2zM11 3h4v18h-4zM17 3h1a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-1z"/></svg></span>Library</button>
    <button class="vedu-side-link" type="button" onclick="veduSidebarAction('customize')"><span class="vedu-side-ico"><svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="8" cy="18" r="2"/></svg></span>Customize</button>
    <button class="vedu-side-link" type="button" onclick="veduSidebarAction('projects')"><span class="vedu-side-ico"><svg viewBox="0 0 24 24"><path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg></span>Projects</button>
    <button class="vedu-side-link" type="button" onclick="veduSidebarAction('remote')"><span class="vedu-side-ico"><svg viewBox="0 0 24 24"><path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.91-3c-.49 0-.9.36-.98.85C16.52 14.2 14.47 16 12 16s-4.52-1.8-4.93-4.15c-.08-.49-.49-.85-.98-.85-.61 0-1.09.54-1 1.14.49 3 2.89 5.35 5.91 5.78V20c0 .55.45 1 1 1s1-.45 1-1v-2.08c3.02-.43 5.42-2.78 5.91-5.78.1-.6-.39-1.14-1-1.14z"/></svg></span>Live Voice</button>
    <button class="vedu-side-link" type="button" onclick="veduSidebarAction('explore')"><span class="vedu-side-ico"><svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg></span>Explore Tools</button>
  </div>
  <div class="vedu-side-divider"></div>
  <div class="history">Your conversations</div>
  <div id="historyList" class="history-list"></div>
  <div class="vedu-side-bottom">
    <button class="vedu-side-chat" type="button" onclick="newChat()"><span class="vedu-side-ico"><svg viewBox="0 0 24 24"><path d="M12 20H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v4"/><path d="m14 18 6-6 2 2-6 6-3 1z"/></svg></span>Chat</button>
    <button class="vedu-side-account" id="gemini-avatar-btn" type="button" title="Account">S</button>
    <div id="gemini-profile-menu">
      <div id="gemini-menu-email"></div>
      <div id="gemini-menu-avatar">S</div>
      <div id="gemini-menu-name">Hi, User!</div>
      <button id="gemini-signout-btn" type="button"><span>⎋</span> Sign out</button>
    </div>
  </div>
</aside>
<div class="sidebar-backdrop" id="sidebarBackdrop" onclick="closeSidebar()" aria-hidden="true"></div>

<main class="main">
  <header class="top">
    <button class="menu" type="button" onclick="toggleMenu()" aria-label="Open menu">☰</button>
    <div class="topname">VEDU AI</div>
  </header>

  <section class="messages" id="messages">
    <div class="welcome" id="welcome">
      <h1>How can I help you today?</h1>
      <p>Welcome to VEDU AI</p>
    </div>
    <div class="chat" id="chat"></div>
  </section>

  <div class="bottom">
    <div id="browseModeBadge" class="browse-mode-badge" style="display:none">◎ Browse web is on</div>
    <div class="img-preview-bar" id="imgPreviewBar">
      <img id="imgPreviewThumb" src="" alt="Preview"/>
      <span id="imgPreviewName" style="font-size:13px">Attachment</span>
      <button type="button" class="img-remove-btn" onclick="clearSelectedImage()" aria-label="Remove attachment">✕</button>
    </div>
    <div class="inputbox">
      <div class="plus-wrap">
        <button type="button" class="plus-btn" onclick="toggleAttachMenu()" aria-label="Attach"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></button>
        <div class="attach-menu" id="attachMenu">
          <button type="button" class="attach-item" onclick="openCameraPicker()"><span class="attach-icon"><svg viewBox="0 0 24 24"><path d="M4 7h3l2-2h6l2 2h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="3.5"/></svg></span><span class="attach-label">Camera</span></button>
          <button type="button" class="attach-item" onclick="openGalleryPicker()"><span class="attach-icon"><svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg></span><span class="attach-label">Photos</span></button>
          <button type="button" class="attach-item" onclick="openDocPicker()"><span class="attach-icon"><svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 13h8M8 17h8"/></svg></span><span class="attach-label">Files</span><span class="attach-glow-label">PDF / TXT</span></button>
          <button type="button" class="attach-item" onclick="openPluginsPanel()"><span class="attach-icon"><svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="3"/><path d="M9 3v3m6-3v3M9 18v3m6-3v3M3 9h3m-3 6h3m12-6h3m-3 6h3M10 10h4v4h-4z"/></svg></span><span class="attach-label">AI Tools</span></button>
        </div>
        <input type="file" id="docInput" accept=".pdf,.txt,.csv,.json,.js,.py,.html,.md" style="display:none" onchange="handleDocFile(event)"/>
        <input type="file" id="galleryInput" accept="image/*" style="display:none" onchange="handleImageFile(event)"/>
        <input type="file" id="cameraInput" accept="image/*" capture="environment" style="display:none" onchange="handleImageFile(event)"/>
      </div>
      <textarea id="input" rows="1" placeholder="Ask VEDU AI" onkeydown="handleKey(event)"></textarea>
      <button type="button" class="voice-launch" onclick="openVoiceMode()" title="Live Voice Mode"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.91-3c-.49 0-.9.36-.98.85C16.52 14.2 14.47 16 12 16s-4.52-1.8-4.93-4.15c-.08-.49-.49-.85-.98-.85-.61 0-1.09.54-1 1.14.49 3 2.89 5.35 5.91 5.78V20c0 .55.45 1 1 1s1-.45 1-1v-2.08c3.02-.43 5.42-2.78 5.91-5.78.1-.6-.39-1.14-1-1.14z"/></svg></button>
      <button class="send" id="send" type="button" onclick="(async()=>{if(!(await _checkImg()))sendMessage()})()" aria-label="Send"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5"/><path d="M5 12l7-7 7 7"/></svg></button>
      <button class="stop-button" id="stop" type="button" onclick="stopMessage()" title="Stop generating"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"/></svg></button>
    </div>
    <div class="note">VEDU AI can make mistakes. Check important information.</div>
  </div>
</main>
</div>

<!-- Live Voice Overlay -->
<div class="voice-screen" id="voiceScreen">
  <div class="voice-head">
    <span>✦ VEDU AI Live Voice</span>
    <button type="button" onclick="closeVoiceMode()" style="background:none;border:0;color:#ccc;font-size:24px;cursor:pointer" aria-label="Close voice">✕</button>
  </div>
  <div class="voice-center">
    <div class="voice-orb"><div class="gemini-waves"><span></span><span></span><span></span><span></span><span></span></div></div>
    <div class="voice-status" id="voiceStatus">VEDU Listening...</div>
    <div class="voice-sub">Speak naturally in Hindi, Hinglish, or English</div>
  </div>
  <div class="voice-controls">
    <button class="voice-mic" id="voiceMic" type="button" onclick="toggleVoiceMic()" title="Mute/Unmute Mic"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.91-3c-.49 0-.9.36-.98.85C16.52 14.2 14.47 16 12 16s-4.52-1.8-4.93-4.15c-.08-.49-.49-.85-.98-.85-.61 0-1.09.54-1 1.14.49 3 2.89 5.35 5.91 5.78V20c0 .55.45 1 1 1s1-.45 1-1v-2.08c3.02-.43 5.42-2.78 5.91-5.78.1-.6-.39-1.14-1-1.14z"/></svg></button>
    <button type="button" onclick="closeVoiceMode()" title="End Voice">⌄</button>
  </div>
  <div class="voice-inputbox">
    <textarea id="voiceInput" rows="1" placeholder="Type to Live Voice..."></textarea>
    <button type="button" onclick="sendVoiceText()" title="Send">↑</button>
  </div>
</div>

<!-- Modals -->
<div id="vedu-plugins-modal" class="vedu-plugins-modal" onclick="if(event.target===this)this.classList.remove('open')">
  <div class="vedu-plugins-card">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
      <strong>AI Tools & Modes</strong>
      <button type="button" onclick="document.getElementById('vedu-plugins-modal').classList.remove('open')" style="background:none;border:0;color:#ccc;font-size:22px;cursor:pointer">×</button>
    </div>
    <p style="font-size:13.5px;color:#c4c7c5;margin:0 0 12px">Built-in active capabilities in VEDU AI:</p>
    <div style="display:flex;flex-direction:column;gap:8px">
      <button type="button" onclick="document.getElementById('vedu-plugins-modal').classList.remove('open');setBrowseWeb(!browseWeb);alert(browseWeb?'Live News Web Search ON':'Live News Web Search OFF')" style="padding:10px;border-radius:10px;border:1px solid #484b5c;background:#2d303e;color:#fff;text-align:left;cursor:pointer">🌐 Toggle Live Google News Web Search</button>
      <button type="button" onclick="document.getElementById('vedu-plugins-modal').classList.remove('open');openVoiceMode()" style="padding:10px;border-radius:10px;border:1px solid #484b5c;background:#2d303e;color:#fff;text-align:left;cursor:pointer">🎙️ Launch Gemini Live Voice</button>
      <button type="button" onclick="document.getElementById('vedu-plugins-modal').classList.remove('open');if(window.veduOpenMemoryModal)window.veduOpenMemoryModal()" style="padding:10px;border-radius:10px;border:1px solid #484b5c;background:#2d303e;color:#fff;text-align:left;cursor:pointer">🧠 Manage Personal Memory</button>
    </div>
    <p style="font-size:11.5px;color:#8e918f;margin:12px 0 0">External third-party plugins (Gmail, Drive, etc.) are not connected yet.</p>
  </div>
</div>

<div id="vedu-tool-modal" onclick="if(event.target===this)this.classList.remove('open')">
  <div id="vedu-tool-card">
    <button id="vedu-tool-close" type="button" aria-label="Close">×</button>
    <h3 id="vedu-tool-title">Search chats</h3>
    <input id="vedu-tool-search" placeholder="Search conversations..." autocomplete="off">
    <div id="vedu-tool-results"></div>
  </div>
</div>

<div id="vedu-side-modal" onclick="if(event.target===this)this.classList.remove('open')">
  <div class="side-modal-card">
    <button type="button" style="float:right" onclick="document.getElementById('vedu-side-modal').classList.remove('open')">Close</button>
    <h3 id="vedu-side-modal-title">VEDU AI</h3>
    <div id="vedu-side-modal-content"></div>
  </div>
</div>

<!-- Firebase Auth Overlay -->
<style>
  #vedu-auth-overlay{position:fixed;inset:0;z-index:999999;background:radial-gradient(circle at top,#1a1f35 0%,#0b0d14 100%);display:flex;align-items:center;justify-content:center;padding:16px;color:#fff}
  .vedu-auth-card{width:100%;max-width:380px;background:rgba(24,28,44,0.95);border:1px solid rgba(255,255,255,0.12);border-radius:20px;padding:28px 24px;box-shadow:0 20px 50px rgba(0,0,0,0.6)}
  .vedu-auth-title{font-size:24px;font-weight:700;text-align:center;margin-bottom:6px;background:linear-gradient(90deg,#60a5fa,#c084fc);-webkit-background-clip:text;-webkit-text-fill-color:transparent}
  .vedu-auth-sub{font-size:13px;color:#9ca3af;text-align:center;margin-bottom:20px}
  .vedu-google-btn{width:100%;padding:12px;border-radius:12px;border:1px solid rgba(255,255,255,0.18);background:#fff;color:#111;font-weight:600;font-size:14px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:10px;margin-bottom:16px}
  .vedu-divider{text-align:center;font-size:12px;color:#6b7280;margin:12px 0}
  .vedu-input{width:100%;padding:12px 14px;margin-bottom:12px;border-radius:12px;border:1px solid rgba(255,255,255,0.15);background:rgba(15,18,30,0.9);color:#fff;font-size:14px;outline:none}
  .vedu-submit-btn{width:100%;padding:12px;border-radius:12px;border:none;background:linear-gradient(135deg,#3b82f6,#8b5cf6);color:#fff;font-weight:600;font-size:15px;cursor:pointer;margin-top:4px}
  .vedu-toggle-row{text-align:center;margin-top:16px;font-size:13px;color:#9ca3af}
  .vedu-toggle-row span{color:#60a5fa;font-weight:600;cursor:pointer;text-decoration:underline}
  #vedu-auth-err{color:#f87171;font-size:12px;text-align:center;margin-top:10px;min-height:16px}
</style>

<div id="vedu-auth-overlay">
  <div class="vedu-auth-card">
    <div class="vedu-auth-title">✦ VEDU AI</div>
    <div class="vedu-auth-sub" id="vedu-auth-mode-title">Sign in to continue</div>
    <button class="vedu-google-btn" id="vedu-google-btn" type="button">
      <svg width="18" height="18" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>
      Continue with Google
    </button>
    <div class="vedu-divider">OR WITH EMAIL</div>
    <form id="vedu-email-form">
      <input class="vedu-input" id="vedu-email-input" type="email" placeholder="Email address" required />
      <input class="vedu-input" id="vedu-pass-input" type="password" placeholder="Password (min 6 chars)" minlength="6" required />
      <button class="vedu-submit-btn" id="vedu-submit-btn" type="submit">Sign In</button>
    </form>
    <div id="vedu-auth-err"></div>
    <div class="vedu-toggle-row">
      <span id="vedu-toggle-mode">Don't have an account? Sign Up</span>
    </div>
  </div>
</div>

<script>
const input = document.getElementById('input');
const chat = document.getElementById('chat');
const welcome = document.getElementById('welcome');
const sendButton = document.getElementById('send');
let history = [];
let chats = [];
try {
  const parsedChats = JSON.parse(localStorage.getItem('veduChats') || '[]');
  chats = Array.isArray(parsedChats) ? parsedChats : [];
} catch (e) {
  chats = [];
}
let currentChatId = null;

function persistChats() {
  try {
    localStorage.setItem('veduChats', JSON.stringify(chats));
  } catch (e) {
    console.warn('Storage limit reached while saving chats');
  }
}

function saveCurrentChat() {
  if (!history.length) return;
  if (!currentChatId) {
    currentChatId = String(Date.now());
    chats.unshift({ id: currentChatId, title: 'New chat', messages: [] });
  }
  const item = chats.find((c) => c.id === currentChatId);
  if (item) {
    item.messages = history.map((m) => ({ ...m }));
    const first = history.find((m) => m.role === 'user');
    item.title = first && first.text ? first.text.slice(0, 35) : 'New chat';
  }
  persistChats();
  renderChatList();
}

function renderChatList() {
  const list = document.getElementById('historyList');
  if (!list) return;
  list.innerHTML = '';
  const visibleChats = chats
    .filter((c) => !c.archived)
    .sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned));

  visibleChats.forEach((item) => {
    const row = document.createElement('div');
    row.className = 'history-row';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'history-item' + (item.id === currentChatId ? ' active' : '');
    btn.textContent = (item.pinned ? '📌 ' : '') + (item.locked ? '🔒 ' : '') + (item.title || 'New chat');
    btn.onclick = () => openChat(item.id);
    row.appendChild(btn);

    const menuBtn = document.createElement('button');
    menuBtn.type = 'button';
    menuBtn.className = 'history-menu-btn';
    menuBtn.textContent = '⋮';
    menuBtn.title = 'Chat options';

    const menu = document.createElement('div');
    menu.className = 'history-dropdown';

    function makeOption(label, action) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.onclick = (e) => {
        e.stopPropagation();
        menu.style.display = 'none';
        action();
      };
      menu.appendChild(b);
    }

    makeOption('✏️ Rename', () => {
      const name = prompt('Enter new chat name:', item.title);
      if (name && name.trim()) {
        item.title = name.trim();
        persistChats();
        renderChatList();
      }
    });

    makeOption('🗑️ Delete', () => {
      if (confirm('Delete this chat?')) {
        chats = chats.filter((c) => c.id !== item.id);
        if (currentChatId === item.id) {
          currentChatId = null;
          history = [];
          chat.innerHTML = '';
          welcome.style.display = 'block';
        }
        persistChats();
        renderChatList();
      }
    });

    menuBtn.onclick = (e) => {
      e.stopPropagation();
      document.querySelectorAll('.history-dropdown').forEach((d) => {
        if (d !== menu) d.style.display = 'none';
      });
      menu.style.display = menu.style.display === 'block' ? 'none' : 'block';
    };

    row.appendChild(menuBtn);
    row.appendChild(menu);
    list.appendChild(row);
  });
}

function openChat(id) {
  const item = chats.find((c) => c.id === id);
  if (!item) return;
  if (item.locked) {
    const p = prompt('Locked chat — PIN daalein');
    if (p !== localStorage.getItem('veduChatPin')) {
      alert('Wrong PIN');
      return;
    }
  }
  currentChatId = id;
  history = (item.messages || []).map((m) => ({ ...m }));
  chat.innerHTML = '';
  welcome.style.display = history.length ? 'none' : 'block';
  history.forEach((m) => {
    const div = addMessage(m.text, m.role === 'user' ? 'user' : 'bot');
    if (m.image && m.image.dataUrl) {
      const im = document.createElement('img');
      im.src = m.image.dataUrl;
      im.className = 'chat-img-thumb';
      div.prepend(im);
    } else if (m.docName) {
      const chip = document.createElement('div');
      chip.className = 'doc-chip';
      chip.textContent = '📄 ' + m.docName;
      div.prepend(chip);
    }
    if (m.role === 'model') responseActions(div, m.text);
  });
  renderChatList();
  closeSidebar();
  const msgContainer = document.getElementById('messages');
  if (msgContainer) msgContainer.scrollTop = msgContainer.scrollHeight;
}

renderChatList();

function toggleMenu() {
  const side = document.getElementById('sidebar');
  if (!side) return;
  if (side.classList.contains('open')) closeSidebar();
  else {
    side.classList.add('open');
    document.body.classList.add('sidebar-open');
  }
}

function closeSidebar() {
  const side = document.getElementById('sidebar');
  if (side) side.classList.remove('open');
  document.body.classList.remove('sidebar-open');
}

function newChat() {
  saveCurrentChat();
  history = [];
  currentChatId = null;
  chat.innerHTML = '';
  welcome.style.display = 'block';
  renderChatList();
  closeSidebar();
}

async function _checkImg() {
  const t = input.value.trim();
  if (/(draw|generate|create|banao|dikhao|imagine).*(image|photo|pic|picture|tasveer|art|wallpaper|bike|car|boy|girl)|(image|photo|pic|picture|tasveer).*(draw|generate|create|banao|dikhao)|^(draw|imagine)\b/i.test(t)) {
    welcome.style.display = 'none';
    addMessage(t, 'user');
    history.push({ role: 'user', text: t });
    input.value = '';
    const b = addMessage('🎨 Photo bana raha hoon...', 'bot');
    const u = 'https://image.pollinations.ai/prompt/' + encodeURIComponent(t) + '?width=768&height=768&nologo=true&seed=' + Math.floor(Math.random() * 99999);
    const im = document.createElement('img');
    im.src = u;
    im.style.cssText = 'max-width:100%;border-radius:14px;display:block;margin-bottom:8px';
    const a = document.createElement('a');
    a.href = u;
    a.download = 'vedu-ai.jpg';
    a.textContent = '⬇ Download Photo';
    a.style.cssText = 'display:inline-block;padding:6px 12px;background:#282a2c;color:#8ab4f8;border-radius:8px;text-decoration:none;font-size:13px';
    im.onload = () => {
      b.textContent = '';
      b.appendChild(im);
      b.appendChild(a);
      history.push({ role: 'model', text: '[Generated Image: ' + t + ']', image: { dataUrl: u, name: t.slice(0, 30) } });
      saveCurrentChat();
    };
    im.onerror = () => {
      b.textContent = 'Photo load nahi ho payi.';
    };
    return true;
  }
  return false;
}

async function handleKey(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    if (!(await _checkImg())) sendMessage();
  }
}

function addMessage(text, type) {
  const div = document.createElement('div');
  div.className = 'msg ' + type;
  div.textContent = text;
  chat.appendChild(div);
  return div;
}

let requestController = null;
function stopMessage() {
  if (requestController) requestController.abort();
}

let browseWeb = false;
function setBrowseWeb(enabled) {
  browseWeb = !!enabled;
  const badge = document.getElementById('browseModeBadge');
  if (badge) badge.style.display = browseWeb ? 'flex' : 'none';
}

function branchCurrentChat() {
  const snapshot = history.map((m) => ({ ...m }));
  if (!snapshot.length) return;
  currentChatId = null;
  history = snapshot;
  chat.innerHTML = '';
  welcome.style.display = 'none';
  history.forEach((m) => addMessage(m.text, m.role === 'user' ? 'user' : 'bot'));
  saveCurrentChat();
  const note = document.createElement('div');
  note.className = 'branch-note';
  note.textContent = 'Branched conversation';
  chat.prepend(note);
  closeSidebar();
}
let activeSpeakBtn = null;
function toggleReadAloud(btn, rawText) {
  if (!('speechSynthesis' in window)) return;
  if (window.speechSynthesis.speaking) {
    window.speechSynthesis.cancel();
    if (activeSpeakBtn) activeSpeakBtn.classList.remove('active');
    if (activeSpeakBtn === btn) { activeSpeakBtn = null; return; }
  }
  const cleanText = String(rawText || '').replace(/[*#`_~]/g, '').trim();
  if (!cleanText) return;
  const utter = new SpeechSynthesisUtterance(cleanText);
  utter.lang = /[\u0900-\u097F]/.test(cleanText) ? 'hi-IN' : 'en-IN';
  btn.classList.add('active');
  activeSpeakBtn = btn;
  utter.onend = utter.onerror = () => { btn.classList.remove('active'); activeSpeakBtn = null; };
  window.speechSynthesis.speak(utter);
}

function responseActions(div, text) {
  const bar = document.createElement('div');
  bar.className = 'message-actions';

  function makeButton(label, icon, action, extra = '') {
    const b = document.createElement('button');
    b.type = 'button';
    b.title = label;
    b.setAttribute('aria-label', label);
    b.className = extra;
    b.innerHTML = icon + (extra === 'regen' ? '<span>Regenerate</span>' : '');
    b.onclick = action;
    return b;
  }

  const copy = makeButton('Copy',
    '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/></svg>',
    async () => {
      try {
        await navigator.clipboard.writeText(text);
        copy.classList.add('active');
        setTimeout(() => copy.classList.remove('active'), 1200);
      } catch (e) {
        alert('Copy not available');
      }
    });

  const like = makeButton('Good response',
    '<svg viewBox="0 0 24 24"><path d="M7 10v11H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3z"/><path d="M7 10l5-8c2 0 3 2 2 4l-1 4h6a2 2 0 0 1 2 2l-2 7a2 2 0 0 1-2 2H7"/></svg>',
    () => { like.classList.toggle('active'); dislike.classList.remove('active'); });

  const dislike = makeButton('Bad response',
    '<svg viewBox="0 0 24 24"><path d="M7 14V3H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h3z"/><path d="M7 14l5 8c2 0 3-2 2-4l-1-4h6a2 2 0 0 0 2-2l-2-7a2 2 0 0 0-2-2H7"/></svg>',
    () => { dislike.classList.toggle('active'); like.classList.remove('active'); });

  const regen = makeButton('Regenerate response',
    '<svg viewBox="0 0 24 24"><path d="M20 7v5h-5"/><path d="M4 17v-5h5"/><path d="M5.6 9A7 7 0 0 1 18 6l2 6"/><path d="M18.4 15A7 7 0 0 1 6 18l-2-6"/></svg>',
    () => regenerate(div), 'regen');

  const more = makeButton('More options',
    '<svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="12" cy="19" r="1.7"/></svg>',
    (e) => {
      e.stopPropagation();
      const existing = bar.querySelector('.message-more-menu');
      document.querySelectorAll('.message-more-menu').forEach((m) => m.remove());
      if (existing) return;
      const menu = document.createElement('div');
      menu.className = 'message-more-menu';
      const option = (label, fn) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = label;
        b.onclick = () => { menu.remove(); fn(); };
        menu.appendChild(b);
      };
      option('↻ Retry response', () => regenerate(div));
      option(browseWeb ? '✓ Browse web is on' : '◎ Browse web', () => setBrowseWeb(!browseWeb));
      option('⑂ Branch in new chat', () => branchCurrentChat());
      bar.appendChild(menu);
    }, 'more-options');

  const speak = makeButton('Listen',
  '<svg viewBox="0 0 24 24"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>',
  () => toggleReadAloud(speak, text));
bar.append(speak, copy, like, dislike, regen, more);

  div.after(bar);
}

async function regenerate(targetDiv) {
  if (sendButton.disabled || !history.length) return;
  if (history[history.length - 1].role === 'model') history.pop();
  if (!history.length || history[history.length - 1].role !== 'user') return;
  if (targetDiv) {
    const actions = targetDiv.nextElementSibling;
    if (actions && actions.classList.contains('message-actions')) actions.remove();
    targetDiv.remove();
  }
  saveCurrentChat();
  await requestReply();
}

async function requestReply() {
  sendButton.disabled = true;
  sendButton.style.display = 'none';
  document.getElementById('stop').style.display = 'inline-flex';
  requestController = new AbortController();
  const loading = addMessage('', 'bot');
  loading.innerHTML = '<span class="vedu-thinking"><span>Thinking</span><span class="vedu-thinking-dots"><i></i><i></i><i></i></span></span>';
  let reply = '';
  const msgContainer = document.getElementById('messages');

  try {
    const result = await fetch('/api/stream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: history, browseWeb }),
      signal: requestController.signal
    });
    if (!result.ok) throw new Error('Request failed: ' + result.status);
    const reader = result.body.getReader();
    const decoder = new TextDecoder();
    loading.textContent = '';
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      reply += decoder.decode(part.value, { stream: true });
      loading.textContent = reply;
      if (msgContainer) msgContainer.scrollTop = msgContainer.scrollHeight;
    }
    reply += decoder.decode();
    loading.textContent = reply || 'No response received.';
    history.push({ role: 'model', text: reply });
    saveCurrentChat();
    responseActions(loading, reply);
  } catch (error) {
    loading.textContent = error.name === 'AbortError' ? (reply || 'Generation stopped.') : 'Sorry, ' + error.message;
  } finally {
    requestController = null;
    sendButton.disabled = false;
    sendButton.style.display = 'inline-flex';
    document.getElementById('stop').style.display = 'none';
    if (msgContainer) msgContainer.scrollTop = msgContainer.scrollHeight;
  }
}

/* Attachments (Images + PDF/Text Documents) */
let selectedAttachment = null;

function toggleAttachMenu() {
  document.getElementById('attachMenu').classList.toggle('open');
}
function openPluginsPanel() {
  document.getElementById('attachMenu').classList.remove('open');
  document.getElementById('vedu-plugins-modal').classList.add('open');
}
function openGalleryPicker() {
  const m = document.getElementById('attachMenu');
  if (m) m.classList.remove('open');
  document.getElementById('galleryInput').click();
}
function openCameraPicker() {
  const m = document.getElementById('attachMenu');
  if (m) m.classList.remove('open');
  document.getElementById('cameraInput').click();
}
function openDocPicker() {
  const m = document.getElementById('attachMenu');
  if (m) m.classList.remove('open');
  document.getElementById('docInput').click();
}
function clearSelectedImage() {
  selectedAttachment = null;
  document.getElementById('imgPreviewBar').classList.remove('show');
  const thumb = document.getElementById('imgPreviewThumb');
  thumb.src = '';
  thumb.style.display = 'block';
}

function handleImageFile(ev) {
  const f = ev.target.files && ev.target.files[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = (e) => {
    const i = new Image();
    i.onload = () => {
      const cv = document.createElement('canvas');
      let w = i.width, h = i.height, m = 1024;
      if (w > m || h > m) {
        if (w > h) { h = Math.round(h * m / w); w = m; }
        else { w = Math.round(w * m / h); h = m; }
      }
      cv.width = w;
      cv.height = h;
      cv.getContext('2d').drawImage(i, 0, 0, w, h);
      const u = cv.toDataURL('image/jpeg', 0.85);
      selectedAttachment = {
        type: 'image',
        mimeType: 'image/jpeg',
        data: u.split(',')[1],
        dataUrl: u,
        name: f.name || 'Image'
      };
      try {
        let lib = JSON.parse(localStorage.getItem('veduLibrary') || '[]');
        if (!Array.isArray(lib)) lib = [];
        if (!lib.some((x) => x.dataUrl === u)) {
          lib.unshift({ name: f.name || 'Image', dataUrl: u, saved: Date.now() });
          localStorage.setItem('veduLibrary', JSON.stringify(lib.slice(0, 60)));
        }
      } catch (err) {}
      const thumb = document.getElementById('imgPreviewThumb');
      thumb.style.display = 'block';
      thumb.src = u;
      document.getElementById('imgPreviewName').textContent = f.name || 'Photo';
      document.getElementById('imgPreviewBar').classList.add('show');
    };
    i.src = e.target.result;
  };
  r.readAsDataURL(f);
  ev.target.value = '';
}

function handleDocFile(ev) {
  const f = ev.target.files && ev.target.files[0];
  if (!f) return;
  const isPdf = f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf');
  const r = new FileReader();
  r.onload = (e) => {
    if (isPdf) {
      const b64 = String(e.target.result || '').split(',')[1] || '';
      selectedAttachment = {
        type: 'pdf',
        mimeType: 'application/pdf',
        data: b64,
        name: f.name
      };
    } else {
      selectedAttachment = {
        type: 'text',
        docText: String(e.target.result || ''),
        name: f.name
      };
    }
    const thumb = document.getElementById('imgPreviewThumb');
    thumb.style.display = 'none';
    document.getElementById('imgPreviewName').textContent = '📄 ' + f.name;
    document.getElementById('imgPreviewBar').classList.add('show');
  };
  if (isPdf) r.readAsDataURL(f);
  else r.readAsText(f);
  ev.target.value = '';
}

async function sendMessage() {
  if (sendButton.disabled) return;
  const rawText = input.value.trim();

  if (selectedAttachment) {
    const att = selectedAttachment;
    const text = rawText || (att.type === 'image' ? 'Is photo ke baare me batao' : 'Is document ko explain karo');
    welcome.style.display = 'none';
    const d = addMessage(text, 'user');

    if (att.type === 'image') {
      const im = document.createElement('img');
      im.src = att.dataUrl;
      im.className = 'chat-img-thumb';
      d.prepend(im);
      history.push({
        role: 'user',
        text,
        image: { mimeType: att.mimeType, data: att.data, dataUrl: att.dataUrl, name: att.name }
      });
    } else if (att.type === 'pdf') {
      const chip = document.createElement('div');
      chip.className = 'doc-chip';
      chip.textContent = '📄 ' + att.name;
      d.prepend(chip);
      history.push({
        role: 'user',
        text,
        docName: att.name,
        image: { mimeType: 'application/pdf', data: att.data, name: att.name }
      });
    } else {
      const chip = document.createElement('div');
      chip.className = 'doc-chip';
      chip.textContent = '📄 ' + att.name;
      d.prepend(chip);
      history.push({
        role: 'user',
        text,
        docName: att.name,
        docText: att.docText
      });
    }

    clearSelectedImage();
    saveCurrentChat();
    input.value = '';
    await requestReply();
    input.focus();
    return;
  }

  if (!rawText) return;
  welcome.style.display = 'none';
  addMessage(rawText, 'user');
  history.push({ role: 'user', text: rawText });
  saveCurrentChat();
  input.value = '';
  await requestReply();
  input.focus();
}

/* Gemini Live Voice Mode */
let voiceOpen = false, liveSocket = null, audioContext = null, micStream = null, micSource = null, micProcessor = null, micGain = null, micOn = false, nextPlayTime = 0;
let activeAudioSources = new Set();

function voiceStatus(text) {
  const el = document.getElementById('voiceStatus');
  if (el) el.textContent = text;
  const mic = document.getElementById('voiceMic');
  if (mic) {
    const t = String(text || '').toLowerCase();
    mic.classList.toggle('active', t.includes('listening'));
  }
}

function stopLiveAudio() {
  activeAudioSources.forEach((s) => { try { s.stop(); } catch (e) {} });
  activeAudioSources.clear();
  if (audioContext) nextPlayTime = audioContext.currentTime;
}

async function openVoiceMode() {
  const screen = document.getElementById('voiceScreen');
  if (!screen) return;
  voiceOpen = true;
  screen.classList.add('open');
  voiceStatus('VEDU Connecting...');
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    voiceStatus('Mic unavailable: check app permissions.');
    return;
  }
  if (liveSocket && liveSocket.readyState === WebSocket.OPEN && micOn) {
    voiceStatus('VEDU Listening...');
    return;
  }
  await connectLiveVoice();
}

async function connectLiveVoice() {
  try {
    const response = await fetch('/api/live-token', { method: 'POST' });
    const data = await response.json();
    if (!response.ok || !data.token) throw new Error(data.error || 'Token error');

    const url = 'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained?access_token=' + encodeURIComponent(data.token);
    liveSocket = new WebSocket(url);

    liveSocket.onopen = () => {
      liveSocket.send(JSON.stringify({
        setup: {
          model: 'models/gemini-3.1-flash-live-preview',
          generationConfig: { responseModalities: ['AUDIO'] },
          systemInstruction: { parts: [{ text: 'You are VEDU AI, created by Shreyansh Soni. Listen carefully and reply naturally in the same language as the user.' }] },
          inputAudioTranscription: {},
          outputAudioTranscription: {}
        }
      }));
    };

    liveSocket.onmessage = async (event) => {
      let msg;
      try { msg = JSON.parse(event.data); } catch (e) { return; }
      if (msg.error) { voiceStatus('Gemini error: ' + (msg.error.message || 'Live error')); return; }
      if (msg.setupComplete) { voiceStatus('VEDU Listening...'); await startLiveMic(); }
      const sc = msg.serverContent || {};
      const sub = document.querySelector('.voice-sub');
      if (sc.inputTranscription?.text && sub) sub.textContent = 'You: ' + sc.inputTranscription.text;
      if (sc.outputTranscription?.text && sub) sub.textContent = 'VEDU: ' + sc.outputTranscription.text;
      if (sc.interrupted) { stopLiveAudio(); voiceStatus('VEDU Listening...'); }
      for (const part of (sc.modelTurn?.parts || [])) {
        const audio = part.inlineData || part.inline_data;
        if (audio && audio.data) playLiveAudio(audio.data);
      }
      if (sc.turnComplete) voiceStatus('VEDU Listening...');
    };

    liveSocket.onerror = () => voiceStatus('Connection error. Dobara try karo.');
    liveSocket.onclose = () => { if (voiceOpen) voiceStatus('Connection band ho gaya.'); };
  } catch (error) {
    voiceStatus('Voice connect nahi hua: ' + error.message);
  }
}

function downsampleAudio(input, inputRate, outputRate) {
  if (outputRate === inputRate) return input;
  const ratio = inputRate / outputRate;
  const length = Math.floor(input.length / ratio);
  const result = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    const start = Math.floor(i * ratio);
    const end = Math.min(Math.floor((i + 1) * ratio), input.length);
    let sum = 0;
    for (let j = start; j < end; j++) sum += input[j];
    result[i] = sum / Math.max(1, end - start);
  }
  return result;
}

function floatToPCM16(floatData) {
  const pcm = new Int16Array(floatData.length);
  for (let i = 0; i < floatData.length; i++) {
    const v = Math.max(-1, Math.min(1, floatData[i]));
    pcm[i] = v < 0 ? v * 32768 : v * 32767;
  }
  return pcm;
}

function arrayBufferToBase64(buffer) {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

async function startLiveMic() {
  if (micOn || !liveSocket || liveSocket.readyState !== WebSocket.OPEN) return;
  try {
    micStream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
    if (!audioContext) audioContext = new AudioContext();
    await audioContext.resume();
    micSource = audioContext.createMediaStreamSource(micStream);
    micProcessor = audioContext.createScriptProcessor(2048, 1, 1);
    micGain = audioContext.createGain();
    micGain.gain.value = 0.0001;
    micProcessor.onaudioprocess = (event) => {
      if (!micOn || !liveSocket || liveSocket.readyState !== WebSocket.OPEN) return;
      const downsampled = downsampleAudio(event.inputBuffer.getChannelData(0), audioContext.sampleRate, 16000);
      const pcm = floatToPCM16(downsampled);
      liveSocket.send(JSON.stringify({ realtimeInput: { audio: { data: arrayBufferToBase64(pcm.buffer), mimeType: 'audio/pcm;rate=16000' } } }));
    };
    micSource.connect(micProcessor);
    micProcessor.connect(micGain);
    micGain.connect(audioContext.destination);
    micOn = true;
    voiceStatus('VEDU Listening...');
  } catch (error) {
    voiceStatus('Mic Error: ' + error.message);
  }
}

function stopLiveMic() {
  micOn = false;
  try { if (micProcessor) micProcessor.disconnect(); } catch (e) {}
  try { if (micSource) micSource.disconnect(); } catch (e) {}
  try { if (micGain) micGain.disconnect(); } catch (e) {}
  if (micStream) micStream.getTracks().forEach((t) => t.stop());
  micProcessor = micSource = micGain = micStream = null;
}

function toggleVoiceMic() {
  if (micOn) { stopLiveMic(); voiceStatus('Mic paused'); }
  else startLiveMic();
}

function playLiveAudio(base64) {
  try {
    if (!audioContext) audioContext = new AudioContext();
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const pcm = new Int16Array(bytes.buffer);
    const audioBuffer = audioContext.createBuffer(1, pcm.length, 24000);
    const channel = audioBuffer.getChannelData(0);
    for (let i = 0; i < pcm.length; i++) channel[i] = pcm[i] / 32768;
    const source = audioContext.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(audioContext.destination);
    if (audioContext.state !== 'running') audioContext.resume();
    const startAt = Math.max(audioContext.currentTime, nextPlayTime);
    source.start(startAt);
    nextPlayTime = startAt + audioBuffer.duration;
    activeAudioSources.add(source);
    source.onended = () => activeAudioSources.delete(source);
    voiceStatus('VEDU Speaking...');
  } catch (e) {}
}

function closeVoiceMode() {
  voiceOpen = false;
  stopLiveMic();
  stopLiveAudio();
  if (liveSocket) { try { liveSocket.close(); } catch (e) {} liveSocket = null; }
  if (audioContext) { audioContext.close().catch(() => {}); audioContext = null; }
  document.getElementById('voiceScreen').classList.remove('open');
}

async function sendVoiceText() {
  const box = document.getElementById('voiceInput');
  const text = box.value.trim();
  if (!text) return;
  if (!liveSocket || liveSocket.readyState !== WebSocket.OPEN) {
    voiceStatus('Pehle Voice connect hone do');
    return;
  }
  liveSocket.send(JSON.stringify({ realtimeInput: { text } }));
  box.value = '';
  voiceStatus('VEDU Listening...');
}

/* Header Tools Menu */
(function () {
  const topBar = document.querySelector('.top');
  if (!topBar || document.getElementById('vedu-header-tools')) return;
  const wrap = document.createElement('div');
  wrap.id = 'vedu-header-tools';
  const more = document.createElement('button');
  more.id = 'vedu-header-more';
  more.type = 'button';
  more.title = 'Chat tools';
  more.textContent = '⋮';
  const menu = document.createElement('div');
  menu.id = 'vedu-header-menu';

  const icon = {
    search: '<svg viewBox="0 0 24 24"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></svg>',
    lock: '<svg viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>',
    pin: '<svg viewBox="0 0 24 24"><path d="m16 3 5 5-4 1-4 4-1 5-2-2-4 4-1-1 4-4-2-2 5-1 4-4z"/></svg>',
    archive: '<svg viewBox="0 0 24 24"><path d="M3 4h18v4H3zM5 8v12h14V8M10 12h4"/></svg>',
    share: '<svg viewBox="0 0 24 24"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.7 10.6 6.6-4.2m-6.6 9 6.6 4.1"/></svg>',
    files: '<svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h8"/></svg>',
    project: '<svg viewBox="0 0 24 24"><path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M12 11v6m-3-3h6"/></svg>',
    trash: '<svg viewBox="0 0 24 24"><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6"/></svg>'
  };

  function add(label, ico, fn) {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = ico + '<span>' + label + '</span>';
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      menu.classList.remove('open');
      fn();
    });
    menu.appendChild(b);
  }

  function activeItem() {
    return chats.find((c) => c.id === currentChatId) || null;
  }

  function showModal(title, placeholder, itemsFn, action) {
    const modal = document.getElementById('vedu-tool-modal');
    const head = document.getElementById('vedu-tool-title');
    const field = document.getElementById('vedu-tool-search');
    const out = document.getElementById('vedu-tool-results');
    head.textContent = title;
    field.placeholder = placeholder || '';
    field.value = '';
    function draw(q) {
      out.innerHTML = '';
      const filtered = itemsFn().filter((x) => (x.label || '').toLowerCase().includes(q.toLowerCase()));
      if (!filtered.length) {
        out.textContent = 'No results found';
        return;
      }
      filtered.forEach((x) => {
        const row = document.createElement('div');
        row.className = 'vedu-tool-result';
        const span = document.createElement('span');
        span.textContent = x.label;
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = 'Open';
        b.style.cssText = 'background:#303342;color:#c9b8ff;border:0;border-radius:8px;padding:5px 10px;cursor:pointer';
        b.onclick = () => { modal.classList.remove('open'); action(x); };
        row.append(span, b);
        out.appendChild(row);
      });
    }
    field.oninput = () => draw(field.value);
    draw('');
    modal.classList.add('open');
    if (placeholder) field.focus();
  }

  add('Share chat', icon.share, async () => {
    if (!history.length) { alert('Share karne ke liye chat khaali hai.'); return; }
    const body = history.map((m) => (m.role === 'user' ? 'You: ' : 'VEDU AI: ') + (m.text || '[attachment]')).join('\\n\\n');
    try {
      if (navigator.share) await navigator.share({ title: 'VEDU AI conversation', text: body });
      else if (navigator.clipboard) { await navigator.clipboard.writeText(body); alert('Chat copied!'); }
    } catch (e) {}
  });

  add('Pin / unpin chat', icon.pin, () => {
    const item = activeItem();
    if (!item) { alert('Pehle ek chat open karein.'); return; }
    item.pinned = !item.pinned;
    persistChats();
    renderChatList();
  });

  add('Lock / unlock chat', icon.lock, () => {
    const item = activeItem();
    if (!item) { alert('Pehle ek chat open karein.'); return; }
    if (item.locked) {
      const p = prompt('Chat unlock karne ke liye PIN daalein');
      if (p === null) return;
      if (p !== localStorage.getItem('veduChatPin')) { alert('Wrong PIN'); return; }
      item.locked = false;
    } else {
      let pin = localStorage.getItem('veduChatPin');
      if (!pin) {
        pin = prompt('4-8 digit ka chat PIN banayein');
        if (!pin || !/^\\d{4,8}$/.test(pin)) { alert('PIN 4 se 8 digits ka hona chahiye.'); return; }
        localStorage.setItem('veduChatPin', pin);
      }
      const p = prompt('Is chat ko lock karne ke liye PIN confirm karein');
      if (p !== pin) { alert('PIN match nahi hua'); return; }
      item.locked = true;
    }
    persistChats();
    renderChatList();
  });

  add('Uploaded files', icon.files, () => {
    showModal('Uploaded files', 'Search uploaded files...', () => {
      const all = [];
      chats.forEach((c) => (c.messages || []).forEach((m) => {
        if (m.image || m.docName) {
          all.push({
            label: (c.title || 'Chat') + ' — ' + (m.docName || (m.image && m.image.name) || 'Attachment'),
            data: (m.image && m.image.dataUrl) || ''
          });
        }
      }));
      return all;
    }, (x) => {
      if (x.data) {
        const preview = document.createElement('img');
        preview.src = x.data;
        preview.style.cssText = 'display:block;max-width:100%;max-height:55dvh;margin:12px auto;border-radius:12px';
        const out = document.getElementById('vedu-tool-results');
        out.replaceChildren(preview);
        document.getElementById('vedu-tool-title').textContent = 'File preview';
        document.getElementById('vedu-tool-modal').classList.add('open');
      } else {
        alert('Document attachment hai (image preview applicable nahi).');
      }
    });
  });

  add('Find in chat', icon.search, () => {
    showModal('Find in chat', 'Search messages...', () =>
      history.map((m, i) => ({ label: (m.role === 'user' ? 'You: ' : 'VEDU AI: ') + (m.text || '').slice(0, 140), index: i })),
      (x) => {
        const nodes = document.querySelectorAll('#chat .msg');
        if (nodes[x.index]) nodes[x.index].scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
  });

  add('Archive chat', icon.archive, () => {
    const item = activeItem();
    if (!item) { alert('Pehle ek chat open karein.'); return; }
    item.archived = true;
    persistChats();
    newChat();
  });

  add('Search chats', icon.search, () => {
    showModal('Search conversations', 'Search chats...', () =>
      chats.filter((c) => !c.archived).map((c) => ({ label: c.title || 'New chat', id: c.id })),
      (x) => openChat(x.id));
  });

  add('Branch in new chat', icon.project, () => branchCurrentChat());

  add('Delete chat', icon.trash, () => {
    const item = activeItem();
    if (!item) { alert('Pehle ek chat open karein.'); return; }
    if (!confirm('Is chat ko permanently delete karein?')) return;
    chats = chats.filter((c) => c.id !== item.id);
    persistChats();
    history = [];
    currentChatId = null;
    chat.innerHTML = '';
    welcome.style.display = 'block';
    renderChatList();
  });

  wrap.append(more, menu);
  topBar.appendChild(wrap);
  more.addEventListener('click', (e) => { e.stopPropagation(); menu.classList.toggle('open'); });
  document.getElementById('vedu-tool-close').onclick = () => document.getElementById('vedu-tool-modal').classList.remove('open');
})();

/* Sidebar Actions (Images, Library, Customize, Projects, Live Voice, Explore Tools) */
function veduShowSideModal(title, html) {
  const m = document.getElementById('vedu-side-modal');
  document.getElementById('vedu-side-modal-title').textContent = title;
  document.getElementById('vedu-side-modal-content').innerHTML = html;
  m.classList.add('open');
}

function veduSidebarAction(which) {
  closeSidebar();
  if (which === 'images') {
    openGalleryPicker();
    return;
  }
  if (which === 'remote') {
    openVoiceMode();
    return;
  }
  if (which === 'explore') {
    openPluginsPanel();
    return;
  }
  if (which === 'library') {
    let files = [];
    try { files = JSON.parse(localStorage.getItem('veduLibrary') || '[]'); } catch (e) { files = []; }
    if (!Array.isArray(files)) files = [];
    (chats || []).forEach((c) => (c.messages || []).forEach((m) => {
      if (m.image && m.image.dataUrl && !files.some((x) => x.dataUrl === m.image.dataUrl)) {
        files.push({ name: m.image.name || 'Chat image', dataUrl: m.image.dataUrl });
      }
    }));
    window.veduLibraryFiles = files;
    const html = '<button type="button" onclick="document.getElementById(\'vedu-side-modal\').classList.remove(\'open\');openGalleryPicker()">＋ Add image</button>' +
      '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:14px">' +
      (files.length ? files.map((f, i) =>
        '<div style="background:#2a2d3a;border-radius:10px;padding:6px">' +
        '<button type="button" style="width:100%;padding:0;border:0;background:none" onclick="veduOpenLibraryFile(' + i + ')">' +
        '<img src="' + (f.dataUrl || f.data) + '" style="width:100%;height:90px;object-fit:cover;border-radius:8px;display:block">' +
        '<span style="display:block;font-size:12px;margin-top:5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + String(f.name || 'Image').replace(/[<>&"]/g, '') + '</span>' +
        '</button>' +
        '<button type="button" onclick="veduDeleteLibraryFile(' + i + ')" style="width:100%;margin-top:5px;padding:4px;font-size:11px;color:#f28b82">Remove</button>' +
        '</div>'
      ).join('') : '<p style="color:#aaa;font-size:13px;grid-column:1/-1">No saved images yet. Tap Add image to upload one.</p>') +
      '</div>';
    veduShowSideModal('Library', html);
    return;
  }
  if (which === 'projects') {
    let projects = [];
    try { projects = JSON.parse(localStorage.getItem('veduProjects') || '[]'); } catch (e) { projects = []; }
    if (!Array.isArray(projects)) projects = [];
    const html = '<button type="button" onclick="veduCreateProject()">＋ New project</button>' +
      '<div id="vedu-project-list" style="margin-top:10px">' +
      (projects.length ? projects.map((p, i) =>
        '<div class="side-modal-row">' +
        '<span style="flex:1;overflow:hidden;text-overflow:ellipsis">' + String(p.name).replace(/[<>&"]/g, '') + '</span>' +
        '<button type="button" onclick="veduOpenProject(' + i + ')">Open</button>' +
        '<button type="button" onclick="veduDeleteProject(' + i + ')" style="color:#f28b82">Delete</button>' +
        '</div>'
      ).join('') : '<p style="color:#aaa;font-size:13px">No projects yet. Create one to start organizing work.</p>') +
      '</div>';
    veduShowSideModal('Projects', html);
    return;
  }
  if (which === 'customize') {
    const theme = localStorage.getItem('veduTheme') || 'dark';
    veduShowSideModal('Customize',
      '<p style="font-size:13px;color:#aaa;margin-top:0">Appearance</p>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
      '<button type="button" onclick="veduSetTheme(\'dark\')">🌙 Dark</button>' +
      '<button type="button" onclick="veduSetTheme(\'light\')">☀️ Light</button>' +
      '<button type="button" onclick="veduSetTheme(\'system\')">⚙️ System</button>' +
      '</div>' +
      '<p style="font-size:12px;color:#999;margin-top:10px">Current theme: <strong>' + theme + '</strong></p>' +
      '<hr style="border-color:#444;margin:14px 0">' +
      '<p style="font-size:13px;color:#aaa">Personalization</p>' +
      '<button type="button" onclick="document.getElementById(\'vedu-side-modal\').classList.remove(\'open\');if(window.veduOpenMemoryModal)window.veduOpenMemoryModal()">🧠 Open Personal Memory</button>'
    );
  }
}

function veduOpenLibraryFile(i) {
  const f = (window.veduLibraryFiles || [])[i];
  if (!f) return;
  const imageData = f.dataUrl || f.data;
  if (imageData) {
    const box = document.getElementById('vedu-side-modal-content');
    if (!box) return;
    box.replaceChildren();
    const back = document.createElement('button');
    back.type = 'button';
    back.textContent = '← Back to Library';
    back.onclick = () => veduSidebarAction('library');
    const im = document.createElement('img');
    im.src = imageData;
    im.alt = f.name || 'Library image';
    im.style.cssText = 'display:block;max-width:100%;max-height:55dvh;margin:12px auto;border-radius:12px';
    box.append(back, im);
  }
}

function veduDeleteLibraryFile(i) {
  const f = (window.veduLibraryFiles || [])[i];
  if (!f) return;
  try {
    let lib = JSON.parse(localStorage.getItem('veduLibrary') || '[]');
    lib = lib.filter((x) => (x.dataUrl || x.data) !== (f.dataUrl || f.data));
    localStorage.setItem('veduLibrary', JSON.stringify(lib));
  } catch (e) {}
  veduSidebarAction('library');
}

function veduCreateProject() {
  const name = prompt('Project name:');
  if (!name || !name.trim()) return;
  let p = [];
  try { p = JSON.parse(localStorage.getItem('veduProjects') || '[]'); } catch (e) { p = []; }
  if (!Array.isArray(p)) p = [];
  p.push({ name: name.trim(), created: Date.now() });
  localStorage.setItem('veduProjects', JSON.stringify(p));
  veduSidebarAction('projects');
}

function veduOpenProject(i) {
  let p = [];
  try { p = JSON.parse(localStorage.getItem('veduProjects') || '[]'); } catch (e) { p = []; }
  const item = p[i];
  if (!item) return;
  document.getElementById('vedu-side-modal').classList.remove('open');
  newChat();
  input.value = 'Let us work on my project: ' + item.name;
  input.focus();
}

function veduDeleteProject(i) {
  let p = [];
  try { p = JSON.parse(localStorage.getItem('veduProjects') || '[]'); } catch (e) { p = []; }
  p.splice(i, 1);
  localStorage.setItem('veduProjects', JSON.stringify(p));
  veduSidebarAction('projects');
}

function veduSetTheme(theme) {
  if (theme === 'system') {
    const prefersLight = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
    document.body.classList.toggle('vedu-light', prefersLight);
    localStorage.setItem('veduTheme', 'system');
  } else {
    document.body.classList.toggle('vedu-light', theme === 'light');
    localStorage.setItem('veduTheme', theme);
  }
  document.getElementById('vedu-side-modal').classList.remove('open');
}

(function applySavedTheme() {
  const t = localStorage.getItem('veduTheme');
  if (t === 'light') document.body.classList.add('vedu-light');
  else if (t === 'system' && window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
    document.body.classList.add('vedu-light');
  }
})();

/* Unified Global Click Outside Handler */
document.addEventListener('click', (e) => {
  if (!e.target.closest('.plus-wrap')) {
    const m = document.getElementById('attachMenu');
    if (m) m.classList.remove('open');
  }
  if (!e.target.closest('#vedu-header-tools')) {
    const hm = document.getElementById('vedu-header-menu');
    if (hm) hm.classList.remove('open');
  }
  if (!e.target.closest('.history-row')) {
    document.querySelectorAll('.history-dropdown').forEach((d) => { d.style.display = 'none'; });
  }
  if (!e.target.closest('.message-actions')) {
    document.querySelectorAll('.message-more-menu').forEach((m) => m.remove());
  }
  const profileMenu = document.getElementById('gemini-profile-menu');
  const avatarBtn = document.getElementById('gemini-avatar-btn');
  if (profileMenu && avatarBtn && !profileMenu.contains(e.target) && !avatarBtn.contains(e.target)) {
    profileMenu.classList.remove('open');
  }
});

document.getElementById('gemini-avatar-btn').addEventListener('click', (e) => {
  e.stopPropagation();
  document.getElementById('gemini-profile-menu').classList.toggle('open');
});
</script>

<script type="module">
  import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
  import {
    getAuth, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signInWithCredential,
    signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut
  } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

  const firebaseConfig = {
    apiKey: "AIzaSyD7lRXYTxg1kax1SA23qtSgD2B8YySOQOs",
    authDomain: "vedu-ai.firebaseapp.com",
    projectId: "vedu-ai",
    storageBucket: "vedu-ai.firebasestorage.app",
    messagingSenderId: "748649153757",
    appId: "1:748649153757:web:facae1ac5a6a97d2568734"
  };

  const fbApp = initializeApp(firebaseConfig);
  const auth = getAuth(fbApp);
  window.firebaseAuth = auth;
  window.firebaseSignOut = signOut;

  const provider = new GoogleAuthProvider();
  let currentToken = '';
  let isSignup = false;

  const origFetch = window.fetch.bind(window);
  window.fetch = async (input, init = {}) => {
    const url = typeof input === 'string' ? input : (input && input.url) || '';
    if (url.includes('/api/')) {
      if (auth.currentUser) {
        currentToken = await auth.currentUser.getIdToken();
      }
      const headers = new Headers(init.headers || {});
      if (currentToken) headers.set('Authorization', 'Bearer ' + currentToken);
      init = { ...init, headers };
    }
    return origFetch(input, init);
  };

  const overlay = document.getElementById('vedu-auth-overlay');
  const errEl = document.getElementById('vedu-auth-err');
  const toggleEl = document.getElementById('vedu-toggle-mode');
  const submitBtn = document.getElementById('vedu-submit-btn');
  const modeTitle = document.getElementById('vedu-auth-mode-title');

  toggleEl.onclick = () => {
    isSignup = !isSignup;
    errEl.textContent = '';
    modeTitle.textContent = isSignup ? 'Create your Vedu AI account' : 'Sign in to continue';
    submitBtn.textContent = isSignup ? 'Create Account' : 'Sign In';
    toggleEl.textContent = isSignup ? 'Already have an account? Sign In' : "Don't have an account? Sign Up";
  };

  document.getElementById('vedu-google-btn').onclick = async () => {
    errEl.textContent = '';
    const googleButton = document.getElementById('vedu-google-btn');
    googleButton.disabled = true;
    googleButton.textContent = 'Connecting to Google...';
    try {
      const isNativeApp = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
      if (isNativeApp) {
        const { FirebaseAuthentication } = await import('https://esm.sh/@capacitor-firebase/authentication@7.5.0');
        const result = await FirebaseAuthentication.signInWithGoogle({ skipNativeAuth: true });
        const idToken = result && result.credential && result.credential.idToken;
        if (!idToken) throw new Error('Google ID token nahi mila.');
        const credential = GoogleAuthProvider.credential(idToken);
        await signInWithCredential(auth, credential);
      } else {
        await signInWithPopup(auth, provider);
      }
    } catch (e) {
      errEl.textContent = (e.message || 'Google sign-in failed').replace('Firebase: ', '');
    } finally {
      googleButton.disabled = false;
      googleButton.innerHTML = '<svg width="18" height="18" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg> Continue with Google';
    }
  };

  document.getElementById('vedu-email-form').onsubmit = async (ev) => {
    ev.preventDefault();
    errEl.textContent = '';
    const email = document.getElementById('vedu-email-input').value.trim();
    const pass = document.getElementById('vedu-pass-input').value;
    try {
      if (isSignup) await createUserWithEmailAndPassword(auth, email, pass);
      else await signInWithEmailAndPassword(auth, email, pass);
    } catch (e) {
      errEl.textContent = e.message.replace('Firebase: ', '');
    }
  };

  document.getElementById('gemini-signout-btn').onclick = async () => {
    document.getElementById('gemini-profile-menu').classList.remove('open');
    await signOut(auth);
  };

  onAuthStateChanged(auth, async (user) => {
    const avatarBtn = document.getElementById('gemini-avatar-btn');
    const menuEmail = document.getElementById('gemini-menu-email');
    const menuAvatar = document.getElementById('gemini-menu-avatar');
    const menuName = document.getElementById('gemini-menu-name');

    if (user) {
      currentToken = await user.getIdToken();
      overlay.style.display = 'none';
      const name = user.displayName || (user.email ? user.email.split('@')[0] : 'User');
      const initial = name.charAt(0).toUpperCase();
      if (menuEmail) menuEmail.textContent = user.email || '';
      if (menuName) menuName.textContent = 'Hi, ' + name + '!';
      if (user.photoURL) {
        if (avatarBtn) avatarBtn.innerHTML = '<img src="' + user.photoURL + '" alt="Profile">';
        if (menuAvatar) menuAvatar.innerHTML = '<img src="' + user.photoURL + '" alt="Profile">';
      } else {
        if (avatarBtn) avatarBtn.textContent = initial;
        if (menuAvatar) menuAvatar.textContent = initial;
      }
    } else {
      currentToken = '';
      overlay.style.display = 'flex';
    }
  });
</script>

<script src="/vedu-ext.js?v=6"></script>
</body>
</html>`));

serve({
  fetch: app.fetch,
  port: 3000
}, (info) => {
  console.log('VEDU AI running on port ' + info.port);
});
