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
  const { readFile } = await import('node:fs/promises');
  return c.body(await readFile(process.cwd() + '/vedu-ext.js', 'utf8'));
});

app.get('/', (c) => c.html(`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>VEDU AI</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#16171d;color:#eceef2;font-family:Arial,sans-serif;overflow:hidden}
.app{height:100dvh;display:flex;overflow:hidden}
.sidebar{width:280px;max-width:86vw;background:#202020;padding:22px 18px 18px;border-right:1px solid #343434;display:flex;flex-direction:column;flex-shrink:0}
.main{flex:1;display:flex;flex-direction:column;min-width:0;width:100%}
.top{height:58px;display:flex;align-items:center;padding:0 18px;border-bottom:1px solid rgba(255,255,255,0.07);gap:14px;background:rgba(22,23,29,0.88);backdrop-filter:blur(12px)}
.menu{display:none;background:none;color:white;border:0;font-size:23px;cursor:pointer}
.topname{font-size:17px;font-weight:700;background:linear-gradient(90deg,#8ab4f8,#c58af9,#f28b82);-webkit-background-clip:text;-webkit-text-fill-color:transparent}
.messages{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;scroll-behavior:smooth;padding:24px 20px 180px;display:flex;flex-direction:column;align-items:stretch;justify-content:flex-start}
.welcome{max-width:720px;margin:14vh auto 20px;text-align:center}
.welcome h1{font-size:28px;font-weight:700;background:linear-gradient(90deg,#8ab4f8,#c58af9,#f28b82);-webkit-background-clip:text;-webkit-text-fill-color:transparent}
.welcome p{color:#aaa}
.chat{width:100%;max-width:760px;margin:0 auto;display:flex;flex-direction:column;align-items:stretch;gap:4px}
.msg{display:block;flex:0 0 auto;line-height:1.65;margin:8px 0;padding:13px 16px;font-size:16px;border-radius:18px;white-space:pre-wrap;overflow-wrap:anywhere;color:#e8eaed}
.msg.user{align-self:flex-end;width:fit-content;max-width:min(82%,560px);margin-left:auto;background:linear-gradient(135deg,#252b3b,#2d263b);border:1px solid rgba(197,138,249,0.25);border-radius:20px 20px 5px 20px;color:#fff}
.msg.bot{align-self:stretch;width:100%;max-width:100%;padding:10px 4px;background:transparent}
.bottom{position:fixed;bottom:0;left:280px;right:0;padding:12px 16px 20px;background:linear-gradient(transparent,#16171d 22%)}
.inputbox{max-width:760px;margin:0 auto;background:#1e1f20;border:1px solid #333537;border-radius:28px;padding:6px 8px;display:flex;align-items:center;gap:6px;box-shadow:0 2px 12px rgba(0,0,0,0.35)}
.inputbox:focus-within{background:#242628;border-color:#5f6368}
#input{flex:1 1 auto;min-width:0;background:transparent;border:0;outline:0;color:#e3e3e3;font-size:16px;line-height:24px;padding:8px 4px;height:40px;max-height:140px;resize:none;overflow-y:auto;font-family:inherit}
#input::placeholder{color:#9aa0a6}
.note{text-align:center;color:#8e918f;font-size:11px;margin-top:6px}

.vedu-thinking{display:inline-flex;align-items:center;gap:9px;padding:7px 12px;border:1px solid rgba(177,157,255,.18);border-radius:12px;background:linear-gradient(110deg,rgba(150,130,220,.07),rgba(255,255,255,.025));color:#d7caff;font-size:13px}
.vedu-thinking-label{animation:veduThinkGlow 1.7s ease-in-out infinite}
.vedu-thinking-dots{display:inline-flex;gap:3px}
.vedu-thinking-dots i{width:4px;height:4px;border-radius:50%;background:#c6b3ff;opacity:.35;animation:veduThinkDot 1.1s ease-in-out infinite}
.vedu-thinking-dots i:nth-child(2){animation-delay:.18s}.vedu-thinking-dots i:nth-child(3){animation-delay:.36s}
@keyframes veduThinkGlow{0%,100%{opacity:.68}50%{opacity:1}}
@keyframes veduThinkDot{0%,80%,100%{opacity:.25;transform:translateY(0)}40%{opacity:1;transform:translateY(-3px)}}

.message-actions{position:relative;display:flex;align-items:center;flex-wrap:wrap;gap:6px;margin:4px 0 20px 2px}
.message-actions button{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-width:34px;height:34px;padding:0 9px;border-radius:10px;border:1px solid transparent;background:transparent;color:#aeb2c0;font-size:12px;font-weight:600;cursor:pointer}
.message-actions button:hover,.message-actions button.active{background:#34303f;color:#d4c2ff;border-color:#574b6c}
.message-actions button.regen{padding:0 11px;border-radius:18px;background:rgba(107,82,135,.22);border-color:rgba(170,145,205,.25);color:#d8c8f2}
.message-actions .more-options{width:30px;min-width:30px;height:30px;border-radius:50%;border-color:rgba(180,185,205,.12)}
.message-actions svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.message-more-menu{position:absolute;right:0;top:calc(100% + 6px);z-index:10000;width:205px;padding:6px;background:rgba(32,34,43,.98);border:1px solid rgba(180,190,220,.16);border-radius:13px;box-shadow:0 10px 28px #0008;display:flex;flex-direction:column;gap:2px}
.message-more-menu button{width:100%;min-height:38px;padding:8px 10px;justify-content:flex-start;border-radius:8px;color:#e3e5ed;text-align:left}
.browse-mode-badge{max-width:760px;margin:0 auto 8px;padding:7px 12px;border:1px solid rgba(135,160,235,.28);border-radius:12px;color:#c9d7ff;background:rgba(52,66,105,.22);font-size:12px;align-items:center;gap:6px}
.branch-note{font-size:11px;color:#8e93a5;padding:5px 2px;margin:0 0 10px}

.plus-wrap{position:relative;display:flex;align-items:center;flex:0 0 auto}
.plus-btn,.voice-launch,#veduDictateBtn,#send,.stop-button{width:40px;height:40px;min-width:40px;border-radius:50%;border:none;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0}
.plus-btn,.voice-launch,#veduDictateBtn{background:transparent;color:#c4c7c5}
.plus-btn:hover,.voice-launch:hover,#veduDictateBtn:hover{background:rgba(255,255,255,0.08)}
#veduDictateBtn.listening{color:#f87171;background:rgba(248,113,113,0.14)}
#send{background:#a8c7fa;color:#062e6f}
#send:hover{background:#d3e3fd}
#send:disabled{opacity:.45}
.stop-button{background:#333537;color:#e3e3e3;display:none}
.attach-menu{display:none;position:absolute;left:0;bottom:52px;width:260px;padding:8px;gap:4px;grid-template-columns:1fr;background:rgba(34,35,43,.98);border:1px solid rgba(190,190,205,.16);border-radius:20px;box-shadow:0 16px 44px rgba(0,0,0,.5);z-index:10050}
.attach-menu.open{display:grid}
.attach-item{display:flex;align-items:center;gap:12px;width:100%;min-height:48px;padding:8px 10px;border:0;border-radius:14px;background:transparent;color:#f0f0f3;font-size:14px;font-weight:500;cursor:pointer;text-align:left}
.attach-item:hover{background:rgba(255,255,255,.08)}
.attach-icon{display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:50%;background:#3a3b42;color:#f4f4f6}
.attach-icon svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.8}
.attach-glow-label{margin-left:auto;padding:2px 6px;border-radius:6px;font-size:9px;font-weight:700;background:linear-gradient(110deg,#4285f4,#9b72cb)}
.img-preview-bar{display:none;align-items:center;gap:10px;padding:8px 12px;background:#1e1f20;border-radius:14px;margin:0 auto 8px;max-width:760px;border:1px solid #333537}
.img-preview-bar.show{display:flex}
.img-preview-bar img{width:48px;height:48px;object-fit:cover;border-radius:8px}
.img-remove-btn{background:#333537;color:#fff;border:none;border-radius:50%;width:24px;height:24px;cursor:pointer;margin-left:auto}
.chat-img-thumb{max-width:220px;border-radius:12px;display:block;margin-bottom:6px}

.vedu-side-head{display:flex;align-items:center;justify-content:space-between;margin:0 2px 18px}
.vedu-side-head .logo{font-size:24px;font-weight:bold;padding:6px 4px;color:#f1f1f1}
.vedu-side-close{width:36px;height:36px;border:1px solid #414141;border-radius:50%;background:transparent;color:#ddd;font-size:22px;cursor:pointer}
.sidebar .new{display:flex;align-items:center;gap:12px;background:#292929;border:1px solid #414141;border-radius:13px;padding:12px 14px;font-size:15px;color:#eee;cursor:pointer}
.vedu-side-section{display:flex;flex-direction:column;gap:4px;margin-top:16px}
.vedu-side-link{width:100%;display:flex;align-items:center;gap:14px;min-height:46px;padding:8px 12px;border:0;border-radius:10px;background:transparent;color:#e5e5e5;text-align:left;font-size:15px;font-weight:500;cursor:pointer}
.vedu-side-link:hover,.vedu-side-link:active{background:#303030}
.vedu-side-ico{width:24px;height:24px;flex:0 0 24px;display:grid;place-items:center;color:#e6e6e6}
.vedu-side-ico svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.vedu-side-divider{height:1px;background:#414141;margin:16px 4px 14px}
.sidebar .history{margin:0 4px 8px;color:#aaa;font-size:12px;font-weight:600}
.sidebar .history-list{display:flex;flex-direction:column;gap:6px;flex:1 1 auto;min-height:60px;overflow-y:auto}
.history-row{display:flex;align-items:center;gap:6px;width:100%;position:relative}
.history-item{flex:1;min-width:0;background:#242329;color:#eee;border:1px solid #35323e;border-radius:10px;padding:10px 12px;text-align:left;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;cursor:pointer}
.history-item:hover{background:#30283f;border-color:#a78bfa}
.vedu-side-bottom{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:auto;padding:12px 2px 0;border-top:1px solid #393939;position:relative}
.vedu-side-chat{display:flex;align-items:center;gap:10px;background:#3b82f6;color:#fff;border:0;border-radius:28px;padding:11px 22px;font-size:15px;font-weight:600;cursor:pointer}
.vedu-side-account{width:44px;height:44px;border-radius:50%;border:1px solid #555;background:#555f61;color:#fff;font-size:16px;font-weight:600;cursor:pointer;display:grid;place-items:center}

.sidebar-backdrop{display:none}
@media(max-width:650px){
  .menu{display:block}
  .bottom{left:0;padding:10px 12px 16px}
  .messages{padding:14px 14px 165px}
  .sidebar{
    position:fixed;top:0;bottom:0;left:0;
    width:min(300px,86vw);max-width:86vw;height:100dvh;
    transform:translateX(-105%);visibility:hidden;pointer-events:none;
    transition:transform .24s ease,visibility .24s ease;
    z-index:100901;overflow-y:auto;box-shadow:none;
  }
  .sidebar.open{
    transform:translateX(0);visibility:visible;pointer-events:auto;
    box-shadow:12px 0 36px rgba(0,0,0,.45);
  }
  .sidebar-backdrop{
    display:block;position:fixed;inset:0;background:rgba(0,0,0,.5);
    opacity:0;visibility:hidden;pointer-events:none;z-index:100900;
    transition:opacity .24s ease,visibility .24s ease;
  }
  body.sidebar-open .sidebar-backdrop{opacity:1;visibility:visible;pointer-events:auto}
}

.voice-screen{position:fixed;inset:0;z-index:100950;background:#171717;color:#fff;display:none;flex-direction:column;padding:22px 18px 18px}
.voice-screen.open{display:flex}
.voice-head{display:flex;justify-content:space-between;align-items:center;font-size:18px;font-weight:600}
.voice-center{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:15px}
.voice-orb{width:112px;height:112px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:#30263e;color:#d8c7f2;box-shadow:0 0 0 12px #211b2b,0 0 35px #594078}
.gemini-waves{display:flex;align-items:center;justify-content:center;gap:6px;height:50px}
.gemini-waves span{width:6px;height:14px;border-radius:10px;background:linear-gradient(180deg,#4285f4,#9b72cb,#d96570);animation:gemWave .9s infinite ease-in-out}
.gemini-waves span:nth-child(2){animation-delay:.15s}.gemini-waves span:nth-child(3){animation-delay:.3s}.gemini-waves span:nth-child(4){animation-delay:.45s}.gemini-waves span:nth-child(5){animation-delay:.6s}
@keyframes gemWave{0%,100%{height:12px;opacity:.6}50%{height:44px;opacity:1}}
.voice-status{font-size:18px;color:#d8c7f2;font-weight:600}
.voice-sub{font-size:13px;color:#aaa;text-align:center;max-width:90%}
.voice-controls{display:flex;justify-content:center;gap:24px;margin:12px 0 22px}
.voice-controls button{width:48px;height:48px;border-radius:50%;border:0;display:flex;align-items:center;justify-content:center;font-size:20px;background:#34313a;color:white;cursor:pointer}
.voice-inputbox{display:flex;align-items:flex-end;gap:8px;background:#29272e;border:1px solid #51445e;border-radius:22px;padding:9px;max-width:760px;width:100%;margin:0 auto}
.voice-inputbox textarea{flex:1;min-width:0;color:white;background:transparent;border:0;outline:0;resize:none;font-size:15px;padding:8px;max-height:100px}
.voice-inputbox button{width:38px;height:38px;min-width:38px;border:0;border-radius:50%;background:#ddd5f2;color:#24202c;font-size:19px;cursor:pointer}

.vedu-plugins-modal,#vedu-side-modal,#vedu-tool-modal{display:none;position:fixed;inset:0;z-index:100920;background:rgba(0,0,0,.62);align-items:center;justify-content:center;padding:18px}
.vedu-plugins-modal.open,#vedu-side-modal.open,#vedu-tool-modal.open{display:flex}
.vedu-plugins-card,.side-modal-card,#vedu-tool-card{width:100%;max-width:420px;max-height:75dvh;overflow:auto;background:#242424;border:1px solid #444;border-radius:18px;padding:18px;color:#eee;box-shadow:0 16px 45px #0009}
.vedu-plugins-head{display:flex;align-items:center;justify-content:space-between;font-size:17px}
.vedu-plugins-head button,#vedu-tool-close{border:0;background:transparent;color:#ddd;font-size:24px;cursor:pointer}
#vedu-side-modal h3,#vedu-tool-card h3{margin:0 0 14px;font-size:17px}
#vedu-side-modal button,#vedu-side-modal select{background:#303030;color:#eee;border:1px solid #505050;border-radius:10px;padding:10px 12px;cursor:pointer}
#vedu-side-modal .side-modal-row{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 2px;border-bottom:1px solid #ffffff12;font-size:13px}
#vedu-tool-card input{width:100%;background:#15161d;border:1px solid #484a57;border-radius:11px;padding:12px;color:#fff;font-size:15px;outline:none}
.vedu-tool-result{padding:11px 9px;border-bottom:1px solid #ffffff12;font-size:13px;color:#e7e7ef;display:flex;justify-content:space-between;align-items:center;gap:8px}
.vedu-tool-result button{background:transparent;border:0;color:#c9b8ff;font-size:13px;cursor:pointer}

body.vedu-light{background:#f5f5f5;color:#202020}
body.vedu-light .main,body.vedu-light .messages{background:#f5f5f5;color:#202020}
body.vedu-light .sidebar{background:#fff;color:#222}
body.vedu-light .vedu-side-link,body.vedu-light .vedu-side-ico{color:#222}
body.vedu-light .top{background:#fff;color:#222;border-color:#ddd}
body.vedu-light .inputbox{background:#fff;border-color:#ddd}
body.vedu-light #input{color:#222}
</style>
</head>
<body>
<div class="app">
<aside class="sidebar" id="sidebar">
  <div class="vedu-side-head"><div class="logo">VEDU AI</div><button class="vedu-side-close" type="button" onclick="closeSidebar()" aria-label="Close sidebar">×</button></div>
  <button class="new" type="button" onclick="newChat()"><span class="vedu-side-ico"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></span>New chat</button>
  <div class="vedu-side-section">
    <button class="vedu-side-link" type="button" onclick="veduSidebarAction('images')"><span class="vedu-side-ico"><svg viewBox="0 0 24 24"><rect x="3" y="3" width="14" height="14" rx="2"/><path d="m5 15 4-4 3 3 2-2 3 3"/><path d="M9 7h.01"/><path d="M8 19h12a1 1 0 0 0 1-1V8"/></svg></span>Images</button>
    <button class="vedu-side-link" type="button" onclick="veduSidebarAction('library')"><span class="vedu-side-ico"><svg viewBox="0 0 24 24"><path d="M4 5a2 2 0 0 1 2-2h3v18H6a2 2 0 0 1-2-2zM11 3h4v18h-4zM17 3h1a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-1z"/></svg></span>Library</button>
    <button class="vedu-side-link" type="button" onclick="veduSidebarAction('customize')"><span class="vedu-side-ico"><svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="8" cy="18" r="2"/></svg></span>Customize</button>
    <button class="vedu-side-link" type="button" onclick="veduSidebarAction('projects')"><span class="vedu-side-ico"><svg viewBox="0 0 24 24"><path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg></span>Projects</button>
    <button class="vedu-side-link" type="button" onclick="veduSidebarAction('remote')"><span class="vedu-side-ico"><svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="13" rx="2"/><path d="M8 20h8M12 16v4M5 23h14"/></svg></span>Remote</button>
    <button class="vedu-side-link" type="button" onclick="veduSidebarAction('explore')"><span class="vedu-side-ico"><svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg></span>Explore</button>
  </div>
  <div class="vedu-side-divider"></div>
  <div class="history">Your conversations</div><div id="historyList" class="history-list"></div>
  <div class="vedu-side-bottom">
    <button class="vedu-side-chat" type="button" onclick="newChat()"><span class="vedu-side-ico"><svg viewBox="0 0 24 24"><path d="M12 20H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v4"/><path d="m14 18 6-6 2 2-6 6-3 1z"/></svg></span>Chat</button>
    <button class="vedu-side-account" type="button" onclick="document.getElementById('gemini-avatar-btn')?.click()">S</button>
  </div>
</aside>
<div class="sidebar-backdrop" id="sidebarBackdrop" onclick="closeSidebar()" aria-hidden="true"></div>
<main class="main">
<header class="top">
<button class="menu" type="button" onclick="toggleMenu()">☰</button>
<div class="topname">VEDU AI</div>
</header>
<section class="messages" id="messages">
<div class="welcome" id="welcome">
<h1>How can I help you today?</h1>
<p>Welcome to VEDU AI</p>
</div>
<div class="chat" id="chat"></div>
</section>
<div class="bottom"><div id="browseModeBadge" class="browse-mode-badge" style="display:none">◎ Browse web is on</div>
<div class="img-preview-bar" id="imgPreviewBar"><img id="imgPreviewThumb" src=""/><span id="imgPreviewName" style="font-size:13px;color:#ccc">Photo</span><button type="button" class="img-remove-btn" onclick="clearSelectedImage()">✕</button></div>
<div class="inputbox">
<div class="plus-wrap"><button type="button" class="plus-btn" onclick="toggleAttachMenu()"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></button>
<div class="attach-menu" id="attachMenu">
<button type="button" class="attach-item" onclick="openCameraPicker()"><span class="attach-icon"><svg viewBox="0 0 24 24"><path d="M4 7h3l2-2h6l2 2h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="3.5"/></svg></span><span class="attach-label">Camera</span></button>
<button type="button" class="attach-item" onclick="openGalleryPicker()"><span class="attach-icon"><svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg></span><span class="attach-label">Photos</span></button>
<button type="button" class="attach-item" onclick="openDocPicker()"><span class="attach-icon"><svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 13h8M8 17h8"/></svg></span><span class="attach-label">Files</span><span class="attach-glow-label">PDF</span></button>
<button type="button" class="attach-item" onclick="openPluginsPanel()"><span class="attach-icon"><svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="3"/><path d="M9 3v3m6-3v3M9 18v3m6-3v3M3 9h3m-3 6h3m12-6h3m-3 6h3M10 10h4v4h-4z"/></svg></span><span class="attach-label">Plugins</span></button>
</div>
<div id="vedu-plugins-modal" class="vedu-plugins-modal" onclick="if(event.target===this)this.classList.remove('open')"><div class="vedu-plugins-card"><div class="vedu-plugins-head"><strong>Plugins</strong><button type="button" onclick="document.getElementById('vedu-plugins-modal').classList.remove('open')">×</button></div><p>Plugin integrations are not connected yet.</p><span>Available integrations will appear here when enabled.</span></div></div>
<input type="file" id="docInput" accept=".pdf,.txt,.csv,.json,.js,.py,.html,.md" style="display:none" onchange="handleDocFile(event)"/>
<input type="file" id="galleryInput" accept="image/*" style="display:none" onchange="handleImageFile(event)"/>
<input type="file" id="cameraInput" accept="image/*" capture="environment" style="display:none" onchange="handleImageFile(event)"/>
</div>
<textarea id="input" rows="1" placeholder="Ask VEDU AI" onkeydown="handleKey(event)"></textarea>
<button type="button" id="veduDictateBtn" onclick="toggleDictation()" title="Speak to type"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg></button>
<button class="send" id="send" type="button" onclick="(async()=>{if(!(await _checkImg()))sendMessage()})()"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5"/><path d="M5 12l7-7 7 7"/></svg></button>
<button class="stop-button" id="stop" type="button" onclick="stopMessage()" style="display:none" title="Stop generating"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"/></svg></button>
</div>
<div class="note">VEDU AI can make mistakes. Check important information.</div>
</div>
</main>
</div>

<div class="voice-screen" id="voiceScreen">
 <div class="voice-head">
  <span>✦ VEDU AI</span>
  <span style="color:#aaa;font-size:22px">⋯</span>
 </div>
 <div class="voice-center">
  <div class="voice-orb"><div class="gemini-waves"><span></span><span></span><span></span><span></span><span></span></div></div>
  <div class="voice-status" id="voiceStatus">VEDU Listening...</div>
  <div class="voice-sub">I'm here to help</div>
 </div>
 <div class="voice-controls">
  <button class="voice-mic" id="voiceMic" type="button" onclick="toggleVoiceMic()" title="Mic"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.91-3c-.49 0-.9.36-.98.85C16.52 14.2 14.47 16 12 16s-4.52-1.8-4.93-4.15c-.08-.49-.49-.85-.98-.85-.61 0-1.09.54-1 1.14.49 3 2.89 5.35 5.91 5.78V20c0 .55.45 1 1 1s1-.45 1-1v-2.08c3.02-.43 5.42-2.78 5.91-5.78.1-.6-.39-1.14-1-1.14z"/></svg></button>
  <button type="button" onclick="closeVoiceMode()" title="Minimize">⌄</button>
 </div>
 <div class="voice-inputbox">
  <textarea id="voiceInput" rows="1" placeholder="Ask VEDU AI"></textarea>
  <button type="button" onclick="sendVoiceText()" title="Send">↑</button>
 </div>
</div>

<script>
const input=document.getElementById('input');
const chat=document.getElementById('chat');
const welcome=document.getElementById('welcome');
const sendButton=document.getElementById('send');
let history=[];
let chats=[];
try { chats=JSON.parse(localStorage.getItem('veduChats')||'[]'); } catch(e) { chats=[]; }
let currentChatId=null;

function saveCurrentChat(){
 if(!history.length)return;
 if(!currentChatId){
  currentChatId=String(Date.now());
  chats.unshift({id:currentChatId,title:'New chat',messages:[]});
 }
 const item=chats.find(c=>c.id===currentChatId);
 if(item){
  item.messages=history.map(m=>({...m}));
  const first=history.find(m=>m.role==='user');
  item.title=first ? first.text.slice(0,35) : 'New chat';
 }
 localStorage.setItem('veduChats',JSON.stringify(chats));
 renderChatList();
}

function renderChatList(){
 const list=document.getElementById('historyList');
 if(!list)return;
 list.innerHTML='';
 chats.forEach(item=>{
  const btn=document.createElement('button');
  btn.className='history-item';
  btn.textContent=item.title;
  btn.onclick=()=>openChat(item.id);
  const row=document.createElement('div');
  row.className='history-row';
  row.appendChild(btn);

  const menuBtn=document.createElement('button');
  menuBtn.textContent='⋮';
  menuBtn.title='Chat options';
  menuBtn.style.cssText='background:transparent;border:0;color:#aaa;font-size:20px;padding:3px 8px;cursor:pointer';

  const menu=document.createElement('div');
  menu.style.cssText='display:none;position:absolute;right:4px;top:34px;z-index:99;background:#303030;border:1px solid #505050;border-radius:10px;padding:5px;min-width:120px;box-shadow:0 4px 12px #0008';

  function makeOption(label, action){
   const b=document.createElement('button');
   b.textContent=label;
   b.style.cssText='display:block;width:100%;padding:9px;background:transparent;border:0;color:#eee;text-align:left;cursor:pointer';
   b.onclick=(e)=>{e.stopPropagation();menu.style.display='none';action()};
   menu.appendChild(b);
  }

  makeOption('✏️ Rename',()=>{
   const name=prompt('Enter new chat name:',item.title);
   if(name && name.trim()){
    item.title=name.trim();
    localStorage.setItem('veduChats',JSON.stringify(chats));
    renderChatList();
   }
  });

  makeOption('🗑️ Delete',()=>{
   if(confirm('Delete this chat?')){
    chats=chats.filter(c=>c.id!==item.id);
    if(currentChatId===item.id){
     currentChatId=null;
     history=[];
     chat.innerHTML='';
     welcome.style.display='block';
    }
    localStorage.setItem('veduChats',JSON.stringify(chats));
    renderChatList();
   }
  });

  menuBtn.onclick=(e)=>{
   e.stopPropagation();
   menu.style.display=menu.style.display==='none'?'block':'none';
  };

  row.appendChild(menuBtn);
  row.appendChild(menu);
  list.appendChild(row);
 });
}

function openChat(id){
 const item=chats.find(c=>c.id===id);
 if(!item)return;
 currentChatId=id;
 history=item.messages.map(m=>({...m}));
 chat.innerHTML='';
 welcome.style.display=history.length?'none':'block';
 history.forEach(m=>{
  const d=addMessage(m.text,m.role==='user'?'user':'bot');
  if(m.role==='model')responseActions(d,m.text);
 });
 closeSidebar();
 chat.scrollTop=999999;
}

renderChatList();

function toggleMenu(){
 const side=document.getElementById('sidebar');
 if(side.classList.contains('open')) closeSidebar();
 else { side.classList.add('open'); document.body.classList.add('sidebar-open'); }
}
function closeSidebar(){
 const side=document.getElementById('sidebar');
 if(side) side.classList.remove('open');
 document.body.classList.remove('sidebar-open');
}
function newChat(){
 saveCurrentChat();
 history=[];
 currentChatId=null;
 chat.innerHTML='';
 welcome.style.display='block';
 closeSidebar();
}
async function _checkImg(){
 const t=input.value.trim();
 if(/(draw|generate|create|banao|dikhao|imagine).*(image|photo|pic|picture|tasveer|art|wallpaper|bike|car|boy|girl)|(image|photo|pic|picture|tasveer).*(draw|generate|create|banao|dikhao)|^(draw|imagine)\b/i.test(t)){
  welcome.style.display="none";addMessage(t,"user");input.value="";
  const b=addMessage("🎨 Photo bana raha hoon...","bot");
  const u="https://image.pollinations.ai/prompt/"+encodeURIComponent(t)+"?width=768&height=768&nologo=true&seed="+Math.floor(Math.random()*99999);
  const im=document.createElement("img");im.src=u;im.style.cssText="max-width:100%;border-radius:14px;display:block;margin-bottom:8px";
  const a=document.createElement("a");a.href=u;a.download="vedu-ai.jpg";a.textContent="⬇ Download Photo";a.style.cssText="display:inline-block;padding:6px 12px;background:#282a2c;color:#8ab4f8;border-radius:8px;text-decoration:none;font-size:13px";
  im.onload=()=>{b.textContent="";b.appendChild(im);b.appendChild(a);saveCurrentChat()};
  im.onerror=()=>{b.textContent="Photo load nahi ho payi."};
  return true;
 }
 return false;
}
async function handleKey(e){
 if(e.key==='Enter'&&!e.shiftKey){
  e.preventDefault();
  if(!(await _checkImg()))sendMessage();
 }
}
function addMessage(text,type){
 const div=document.createElement('div');
 div.className='msg '+type;
 div.textContent=text;
 chat.appendChild(div);
 return div;
}

let requestController = null;
function stopMessage(){ if(requestController) requestController.abort(); }

let browseWeb=false;
function setBrowseWeb(enabled){
 browseWeb=!!enabled;
 const badge=document.getElementById("browseModeBadge");
 if(badge)badge.style.display=browseWeb?"flex":"none";
}
function branchCurrentChat(){
 const snapshot=history.map(m=>({...m}));
 if(!snapshot.length)return;
 currentChatId=null;history=snapshot;chat.innerHTML="";welcome.style.display="none";
 history.forEach(m=>{
  const d=addMessage(m.text,m.role==="user"?"user":"bot");
  if(m.role==="model")responseActions(d,m.text);
 });
 saveCurrentChat();
 const note=document.createElement("div");note.className="branch-note";note.textContent="Branched conversation";chat.prepend(note);
 closeSidebar();
}

let activeSpeakBtn=null;
function toggleSpeakText(btn,text){
 if(!('speechSynthesis' in window)){alert('Speaker not supported on this browser');return;}
 if(window.speechSynthesis.speaking){
  window.speechSynthesis.cancel();
  if(activeSpeakBtn)activeSpeakBtn.classList.remove('active');
  if(activeSpeakBtn===btn){activeSpeakBtn=null;return;}
 }
 const clean=String(text||'').replace(/[*#`_~]/g,'').trim();
 if(!clean)return;
 const u=new SpeechSynthesisUtterance(clean);
 u.lang=/[\u0900-\u097F]/.test(clean)?'hi-IN':'en-IN';
 btn.classList.add('active');
 activeSpeakBtn=btn;
 u.onend=u.onerror=()=>{btn.classList.remove('active');activeSpeakBtn=null;};
 window.speechSynthesis.speak(u);
}

