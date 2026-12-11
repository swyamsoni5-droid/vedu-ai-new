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

app.get('/', (c) => c.html(`<!DOCTYPE html><style>
#vedu-mem-btn{position:fixed;top:14px;right:64px;z-index:99999;background:#1e1f20;color:#e3e3e3;border:1px solid #444746;border-radius:20px;padding:6px 12px;font-size:12px;font-weight:500;cursor:pointer}
#vedu-gems-bar{display:flex;gap:6px;overflow-x:auto;padding:4px 12px 6px;max-width:760px;margin:0 auto;scrollbar-width:none}
#vedu-gems-bar::-webkit-scrollbar{display:none}
.vedu-gem-pill{background:#1e1f20;color:#c4c7c5;border:1px solid #333537;border-radius:16px;padding:5px 12px;font-size:12.5px;white-space:nowrap;cursor:pointer}
.vedu-gem-pill.active{background:#004a77;color:#c2e7ff;border-color:#7fcfff}
#vedu-mem-modal{display:none;position:fixed;inset:0;background:rgba(0,0,0,0.78);z-index:100000;align-items:center;justify-content:center;padding:16px}
#vedu-mem-box{background:#1e1f20;border:1px solid #333537;border-radius:20px;width:100%;max-width:420px;padding:18px;color:#e3e3e3;font-family:sans-serif}
.vedu-mem-item{display:flex;justify-content:space-between;align-items:center;background:#131314;padding:8px 12px;border-radius:10px;margin-top:8px;font-size:13px;gap:8px}
</style>

<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>VEDU AI</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#212121;color:#ececec;font-family:Arial,sans-serif}
.app{height:100dvh;display:flex;overflow:hidden}
.sidebar{width:260px;background:#171717;padding:18px;display:flex;flex-direction:column;flex-shrink:0}
.logo{font-size:22px;font-weight:bold;padding:12px 4px 25px;color:#e9e5f5}
.new{background:#292929;border:1px solid #444;color:white;padding:13px;border-radius:12px;text-align:left;font-size:15px}
.history{margin-top:25px;color:#aaa;font-size:13px}
.main{flex:1;display:flex;flex-direction:column;min-width:0}
.top{height:58px;display:flex;align-items:center;padding:0 18px;border-bottom:1px solid #333;gap:14px}
.menu{display:none;background:none;color:white;border:0;font-size:23px}
.topname{font-size:17px;font-weight:600}
.messages{flex:1;overflow-y:auto;padding:25px 18px 160px}
.welcome{max-width:720px;margin:15vh auto 0;text-align:center}
.welcome h1{font-size:30px;font-weight:500}
.welcome p{color:#aaa}
.chat{max-width:760px;margin:auto}
.msg{padding:15px 18px;margin:12px 0;border-radius:18px;line-height:1.6;white-space:pre-wrap;overflow-wrap:anywhere}
.user{background:#34343a;margin-left:auto;max-width:85%;width:fit-content}
.bot{background:transparent;max-width:100%}
.bottom{position:fixed;bottom:0;left:260px;right:0;padding:15px 18px 22px;background:linear-gradient(transparent,#212121 20%)}
.inputbox{max-width:760px;margin:auto;background:#303030;border:1px solid #505050;border-radius:24px;padding:10px;display:flex;align-items:flex-end;gap:8px}
textarea{flex:1;background:transparent;color:white;border:0;outline:0;resize:none;font-size:16px;padding:9px;max-height:120px;font-family:inherit}
.send{background:#ddd5f2;color:#24202c;border:0;border-radius:50%;width:38px;height:38px;font-size:19px}
.send:disabled{opacity:.5}
.typing{color:#aaa;animation:pulse 1s infinite}
.vedu-thinking{display:inline-flex;align-items:center;gap:9px;padding:7px 12px;border:1px solid rgba(177,157,255,.18);border-radius:12px;background:linear-gradient(110deg,rgba(150,130,220,.07),rgba(255,255,255,.025));color:#d7caff;font-size:13px;letter-spacing:.2px}
.vedu-thinking-label{animation:veduThinkGlow 1.7s ease-in-out infinite}
.vedu-thinking-dots{display:inline-flex;gap:3px}
.vedu-thinking-dots i{width:4px;height:4px;border-radius:50%;background:#c6b3ff;opacity:.35;animation:veduThinkDot 1.1s ease-in-out infinite}
.vedu-thinking-dots i:nth-child(2){animation-delay:.18s}.vedu-thinking-dots i:nth-child(3){animation-delay:.36s}
@keyframes veduThinkGlow{0%,100%{opacity:.68;text-shadow:0 0 2px rgba(190,165,255,.2)}50%{opacity:1;text-shadow:0 0 9px rgba(190,165,255,.7)}}
@keyframes veduThinkDot{0%,80%,100%{opacity:.25;transform:translateY(0)}40%{opacity:1;transform:translateY(-3px)}}
@keyframes pulse{50%{opacity:.35}}
.note{text-align:center;color:#888;font-size:11px;margin:9px}

/* VEDU_CHATGPT_STYLE_MENU_V1 */
.message-actions{position:relative;align-items:center;gap:7px;flex-wrap:wrap}
.message-actions .more-options{font-size:19px;min-width:38px;padding:0 8px;border-radius:50%}
.message-more-menu{position:absolute;left:0;top:calc(100% + 7px);z-index:1000;min-width:205px;padding:6px;background:rgba(35,38,48,.98);border:1px solid rgba(180,190,220,.18);border-radius:14px;box-shadow:0 12px 35px #0009;backdrop-filter:blur(16px)}
.message-more-menu button{display:block;width:100%;min-height:40px;padding:9px 12px;text-align:left;border:0;border-radius:9px;background:transparent;color:#e6e9f2;font-size:13px;font-weight:500}
.message-more-menu button:hover{background:rgba(145,155,210,.16);transform:none;box-shadow:none}
.browse-mode-badge{max-width:760px;margin:0 auto 8px;padding:7px 12px;border:1px solid rgba(135,160,235,.28);border-radius:12px;color:#c9d7ff;background:rgba(52,66,105,.22);font-size:12px;align-items:center;gap:6px}
.branch-note{font-size:11px;color:#9aa4bc;padding:8px 3px;border-bottom:1px solid rgba(255,255,255,.07);margin-bottom:8px}
#chat.chat{display:flex;flex-direction:column;align-items:stretch;min-height:100%;justify-content:flex-start}
#chat .msg.user{align-self:flex-end}
#chat .msg.bot{align-self:stretch}
/* VEDU_CHAT_LAYOUT_REFRESH_V1 */
.messages{flex:1 1 auto!important;min-height:0!important;overflow-y:auto!important;overscroll-behavior:contain;scroll-behavior:smooth;padding:24px 20px 190px!important}
#chat.chat{width:100%;max-width:760px;min-height:0;margin:0 auto;display:flex;flex-direction:column;align-items:stretch;gap:4px}
#chat .msg{display:block;flex:0 0 auto;min-height:0;height:auto;line-height:1.65;margin:7px 0;padding:13px 16px;font-size:16px}
#chat .msg.user{align-self:flex-end;width:fit-content;max-width:min(82%,560px);border-radius:20px 20px 5px 20px}
#chat .msg.bot{align-self:stretch;width:100%;max-width:100%;padding:12px 4px;margin-top:8px}
#chat .message-actions{margin:2px 0 18px 0;padding-left:2px;flex-wrap:wrap}
@media(max-width:650px){.messages{padding:18px 16px 190px!important}#chat.chat{max-width:100%}#chat .msg{font-size:16px}#chat .msg.user{max-width:86%}#chat .msg.bot{padding:10px 2px}}

@media(max-width:650px){
.sidebar{position:fixed;z-index:5;top:0;bottom:0;left:-270px;transition:.2s}
.sidebar.open{left:0}
.menu{display:block}
.bottom{left:0}
.welcome{margin-top:18vh}
.welcome h1{font-size:25px}
}
.history-list{display:flex;flex-direction:column;gap:6px;margin-top:12px;max-height:55vh;overflow-y:auto}
.history-item{background:transparent;color:#ddd;border:0;border-radius:9px;padding:11px;text-align:left;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;width:100%}
.history-item:active{background:#383838}
.history-item:hover{background:#303030}
.history-list{
  display:flex;
  flex-direction:column;
  gap:8px;
}
.history-item{
  background:#242329;
  color:#eee;
  border:1px solid #35323e;
  border-radius:10px;
  padding:12px;
 0
 text-align:left;
  font-size:14px;
}
.history-item:hover{
  background:#30283f;
  border-color:#a78bfa;
}
.history-list button{
  background:#292632;
  color:#c4b5fd;
  border:1px solid #40394e;
  border-radius:8px;
  padding:7px 10px;
  margin:2px 0;
  font-size:13px;
}
/* VEDU AI - Chat Interface Polish */

body{
  overflow:hidden;
}

.history-row{
  display:flex;
  align-items:center;
  gap:6px;
  width:100%;
  margin:5px 0;
}

.history-item{
  flex:1;
  min-width:0;
  overflow:hidden;
  text-overflow:ellipsis;
  white-space:nowrap;
}

.history-row button:not(.history-item){
  font-size:12px !important;
  padding:5px 8px !important;
  background:transparent !important;
  border:none !important;
  color:#aaa !important;
  border-radius:7px;
}

.history-row button:not(.history-item):hover{
  background:#292929 !important;
  color:#fff !important;
}

.msg{
  max-width:85%;
  overflow-wrap:anywhere;
  line-height:1.6;
}

@media(max-width:600px){
  .sidebar{
    width:260px;
    max-width:85vw;
  }

  .main{
    min-width:0;
    width:100%;
  }

  .msg{
    max-width:90%;
  }
}

.message-actions{
 display:flex;align-items:center;gap:5px;margin:3px 0 18px 10px;
}
.message-actions button{
 display:flex;align-items:center;justify-content:center;gap:6px;
 min-width:34px;height:34px;padding:0 9px;
 background:transparent;border:1px solid transparent;
 border-radius:9px;color:#a6a6a6;font-size:13px;
 transition:background .15s,color .15s,border-color .15s;
}
.message-actions button:hover{
 background:#303030;color:#eee;border-color:#444;
}
.message-actions button.regen{background:#393044;color:#d8c1ff;border:1px solid #65517e;border-radius:18px;padding:0 13px;min-width:112px;font-weight:600;gap:7px}\n.message-actions button.regen:hover{background:#493b5b;color:#fff;border-color:#8067a0}\n.message-actions button.active{
 background:#34303f;color:#d4c2ff;border-color:#574b6c;
}
.message-actions svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.message-actions .regen{margin-left:5px}


.stop-button{
 background:#39383e!important;
 color:#ffffff!important;
 border:1px solid #55535c!important;
 border-radius:50%!important;
 width:36px!important;
 height:36px!important;
 min-width:36px!important;
 padding:0!important;
 display:none;
 align-items:center;
 justify-content:center;
 font-size:12px!important;
 box-shadow:none!important;
}
.stop-button:hover{background:#48464e!important;border-color:#77737e!important}
.stop-button:active{background:#302f34!important;transform:scale(.94)}
.stop-button:hover{background:#48464e!important;border-color:#77737e!important}
.stop-button:active{background:#302f34!important;transform:scale(.94)}
.stop-button:hover{background:#d5c7ed!important;transform:scale(1.06)}
.stop-button:active{transform:scale(.94)}





#send{
 width:38px!important;
 height:38px!important;
 min-width:38px!important;
 padding:0!important;
 display:flex;
 align-items:center;
 justify-content:center;
 line-height:1!important;
 text-align:center;
 transform:none;
}


/* VEDU Voice Mode */
.voice-launch{
 background:#393044;color:#d8c7f2;border:1px solid #55466d;
 border-radius:50%;width:38px;height:38px;min-width:38px;
 display:flex;align-items:center;justify-content:center;font-size:17px;
}
.voice-screen{
 position:fixed;inset:0;z-index:20;background:#171717;color:#fff;
 display:none;flex-direction:column;padding:22px 18px 18px;
}
.voice-screen.open{display:flex}
.voice-head{display:flex;justify-content:space-between;align-items:center;font-size:18px;font-weight:600}
.voice-center{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:15px}
.voice-orb{
 width:112px;height:112px;border-radius:50%;display:flex;align-items:center;
 justify-content:center;background:#30263e;color:#d8c7f2;font-size:38px;
 box-shadow:0 0 0 12px #211b2b,0 0 35px #594078;
 animation:voicePulse 2s infinite ease-in-out;
}
@keyframes voicePulse{50%{transform:scale(1.06);box-shadow:0 0 0 18px #211b2b,0 0 48px #7655a0}}
.voice-status{font-size:18px;color:#d8c7f2;font-weight:600}
.voice-sub{font-size:13px;color:#aaa}
.voice-controls{display:flex;justify-content:center;gap:24px;margin:12px 0 22px}
.voice-controls button{
 width:48px;height:48px;border-radius:50%;border:0;
 display:flex;align-items:center;justify-content:center;font-size:20px;
 background:#34313a;color:white;
}
.voice-controls .voice-mic{background:#514064;color:white}
.voice-inputbox{
 display:flex;align-items:flex-end;gap:8px;background:#29272e;
 border:1px solid #51445e;border-radius:22px;padding:9px;max-width:760px;width:100%;margin:0 auto;
}
.voice-inputbox textarea{
 flex:1;min-width:0;color:white;background:transparent;border:0;outline:0;
 resize:none;font-size:15px;padding:8px;max-height:100px;
}
.voice-inputbox button{
 width:38px;height:38px;min-width:38px;border:0;border-radius:50%;
 background:#ddd5f2;color:#24202c;font-size:19px;
}


/* Gemini Style Mic & Wave UI */
.voice-launch, .voice-mic {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: all 0.25s ease;
}
.voice-launch.listening, .voice-mic.active {
  background: linear-gradient(135deg, #4285f4, #9b72cb, #d96570) !important;
  color: #fff !important;
  box-shadow: 0 0 20px rgba(155, 114, 203, 0.85);
  animation: gemPulse 1.4s infinite ease-in-out;
}
@keyframes gemPulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.1); }
}
.gemini-waves {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 50px;
}
.gemini-waves span {
  width: 6px;
  height: 14px;
  border-radius: 10px;
  background: linear-gradient(180deg, #4285f4, #9b72cb, #d96570);
  animation: gemWave 0.9s infinite ease-in-out;
}
.gemini-waves span:nth-child(2) { animation-delay: 0.15s; }
.gemini-waves span:nth-child(3) { animation-delay: 0.3s; }
.gemini-waves span:nth-child(4) { animation-delay: 0.45s; }
.gemini-waves span:nth-child(5) { animation-delay: 0.6s; }
@keyframes gemWave {
  0%, 100% { height: 12px; opacity: 0.6; }
  50% { height: 44px; opacity: 1; }
}

.plus-wrap{position:relative;display:flex;align-items:center}.plus-btn{width:36px;height:36px;border-radius:50%;border:none;background:#2a2b2e;color:#e3e3e3;font-size:22px;font-weight:bold;cursor:pointer}.attach-menu{display:none;position:absolute;bottom:48px;left:0;background:#1e1f20;border:1px solid #3c4043;border-radius:16px;padding:6px;min-width:170px;z-index:999}.attach-menu.open{display:block}.attach-item{display:flex;align-items:center;gap:10px;width:100%;padding:10px 12px;border:none;background:transparent;color:#e3e3e3;font-size:14px;border-radius:10px;cursor:pointer}.attach-item:hover{background:#2d2f31}.img-preview-bar{display:none;align-items:center;gap:10px;padding:8px 12px;background:#1e1f20;border-radius:14px;margin:0 auto 8px;max-width:760px;border:1px solid #333537}.img-preview-bar.show{display:flex}.img-preview-bar img{width:52px;height:52px;object-fit:cover;border-radius:8px}.img-remove-btn{background:#333537;color:#fff;border:none;border-radius:50%;width:24px;height:24px;cursor:pointer;margin-left:auto}.chat-img-thumb{max-width:220px;border-radius:12px;display:block;margin-bottom:6px}.plus-btn,.voice-launch,.send,.stop-button{width:40px!important;height:40px!important;border-radius:50%!important;border:none!important;background:#282a2c!important;color:#e3e3e3!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;cursor:pointer;transition:.2s}.plus-btn:hover,.voice-launch:hover,.send:hover{background:#37393b!important}.send{background:#e3e3e3!important;color:#131314!important}.send{background:linear-gradient(135deg,#4285f4,#9b72cb,#00c4cc)!important;color:#fff!important;box-shadow:0 2px 10px rgba(66,133,244,0.45)!important;transition:transform .15s ease,box-shadow .2s ease,opacity .2s ease!important}.send:hover{box-shadow:0 4px 16px rgba(155,114,203,0.65)!important;transform:scale(1.05)}.send:active{transform:scale(0.93)}.send:disabled{opacity:0.45!important;box-shadow:none!important}body{background:radial-gradient(circle at 50% 0%,rgba(66,133,244,0.12),rgba(155,114,203,0.06) 40%,#131314 80%)!important}.welcome h1,.header span,.topbar span{background:linear-gradient(90deg,#4285f4,#9b72cb,#d96570,#00c4cc);-webkit-background-clip:text;-webkit-text-fill-color:transparent;font-weight:700!important}.inputbox{border:1.5px solid rgba(155,114,203,0.45)!important;box-shadow:0 4px 24px rgba(66,133,244,0.18)!important;transition:border-color .25s,box-shadow .25s}.inputbox:focus-within{border-color:#9b72cb!important;box-shadow:0 0 22px rgba(66,133,244,0.38),0 0 10px rgba(217,101,112,0.25)!important}.msg.user{background:linear-gradient(135deg,#283149,#322947)!important;border:1px solid rgba(155,114,203,0.35)!important}.newchat{background:linear-gradient(#1e1f20,#1e1f20) padding-box,linear-gradient(135deg,#4285f4,#9b72cb,#d96570) border-box!important;border:1.5px solid transparent!important}body,.chat,.messages,.msg,.msg *{color:#1f1f1f!important}.msg.user,.msg.user *{color:#ffffff!important}.header span,.topbar span,.welcome h1{background:linear-gradient(90deg,#1a73e8,#7b1fa2,#c2185b)!important;-webkit-background-clip:text!important;-webkit-text-fill-color:transparent!important}html,body{background:#16171d!important;background-image:radial-gradient(circle at 50% 0%,rgba(66,133,244,0.08),rgba(155,114,203,0.05) 45%,#16171d 85%)!important;color:#eceef2!important}.header,.topbar{background:rgba(22,23,29,0.88)!important;backdrop-filter:blur(12px)!important;border-bottom:1px solid rgba(255,255,255,0.07)!important}.header span,.topbar span,.welcome h1{background:linear-gradient(90deg,#8ab4f8,#c58af9,#f28b82)!important;-webkit-background-clip:text!important;-webkit-text-fill-color:transparent!important}.chat,.messages,.msg,.msg *{color:#e8eaed!important}.msg.user{background:linear-gradient(135deg,#252b3b,#2d263b)!important;border:1px solid rgba(197,138,249,0.25)!important}.sidebar{background:rgba(26,28,35,0.96)!important;backdrop-filter:blur(16px)!important;border-right:1px solid rgba(255,255,255,0.08)!important;box-shadow:6px 0 28px rgba(0,0,0,0.45)!important}.history-item{color:#c4c7c5!important;border-radius:10px!important;transition:.2s}.history-item:hover,.history-item:active{background:rgba(138,180,248,0.12)!important;color:#fff!important}.attach-menu{background:rgba(30,32,40,0.96)!important;backdrop-filter:blur(16px)!important;border:1px solid rgba(197,138,249,0.28)!important;border-radius:16px!important;padding:6px!important;box-shadow:0 10px 30px rgba(0,0,0,0.55)!important}.attach-item{color:#eceef2!important;border-radius:10px!important;padding:10px 14px!important;transition:.15s}.attach-item:hover,.attach-item:active{background:rgba(138,180,248,0.14)!important}.img-preview-bar{background:rgba(30,32,40,0.9)!important;border:1px solid rgba(138,180,248,0.25)!important;border-radius:14px!important;color:#eceef2!important}
/* VEDU_ELEGANT_ACTIONS_V1 */
.message-actions{
  display:flex;
  align-items:center;
  flex-wrap:wrap;
  gap:9px;
  margin-top:14px;
}
.message-actions button{
  display:inline-flex;
  align-items:center;
  justify-content:center;
  gap:7px;
  min-width:40px;
  min-height:38px;
  padding:0 12px;
  border-radius:13px;
  border:1px solid rgba(150,165,200,.18);
  background:linear-gradient(145deg,#292d3b,#202431);
  color:#c8cee0;
  font-size:13px;
  font-weight:600;
  transition:all .22s ease;
  cursor:pointer;
}
.message-actions button svg{
  width:17px;
  height:17px;
  fill:none;
  stroke:currentColor;
  stroke-width:1.9;
  stroke-linecap:round;
  stroke-linejoin:round;
}
.message-actions button:hover{
  background:linear-gradient(120deg,#343b58,#39304f);
  border-color:#7774c9;
  color:#fff;
  transform:translateY(-2px);
  box-shadow:0 4px 14px rgba(110,105,220,.16);
}
.message-actions button:active{
  transform:scale(.94);
}
.message-actions button.active{
  color:#d9d5ff;
  background:linear-gradient(120deg,rgba(91,112,220,.28),rgba(164,91,202,.25));
  border-color:#8c82e8;
  box-shadow:0 0 12px rgba(130,112,230,.13);
}
.message-actions button.regen{
  min-width:112px;
  border-radius:18px;
  background:linear-gradient(110deg,#343c65,#493653);
  border-color:rgba(158,145,235,.35);
  color:#e0ddff;
}
.message-actions button.regen:hover{
  background:linear-gradient(110deg,#4658a0,#704c85);
  border-color:#aaa0ff;
  color:#fff;
}


/* VEDU_SEND_FOCUS_FIX */
#send{
  -webkit-tap-highlight-color:transparent !important;
  outline:none !important;
}
#send:focus,
#send:focus-visible,
#send:active{
  outline:none !important;
  box-shadow:none !important;
}


/* VEDU_ARROW_FINAL_FIX */
button.send,
#send{
  -webkit-tap-highlight-color:rgba(0,0,0,0)!important;
  -webkit-appearance:none!important;
  appearance:none!important;
  outline:0!important;
  border-radius:50%!important;
  overflow:hidden!important;
  touch-action:manipulation;
}
button.send:focus,
button.send:focus-visible,
button.send:active,
#send:focus,
#send:focus-visible,
#send:active{
  outline:0!important;
  box-shadow:none!important;
}
button.send svg,
button.send svg path,
#send svg,
#send svg path{
  -webkit-tap-highlight-color:transparent!important;
}


  /* Classic Google Gemini Sleek Typing Pill */
  .input-wrap, .input-area, .composer, .bottom-bar, form:has(#input), div:has(> #input) {
    background: transparent !important;
    border: none !important;
    box-shadow: none !important;
  }
  div:has(> #input) {
    background: #1e1f20 !important;
    border: 1px solid #333537 !important;
    border-radius: 28px !important;
    padding: 6px 8px !important;
    display: flex !important;
    align-items: center !important;
    gap: 6px !important;
    max-width: 760px !important;
    margin: 0 auto !important;
    box-shadow: 0 2px 12px rgba(0,0,0,0.35) !important;
    transition: border-color 0.2s, background 0.2s !important;
  }
  div:has(> #input):focus-within {
    background: #242628 !important;
    border-color: #5f6368 !important;
  }
  #input {
    flex: 1 1 auto !important;
    min-width: 0 !important;
    background: transparent !important;
    border: none !important;
    outline: none !important;
    box-shadow: none !important;
    color: #e3e3e3 !important;
    font-size: 16px !important;
    line-height: 24px !important;
    padding: 8px 4px !important;
    height: 40px !important;
    max-height: 140px !important;
    resize: none !important;
    overflow-y: auto !important;
  }
  #input::placeholder {
    color: #9aa0a6 !important;
    white-space: nowrap !important;
    overflow: hidden !important;
    text-overflow: ellipsis !important;
  }
  div:has(> #input) button {
    width: 40px !important;
    height: 40px !important;
    min-width: 40px !important;
    border-radius: 50% !important;
    border: none !important;
    display: inline-flex !important;
    align-items: center !important;
    justify-content: center !important;
    flex-shrink: 0 !important;
    transition: background 0.15s, transform 0.1s !important;
  }
  div:has(> #input) button:not(#send):not(#stop) {
    background: transparent !important;
    color: #c4c7c5 !important;
  }
  div:has(> #input) button:not(#send):not(#stop):hover {
    background: rgba(255,255,255,0.08) !important;
  }
  #send {
    background: #a8c7fa !important;
    color: #062e6f !important;
    box-shadow: none !important;
  }
  #send:hover {
    background: #d3e3fd !important;
  }
  #stop {
    background: #333537 !important;
    color: #e3e3e3 !important;
  }
  #stop[style*="display:none"], #stop[style*="display: none"] {
    display: none !important;
  }
  .note {
    color: #8e918f !important;
    font-size: 11px !important;
    margin-top: 6px !important;
  }

</style>
<style>
#vedu-mem-btn{position:fixed;top:14px;right:64px;z-index:99999;background:#1e1f20;color:#e3e3e3;border:1px solid #444746;border-radius:20px;padding:6px 12px;font-size:12px;font-weight:500;cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,0.4)}
#vedu-gems-bar{display:flex;gap:6px;overflow-x:auto;padding:4px 12px 6px;max-width:760px;margin:0 auto;scrollbar-width:none}
#vedu-gems-bar::-webkit-scrollbar{display:none}
.vedu-gem-pill{background:#1e1f20;color:#c4c7c5;border:1px solid #333537;border-radius:16px;padding:5px 12px;font-size:12.5px;white-space:nowrap;cursor:pointer}
.vedu-gem-pill.active{background:#004a77;color:#c2e7ff;border-color:#7fcfff}
#vedu-mem-modal{display:none;position:fixed;inset:0;background:rgba(0,0,0,0.78);z-index:100000;align-items:center;justify-content:center;padding:16px}
#vedu-mem-box{background:#1e1f20;border:1px solid #333537;border-radius:20px;width:100%;max-width:420px;padding:18px;color:#e3e3e3;font-family:sans-serif}
.vedu-mem-item{display:flex;justify-content:space-between;align-items:center;background:#131314;padding:8px 12px;border-radius:10px;margin-top:8px;font-size:13px;gap:8px}
</style>


<style id="vedu-attachment-menu-v2">
  .plus-wrap{position:relative;flex:0 0 auto}
  .attach-menu{
    display:none!important;position:absolute!important;left:0!important;bottom:54px!important;
    width:min(310px,calc(100vw - 64px))!important;min-width:0!important;
    padding:10px!important;gap:8px!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;
    background:rgba(25,27,38,.97)!important;border:1px solid rgba(164,145,220,.38)!important;
    border-radius:20px!important;backdrop-filter:blur(20px)!important;
    box-shadow:0 14px 38px rgba(0,0,0,.58),0 0 22px rgba(125,99,190,.14)!important;
    z-index:10050!important;transform-origin:bottom left;
  }
  .attach-menu.open{display:grid!important;animation:veduAttachPop .18s ease-out both}
  .attach-menu .attach-item{
    position:relative!important;isolation:isolate;overflow:hidden;
    width:100%!important;min-width:0!important;min-height:88px!important;
    padding:12px 5px 10px!important;margin:0!important;
    display:flex!important;flex-direction:column!important;align-items:center!important;
    justify-content:center!important;gap:8px!important;
    border:1px solid rgba(190,190,220,.12)!important;border-radius:15px!important;
    background:linear-gradient(155deg,rgba(55,58,78,.8),rgba(31,32,46,.95))!important;
    color:#eef0fa!important;font-size:12px!important;font-weight:600!important;
    line-height:1.2!important;text-align:center!important;white-space:normal!important;
    word-break:normal!important;overflow-wrap:normal!important;
    cursor:pointer;transition:transform .2s ease,border-color .2s ease,box-shadow .2s ease!important;
  }
  .attach-menu .attach-item:active{transform:scale(.96)}
  .attach-menu .attach-icon{display:block;font-size:25px!important;line-height:1!important;filter:drop-shadow(0 0 7px rgba(164,145,255,.35))}
  .attach-menu .attach-label{display:block;max-width:100%;white-space:nowrap!important;font-size:12px!important}
  .attach-menu .attach-item-file{
    border:1px solid transparent!important;
    background:linear-gradient(155deg,rgba(57,54,82,.98),rgba(31,32,48,.98)) padding-box,
      linear-gradient(130deg,#4285f4,#9b72cb,#d96570,#4285f4) border-box!important;
    box-shadow:0 0 10px rgba(155,114,203,.32),inset 0 0 14px rgba(155,114,203,.08)!important;
    animation:veduPdfGlow 2.4s ease-in-out infinite;
  }
  .attach-menu .attach-item-file .attach-icon{filter:drop-shadow(0 0 8px rgba(170,139,255,.9))}
  .attach-menu .attach-glow-label{
    position:absolute;top:6px;right:6px;padding:2px 5px;border-radius:6px;
    color:#fff;background:linear-gradient(110deg,#4285f4,#9b72cb,#d96570);
    font-size:8px;font-weight:800;letter-spacing:.35px;line-height:1.2;
    box-shadow:0 0 9px rgba(155,114,203,.55)
  }
  @keyframes veduPdfGlow{
    0%,100%{box-shadow:0 0 8px rgba(66,133,244,.25),0 0 15px rgba(155,114,203,.2),inset 0 0 12px rgba(155,114,203,.06)}
    50%{box-shadow:0 0 13px rgba(66,133,244,.42),0 0 25px rgba(155,114,203,.42),inset 0 0 18px rgba(217,101,112,.12)}
  }
  @keyframes veduAttachPop{from{opacity:0;transform:translateY(7px) scale(.97)}to{opacity:1;transform:translateY(0) scale(1)}}
  @media(prefers-reduced-motion:reduce){.attach-menu .attach-item-file,.attach-menu.open{animation:none!important}}
</style>

<style id="vedu-chat-final-polish">
/* Final mobile-first conversation layout */
#messages.messages{
 display:flex!important;
 flex-direction:column!important;
 align-items:center!important;
 justify-content:flex-start!important;
 min-height:0!important;
 overflow-y:auto!important;
 overscroll-behavior:contain;
 padding:22px 18px 170px!important;
}
#welcome.welcome{width:100%;max-width:760px;margin:15vh auto 24px!important}
#chat.chat{
 display:flex!important;
 flex:1 0 auto!important;
 flex-direction:column!important;
 align-items:stretch!important;
 justify-content:flex-start!important;
 width:100%!important;
 max-width:760px!important;
 min-height:0!important;
 height:auto!important;
 margin:0 auto!important;
 gap:0!important;
}
#chat .msg{
 box-sizing:border-box!important;
 flex:0 0 auto!important;
 width:auto!important;
 min-height:0!important;
 height:auto!important;
 margin:9px 0!important;
 padding:12px 16px!important;
 font-size:16px!important;
 line-height:1.65!important;
 white-space:pre-wrap!important;
 overflow-wrap:anywhere!important;
}
#chat .msg.user{
 align-self:flex-end!important;
 width:fit-content!important;
 max-width:min(82%,560px)!important;
 margin-left:auto!important;
 background:rgba(110,104,145,.22)!important;
 border:1px solid rgba(174,163,218,.20)!important;
 border-radius:20px 20px 5px 20px!important;
}
#chat .msg.bot{
 align-self:stretch!important;
 width:100%!important;
 max-width:100%!important;
 margin:12px 0 3px!important;
 padding:8px 3px!important;
 background:transparent!important;
 border:0!important;
 border-radius:0!important;
}
#chat .message-actions{
 position:relative!important;
 display:flex!important;
 align-items:center!important;
 flex-wrap:wrap!important;
 gap:4px!important;
 margin:4px 0 22px 0!important;
 padding:0!important;
}
#chat .message-actions button{
 width:34px!important;
 min-width:34px!important;
 height:34px!important;
 min-height:34px!important;
 padding:0!important;
 border:1px solid transparent!important;
 border-radius:10px!important;
 background:transparent!important;
 color:#aeb2c0!important;
 display:inline-flex!important;
 align-items:center!important;
 justify-content:center!important;
}
#chat .message-actions button svg{width:17px!important;height:17px!important}
#chat .message-actions button.regen{
 width:auto!important;
 min-width:0!important;
 padding:0 10px!important;
 border:1px solid rgba(170,145,205,.25)!important;
 border-radius:18px!important;
 background:rgba(107,82,135,.22)!important;
 color:#d8c8f2!important;
 font-size:12px!important;
 gap:5px!important;
}
#chat .message-actions .more-options{
 width:30px!important;
 min-width:30px!important;
 height:30px!important;
 border:1px solid rgba(180,185,205,.12)!important;
 border-radius:50%!important;
 color:#b9bdca!important;
}
#chat .message-actions .more-options svg{width:15px!important;height:15px!important}
#chat .message-more-menu{
 position:absolute!important;
 left:auto!important;
 right:0!important;
 top:calc(100% + 6px)!important;
 z-index:10000!important;
 width:min(224px,calc(100vw - 40px))!important;
 min-width:0!important;
 padding:5px!important;
 border:1px solid rgba(180,190,220,.16)!important;
 border-radius:13px!important;
 background:rgba(32,34,43,.98)!important;
 box-shadow:0 10px 28px #0008!important;
}
#chat .message-more-menu button{
 width:100%!important;
 height:auto!important;
 min-height:38px!important;
 padding:8px 10px!important;
 justify-content:flex-start!important;
 border:0!important;
 border-radius:8px!important;
 background:transparent!important;
 color:#e3e5ed!important;
 font-size:12px!important;
 text-align:left!important;
}
#chat .branch-note{font-size:11px!important;color:#8e93a5!important;padding:5px 2px!important;margin:0 0 10px!important}
@media(max-width:650px){
 #messages.messages{padding:16px 15px 172px!important}
 #welcome.welcome{margin:13vh auto 20px!important}
 #chat.chat{width:100%!important;max-width:100%!important}
 #chat .msg{font-size:15.5px!important}
 #chat .msg.user{max-width:86%!important}
 #chat .message-actions{gap:2px!important;margin-bottom:18px!important}
 #chat .message-actions button{width:31px!important;min-width:31px!important;height:31px!important}
 #chat .message-actions button.regen{padding:0 8px!important;font-size:11px!important}
 #chat .message-actions .more-options{width:28px!important;min-width:28px!important;height:28px!important}
 #chat .message-more-menu{right:0!important;max-width:calc(100vw - 34px)!important}
}
</style>
<style id="vedu-chat-vertical-balance">
/* Center short conversations; let long conversations grow from the top */
#messages.messages{
 display:flex!important;
 flex-direction:column!important;
 justify-content:flex-start!important;
 align-items:stretch!important;
 overflow-y:auto!important;
 min-height:0!important;
}
#messages #chat.chat{
 flex:0 0 auto!important;
 width:100%!important;
 max-width:760px!important;
 min-height:0!important;
 height:auto!important;
 margin-top:auto!important;
 margin-bottom:auto!important;
 align-self:center!important;
 justify-content:flex-start!important;
}
#messages #chat .msg{flex-shrink:0!important}
#messages #chat .message-actions{flex-shrink:0!important}
@media(max-width:650px){
 #messages.messages{padding:16px 15px 172px!important}
 #messages #chat.chat{max-width:100%!important}
}

/* VEDU_MENU_BUTTON_LAYOUT_FIX */
#chat .message-actions .message-more-menu{
 position:absolute!important;
 right:0!important;left:auto!important;
 top:calc(100% + 8px)!important;
 width:210px!important;max-width:calc(100vw - 32px)!important;
 min-width:0!important;
 display:flex!important;flex-direction:column!important;
 align-items:stretch!important;gap:2px!important;
 padding:6px!important;box-sizing:border-box!important;
 z-index:99999!important;
}
#chat .message-actions .message-more-menu button{
 display:block!important;flex:0 0 auto!important;
 width:100%!important;min-width:0!important;max-width:100%!important;
 height:auto!important;min-height:42px!important;
 padding:10px 12px!important;margin:0!important;
 box-sizing:border-box!important;
 white-space:normal!important;overflow-wrap:break-word!important;
 word-break:normal!important;line-height:1.35!important;
 text-align:left!important;justify-content:flex-start!important;
 align-items:center!important;
 border:0!important;border-radius:8px!important;
 background:transparent!important;color:#e7e8ef!important;
 font-size:13px!important;font-weight:500!important;
}
#chat .message-actions .message-more-menu button:hover,
#chat .message-actions .message-more-menu button:active{
 background:rgba(145,155,210,.16)!important;
 transform:none!important;box-shadow:none!important;
}
@media(max-width:650px){
 #chat .message-actions .message-more-menu{
  width:196px!important;max-width:calc(100vw - 28px)!important;
  right:0!important;left:auto!important;
 }
 #chat .message-actions .message-more-menu button{
  min-height:40px!important;padding:9px 11px!important;font-size:12.5px!important;
 }
}
</style>
<style id="vedu-chat-top-anchor-fix">
/* VEDU_CHAT_TOP_ANCHOR_FIX: messages begin at the top, never vertically centered */
#messages.messages{
 display:flex!important;
 flex-direction:column!important;
 justify-content:flex-start!important;
 align-items:stretch!important;
 padding-top:16px!important;
 padding-bottom:150px!important;
}
#messages #chat.chat{
 flex:0 0 auto!important;
 height:auto!important;
 min-height:0!important;
 margin:0 auto!important;
 align-self:center!important;
 justify-content:flex-start!important;
}
#messages #welcome.welcome{
 flex:0 0 auto!important;
 margin:12px auto 18px!important;
}
#messages #chat .msg,
#messages #chat .message-actions{
 flex:0 0 auto!important;
}
@media(max-width:650px){
 #messages.messages{padding:14px 15px 150px!important}
 #messages #chat.chat{margin:0 auto!important}
 #messages #welcome.welcome{margin:10px auto 16px!important}
}
</style>
<style id="vedu-android-statusbar-safe-area">
/* Keep app header below Android status icons/notch */
@supports (padding-top: env(safe-area-inset-top)) {
 .top{
  box-sizing:border-box!important;
  height:calc(58px + env(safe-area-inset-top))!important;
  min-height:calc(58px + env(safe-area-inset-top))!important;
  padding-top:env(safe-area-inset-top)!important;
 }
}
@media(max-width:650px){
 .top{padding-left:16px!important;padding-right:16px!important}
 .topname{position:relative;z-index:1}
}
</style>
<style id="vedu-classic-plus-menu">
.plus-btn{width:42px!important;height:42px!important;background:transparent!important;border:0!important;color:#c9cbd6!important;border-radius:50%!important}
.plus-btn svg{width:24px!important;height:24px!important;stroke:currentColor!important;stroke-width:1.8!important;fill:none!important}
.attach-menu{display:none!important;position:absolute!important;left:0!important;bottom:54px!important;width:min(300px,calc(100vw - 44px))!important;min-width:0!important;padding:10px!important;gap:4px!important;grid-template-columns:1fr!important;background:rgba(34,35,43,.98)!important;border:1px solid rgba(190,190,205,.12)!important;border-radius:24px!important;backdrop-filter:blur(22px)!important;box-shadow:0 16px 44px rgba(0,0,0,.48)!important;z-index:10050!important}
.attach-menu.open{display:grid!important;animation:veduAttachPop .16s ease-out both}
.attach-menu .attach-item{display:flex!important;flex-direction:row!important;align-items:center!important;justify-content:flex-start!important;gap:14px!important;width:100%!important;min-width:0!important;min-height:58px!important;padding:8px 10px!important;border:0!important;border-radius:16px!important;background:transparent!important;color:#f0f0f3!important;font-size:15px!important;font-weight:500!important;line-height:1.2!important;text-align:left!important;white-space:nowrap!important}
.attach-menu .attach-item:active,.attach-menu .attach-item:hover{background:rgba(255,255,255,.08)!important}
.attach-menu .attach-icon{display:flex!important;align-items:center!important;justify-content:center!important;width:42px!important;height:42px!important;flex:0 0 42px!important;border-radius:50%!important;background:#3a3b42!important;color:#f4f4f6!important;filter:none!important}
.attach-menu .attach-icon svg{width:22px!important;height:22px!important;fill:none!important;stroke:currentColor!important;stroke-width:1.8!important;stroke-linecap:round!important;stroke-linejoin:round!important}
.attach-menu .attach-label{display:block!important;max-width:none!important;font-size:15px!important;white-space:nowrap!important}
.attach-menu .attach-item-file{background:transparent!important;box-shadow:none!important;animation:none!important;border:0!important}
.attach-menu .attach-item-file .attach-icon{background:#3a3b42!important;filter:none!important}
.attach-menu .attach-glow-label{position:static!important;margin-left:auto!important;padding:3px 7px!important;border-radius:7px!important;font-size:9px!important;background:linear-gradient(110deg,#4285f4,#9b72cb)!important}
.vedu-plugins-modal{display:none;position:fixed;inset:0;z-index:100060;background:rgba(0,0,0,.58);align-items:center;justify-content:center;padding:20px}
.vedu-plugins-modal.open{display:flex}
.vedu-plugins-card{width:min(360px,100%);padding:18px;border-radius:20px;background:#252630;border:1px solid rgba(190,190,205,.18);color:#f2f2f5;box-shadow:0 18px 50px #0008}
.vedu-plugins-head{display:flex;align-items:center;justify-content:space-between;font-size:17px}
.vedu-plugins-head button{border:0;background:transparent;color:#ddd;font-size:26px}
.vedu-plugins-card p{margin:18px 0 6px;font-size:14px}.vedu-plugins-card span{color:#aeb0bb;font-size:12px}
</style>
<style id="vedu-final-mobile-polish">
@media(max-width:650px){
  #gemini-profile-wrap{
    position:static!important;top:auto!important;right:auto!important;z-index:10020!important;
    margin-left:auto!important;flex:0 0 auto!important;
  }
  .top{padding-top:env(safe-area-inset-top, 0px)!important;padding-right:12px!important;min-height:calc(58px + env(safe-area-inset-top, 0px))!important}
  /* Account avatar is available only from the sidebar footer. */
  #gemini-avatar-btn{display:none!important}
  #gemini-profile-wrap{display:block!important;position:absolute!important;top:auto!important;right:2px!important;bottom:60px!important;left:auto!important;width:260px!important;max-width:calc(100vw - 36px)!important;z-index:100800!important}
  #gemini-profile-menu{top:auto!important;bottom:46px!important;right:0!important}
  .vedu-side-bottom{position:relative!important}
  #attachMenu{
    display:none!important;
    position:absolute!important;
    left:0!important;
    right:auto!important;
    bottom:calc(100% + 10px)!important;
    width:270px!important;
    max-width:calc(100vw - 36px)!important;
    min-width:0!important;
    max-height: min(330px, calc(100dvh - 230px))!important;
    overflow-y:auto!important;
    padding:8px!important;
    grid-template-columns:minmax(0,1fr)!important;
    gap:3px!important;
    border-radius:20px!important;
    background:rgba(35,36,44,.98)!important;
    border:1px solid rgba(190,190,205,.18)!important;
    box-shadow:0 14px 38px rgba(0,0,0,.5)!important;
  }
  #attachMenu.open{display:grid!important}
  #attachMenu .attach-item{
    display:flex!important;
    flex-direction:row!important;
    align-items:center!important;
    justify-content:flex-start!important;
    width:100%!important;
    min-width:0!important;
    min-height:56px!important;
    height:auto!important;
    padding:7px 10px!important;
    gap:13px!important;
    border:0!important;
    border-radius:14px!important;
    background:transparent!important;
    color:#f1f1f4!important;
    font-size:15px!important;
    line-height:1.25!important;
    white-space:nowrap!important;
    overflow:visible!important;
  }
  #attachMenu .attach-icon{
    display:flex!important;
    align-items:center!important;
    justify-content:center!important;
    width:40px!important;
    height:40px!important;
    min-width:40px!important;
    flex:0 0 40px!important;
    border-radius:50%!important;
    background:#3b3d46!important;
    color:#f4f4f7!important;
    filter:none!important;
  }
  #attachMenu .attach-icon svg{
    display:block!important;
    width:21px!important;
    height:21px!important;
    max-width:21px!important;
    max-height:21px!important;
    fill:none!important;
    stroke:currentColor!important;
    stroke-width:1.8!important;
  }
  #attachMenu .attach-label{
    display:block!important;
    flex:1 1 auto!important;
    min-width:0!important;
    max-width:none!important;
    text-align:left!important;
    white-space:nowrap!important;
    overflow:visible!important;
    font-size:15px!important;
  }
  #attachMenu .attach-glow-label{margin-left:auto!important;position:static!important}
}

/* VEDU classic sidebar refresh */
.sidebar{width:280px!important;max-width:86vw;background:#202020!important;padding:22px 18px 18px!important;border-right:1px solid #343434;gap:0}
.vedu-side-head{display:flex;align-items:center;justify-content:space-between;margin:0 2px 20px}
.vedu-side-head .logo{font-size:25px;padding:8px 4px;color:#f1f1f1;letter-spacing:-.5px}
.vedu-side-close{width:36px;height:36px;border:1px solid #414141;border-radius:50%;background:transparent;color:#ddd;font-size:23px}
.sidebar .new{display:flex;align-items:center;gap:12px;background:#292929;border:1px solid #414141;border-radius:13px;padding:12px 14px;font-size:15px;color:#eee}
.vedu-side-section{display:flex;flex-direction:column;gap:4px;margin-top:20px}
.vedu-side-link{width:100%;display:flex;align-items:center;gap:15px;min-height:48px;padding:8px 12px;border:0;border-radius:10px;background:transparent;color:#e5e5e5;text-align:left;font-size:15px;font-weight:500}
.vedu-side-link:active,.vedu-side-link:hover{background:#303030}
.vedu-side-ico{width:25px;height:25px;flex:0 0 25px;display:grid;place-items:center;color:#e6e6e6}
.vedu-side-ico svg{width:23px;height:23px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.vedu-side-divider{height:1px;background:#414141;margin:20px 4px 16px}
.sidebar .history{margin:0 4px 9px;color:#aaa;font-size:12px;font-weight:600;letter-spacing:.3px}
.sidebar .history-list{max-height:none;flex:1;min-height:60px;overflow-y:auto}
.vedu-side-bottom{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:auto;padding:14px 2px 0;border-top:1px solid #393939}
.vedu-side-chat{display:flex;align-items:center;gap:10px;background:#3b82f6;color:#fff;border:0;border-radius:28px;padding:11px 22px;font-size:15px;font-weight:600}
.vedu-side-chat .vedu-side-ico{color:#fff}
.vedu-side-account{width:44px;height:44px;border-radius:50%;border:1px solid #555;background:#555f61;color:#fff;font-size:16px;font-weight:600};cursor:pointer;display:grid;place-items:center;position:relative;z-index:100801
@media(max-width:650px){.sidebar{left:-290px!important;transition:left .22s ease!important}.sidebar.open{left:0!important}.main{width:100%}}
#vedu-side-modal{display:none;position:fixed;inset:0;z-index:100700;background:#0009;align-items:center;justify-content:center;padding:18px}
#vedu-side-modal.open{display:flex}
#vedu-side-modal .side-modal-card{width:100%;max-width:420px;max-height:75dvh;overflow:auto;background:#242424;border:1px solid #444;border-radius:18px;padding:18px;color:#eee;box-shadow:0 16px 45px #0009}
#vedu-side-modal h3{margin:0 0 14px;font-size:17px}
#vedu-side-modal button,#vedu-side-modal select{background:#303030;color:#eee;border:1px solid #505050;border-radius:10px;padding:10px 12px}
#vedu-side-modal .side-modal-row{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 2px;border-bottom:1px solid #ffffff12;font-size:13px}
body.vedu-light{background:#f5f5f5;color:#202020}body.vedu-light .main,body.vedu-light .messages{background:#f5f5f5;color:#202020}body.vedu-light .sidebar{background:#fff!important;color:#222}body.vedu-light .vedu-side-link{color:#222}body.vedu-light .vedu-side-ico{color:#333}body.vedu-light .top{background:#fff;color:#222;border-color:#ddd}body.vedu-light .inputbox{background:#fff;border-color:#ddd}body.vedu-light textarea{color:#222}

/* VEDU mobile drawer: keep the closed sidebar completely off-canvas */
.sidebar-backdrop{display:none}
@media(max-width:650px){
  .sidebar{
    position:fixed!important;top:0!important;bottom:0!important;left:0!important;
    width:min(300px,86vw)!important;max-width:86vw!important;
    height:100dvh!important;max-height:100dvh!important;
    padding-top:calc(18px + env(safe-area-inset-top,0px))!important;
    padding-bottom:calc(16px + env(safe-area-inset-bottom,0px))!important;
    transform:translateX(-105%)!important;visibility:hidden!important;
    transition:transform .24s ease,visibility .24s ease!important;
    z-index:100901!important;overflow-x:hidden!important;overflow-y:auto!important;
    box-shadow:none!important;
  }
  .sidebar.open{
    left:0!important;transform:translateX(0)!important;visibility:visible!important;
    box-shadow:12px 0 36px rgba(0,0,0,.35)!important;
  }
  .sidebar-backdrop{
    display:block;position:fixed;inset:0;background:rgba(0,0,0,.48);
    opacity:0;visibility:hidden;pointer-events:none;z-index:100900;
    transition:opacity .24s ease,visibility .24s ease;
  }
  body.sidebar-open .sidebar-backdrop{
    opacity:1;visibility:visible;pointer-events:auto;
  }
  body.sidebar-open{overflow:hidden!important}
  .sidebar .history-list{flex:1 1 auto;min-height:80px}
  .vedu-side-bottom{flex:0 0 auto}
  .main{width:100%!important;min-width:0!important}
}
</style>
</head>
<body>
<div class="app">
<aside class="sidebar" id="sidebar">
  <div class="vedu-side-head"><div class="logo">VEDU AI</div><button class="vedu-side-close" type="button" onclick="toggleMenu()" aria-label="Close sidebar">×</button></div>
  <button class="new" onclick="newChat()"><span class="vedu-side-ico"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></span>New chat</button>
  <div class="vedu-side-section">
    <button class="vedu-side-link" onclick="veduSidebarAction('images')"><span class="vedu-side-ico"><svg viewBox="0 0 24 24"><rect x="3" y="3" width="14" height="14" rx="2"/><path d="m5 15 4-4 3 3 2-2 3 3"/><path d="M9 7h.01"/><path d="M8 19h12a1 1 0 0 0 1-1V8"/></svg></span>Images</button>
    <button class="vedu-side-link" onclick="veduSidebarAction('library')"><span class="vedu-side-ico"><svg viewBox="0 0 24 24"><path d="M4 5a2 2 0 0 1 2-2h3v18H6a2 2 0 0 1-2-2zM11 3h4v18h-4zM17 3h1a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-1z"/></svg></span>Library</button>
    <button class="vedu-side-link" onclick="veduSidebarAction('customize')"><span class="vedu-side-ico"><svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="8" cy="18" r="2"/></svg></span>Customize</button>
    <button class="vedu-side-link" onclick="veduSidebarAction('projects')"><span class="vedu-side-ico"><svg viewBox="0 0 24 24"><path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg></span>Projects</button>
    <button class="vedu-side-link" onclick="veduSidebarAction('remote')"><span class="vedu-side-ico"><svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="13" rx="2"/><path d="M8 20h8M12 16v4M5 23h14"/></svg></span>Remote</button>
    <button class="vedu-side-link" onclick="veduSidebarAction('explore')"><span class="vedu-side-ico"><svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg></span>Explore</button>
  </div>
  <div class="vedu-side-divider"></div>
  <div class="history">Your conversations</div><div id="historyList" class="history-list"></div>
  <div class="vedu-side-bottom"><button class="vedu-side-chat" onclick="newChat()"><span class="vedu-side-ico"><svg viewBox="0 0 24 24"><path d="M12 20H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v4"/><path d="m14 18 6-6 2 2-6 6-3 1z"/></svg></span>Chat</button><button class="vedu-side-account" onclick="document.getElementById('gemini-avatar-btn')?.click()">S</button></div>
</aside>
<div class="sidebar-backdrop" id="sidebarBackdrop" onclick="closeSidebar()" aria-hidden="true"></div>
<main class="main">
<header class="top">
<button class="menu" onclick="toggleMenu()">☰</button>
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
<div class="img-preview-bar" id="imgPreviewBar"><img id="imgPreviewThumb" src=""/><span id="imgPreviewName" style="font-size:13px;color:#ccc">Photo</span><button type="button" class="img-remove-btn" onclick="clearSelectedImage()">✕</button></div><div class="inputbox"><div class="plus-wrap"><button type="button" class="plus-btn" onclick="toggleAttachMenu()"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></button><div class="attach-menu" id="attachMenu">
<button type="button" class="attach-item" onclick="openCameraPicker()"><span class="attach-icon"><svg viewBox="0 0 24 24"><path d="M4 7h3l2-2h6l2 2h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="3.5"/></svg></span><span class="attach-label">Camera</span></button>
<button type="button" class="attach-item" onclick="openGalleryPicker()"><span class="attach-icon"><svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg></span><span class="attach-label">Photos</span></button>
<button type="button" class="attach-item attach-item-file" onclick="openDocPicker()"><span class="attach-icon"><svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 13h8M8 17h8"/></svg></span><span class="attach-label">Files</span><span class="attach-glow-label">PDF</span></button>
<button type="button" class="attach-item" onclick="openPluginsPanel()"><span class="attach-icon"><svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="3"/><path d="M9 3v3m6-3v3M9 18v3m6-3v3M3 9h3m-3 6h3m12-6h3m-3 6h3M10 10h4v4h-4z"/></svg></span><span class="attach-label">Plugins</span></button>
</div><div id="vedu-plugins-modal" class="vedu-plugins-modal" onclick="if(event.target===this)this.classList.remove('open')"><div class="vedu-plugins-card"><div class="vedu-plugins-head"><strong>Plugins</strong><button type="button" onclick="document.getElementById('vedu-plugins-modal').classList.remove('open')">×</button></div><p>Plugin integrations are not connected yet.</p><span>Available integrations will appear here when enabled.</span></div></div><input type="file" id="docInput" accept=".pdf,.txt,.csv,.json,.js,.py,.html,.md" style="display:none" onchange="handleDocFile(event)"/><input type="file" id="galleryInput" accept="image/*" style="display:none" onchange="handleImageFile(event)"/><input type="file" id="cameraInput" accept="image/*" capture="environment" style="display:none" onchange="handleImageFile(event)"/></div>
<textarea id="input" rows="1" placeholder="Ask VEDU AI" onkeydown="handleKey(event)"></textarea>
<button type="button" class="voice-launch" onclick="openVoiceMode()" title="Voice Mode"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.91-3c-.49 0-.9.36-.98.85C16.52 14.2 14.47 16 12 16s-4.52-1.8-4.93-4.15c-.08-.49-.49-.85-.98-.85-.61 0-1.09.54-1 1.14.49 3 2.89 5.35 5.91 5.78V20c0 .55.45 1 1 1s1-.45 1-1v-2.08c3.02-.43 5.42-2.78 5.91-5.78.1-.6-.39-1.14-1-1.14z"/></svg></button><button class="send" id="send" onclick="(async()=>{if(!(await _checkImg()))sendMessage()})()"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5"/><path d="M5 12l7-7 7 7"/></svg></button><button class="stop-button" id="stop" onclick="stopMessage()" style="display:none" title="Stop generating"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"/></svg></button>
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
  <button class="voice-mic" id="voiceMic" onclick="toggleVoiceMic()" title="Mic"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.91-3c-.49 0-.9.36-.98.85C16.52 14.2 14.47 16 12 16s-4.52-1.8-4.93-4.15c-.08-.49-.49-.85-.98-.85-.61 0-1.09.54-1 1.14.49 3 2.89 5.35 5.91 5.78V20c0 .55.45 1 1 1s1-.45 1-1v-2.08c3.02-.43 5.42-2.78 5.91-5.78.1-.6-.39-1.14-1-1.14z"/></svg></button>
  <button onclick="closeVoiceMode()" title="Minimize">⌄</button>
 </div>
 <div class="voice-inputbox">
  <textarea id="voiceInput" rows="1" placeholder="Ask VEDU AI"></textarea>
  <button onclick="sendVoiceText()" title="Send">↑</button>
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
btn.style.flex='1';
btn.style.minWidth='0';
btn.style.textAlign='left';
  btn.textContent=item.title;
  btn.onclick=()=>openChat(item.id);
const row=document.createElement('div');
row.className='history-row';
row.style.display='flex';
row.style.alignItems='center';
row.style.gap='6px';
row.appendChild(btn);

row.style.position='relative';

const menuBtn=document.createElement('button');
menuBtn.textContent='⋮';
menuBtn.title='Chat options';
menuBtn.style.cssText='background:transparent;border:0;color:#aaa;font-size:22px;padding:3px 10px;cursor:pointer';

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
 history.forEach(m=>addMessage(m.text,m.role==='user'?'user':'bot'));
 closeSidebar();
 chat.scrollTop=999999;
}

renderChatList();

function toggleMenu(){
 const side=document.getElementById('sidebar');
 if(side.classList.contains('open')) closeSidebar(); else {side.classList.add('open');document.body.classList.add('sidebar-open');}
}
function closeSidebar(){
 const side=document.getElementById('sidebar');
 if(side)side.classList.remove('open');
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
async function _checkImg(){const t=input.value.trim();if(/(draw|generate|create|banao|dikhao|imagine).*(image|photo|pic|picture|tasveer|art|wallpaper|bike|car|boy|girl)|(image|photo|pic|picture|tasveer).*(draw|generate|create|banao|dikhao)|^(draw|imagine)\b/i.test(t)){welcome.style.display="none";addMessage(t,"user");input.value="";const b=addMessage("🎨 Photo bana raha hoon...","bot");const u="https://image.pollinations.ai/prompt/"+encodeURIComponent(t)+"?width=768&height=768&nologo=true&seed="+Math.floor(Math.random()*99999);const im=document.createElement("img");im.src=u;im.style.cssText="max-width:100%;border-radius:14px;display:block;margin-bottom:8px";const a=document.createElement("a");a.href=u;a.download="vedu-ai.jpg";a.textContent="⬇ Download Photo";a.style.cssText="display:inline-block;padding:6px 12px;background:#282a2c;color:#8ab4f8;border-radius:8px;text-decoration:none;font-size:13px";im.onload=()=>{b.textContent="";b.appendChild(im);b.appendChild(a);if(typeof saveCurrentChat==="function")saveCurrentChat()};im.onerror=()=>{b.textContent="Photo load nahi ho payi."};return true}return false}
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

function stopMessage(){
 if(requestController) requestController.abort();
}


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
 history.forEach(m=>addMessage(m.text,m.role==="user"?"user":"bot"));
 saveCurrentChat();
 const note=document.createElement("div");note.className="branch-note";note.textContent="Branched conversation";chat.prepend(note);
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

 const copy=makeButton('Copy',
  '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/></svg>',
  async()=>{
   try{
    await navigator.clipboard.writeText(text);
    copy.classList.add('active');
    copy.title='Copied';
    setTimeout(()=>{copy.classList.remove('active');copy.title='Copy';},1200);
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
 const speak = makeButton('Listen',
  '<svg viewBox="0 0 24 24"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>',
  () => toggleReadAloud(speak, text));
bar.append(speak, copy, like, dislike, regen, more);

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
 }else{
  const last=chat.lastElementChild;
  if(last && last.classList.contains('message-actions'))last.remove();
  const bot=chat.querySelector('.msg.bot:last-of-type');
  if(bot)bot.remove();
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
  if(/(draw|generate|create|banao|dikhao).*(image|photo|pic|picture|tasveer|art|wallpaper)|(image|photo|pic|picture|tasveer|art|wallpaper).*(draw|generate|create|banao|dikhao)|^(draw|imagine)\b/i.test(text)){
    welcome.style.display="none";addMessage(text,"user");input.value="";
    const b=addMessage("🎨 Photo bana raha hoon...","bot");
    const u="https://image.pollinations.ai/prompt/"+encodeURIComponent(text)+"?width=768&height=768&nologo=true&seed="+Math.floor(Math.random()*99999);
    const im=document.createElement("img");im.src=u;im.style.cssText="max-width:100%;border-radius:14px;display:block;margin-bottom:8px";
    const a=document.createElement("a");a.href=u;a.download="vedu-ai.jpg";a.textContent="⬇ Download Photo";a.style.cssText="display:inline-block;padding:6px 12px;background:#282a2c;color:#8ab4f8;border-radius:8px;text-decoration:none;font-size:13px";
    im.onload=()=>{b.textContent="";b.appendChild(im);b.appendChild(a);if(typeof saveCurrentChat==="function")saveCurrentChat()};
    im.onerror=()=>{b.textContent="Photo generate nahi ho payi, dubara try karein."};
    return;
  }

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
let voiceOpen = false;
let liveSocket = null;
let audioContext = null;
let micStream = null;
let micSource = null;
let micProcessor = null;
let micGain = null;
let micOn = false;
let nextPlayTime = 0;
let activeAudioSources = new Set();

function voiceStatus(text) {
 const el = document.getElementById('voiceStatus');
 if(el) el.textContent = text;
}

function stopLiveAudio() {
 activeAudioSources.forEach(source => {
  try { source.stop(); } catch(e) {}
 });
 activeAudioSources.clear();
 if(audioContext) nextPlayTime = audioContext.currentTime;
}

async function openVoiceMode() {
 voiceOpen = true;
 document.getElementById('voiceScreen').classList.add('open');
 voiceStatus('VEDU Connecting...');
 await connectLiveVoice();
}

async function connectLiveVoice() {
 try {
  const response = await fetch('/api/live-token', {method:'POST'});
  const data = await response.json();
  if(!response.ok || !data.token) throw new Error(data.error || 'Token error');

  const url = 'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained?access_token=' + encodeURIComponent(data.token);
  liveSocket = new WebSocket(url);

  liveSocket.onopen = () => {
   liveSocket.send(JSON.stringify({
    setup: {
     model:'models/gemini-3.1-flash-live-preview',
     generationConfig:{responseModalities:['AUDIO']},
     systemInstruction:{parts:[{text:'You are VEDU AI, created by Shreyansh Soni. Listen carefully and reply naturally in the same language as the user. Always speak your answer aloud in a clear conversational voice.'}]},
     inputAudioTranscription:{},
     outputAudioTranscription:{}
    }
   }));
  };

  liveSocket.onmessage = async (event) => {
   let msg;
   try { msg = JSON.parse(event.data); }
   catch(parseError) { console.error('Live message parse error:', parseError); return; }

   if(msg.error) {
    console.error('Gemini Live server error:', msg.error);
    voiceStatus('Gemini error: ' + (msg.error.message || 'Live session error'));
    return;
   }

   if(msg.setupComplete) {
    voiceStatus('VEDU Listening...');
    await startLiveMic();
   }

   const serverContent = msg.serverContent || {};
   if(serverContent.inputTranscription?.text) {
    const sub = document.querySelector('.voice-sub');
    if(sub) sub.textContent = 'You: ' + serverContent.inputTranscription.text;
   }
   if(serverContent.outputTranscription?.text) {
    const sub = document.querySelector('.voice-sub');
    if(sub) sub.textContent = 'VEDU: ' + serverContent.outputTranscription.text;
   }

   if(serverContent.interrupted) {
    stopLiveAudio();
    voiceStatus('VEDU Listening...');
   }

   const parts = serverContent.modelTurn?.parts || [];
   for(const part of parts) {
    const audio = part.inlineData || part.inline_data;
    if(audio && audio.data) playLiveAudio(audio.data);
   }

   if(serverContent.turnComplete) {
    voiceStatus('VEDU Listening...');
   }
  };

  liveSocket.onerror = () => voiceStatus('Connection error. Dobara try karo.');
  liveSocket.onclose = () => {
   if(voiceOpen) voiceStatus('Connection band ho gaya. Dobara Voice Mode kholo.');
  };
 } catch(error) {
  voiceStatus('Voice connect nahi hua: ' + error.message);
 }
}

function downsampleAudio(input, inputRate, outputRate) {
 if(outputRate === inputRate) return input;
 const ratio = inputRate / outputRate;
 const length = Math.floor(input.length / ratio);
 const result = new Float32Array(length);
 for(let i=0; i<length; i++) {
  const start = Math.floor(i * ratio);
  const end = Math.min(Math.floor((i + 1) * ratio), input.length);
  let sum = 0;
  for(let j=start; j<end; j++) sum += input[j];
  result[i] = sum / Math.max(1, end-start);
 }
 return result;
}

function floatToPCM16(floatData) {
 const pcm = new Int16Array(floatData.length);
 for(let i=0; i<floatData.length; i++) {
  const value = Math.max(-1, Math.min(1, floatData[i]));
  pcm[i] = value < 0 ? value * 32768 : value * 32767;
 }
 return pcm;
}

function arrayBufferToBase64(buffer) {
 let binary = '';
 const bytes = new Uint8Array(buffer);
 const chunk = 0x8000;
 for(let i=0; i<bytes.length; i+=chunk) {
  binary += String.fromCharCode(...bytes.subarray(i, i+chunk));
 }
 return btoa(binary);
}

async function startLiveMic() {
 if(micOn || !liveSocket || liveSocket.readyState !== WebSocket.OPEN) return;
 try {
  micStream = await navigator.mediaDevices.getUserMedia({
   audio:{channelCount:1, echoCancellation:true, noiseSuppression:true, autoGainControl:true}
  });

  if(!audioContext) audioContext = new AudioContext();
  await audioContext.resume();

  micSource = audioContext.createMediaStreamSource(micStream);
  micProcessor = audioContext.createScriptProcessor(2048, 1, 1);
  micGain = audioContext.createGain();
  micGain.gain.value = 0.0001;

  micProcessor.onaudioprocess = (event) => {
   if(!micOn || !liveSocket || liveSocket.readyState !== WebSocket.OPEN) return;
   const inputData = event.inputBuffer.getChannelData(0);
   const downsampled = downsampleAudio(inputData, audioContext.sampleRate, 16000);
   const pcm = floatToPCM16(downsampled);
   liveSocket.send(JSON.stringify({
    realtimeInput:{
     audio:{
      data:arrayBufferToBase64(pcm.buffer),
      mimeType:'audio/pcm;rate=16000'
     }
    }
   }));
  };

  micSource.connect(micProcessor);
  micProcessor.connect(micGain);
  micGain.connect(audioContext.destination);
  micOn = true;
  document.getElementById('voiceMic').style.background = '#8060B5';
  voiceStatus('VEDU Listening...');
 } catch(error) {
console.error('LIVE MIC ERROR:', error);
voiceStatus('Mic Error: ' + error.name + ' - ' + error.message); }
}

function stopLiveMic() {
 micOn = false;
 try { if(micProcessor) micProcessor.disconnect(); } catch(e) {}
 try { if(micSource) micSource.disconnect(); } catch(e) {}
 try { if(micGain) micGain.disconnect(); } catch(e) {}
 if(micStream) micStream.getTracks().forEach(track => track.stop());
 micProcessor = null;
 micSource = null;
 micGain = null;
 micStream = null;
 const mic = document.getElementById('voiceMic');
 if(mic) mic.style.background = '#514064';
}

function toggleVoiceMic() {
 if(micOn) {
  stopLiveMic();
  voiceStatus('Mic paused');
 } else {
  startLiveMic();
 }
}

function playLiveAudio(base64) {
 try {
  if(!audioContext) audioContext = new AudioContext();
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for(let i=0; i<binary.length; i++) bytes[i] = binary.charCodeAt(i);

  const pcm = new Int16Array(bytes.buffer);
  const audioBuffer = audioContext.createBuffer(1, pcm.length, 24000);
  const channel = audioBuffer.getChannelData(0);

  for(let i=0; i<pcm.length; i++) channel[i] = pcm[i] / 32768;

  const source = audioContext.createBufferSource();
  source.buffer = audioBuffer;
  source.connect(audioContext.destination);

  if(audioContext.state !== 'running') audioContext.resume();
  const startAt = Math.max(audioContext.currentTime, nextPlayTime);
  source.start(startAt);
  nextPlayTime = startAt + audioBuffer.duration;
  activeAudioSources.add(source);
  source.onended = () => activeAudioSources.delete(source);
  voiceStatus('VEDU Speaking...');
 } catch(error) {
  console.error('Audio playback error:', error);
 }
}

function closeVoiceMode() {
 voiceOpen = false;
 stopLiveMic();
 stopLiveAudio();

 if(liveSocket) {
  try { liveSocket.close(); } catch(e) {}
  liveSocket = null;
 }

 if(audioContext) {
  audioContext.close().catch(()=>{});
  audioContext = null;
 }

 document.getElementById('voiceScreen').classList.remove('open');
}

async function sendVoiceText() {
 const box = document.getElementById('voiceInput');
 const text = box.value.trim();
 if(!text) return;

 if(!liveSocket || liveSocket.readyState !== WebSocket.OPEN) {
  voiceStatus('Pehle Voice connect hone do');
  return;
 }

 liveSocket.send(JSON.stringify({realtimeInput:{text:text}}));
 box.value = '';
 voiceStatus('VEDU Listening...');
}


/* Gemini Wave & Mic Glow Sync */
const origVoiceStatus = voiceStatus;
voiceStatus = function(text) {
  origVoiceStatus(text);
  const mic = document.getElementById("voiceMic");
  const waves = document.querySelector(".gemini-waves");
  if (!mic || !waves) return;
  const t = String(text || "").toLowerCase();
  if (t.includes("listening") || t.includes("sun")) {
    mic.classList.add("active");
    waves.style.transform = "scale(1.15)";
    waves.style.filter = "drop-shadow(0 0 12px #4285f4)";
  } else if (t.includes("speaking") || t.includes("bol")) {
    mic.classList.remove("active");
    waves.style.transform = "scale(1.3)";
    waves.style.filter = "drop-shadow(0 0 18px #d96570)";
  } else {
    mic.classList.remove("active");
    waves.style.transform = "scale(1)";
    waves.style.filter = "none";
  }
};


/* VEDU LIVE VOICE: use Gemini Live streaming microphone on Android and web.
   Do not override this with browser SpeechRecognition; Android WebView support is inconsistent. */
openVoiceMode = async function() {
  const screen = document.getElementById("voiceScreen");
  if (!screen) return;
  voiceOpen = true;
  screen.classList.add("open");
  voiceStatus("VEDU Connecting...");
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    voiceStatus("Mic unavailable: update Android System WebView and check app permissions.");
    return;
  }
  if (liveSocket && liveSocket.readyState === WebSocket.OPEN && micOn) {
    voiceStatus("VEDU Listening...");
    return;
  }
  await connectLiveVoice();
};

/* Keep the original Live mic pause/resume and close handlers above. */
let selectedImage=null;function toggleAttachMenu(){document.getElementById("attachMenu").classList.toggle("open")}document.addEventListener("click",e=>{if(!e.target.closest(".plus-wrap")){let m=document.getElementById("attachMenu");if(m)m.classList.remove("open")}});function openPluginsPanel(){document.getElementById("attachMenu").classList.remove("open");document.getElementById("vedu-plugins-modal").classList.add("open")}function openGalleryPicker(){document.getElementById("attachMenu").classList.remove("open");document.getElementById("galleryInput").click()}function openCameraPicker(){document.getElementById("attachMenu").classList.remove("open");document.getElementById("cameraInput").click()}function clearSelectedImage(){selectedImage=null;document.getElementById("imgPreviewBar").classList.remove("show");document.getElementById("imgPreviewThumb").src=""}
function handleImageFile(ev){let f=ev.target.files[0];if(!f)return;let r=new FileReader();r.onload=e=>{let i=new Image();i.onload=()=>{let cv=document.createElement("canvas"),w=i.width,h=i.height,m=1024;if(w>m||h>m){if(w>h){h=Math.round(h*m/w);w=m}else{w=Math.round(w*m/h);h=m}}cv.width=w;cv.height=h;cv.getContext("2d").drawImage(i,0,0,w,h);let u=cv.toDataURL("image/jpeg",0.85);selectedImage={mimeType:"image/jpeg",data:u.split(",")[1],dataUrl:u,name:f.name||'Image'};let lib=[];try{lib=JSON.parse(localStorage.getItem('veduLibrary')||'[]')}catch(e){}if(!lib.some(x=>x.dataUrl===u)){lib.unshift({name:f.name||'Image',dataUrl:u,title:'Uploaded image',saved:Date.now()});localStorage.setItem('veduLibrary',JSON.stringify(lib.slice(0,60)))}document.getElementById("imgPreviewThumb").src=u;document.getElementById("imgPreviewName").textContent=f.name||"Camera Photo";document.getElementById("imgPreviewBar").classList.add("show")};i.src=e.target.result};r.readAsDataURL(f);ev.target.value=""}const origSendMessage=sendMessage;sendMessage=async function(){if(!selectedImage)return origSendMessage();let t=input.value.trim()||"Is photo ke baare me batao";if(sendButton.disabled)return;welcome.style.display="none";let d=addMessage(t,"user");if(d){let im=document.createElement("img");im.src=selectedImage.dataUrl;im.className="chat-img-thumb";d.prepend(im)}history.push({role:"user",text:t,image:{mimeType:selectedImage.mimeType,data:selectedImage.data}});clearSelectedImage();if(typeof saveCurrentChat==="function")saveCurrentChat();input.value="";await requestReply();input.focus()};
function openDocPicker(){document.getElementById("attachMenu").classList.remove("open");document.getElementById("docInput").click()}function handleDocFile(ev){let f=ev.target.files[0];if(!f)return;let r=new FileReader();r.onload=e=>{let b=e.target.result.split(",")[1],m=f.type||"text/plain";selectedImage={mimeType:m,data:b,dataUrl:""};document.getElementById("imgPreviewThumb").style.display="none";document.getElementById("imgPreviewName").textContent="📄 "+f.name;document.getElementById("imgPreviewBar").classList.add("show")};r.readAsDataURL(f);ev.target.value=""}
document.addEventListener("click",e=>{let s=document.getElementById("sidebar");if(s&&s.classList.contains("open")&&!e.target.closest("#sidebar")&&!e.target.closest(".menu"))s.classList.remove("open")});
</script>

<!-- VEDU AI FIREBASE AUTH OVERLAY -->
<style>
  #vedu-auth-overlay {
    position: fixed; inset: 0; z-index: 999999;
    background: radial-gradient(circle at top, #1a1f35 0%, #0b0d14 100%);
    display: flex; align-items: center; justify-content: center;
    padding: 16px; font-family: system-ui, -apple-system, sans-serif; color: #fff;
  }
  .vedu-auth-card {
    width: 100%; max-width: 380px; background: rgba(24, 28, 44, 0.95);
    border: 1px solid rgba(255,255,255,0.12); border-radius: 20px;
    padding: 28px 24px; box-shadow: 0 20px 50px rgba(0,0,0,0.6);
  }
  .vedu-auth-title { font-size: 24px; font-weight: 700; text-align: center; margin-bottom: 6px; background: linear-gradient(90deg, #60a5fa, #c084fc); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
  .vedu-auth-sub { font-size: 13px; color: #9ca3af; text-align: center; margin-bottom: 20px; }
  .vedu-google-btn {
    width: 100%; padding: 12px; border-radius: 12px; border: 1px solid rgba(255,255,255,0.18);
    background: #fff; color: #111; font-weight: 600; font-size: 14px; cursor: pointer;
    display: flex; align-items: center; justify-content: center; gap: 10px; margin-bottom: 16px;
  }
  .vedu-divider { text-align: center; font-size: 12px; color: #6b7280; margin: 12px 0; }
  .vedu-input {
    width: 100%; box-sizing: border-box; padding: 12px 14px; margin-bottom: 12px;
    border-radius: 12px; border: 1px solid rgba(255,255,255,0.15);
    background: rgba(15, 18, 30, 0.9); color: #fff; font-size: 14px; outline: none;
  }
  .vedu-submit-btn {
    width: 100%; padding: 12px; border-radius: 12px; border: none;
    background: linear-gradient(135deg, #3b82f6, #8b5cf6); color: #fff;
    font-weight: 600; font-size: 15px; cursor: pointer; margin-top: 4px;
  }
  .vedu-toggle-row { text-align: center; margin-top: 16px; font-size: 13px; color: #9ca3af; }
  .vedu-toggle-row span { color: #60a5fa; font-weight: 600; cursor: pointer; text-decoration: underline; }
  #vedu-auth-err { color: #f87171; font-size: 12px; text-align: center; margin-top: 10px; min-height: 16px; }
  #vedu-user-bar {
    position: fixed; top: 10px; right: 12px; z-index: 99990;
    display: none; align-items: center; gap: 8px;
    background: rgba(20, 24, 38, 0.88); backdrop-filter: blur(8px);
    border: 1px solid rgba(255,255,255,0.15); padding: 5px 10px; border-radius: 999px;
    font-size: 12px; color: #e5e7eb;
  }
  #vedu-logout-btn {
    background: rgba(239, 68, 68, 0.2); color: #fca5a5; border: 1px solid rgba(239, 68, 68, 0.4);
    border-radius: 999px; padding: 3px 9px; font-size: 11px; cursor: pointer;
  }
</style>

<div id="vedu-user-bar">
  <span id="vedu-user-email">User</span>
  <button id="vedu-logout-btn" type="button">Logout</button>
</div>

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
  const provider = new GoogleAuthProvider();
  let currentToken = '';
  let isSignup = false;

  // Automatically attach Firebase Bearer token to all /api/ requests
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
  const userBar = document.getElementById('vedu-user-bar');
  const userEmailEl = document.getElementById('vedu-user-email');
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
        if (!idToken) throw new Error('Google ID token nahi mila. Firebase Android setup check karo.');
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
      if (isSignup) {
        await createUserWithEmailAndPassword(auth, email, pass);
      } else {
        await signInWithEmailAndPassword(auth, email, pass);
      }
    } catch (e) {
      errEl.textContent = e.message.replace('Firebase: ', '');
    }
  };

  document.getElementById('vedu-logout-btn').onclick = async () => {
    await signOut(auth);
  };

  onAuthStateChanged(auth, async (user) => {
    if (user) {
      currentToken = await user.getIdToken();
      overlay.style.display = 'none';
      userBar.style.display = 'flex';
      userEmailEl.textContent = user.displayName || user.email || 'Logged In';
    } else {
      currentToken = '';
      overlay.style.display = 'flex';
      userBar.style.display = 'none';
    }
  });
</script>

<style>
  #vedu-user-bar { display: none !important; }
  #gemini-profile-wrap {
    position: fixed;
    top: 12px;
    right: 14px;
    z-index: 9998;
    font-family: 'Inter', system-ui, -apple-system, sans-serif;
  }
  #gemini-avatar-btn {
    width: 36px;
    height: 36px;
    border-radius: 50%;
    border: 2px solid transparent;
    background: linear-gradient(#131314, #131314) padding-box,
                linear-gradient(135deg, #4285f4, #9b72cb, #d96570) border-box;
    color: #e3e3e3;
    font-weight: 600;
    font-size: 15px;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    overflow: hidden;
    padding: 0;
    box-shadow: 0 2px 8px rgba(0,0,0,0.45);
    transition: transform 0.15s ease;
  }
  #gemini-avatar-btn:active {
    transform: scale(0.94);
  }
  #gemini-avatar-btn img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  #gemini-profile-menu {
    display: none;
    position: absolute;
    top: 46px;
    right: 0;
    width: 260px;
    background: #1e1f20;
    border: 1px solid #333537;
    border-radius: 20px;
    padding: 16px;
    box-shadow: 0 8px 28px rgba(0,0,0,0.65);
    color: #e3e3e3;
    text-align: center;
  }
  #gemini-profile-menu.open {
    display: block;
    animation: fadeInMenu 0.14s ease-out;
  }
  @keyframes fadeInMenu {
    from { opacity: 0; transform: translateY(-6px); }
    to { opacity: 1; transform: translateY(0); }
  }
  #gemini-menu-email {
    font-size: 12px;
    color: #c4c7c5;
    margin-bottom: 12px;
    word-break: break-all;
  }
  #gemini-menu-avatar {
    width: 56px;
    height: 56px;
    border-radius: 50%;
    margin: 0 auto 8px;
    background: linear-gradient(135deg, #4285f4, #9b72cb);
    color: #fff;
    font-size: 22px;
    font-weight: 600;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
  }
  #gemini-menu-avatar img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  #gemini-menu-name {
    font-size: 16px;
    font-weight: 500;
    margin-bottom: 14px;
    color: #fff;
  }
  #gemini-signout-btn {
    width: 100%;
    padding: 10px 14px;
    border-radius: 999px;
    border: 1px solid #444746;
    background: #282a2c;
    color: #e3e3e3;
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
  }
  #gemini-signout-btn:hover {
    background: #333537;
  }
</style>

<div id="gemini-profile-wrap">
  <button id="gemini-avatar-btn" title="Account">S</button>
  <div id="gemini-profile-menu">
    <div id="gemini-menu-email"></div>
    <div id="gemini-menu-avatar">S</div>
    <div id="gemini-menu-name">Hi, User!</div>
    <button id="gemini-signout-btn">
      <span>⎋</span> Sign out
    </button>
  </div>
</div>

<script>
  (function() {
    const profileWrap = document.getElementById('gemini-profile-wrap');
    const topBar = document.querySelector('.top');
    const sideBottom = document.querySelector('.vedu-side-bottom');
    if(profileWrap && sideBottom && profileWrap.parentElement !== sideBottom) sideBottom.appendChild(profileWrap);
    if(profileWrap){[['position','absolute'],['right','2px'],['bottom','60px'],['top','auto'],['left','auto'],['z-index','100800'],['width','260px'],['max-width','calc(100vw - 36px)']].forEach(([k,v])=>profileWrap.style.setProperty(k,v,'important'));}
    const avatarBtn = document.getElementById('gemini-avatar-btn');
    const menu = document.getElementById('gemini-profile-menu');
    if(menu){menu.style.top='auto';menu.style.bottom='46px';menu.style.right='0';}
    const menuEmail = document.getElementById('gemini-menu-email');
    const menuAvatar = document.getElementById('gemini-menu-avatar');
    const menuName = document.getElementById('gemini-menu-name');
    const signoutBtn = document.getElementById('gemini-signout-btn');

    avatarBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      menu.classList.toggle('open');
    });

    document.addEventListener('click', (e) => {
      if (!menu.contains(e.target) && e.target !== avatarBtn) {
        menu.classList.remove('open');
      }
    });

    // Firebase auth state observer se avatar sync karna
    const syncProfile = setInterval(() => {
      if (window.firebaseAuth && window.firebaseAuth.currentUser) {
        const u = window.firebaseAuth.currentUser;
        const name = u.displayName || (u.email ? u.email.split('@')[0] : 'User');
        const initial = name.charAt(0).toUpperCase();
        menuEmail.textContent = u.email || '';
        menuName.textContent = 'Hi, ' + name + '!';

        if (u.photoURL) {
          avatarBtn.innerHTML = '<img src="' + u.photoURL + '" alt="Profile">';
          menuAvatar.innerHTML = '<img src="' + u.photoURL + '" alt="Profile">';
        } else {
          avatarBtn.textContent = initial;
          menuAvatar.textContent = initial;
        }
        clearInterval(syncProfile);
      }
    }, 500);

    signoutBtn.addEventListener('click', async () => {
      menu.classList.remove('open');
      if (window.firebaseSignOut && window.firebaseAuth) {
        await window.firebaseSignOut(window.firebaseAuth);
      } else if (document.getElementById('vedu-logout-btn')) {
        document.getElementById('vedu-logout-btn').click();
      }
    });
  })();
</script>

<style>
  #vedu-gems-bar {
    display: flex;
    gap: 6px;
    overflow-x: auto;
    padding: 4px 12px 6px;
    max-width: 760px;
    margin: 0 auto;
    scrollbar-width: none;
  }
  #vedu-gems-bar::-webkit-scrollbar { display: none; }
  .vedu-gem-pill {
    background: #1e1f20;
    color: #c4c7c5;
    border: 1px solid #333537;
    border-radius: 16px;
    padding: 5px 12px;
    font-size: 12.5px;
    white-space: nowrap;
    cursor: pointer;
    transition: all 0.15s;
  }
  .vedu-gem-pill.active {
    background: #004a77;
    color: #c2e7ff;
    border-color: #7fcfff;
  }
  #vedu-mem-btn {
    background: #1e1f20;
    color: #c4c7c5;
    border: 1px solid #333537;
    border-radius: 20px;
    padding: 5px 11px;
    font-size: 12.5px;
    cursor: pointer;
    margin-right: 8px;
  }
  #vedu-mem-modal {
    display: none;
    position: fixed;
    inset: 0;
    background: rgba(0,0,0,0.7);
    z-index: 99999;
    align-items: center;
    justify-content: center;
    padding: 16px;
  }
  #vedu-mem-box {
    background: #1e1f20;
    border: 1px solid #333537;
    border-radius: 20px;
    width: 100%;
    max-width: 420px;
    padding: 18px;
    color: #e3e3e3;
  }
  .vedu-mem-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    background: #131314;
    padding: 8px 12px;
    border-radius: 10px;
    margin-top: 8px;
    font-size: 13px;
    gap: 8px;
  }
</style>


<script src="/vedu-ext.js?v=5"></script>

<style id="vedu-chat-tools-style">
#vedu-header-tools{margin-left:auto;display:flex;align-items:center;gap:8px;position:relative;flex:0 0 auto}
#vedu-header-more{width:36px;height:36px;border-radius:50%;border:1px solid #393b45;background:rgba(35,36,45,.88);color:#e7e7ee;display:grid;place-items:center;font-size:21px;line-height:1;cursor:pointer}
#vedu-header-more:active{transform:scale(.95)}
#vedu-header-menu{display:none;position:absolute;right:0;top:44px;width:min(300px,calc(100vw - 24px));max-height:min(72dvh,560px);overflow:auto;padding:8px;background:#292a30;border:1px solid #41424e;border-radius:22px;box-shadow:0 16px 42px #0009;backdrop-filter:blur(18px);z-index:100500}
#vedu-header-menu.open{display:block}
#vedu-header-menu button{width:100%;display:flex;align-items:center;gap:16px;min-height:54px;padding:12px 14px;background:transparent;border:0;border-radius:11px;color:#e8e8ef;text-align:left;font-size:15px;font-weight:500}
#vedu-header-menu button:active,#vedu-header-menu button:hover{background:#383946}
#vedu-header-menu svg{width:22px;height:22px;flex:0 0 22px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;opacity:.9}
#vedu-tool-modal{display:none;position:fixed;inset:0;z-index:100600;background:#0009;align-items:center;justify-content:center;padding:18px}
#vedu-tool-modal.open{display:flex}
#vedu-tool-card{width:100%;max-width:430px;max-height:75dvh;overflow:auto;background:#20212a;border:1px solid #444653;border-radius:18px;padding:16px;color:#eee;box-shadow:0 18px 50px #000a}
#vedu-tool-card h3{font-size:16px;font-weight:600;margin:0 0 12px}
#vedu-tool-card input{width:100%;background:#15161d;border:1px solid #484a57;border-radius:11px;padding:12px;color:#fff;font-size:15px;outline:none}
.vedu-tool-result{padding:11px 9px;border-bottom:1px solid #ffffff12;font-size:13px;color:#e7e7ef;overflow-wrap:anywhere}
.vedu-tool-result button{background:transparent;border:0;color:#c9b8ff;font-size:13px;padding:5px}
#vedu-tool-close{float:right;background:transparent;border:0;color:#bbb;font-size:22px;padding:0 5px}
@media(max-width:650px){
  .top{display:flex!important;align-items:center!important;gap:7px!important;padding-left:12px!important;padding-right:10px!important;min-width:0!important;overflow:visible!important}
  .top>.menu{order:1!important;flex:0 0 30px!important;width:30px!important}
  .top>.topname{order:2!important;flex:0 0 auto!important;white-space:nowrap!important;font-size:16px!important}
  #vedu-mem-btn{order:3!important;margin:0!important;max-width:104px!important;min-width:0!important;font-size:11px!important;padding:6px 8px!important}
  #gemini-profile-wrap{order:4!important;position:static!important;top:auto!important;right:auto!important;z-index:10020!important;margin:0!important;flex:0 0 36px!important;width:36px!important}
  #gemini-avatar-btn{position:static!important;width:36px!important;height:36px!important}
  #vedu-header-tools{order:5!important;margin-left:0!important;gap:0!important;flex:0 0 32px!important;width:32px!important}
  #vedu-header-more{width:32px!important;height:34px!important;font-size:20px!important}
  #vedu-header-menu{right:0!important;top:42px!important;width:min(300px,calc(100vw - 24px))!important}
}
@media(max-width:380px){
  .top{gap:5px!important;padding-left:9px!important;padding-right:8px!important}
  .top>.topname{font-size:15px!important}
  #vedu-mem-btn{max-width:88px!important;font-size:10px!important;padding:6px 6px!important}
  #gemini-profile-wrap{flex-basis:32px!important;width:32px!important}
  #gemini-avatar-btn{width:32px!important;height:32px!important}
  #vedu-header-tools{flex-basis:30px!important;width:30px!important}
  #vedu-header-more{width:30px!important;height:32px!important}
}
</style>
<div id="vedu-tool-modal"><div id="vedu-tool-card"><button id="vedu-tool-close" type="button" aria-label="Close">×</button><h3 id="vedu-tool-title">Search chats</h3><input id="vedu-tool-search" placeholder="Search conversations..." autocomplete="off"><div id="vedu-tool-results"></div></div></div>
<script>
(function(){
 const topBar=document.querySelector('.top');
 if(!topBar || document.getElementById('vedu-header-tools')) return;
 const wrap=document.createElement('div');wrap.id='vedu-header-tools';
 const more=document.createElement('button');more.id='vedu-header-more';more.type='button';more.title='Chat tools';more.setAttribute('aria-label','Chat tools');more.textContent='⋮';
 const menu=document.createElement('div');menu.id='vedu-header-menu';
 const icon={search:'<svg viewBox="0 0 24 24"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></svg>',lock:'<svg viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>',pin:'<svg viewBox="0 0 24 24"><path d="m16 3 5 5-4 1-4 4-1 5-2-2-4 4-1-1 4-4-2-2 5-1 4-4z"/></svg>',archive:'<svg viewBox="0 0 24 24"><path d="M3 4h18v4H3zM5 8v12h14V8M10 12h4"/></svg>',share:'<svg viewBox="0 0 24 24"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.7 10.6 6.6-4.2m-6.6 9 6.6 4.1"/></svg>',files:'<svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h8"/></svg>',project:'<svg viewBox="0 0 24 24"><path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M12 11v6m-3-3h6"/></svg>',trash:'<svg viewBox="0 0 24 24"><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6"/></svg>'};
 function add(label,ico,fn){const b=document.createElement('button');b.type='button';b.innerHTML=ico+'<span>'+label+'</span>';b.addEventListener('click',function(e){e.stopPropagation();menu.classList.remove('open');fn()});menu.appendChild(b)}
 function activeItem(){return typeof chats!=='undefined'&&typeof currentChatId!=='undefined'?chats.find(function(c){return c.id===currentChatId}):null}
 function showModal(title,placeholder,items,action){const modal=document.getElementById('vedu-tool-modal'),head=document.getElementById('vedu-tool-title'),field=document.getElementById('vedu-tool-search'),out=document.getElementById('vedu-tool-results');head.textContent=title;field.placeholder=placeholder||'';field.value='';out.innerHTML='';function draw(q){out.innerHTML='';const filtered=items().filter(function(x){return (x.label||'').toLowerCase().includes(q.toLowerCase())});if(!filtered.length){out.textContent='No results found';return}filtered.forEach(function(x){const row=document.createElement('div');row.className='vedu-tool-result';row.textContent=x.label;const b=document.createElement('button');b.textContent='Open';b.onclick=function(){modal.classList.remove('open');action(x)};row.appendChild(b);out.appendChild(row)})}field.oninput=function(){draw(field.value)};draw('');modal.classList.add('open');if(placeholder)field.focus()}
 add('Share chat',icon.share,async function(){if(typeof history==='undefined'||!history.length){alert('Share karne ke liye chat khaali hai.');return}const body=history.map(function(m){return (m.role==='user'?'You: ':'VEDU AI: ')+(m.text||'[attachment]')}).join('\\n\\n');try{if(navigator.share)await navigator.share({title:'VEDU AI conversation',text:body});else if(navigator.clipboard){await navigator.clipboard.writeText(body);alert('Chat copied. Ab share kar sakte hain.')}else alert('Sharing not available on this device.')}catch(e){}});
 add('Pin / unpin chat',icon.pin,function(){const item=activeItem();if(!item){alert('Pehle ek chat open karein.');return}item.pinned=!item.pinned;localStorage.setItem('veduChats',JSON.stringify(chats));if(typeof renderChatList==='function')renderChatList();alert(item.pinned?'Chat pinned':'Chat unpinned')});
 add('Lock / unlock chat',icon.lock,function(){const item=activeItem();if(!item){alert('Pehle ek chat open karein.');return}if(item.locked){const p=prompt('Chat unlock karne ke liye PIN daalein');if(p===null)return;if(p!==localStorage.getItem('veduChatPin')){alert('Wrong PIN');return}item.locked=false}else{let pin=localStorage.getItem('veduChatPin');if(!pin){pin=prompt('4-8 digit ka chat PIN banayein');if(!pin)return;if(!/^\\d{4,8}$/.test(pin)){alert('PIN 4 se 8 digits ka hona chahiye.');return}localStorage.setItem('veduChatPin',pin)}const p=prompt('Is chat ko lock karne ke liye PIN confirm karein');if(p!==pin){alert('PIN match nahi hua');return}item.locked=true}localStorage.setItem('veduChats',JSON.stringify(chats));if(typeof renderChatList==='function')renderChatList();alert(item.locked?'Chat locked':'Chat unlocked')});
 add('Uploaded files',icon.files,function(){showModal('Uploaded files','Search uploaded files...',function(){const all=[];const sources=[];if(typeof history!=='undefined')sources.push({title:'Current chat',messages:history});if(typeof chats!=='undefined')chats.forEach(function(c){sources.push({title:c.title,messages:c.messages||[]})});sources.forEach(function(c){(c.messages||[]).forEach(function(m){if(m.image)all.push({label:(c.title||'Chat')+' — '+(m.image.name||'Image / attachment'),data:m.image.dataUrl||''})})});return all.map(function(x,i){return {label:x.label+' ('+(i+1)+')',data:x.data}})},function(x){if(x.data){const preview=document.createElement('img');preview.src=x.data;preview.alt='Uploaded attachment';preview.style.cssText='display:block;max-width:100%;max-height:55dvh;margin:12px auto;border-radius:12px';const modal=document.getElementById('vedu-tool-modal');const out=document.getElementById('vedu-tool-results');out.replaceChildren(preview);document.getElementById('vedu-tool-title').textContent='File preview';modal.classList.add('open')}else alert('Attachment metadata mila, lekin file preview saved nahi hai.')})});
 add('Find in chat',icon.search,function(){showModal('Find in chat','Search messages...',function(){return (typeof history==='undefined'?[]:history).map(function(m,i){return {label:(m.role==='user'?'You: ':'VEDU AI: ')+(m.text||'[attachment]').slice(0,180),index:i}})},function(x){const nodes=document.querySelectorAll('.message,.msg,.chat-message');const target=nodes[x.index];if(target)target.scrollIntoView({behavior:'smooth',block:'center'});})});
 add('Archive chat',icon.archive,function(){const item=activeItem();if(!item){alert('Pehle ek chat open karein.');return}item.archived=true;localStorage.setItem('veduChats',JSON.stringify(chats));if(typeof renderChatList==='function')renderChatList();if(typeof newChat==='function')newChat()});
 add('Search chats',icon.search,function(){showModal('Search conversations','Search chats...',function(){return (typeof chats==='undefined'?[]:chats).filter(function(c){return !c.archived}).map(function(c){return {label:c.title||'New chat',id:c.id}})},function(x){if(typeof openChat==='function')openChat(x.id)})});

 add('Branch in new chat',icon.project,function(){if(typeof branchCurrentChat==='function')branchCurrentChat();else alert('Branch feature unavailable.')});
 add('Delete chat',icon.trash,function(){const item=activeItem();if(!item){alert('Pehle ek chat open karein.');return}if(!confirm('Is chat ko permanently delete karein?'))return;chats=chats.filter(function(c){return c.id!==item.id});localStorage.setItem('veduChats',JSON.stringify(chats));history=[];currentChatId=null;chat.innerHTML='';welcome.style.display='block';if(typeof renderChatList==='function')renderChatList()});

 wrap.appendChild(more);wrap.appendChild(menu);topBar.appendChild(wrap);
 more.addEventListener('click',function(e){e.stopPropagation();menu.classList.toggle('open')});
 document.addEventListener('click',function(e){if(!wrap.contains(e.target))menu.classList.remove('open')});
 document.getElementById('vedu-tool-close').onclick=function(){document.getElementById('vedu-tool-modal').classList.remove('open')};
 document.getElementById('vedu-tool-modal').addEventListener('click',function(e){if(e.target===this)this.classList.remove('open')});
 const originalOpen=window.openChat;
 if(typeof originalOpen==='function'){window.openChat=function(id){const item=typeof chats!=='undefined'?chats.find(function(c){return c.id===id}):null;if(item&&item.locked){const p=prompt('Locked chat — PIN daalein');if(p!==localStorage.getItem('veduChatPin')){alert('Wrong PIN');return}}return originalOpen(id)}}
 const originalRender=window.renderChatList;
 if(typeof originalRender==='function'){window.renderChatList=function(){if(typeof chats==='undefined')return;const keep=chats;chats=chats.filter(function(c){return !c.archived});chats.sort(function(a,b){return Number(!!b.pinned)-Number(!!a.pinned)});originalRender();chats=keep}}
})();
</script>

<div id="vedu-side-modal" onclick="if(event.target===this)this.classList.remove('open')"><div class="side-modal-card"><button style="float:right" onclick="document.getElementById('vedu-side-modal').classList.remove('open')">Close</button><h3 id="vedu-side-modal-title">VEDU AI</h3><div id="vedu-side-modal-content"></div></div></div>
<script>
function veduShowSideModal(title,html){const m=document.getElementById('vedu-side-modal');document.getElementById('vedu-side-modal-title').textContent=title;document.getElementById('vedu-side-modal-content').innerHTML=html;m.classList.add('open')}
function veduSidebarAction(which){
 closeSidebar();
 if(which==='images'){openGalleryPicker();return}
 if(which==='remote'){if(typeof openVoiceMode==='function')openVoiceMode();else alert('Remote voice is not available yet.');return}
 if(which==='explore'){if(typeof openPluginsPanel==='function')openPluginsPanel();else alert('Explore is not available yet.');return}
 if(which==='library'){
  let files=[];try{files=JSON.parse(localStorage.getItem('veduLibrary')||'[]')}catch(e){}
  (chats||[]).forEach(c=>(c.messages||[]).forEach(m=>{if(m.image&&m.image.dataUrl&&!files.some(x=>x.dataUrl===m.image.dataUrl))files.push({name:m.image.name||'Chat image',dataUrl:m.image.dataUrl,title:c.title||'Chat attachment'})}));
  window.veduLibraryFiles=files;
  const html='<button onclick="openGalleryPicker()">＋ Add image</button><div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:14px">'+(files.length?files.map((f,i)=>'<button style="padding:8px;text-align:left" onclick="veduOpenLibraryFile('+i+')">'+(f.dataUrl?'<img src="'+f.dataUrl+'" style="width:100%;height:90px;object-fit:cover;border-radius:8px">':'📄')+'<span style="display:block;overflow:hidden;text-overflow:ellipsis">'+String(f.name||'File').replace(/[<>&"]/g,'')+'</span></button>').join(''):'<p style="color:#aaa;font-size:13px">No saved images yet. Tap Add image to choose one.</p>')+'</div>';
  veduShowSideModal('Library',html);return;
 }
 if(which==='projects'){
  let projects=[];try{projects=JSON.parse(localStorage.getItem('veduProjects')||'[]')}catch(e){}
  const html='<button onclick="veduCreateProject()">＋ New project</button><div id="vedu-project-list">'+(projects.length?projects.map((p,i)=>'<div class="side-modal-row"><span>'+String(p.name).replace(/[<>&"]/g,'')+'</span><button onclick="veduOpenProject('+i+')">Open</button></div>').join(''):'<p style="color:#aaa;font-size:13px">Your projects will appear here.</p>')+'</div>';
  veduShowSideModal('Projects',html);return;
 }
 if(which==='customize'){
  const theme=localStorage.getItem('veduTheme')||'dark';
  veduShowSideModal('Customize','<p style="font-size:13px;color:#aaa">Appearance</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button onclick="veduSetTheme(\'dark\')">🌙 Dark</button><button onclick="veduSetTheme(\'light\')">☀️ Light</button><button onclick="veduSetTheme(\'system\')">⚙️ Default</button></div><p style="font-size:12px;color:#999;margin-top:12px">Current: '+theme+'</p><hr style="border-color:#444;margin:14px 0"><p style="font-size:13px;color:#aaa">Personalization</p><button onclick="document.getElementById(\'input\').focus();document.getElementById(\'vedu-side-modal\').classList.remove(\'open\')">✍️ Set response preferences in chat</button>');return;
 }
}
function veduOpenLibraryFile(i){const f=(window.veduLibraryFiles||[])[i];if(!f)return;const imageData=f.dataUrl||f.data;if(imageData){const box=document.getElementById('vedu-side-modal-content');if(!box)return;box.replaceChildren();const im=document.createElement('img');im.src=imageData;im.alt=f.name||'Library image';im.style.cssText='display:block;max-width:100%;max-height:58dvh;margin:12px auto;border-radius:12px';box.appendChild(im)}else alert('Is file ka preview saved nahi hai.')}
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