let dictateRec=null, dictateOn=false;
function toggleDictation(){
 const btn=document.getElementById('veduDictateBtn');
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!SR){alert('Mic speech-to-text not supported here');return;}
 if(!dictateRec){
  dictateRec=new SR();
  dictateRec.interimResults=true;
  dictateRec.lang='hi-IN';
  dictateRec.onstart=()=>{dictateOn=true;if(btn)btn.classList.add('listening');};
  dictateRec.onend=()=>{dictateOn=false;if(btn)btn.classList.remove('listening');};
  dictateRec.onresult=(e)=>{
   let t='';
   for(let i=0;i<e.results.length;i++)t+=e.results[i][0].transcript;
   input.value=t;
  };
 }
 if(dictateOn){try{dictateRec.stop();}catch(e){}}
 else{try{dictateRec.start();}catch(e){}}
}

function responseActions(div, text){
 const bar=document.createElement('div');
 bar.className='message-actions';

 function makeButton(label, icon, action, extra=''){
  const b=document.createElement('button');
  b.type='button';
  b.title=label;
  b.setAttribute('aria-label',label);
  b.className=extra;
  b.innerHTML=icon+(extra==='regen' ? '<span>Regenerate</span>' : '');
  b.onclick=action;
  return b;
 }

 const speak=makeButton('Listen',
  '<svg viewBox="0 0 24 24"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>',
  ()=>toggleSpeakText(speak,text));

 const copy=makeButton('Copy',
  '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/></svg>',
  async()=>{
   try{
    await navigator.clipboard.writeText(text);
    copy.classList.add('active');
    setTimeout(()=>copy.classList.remove('active'),1200);
   }catch(e){alert('Copy not available');}
  });

 const like=makeButton('Good response',
  '<svg viewBox="0 0 24 24"><path d="M7 10v11H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3z"/><path d="M7 10l5-8c2 0 3 2 2 4l-1 4h6a2 2 0 0 1 2 2l-2 7a2 2 0 0 1-2 2H7"/></svg>',
  ()=>{like.classList.toggle('active');dislike.classList.remove('active');});

 const dislike=makeButton('Bad response',
  '<svg viewBox="0 0 24 24"><path d="M7 14V3H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h3z"/><path d="M7 14l5 8c2 0 3-2 2-4l-1-4h6a2 2 0 0 0 2-2l-2-7a2 2 0 0 0-2-2H7"/></svg>',
  ()=>{dislike.classList.toggle('active');like.classList.remove('active');});

 const regen=makeButton('Regenerate response',
  '<svg viewBox="0 0 24 24"><path d="M20 7v5h-5"/><path d="M4 17v-5h5"/><path d="M5.6 9A7 7 0 0 1 18 6l2 6"/><path d="M18.4 15A7 7 0 0 1 6 18l-2-6"/></svg>',
  ()=>regenerate(div),'regen');

 const more=makeButton('More options','<svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="12" cy="19" r="1.7"/></svg>',()=>{
  const existing=bar.querySelector('.message-more-menu');
  if(existing){existing.remove();return;}
  const menu=document.createElement('div');menu.className='message-more-menu';
  const option=(label,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>{menu.remove();fn()};menu.appendChild(b)};
  option('↻ Retry response',()=>regenerate(div));
  option(browseWeb?'✓ Browse web is on':'◎ Browse web',()=>{setBrowseWeb(!browseWeb);});
  option('⑂ Branch in new chat',()=>branchCurrentChat());
  bar.appendChild(menu);
 },'more-options');

 bar.append(speak,copy,like,dislike,regen,more);
 div.after(bar);
}

async function regenerate(targetDiv){
 if(sendButton.disabled || !history.length)return;
 if(history[history.length-1].role==='model')history.pop();
 if(!history.length || history[history.length-1].role!=='user')return;
 if(targetDiv){
  const actions=targetDiv.nextElementSibling;
  if(actions && actions.classList.contains('message-actions'))actions.remove();
  targetDiv.remove();
 }
 saveCurrentChat();
 await requestReply();
}

async function requestReply(){
 sendButton.disabled=true;
 sendButton.style.display='none';
 document.getElementById('stop').style.display='flex';
 requestController=new AbortController();
 const loading=addMessage('','bot typing');
 loading.innerHTML='<span class="vedu-thinking"><span class="vedu-thinking-label">Thinking</span><span class="vedu-thinking-dots"><i></i><i></i><i></i></span></span>';
 let reply='';
 try{
  const result=await fetch('/api/stream',{
   method:'POST',
   headers:{'Content-Type':'application/json'},
   body:JSON.stringify({messages:history,browseWeb}),
   signal:requestController.signal
  });
  if(!result.ok)throw new Error('Request failed: '+result.status);
  const reader=result.body.getReader();
  const decoder=new TextDecoder();
  loading.textContent='';
  while(true){
   const part=await reader.read();
   if(part.done)break;
   reply+=decoder.decode(part.value,{stream:true});
   loading.textContent=reply;
   chat.scrollTop=chat.scrollHeight;
  }
  reply+=decoder.decode();
  loading.classList.remove('typing');
  loading.textContent=reply||'No response received.';
  history.push({role:'model',text:reply});
  saveCurrentChat();
  responseActions(loading,reply);
 }catch(error){
  loading.classList.remove('typing');
  loading.textContent=error.name==='AbortError'?(reply||'Generation stopped.'):'Sorry, '+error.message;
 }finally{
  requestController=null;
  sendButton.disabled=false;
  sendButton.style.display='flex';
  document.getElementById('stop').style.display='none';
  chat.scrollTop=chat.scrollHeight;
 }
}

async function sendMessage(){
 const text=input.value.trim();
 if(!text||sendButton.disabled)return;
 welcome.style.display='none';
 addMessage(text,'user');
 history.push({role:'user',text:text});
 saveCurrentChat();
 input.value='';
 await requestReply();
 input.focus();
}

/* VEDU Gemini Live Voice Mode */
let voiceOpen=false,liveSocket=null,audioContext=null,micStream=null,micSource=null,micProcessor=null,micGain=null,micOn=false,nextPlayTime=0,activeAudioSources=new Set();
function voiceStatus(text){const el=document.getElementById('voiceStatus');if(el)el.textContent=text;}
function stopLiveAudio(){activeAudioSources.forEach(s=>{try{s.stop();}catch(e){}});activeAudioSources.clear();if(audioContext)nextPlayTime=audioContext.currentTime;}
async function openVoiceMode(){
 voiceOpen=true;
 document.getElementById('voiceScreen').classList.add('open');
 voiceStatus('VEDU Connecting...');
 await connectLiveVoice();
}
async function connectLiveVoice(){
 try{
  const response=await fetch('/api/live-token',{method:'POST'});
  const data=await response.json();
  if(!response.ok||!data.token)throw new Error(data.error||'Token error');
  const url='wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained?access_token='+encodeURIComponent(data.token);
  liveSocket=new WebSocket(url);
  liveSocket.onopen=()=>{
   liveSocket.send(JSON.stringify({setup:{model:'models/gemini-3.1-flash-live-preview',generationConfig:{responseModalities:['AUDIO']},systemInstruction:{parts:[{text:'You are VEDU AI, created by Shreyansh Soni. Listen carefully and reply naturally in the same language as the user.'}]},inputAudioTranscription:{},outputAudioTranscription:{}}}));
  };
  liveSocket.onmessage=async(event)=>{
   let msg;try{msg=JSON.parse(event.data);}catch(e){return;}
   if(msg.setupComplete){voiceStatus('VEDU Listening...');await startLiveMic();}
   const sc=msg.serverContent||{};
   if(sc.interrupted){stopLiveAudio();voiceStatus('VEDU Listening...');}
   for(const part of (sc.modelTurn?.parts||[])){
    const audio=part.inlineData||part.inline_data;
    if(audio&&audio.data)playLiveAudio(audio.data);
   }
   if(sc.turnComplete)voiceStatus('VEDU Listening...');
  };
  liveSocket.onerror=()=>voiceStatus('Connection error. Dobara try karo.');
  liveSocket.onclose=()=>{if(voiceOpen)voiceStatus('Connection band ho gaya.');};
 }catch(error){voiceStatus('Voice connect nahi hua: '+error.message);}
}
function downsampleAudio(input,inputRate,outputRate){if(outputRate===inputRate)return input;const ratio=inputRate/outputRate,length=Math.floor(input.length/ratio),result=new Float32Array(length);for(let i=0;i<length;i++){const start=Math.floor(i*ratio),end=Math.min(Math.floor((i+1)*ratio),input.length);let sum=0;for(let j=start;j<end;j++)sum+=input[j];result[i]=sum/Math.max(1,end-start);}return result;}
function floatToPCM16(floatData){const pcm=new Int16Array(floatData.length);for(let i=0;i<floatData.length;i++){const v=Math.max(-1,Math.min(1,floatData[i]));pcm[i]=v<0?v*32768:v*32767;}return pcm;}
function arrayBufferToBase64(buffer){let binary='';const bytes=new Uint8Array(buffer);for(let i=0;i<bytes.length;i+=0x8000)binary+=String.fromCharCode(...bytes.subarray(i,i+0x8000));return btoa(binary);}
async function startLiveMic(){
 if(micOn||!liveSocket||liveSocket.readyState!==WebSocket.OPEN)return;
 try{
  micStream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
  if(!audioContext)audioContext=new AudioContext();
  await audioContext.resume();
  micSource=audioContext.createMediaStreamSource(micStream);
  micProcessor=audioContext.createScriptProcessor(2048,1,1);
  micGain=audioContext.createGain();micGain.gain.value=0.0001;
  micProcessor.onaudioprocess=(event)=>{
   if(!micOn||!liveSocket||liveSocket.readyState!==WebSocket.OPEN)return;
   const pcm=floatToPCM16(downsampleAudio(event.inputBuffer.getChannelData(0),audioContext.sampleRate,16000));
   liveSocket.send(JSON.stringify({realtimeInput:{audio:{data:arrayBufferToBase64(pcm.buffer),mimeType:'audio/pcm;rate=16000'}}}));
  };
  micSource.connect(micProcessor);micProcessor.connect(micGain);micGain.connect(audioContext.destination);
  micOn=true;voiceStatus('VEDU Listening...');
 }catch(error){voiceStatus('Mic Error: '+error.message);}
}
function stopLiveMic(){micOn=false;try{if(micProcessor)micProcessor.disconnect();}catch(e){}try{if(micSource)micSource.disconnect();}catch(e){}try{if(micGain)micGain.disconnect();}catch(e){}if(micStream)micStream.getTracks().forEach(t=>t.stop());micProcessor=micSource=micGain=micStream=null;}
function toggleVoiceMic(){if(micOn){stopLiveMic();voiceStatus('Mic paused');}else{startLiveMic();}}
function playLiveAudio(base64){try{if(!audioContext)audioContext=new AudioContext();const binary=atob(base64),bytes=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);const pcm=new Int16Array(bytes.buffer),audioBuffer=audioContext.createBuffer(1,pcm.length,24000),channel=audioBuffer.getChannelData(0);for(let i=0;i<pcm.length;i++)channel[i]=pcm[i]/32768;const source=audioContext.createBufferSource();source.buffer=audioBuffer;source.connect(audioContext.destination);if(audioContext.state!=='running')audioContext.resume();const startAt=Math.max(audioContext.currentTime,nextPlayTime);source.start(startAt);nextPlayTime=startAt+audioBuffer.duration;activeAudioSources.add(source);source.onended=()=>activeAudioSources.delete(source);voiceStatus('VEDU Speaking...');}catch(e){}}
function closeVoiceMode(){voiceOpen=false;stopLiveMic();stopLiveAudio();if(liveSocket){try{liveSocket.close();}catch(e){}liveSocket=null;}if(audioContext){audioContext.close().catch(()=>{});audioContext=null;}document.getElementById('voiceScreen').classList.remove('open');}
async function sendVoiceText(){const box=document.getElementById('voiceInput'),text=box.value.trim();if(!text)return;if(!liveSocket||liveSocket.readyState!==WebSocket.OPEN){voiceStatus('Pehle Voice connect hone do');return;}liveSocket.send(JSON.stringify({realtimeInput:{text}}));box.value='';voiceStatus('VEDU Listening...');}

let selectedImage=null;
function toggleAttachMenu(){document.getElementById("attachMenu").classList.toggle("open")}
document.addEventListener("click",e=>{if(!e.target.closest(".plus-wrap")){let m=document.getElementById("attachMenu");if(m)m.classList.remove("open")}});
function openPluginsPanel(){document.getElementById("attachMenu").classList.remove("open");document.getElementById("vedu-plugins-modal").classList.add("open")}
function openGalleryPicker(){document.getElementById("attachMenu").classList.remove("open");document.getElementById("galleryInput").click()}
function openCameraPicker(){document.getElementById("attachMenu").classList.remove("open");document.getElementById("cameraInput").click()}
function clearSelectedImage(){selectedImage=null;document.getElementById("imgPreviewBar").classList.remove("show");document.getElementById("imgPreviewThumb").src=""}
function handleImageFile(ev){let f=ev.target.files[0];if(!f)return;let r=new FileReader();r.onload=e=>{let i=new Image();i.onload=()=>{let cv=document.createElement("canvas"),w=i.width,h=i.height,m=1024;if(w>m||h>m){if(w>h){h=Math.round(h*m/w);w=m}else{w=Math.round(w*m/h);h=m}}cv.width=w;cv.height=h;cv.getContext("2d").drawImage(i,0,0,w,h);let u=cv.toDataURL("image/jpeg",0.85);selectedImage={mimeType:"image/jpeg",data:u.split(",")[1],dataUrl:u,name:f.name||'Image'};let lib=[];try{lib=JSON.parse(localStorage.getItem('veduLibrary')||'[]')}catch(e){}if(!lib.some(x=>x.dataUrl===u)){lib.unshift({name:f.name||'Image',dataUrl:u,title:'Uploaded image',saved:Date.now()});localStorage.setItem('veduLibrary',JSON.stringify(lib.slice(0,60)))}document.getElementById("imgPreviewThumb").style.display="block";document.getElementById("imgPreviewThumb").src=u;document.getElementById("imgPreviewName").textContent=f.name||"Camera Photo";document.getElementById("imgPreviewBar").classList.add("show")};i.src=e.target.result};r.readAsDataURL(f);ev.target.value=""}
const origSendMessage=sendMessage;
sendMessage=async function(){
 if(!selectedImage)return origSendMessage();
 let t=input.value.trim()||"Is photo ke baare me batao";
 if(sendButton.disabled)return;
 welcome.style.display="none";
 let d=addMessage(t,"user");
 if(d){let im=document.createElement("img");im.src=selectedImage.dataUrl;im.className="chat-img-thumb";d.prepend(im)}
 history.push({role:"user",text:t,image:{mimeType:selectedImage.mimeType,data:selectedImage.data}});
 clearSelectedImage();saveCurrentChat();input.value="";await requestReply();input.focus();
};
function openDocPicker(){document.getElementById("attachMenu").classList.remove("open");document.getElementById("docInput").click()}
function handleDocFile(ev){let f=ev.target.files[0];if(!f)return;let r=new FileReader();r.onload=e=>{let b=e.target.result.split(",")[1],m=f.type||"text/plain";selectedImage={mimeType:m,data:b,dataUrl:""};document.getElementById("imgPreviewThumb").style.display="none";document.getElementById("imgPreviewName").textContent="📄 "+f.name;document.getElementById("imgPreviewBar").classList.add("show")};r.readAsDataURL(f);ev.target.value=""}
document.addEventListener("click",e=>{let s=document.getElementById("sidebar");if(s&&s.classList.contains("open")&&!e.target.closest("#sidebar")&&!e.target.closest(".menu"))closeSidebar()});
</script>

<!-- VEDU AI FIREBASE AUTH OVERLAY -->
<style>
  #vedu-auth-overlay{position:fixed;inset:0;z-index:999999;background:radial-gradient(circle at top,#1a1f35 0%,#0b0d14 100%);display:flex;align-items:center;justify-content:center;padding:16px;font-family:system-ui,-apple-system,sans-serif;color:#fff}
  .vedu-auth-card{width:100%;max-width:380px;background:rgba(24,28,44,.95);border:1px solid rgba(255,255,255,.12);border-radius:20px;padding:28px 24px;box-shadow:0 20px 50px rgba(0,0,0,.6)}
  .vedu-auth-title{font-size:24px;font-weight:700;text-align:center;margin-bottom:6px;background:linear-gradient(90deg,#60a5fa,#c084fc);-webkit-background-clip:text;-webkit-text-fill-color:transparent}
  .vedu-auth-sub{font-size:13px;color:#9ca3af;text-align:center;margin-bottom:20px}
  .vedu-google-btn{width:100%;padding:12px;border-radius:12px;border:1px solid rgba(255,255,255,.18);background:#fff;color:#111;font-weight:600;font-size:14px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:10px;margin-bottom:16px}
  .vedu-divider{text-align:center;font-size:12px;color:#6b7280;margin:12px 0}
  .vedu-input{width:100%;box-sizing:border-box;padding:12px 14px;margin-bottom:12px;border-radius:12px;border:1px solid rgba(255,255,255,.15);background:rgba(15,18,30,.9);color:#fff;font-size:14px;outline:none}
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

<script type="module">
  import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
  import { getAuth, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signInWithCredential, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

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
      if (auth.currentUser) currentToken = await auth.currentUser.getIdToken();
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
    try {
      const isNativeApp = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
      if (isNativeApp) {
        const { FirebaseAuthentication } = await import('https://esm.sh/@capacitor-firebase/authentication@7.5.0');
        const result = await FirebaseAuthentication.signInWithGoogle({ skipNativeAuth: true });
        const credential = GoogleAuthProvider.credential(result.credential.idToken);
        await signInWithCredential(auth, credential);
      } else {
        await signInWithPopup(auth, provider);
      }
    } catch (e) {
      errEl.textContent = (e.message || 'Google sign-in failed').replace('Firebase: ', '');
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

  onAuthStateChanged(auth, async (user) => {
    if (user) {
      currentToken = await user.getIdToken();
      overlay.style.display = 'none';
    } else {
      currentToken = '';
      overlay.style.display = 'flex';
    }
  });
</script>

<style>
  #gemini-profile-wrap{position:absolute;right:2px;bottom:60px;width:260px;max-width:calc(100vw - 36px);z-index:100905}
  #gemini-avatar-btn{display:none}
  #gemini-profile-menu{display:none;position:absolute;bottom:0;right:0;width:250px;background:#1e1f20;border:1px solid #333537;border-radius:20px;padding:16px;box-shadow:0 8px 28px rgba(0,0,0,.65);color:#e3e3e3;text-align:center}
  #gemini-profile-menu.open{display:block}
  #gemini-menu-email{font-size:12px;color:#c4c7c5;margin-bottom:10px;word-break:break-all}
  #gemini-menu-avatar{width:52px;height:52px;border-radius:50%;margin:0 auto 8px;background:linear-gradient(135deg,#4285f4,#9b72cb);color:#fff;font-size:20px;font-weight:600;display:flex;align-items:center;justify-content:center;overflow:hidden}
  #gemini-menu-avatar img{width:100%;height:100%;object-fit:cover}
  #gemini-menu-name{font-size:15px;font-weight:500;margin-bottom:12px;color:#fff}
  #gemini-signout-btn{width:100%;padding:10px;border-radius:999px;border:1px solid #444746;background:#282a2c;color:#e3e3e3;font-size:14px;cursor:pointer}
</style>

<div id="gemini-profile-wrap">
  <button id="gemini-avatar-btn" type="button" title="Account">S</button>
  <div id="gemini-profile-menu">
    <div id="gemini-menu-email"></div>
    <div id="gemini-menu-avatar">S</div>
    <div id="gemini-menu-name">Hi, User!</div>
    <button id="gemini-signout-btn" type="button">⎋ Sign out</button>
  </div>
</div>

<script>
  (function() {
    const profileWrap = document.getElementById('gemini-profile-wrap');
    const sideBottom = document.querySelector('.vedu-side-bottom');
    if (profileWrap && sideBottom) sideBottom.appendChild(profileWrap);
    const avatarBtn = document.getElementById('gemini-avatar-btn');
    const menu = document.getElementById('gemini-profile-menu');
    avatarBtn.addEventListener('click', (e) => { e.stopPropagation(); menu.classList.toggle('open'); });
    document.addEventListener('click', (e) => { if (!menu.contains(e.target) && e.target !== avatarBtn) menu.classList.remove('open'); });
    const syncProfile = setInterval(() => {
      if (window.firebaseAuth && window.firebaseAuth.currentUser) {
        const u = window.firebaseAuth.currentUser;
        const name = u.displayName || (u.email ? u.email.split('@')[0] : 'User');
        const initial = name.charAt(0).toUpperCase();
        document.getElementById('gemini-menu-email').textContent = u.email || '';
        document.getElementById('gemini-menu-name').textContent = 'Hi, ' + name + '!';
        const accBtn = document.querySelector('.vedu-side-account');
        if (accBtn) accBtn.textContent = initial;
        document.getElementById('gemini-menu-avatar').textContent = initial;
        clearInterval(syncProfile);
      }
    }, 500);
    document.getElementById('gemini-signout-btn').addEventListener('click', async () => {
      menu.classList.remove('open');
      if (window.firebaseSignOut && window.firebaseAuth) await window.firebaseSignOut(window.firebaseAuth);
    });
  })();
</script>

<style>
#vedu-header-tools{margin-left:auto;display:flex;align-items:center;gap:8px;position:relative;flex:0 0 auto}
#vedu-header-more{width:36px;height:36px;border-radius:50%;border:1px solid #393b45;background:rgba(35,36,45,.88);color:#e7e7ee;display:grid;place-items:center;font-size:21px;cursor:pointer}
#vedu-header-menu{display:none;position:absolute;right:0;top:44px;width:min(280px,calc(100vw - 24px));max-height:70dvh;overflow:auto;padding:8px;background:#292a30;border:1px solid #41424e;border-radius:20px;box-shadow:0 16px 42px #0009;z-index:100500}
#vedu-header-menu.open{display:block}
#vedu-header-menu button{width:100%;display:flex;align-items:center;gap:14px;min-height:48px;padding:10px 12px;background:transparent;border:0;border-radius:11px;color:#e8e8ef;text-align:left;font-size:14px;font-weight:500;cursor:pointer}
#vedu-header-menu button:hover{background:#383946}
#vedu-header-menu svg{width:20px;height:20px;flex:0 0 20px;fill:none;stroke:currentColor;stroke-width:1.8}
</style>

<div id="vedu-tool-modal" onclick="if(event.target===this)this.classList.remove('open')"><div id="vedu-tool-card"><button id="vedu-tool-close" type="button" onclick="document.getElementById('vedu-tool-modal').classList.remove('open')" style="float:right">×</button><h3 id="vedu-tool-title">Search chats</h3><input id="vedu-tool-search" placeholder="Search conversations..." autocomplete="off"><div id="vedu-tool-results"></div></div></div>

<script>
(function(){
 const topBar=document.querySelector('.top');
 if(!topBar || document.getElementById('vedu-header-tools')) return;
 const wrap=document.createElement('div');wrap.id='vedu-header-tools';
 const more=document.createElement('button');more.id='vedu-header-more';more.type='button';more.textContent='⋮';
 const menu=document.createElement('div');menu.id='vedu-header-menu';
 const icon={search:'<svg viewBox="0 0 24 24"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></svg>',pin:'<svg viewBox="0 0 24 24"><path d="m16 3 5 5-4 1-4 4-1 5-2-2-4 4-1-1 4-4-2-2 5-1 4-4z"/></svg>',share:'<svg viewBox="0 0 24 24"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.7 10.6 6.6-4.2m-6.6 9 6.6 4.1"/></svg>',project:'<svg viewBox="0 0 24 24"><path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',trash:'<svg viewBox="0 0 24 24"><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6"/></svg>'};
 function add(label,ico,fn){const b=document.createElement('button');b.type='button';b.innerHTML=ico+'<span>'+label+'</span>';b.onclick=(e)=>{e.stopPropagation();menu.classList.remove('open');fn()};menu.appendChild(b)}
 function activeItem(){return chats.find(c=>c.id===currentChatId)}
 add('Share chat',icon.share,async()=>{if(!history.length){alert('Chat khaali hai');return}const body=history.map(m=>(m.role==='user'?'You: ':'VEDU AI: ')+m.text).join('\n\n');if(navigator.share)await navigator.share({title:'VEDU AI',text:body});else{await navigator.clipboard.writeText(body);alert('Chat copied!');}});
 add('Pin / unpin chat',icon.pin,()=>{const item=activeItem();if(!item)return;item.pinned=!item.pinned;localStorage.setItem('veduChats',JSON.stringify(chats));renderChatList();});
 add('Branch in new chat',icon.project,()=>branchCurrentChat());
 add('Delete chat',icon.trash,()=>{const item=activeItem();if(!item||!confirm('Delete this chat?'))return;chats=chats.filter(c=>c.id!==item.id);localStorage.setItem('veduChats',JSON.stringify(chats));history=[];currentChatId=null;chat.innerHTML='';welcome.style.display='block';renderChatList();});
 wrap.append(more,menu);topBar.appendChild(wrap);
 more.onclick=(e)=>{e.stopPropagation();menu.classList.toggle('open')};
 document.addEventListener('click',(e)=>{if(!wrap.contains(e.target))menu.classList.remove('open')});
})();
</script>

<div id="vedu-side-modal" onclick="if(event.target===this)this.classList.remove('open')"><div class="side-modal-card"><button type="button" style="float:right" onclick="document.getElementById('vedu-side-modal').classList.remove('open')">Close</button><h3 id="vedu-side-modal-title">VEDU AI</h3><div id="vedu-side-modal-content"></div></div></div>
<script>
function veduShowSideModal(title,html){const m=document.getElementById('vedu-side-modal');document.getElementById('vedu-side-modal-title').textContent=title;document.getElementById('vedu-side-modal-content').innerHTML=html;m.classList.add('open')}
function veduSidebarAction(which){
 closeSidebar();
 if(which==='images'){openGalleryPicker();return}
 if(which==='remote'){openVoiceMode();return}
 if(which==='explore'){openPluginsPanel();return}
 if(which==='library'){
  let files=[];try{files=JSON.parse(localStorage.getItem('veduLibrary')||'[]')}catch(e){}
  (chats||[]).forEach(c=>(c.messages||[]).forEach(m=>{if(m.image&&m.image.dataUrl&&!files.some(x=>x.dataUrl===m.image.dataUrl))files.push({name:m.image.name||'Chat image',dataUrl:m.image.dataUrl})}));
  window.veduLibraryFiles=files;
  const html='<button type="button" onclick="openGalleryPicker()">＋ Add image</button><div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:14px">'+(files.length?files.map((f,i)=>'<button type="button" style="padding:8px;text-align:left" onclick="veduOpenLibraryFile('+i+')">'+(f.dataUrl?'<img src="'+f.dataUrl+'" style="width:100%;height:90px;object-fit:cover;border-radius:8px">':'📄')+'<span style="display:block;overflow:hidden;text-overflow:ellipsis">'+String(f.name||'File').replace(/[<>&"]/g,'')+'</span></button>').join(''):'<p style="color:#aaa;font-size:13px">No saved images yet.</p>')+'</div>';
  veduShowSideModal('Library',html);return;
 }
 if(which==='projects'){
  let projects=[];try{projects=JSON.parse(localStorage.getItem('veduProjects')||'[]')}catch(e){}
  const html='<button type="button" onclick="veduCreateProject()">＋ New project</button><div id="vedu-project-list" style="margin-top:10px">'+(projects.length?projects.map((p,i)=>'<div class="side-modal-row"><span>'+String(p.name).replace(/[<>&"]/g,'')+'</span><button type="button" onclick="veduOpenProject('+i+')">Open</button></div>').join(''):'<p style="color:#aaa;font-size:13px">Your projects will appear here.</p>')+'</div>';
  veduShowSideModal('Projects',html);return;
 }
 if(which==='customize'){
  const theme=localStorage.getItem('veduTheme')||'dark';
  veduShowSideModal('Customize','<p style="font-size:13px;color:#aaa">Appearance</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" onclick="veduSetTheme(\'dark\')">🌙 Dark</button><button type="button" onclick="veduSetTheme(\'light\')">☀️ Light</button><button type="button" onclick="veduSetTheme(\'system\')">⚙️ Default</button></div><p style="font-size:12px;color:#999;margin-top:12px">Current: '+theme+'</p>');return;
 }
}
function veduOpenLibraryFile(i){const f=(window.veduLibraryFiles||[])[i];if(!f||!f.dataUrl)return;const box=document.getElementById('vedu-side-modal-content');if(!box)return;box.replaceChildren();const im=document.createElement('img');im.src=f.dataUrl;im.style.cssText='display:block;max-width:100%;max-height:58dvh;margin:12px auto;border-radius:12px';box.appendChild(im)}
function veduCreateProject(){const name=prompt('Project name:');if(!name||!name.trim())return;let p=[];try{p=JSON.parse(localStorage.getItem('veduProjects')||'[]')}catch(e){}p.push({name:name.trim(),created:Date.now()});localStorage.setItem('veduProjects',JSON.stringify(p));veduSidebarAction('projects')}
function veduOpenProject(i){let p=[];try{p=JSON.parse(localStorage.getItem('veduProjects')||'[]')}catch(e){}const item=p[i];if(!item)return;document.getElementById('vedu-side-modal').classList.remove('open');newChat();input.value='Let us work on my project: '+item.name;input.focus()}
function veduSetTheme(theme){if(theme==='system'){document.body.classList.remove('vedu-light');localStorage.removeItem('veduTheme')}else{document.body.classList.toggle('vedu-light',theme==='light');localStorage.setItem('veduTheme',theme)}document.getElementById('vedu-side-modal').classList.remove('open')}
(function(){if(localStorage.getItem('veduTheme')==='light')document.body.classList.add('vedu-light')})();
</script>
</body>
</html>`));

serve({
  fetch: app.fetch,
  port: 3000
}, (info) => {
  console.log('VEDU AI running on port ' + info.port);
});
