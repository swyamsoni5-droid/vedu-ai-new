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
            systemInstruction: 'You are ✦ VEDU AI, created and owned by Shreyansh Soni. Reply naturally in the language spoken by the user. Speak conversational Hindi or English as appropriate.'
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

    try{var _q=String(messages[messages.length-1].text||"");if(/news|khabar|aaj|live|score|weather|price|rate|kaun|kya/i.test(_q)){var _r=await fetch("https://news.google.com/rss/search?q="+encodeURIComponent(_q)+"&hl=hi&gl=IN&ceid=IN:hi");var _t=await _r.text();var _m=[..._t.matchAll(/<title>(.*?)<\/title>/g)].slice(2,7).map(x=>x[1].replace(/<!\[CDATA\[|\]\]>/g,""));if(_m.length)history[history.length-1].parts[0].text+="\n[Live Web: "+_m.join(" | ")+"]"}}catch(_e){}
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


app.get('/vedu-ext.js', (c) => {
  c.header('Content-Type', 'application/javascript; charset=utf-8');
  return c.body(`
(function(){
  if (window.__veduExtLoaded) return;
  window.__veduExtLoaded = true;

  const st = document.createElement("style");
  st.textContent = \`
    #vedu-mem-btn { position:fixed; top:14px; right:64px; z-index:99999; background:#1e1f20; color:#e3e3e3; border:1px solid #444746; border-radius:20px; padding:6px 12px; font-size:12px; font-weight:500; cursor:pointer; box-shadow:0 2px 6px rgba(0,0,0,0.4); }
    #vedu-gems-bar { display:flex; gap:6px; overflow-x:auto; padding:4px 12px 6px; max-width:760px; margin:0 auto; scrollbar-width:none; }
    #vedu-gems-bar::-webkit-scrollbar { display:none; }
    .vedu-gem-pill { background:#1e1f20; color:#c4c7c5; border:1px solid #333537; border-radius:16px; padding:5px 12px; font-size:12.5px; white-space:nowrap; cursor:pointer; }
    .vedu-gem-pill.active { background:#004a77; color:#c2e7ff; border-color:#7fcfff; }
    #vedu-mem-modal { display:none; position:fixed; inset:0; background:rgba(0,0,0,0.78); z-index:100000; align-items:center; justify-content:center; padding:16px; }
    #vedu-mem-box { background:#1e1f20; border:1px solid #333537; border-radius:20px; width:100%; max-width:420px; padding:18px; color:#e3e3e3; font-family:sans-serif; }
    .vedu-mem-item { display:flex; justify-content:space-between; align-items:center; background:#131314; padding:8px 12px; border-radius:10px; margin-top:8px; font-size:13px; gap:8px; }
  \`;
  document.head.appendChild(st);

  const MODES = {
    default: { label: "✨ Default", prompt: "" },
    gym: { label: "💪 Gym Coach", prompt: "Act as a strict Indian Gym Coach. Focus on muscle hypertrophy, fat loss, and Indian diet macros." },
    coder: { label: "💻 Fast Coder", prompt: "Act as a senior developer. Give clean, copy-paste-ready working code." },
    creative: { label: "🎬 Creative Director", prompt: "Act as a cinematic creative director and AI prompt engineer." }
  };
  let curMode = localStorage.getItem("vedu_mode") || "default";

  function getM(){ try { return JSON.parse(localStorage.getItem("vedu_memories") || "[]"); } catch(e){ return []; } }
  function setM(a){ localStorage.setItem("vedu_memories", JSON.stringify(a)); renM(); }
  function addF(f){ f = (f || "").trim(); if (!f) return; const a = getM(); if (!a.includes(f)) { a.push(f); setM(a); } }
  window.delVM = function(i){ const a = getM(); a.splice(i, 1); setM(a); };

  function renM(){
    const l = document.getElementById("vedu-mem-list");
    const b = document.getElementById("vedu-mem-btn");
    const a = getM();
    if (b) b.textContent = "🧠 Memory (" + a.length + ")";
    if (l) l.innerHTML = a.length
      ? a.map((m, i) => "<div class=\"vedu-mem-item\"><span>" + m.replace(/</g, "&lt;") + "</span><button onclick=\"delVM(" + i + ")\" style=\"background:none;border:none;color:#f28b82;cursor:pointer\">🗑️</button></div>").join("")
      : "<div style=\"color:#8e918f;font-size:12px;margin-top:10px\">Koi memory saved nahi hai.</div>";
  }

  const origFetch = window.fetch;
  window.fetch = async function(u, o){
    if (typeof u === "string" && u.includes("/api/chat") || u.includes("/api/stream") && o && o.body) {
      try {
        const d = JSON.parse(o.body);
        if (Array.isArray(d.messages) && d.messages.length) {
          const last = d.messages[d.messages.length - 1];
          const t = String((last && (last.text || last.content)) || "").trim();
          if (/^(yaad rakhna|yaad rakh|remember)/i.test(t)) addF(t.replace(/^(yaad rakhna|yaad rakh|remember that|remember)[:\s,-]*/i, ""));
          const m1 = t.match(/(?:mera naam|my name is|naam)\s+([a-zA-Z]{2,20})(?:\s+hai|\s+hoon|\s+hun|\b)/i);
          if (m1 && m1[1] && !/^(kya|kaun|kaise|kyu|the|a|an|batao|bata)$/i.test(m1[1])) addF("User ka naam " + m1[1] + " hai");
          const m2 = t.match(/(?:mera weight|weight)\s*([0-9]{2,3}\s*kg)/i);
          if (m2 && m2[1]) addF("User ka weight " + m2[1] + " hai");
          d.veduMemories = getM();
          d.veduModePrompt = (MODES[curMode] && MODES[curMode].prompt) || "";
          o.body = JSON.stringify(d);
        }
      } catch(e){}
    }
    return origFetch.apply(this, arguments);
  };

  function mount(){
    if (!document.body) return;
    if (!document.getElementById("vedu-mem-modal")) {
      const md = document.createElement("div");
      md.id = "vedu-mem-modal";
      md.onclick = (e) => { if (e.target === md) md.style.display = "none"; };
      md.innerHTML = "<div id=\"vedu-mem-box\"><div style=\"display:flex;justify-content:space-between;margin-bottom:10px\"><strong>🧠 VEDU AI Memory</strong><button id=\"vedu-mem-x\" style=\"background:none;border:none;color:#9aa0a6;font-size:18px\">✕</button></div><div style=\"display:flex;gap:6px\"><input id=\"vedu-mem-input\" placeholder=\"Mera naam Swyam hai...\" style=\"flex:1;background:#131314;border:1px solid #333537;border-radius:10px;padding:8px;color:#e3e3e3\"><button id=\"vedu-mem-save\" style=\"background:#a8c7fa;color:#062e6f;border:none;border-radius:10px;padding:0 14px;font-weight:600\">Save</button></div><div id=\"vedu-mem-list\" style=\"max-height:200px;overflow-y:auto;margin-top:8px\"></div></div>";
      document.body.appendChild(md);
      document.getElementById("vedu-mem-x").onclick = () => { md.style.display = "none"; };
      document.getElementById("vedu-mem-save").onclick = () => {
        const i = document.getElementById("vedu-mem-input");
        addF(i.value);
        i.value = "";
      };
    }
    if (!document.getElementById("vedu-mem-btn")) {
      const b = document.createElement("button");
      b.id = "vedu-mem-btn";
      b.type = "button";
      b.onclick = () => { renM(); document.getElementById("vedu-mem-modal").style.display = "flex"; };
      document.body.appendChild(b);
      renM();
    }
    const inp = document.getElementById("input");
    const w = inp && inp.parentElement;
    if (w && !document.getElementById("vedu-gems-bar")) {
      const bar = document.createElement("div");
      bar.id = "vedu-gems-bar";
      Object.keys(MODES).forEach((k) => {
        const p = document.createElement("button");
        p.type = "button";
        p.className = "vedu-gem-pill" + (curMode === k ? " active" : "");
        p.textContent = MODES[k].label;
        p.onclick = () => {
          curMode = k;
          localStorage.setItem("vedu_mode", k);
          document.querySelectorAll(".vedu-gem-pill").forEach((x) => x.classList.remove("active"));
          p.classList.add("active");
        };
        bar.appendChild(p);
      });
      w.parentNode.insertBefore(bar, w);
    }
  }
  mount();
  setInterval(mount, 700);
})();
`);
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
<script>
(function(){
  var MODES={default:{label:"✨ Default",prompt:""},gym:{label:"💪 Gym Coach",prompt:"Act as a strict Indian Gym Coach."},coder:{label:"💻 Fast Coder",prompt:"Act as a senior developer."},creative:{label:"🎬 Creative Director",prompt:"Act as a creative director."}};
  var curMode=localStorage.getItem("vedu_mode")||"default";
  function getM(){try{return JSON.parse(localStorage.getItem("vedu_memories")||"[]");}catch(e){return[];}}
  function setM(a){localStorage.setItem("vedu_memories",JSON.stringify(a));renM();}
  function addF(f){f=(f||"").trim();if(!f)return;var a=getM();if(a.indexOf(f)===-1){a.push(f);setM(a);}}
  window.delVM=function(i){var a=getM();a.splice(i,1);setM(a);};
  function renM(){var l=document.getElementById("vedu-mem-list"),b=document.getElementById("vedu-mem-btn"),a=getM();if(b)b.textContent="🧠 Memory ("+a.length+")";if(l)l.innerHTML=a.length?a.map(function(m,i){return"<div class=\"vedu-mem-item\"><span>"+m.replace(/</g,"&lt;")+"</span><button onclick=\"delVM("+i+")\" style=\"background:none;border:none;color:#f28b82;cursor:pointer\">🗑️</button></div>";}).join(""):"<div style=\"color:#8e918f;font-size:12px;margin-top:10px\">Koi memory nahi hai.</div>";}
  var of=window.fetch;
  window.fetch=async function(u,o){if(typeof u==="string"&&u.indexOf("/api/chat")!==-1 || u.indexOf("/api/stream") !== -1&&o&&o.body){try{var d=JSON.parse(o.body);if(Array.isArray(d.messages)&&d.messages.length){var last=d.messages[d.messages.length-1],t=((last&&(last.text||last.content))||"").trim();if(/^(yaad rakhna|yaad rakh|remember)/i.test(t))addF(t.replace(/^(yaad rakhna|yaad rakh|remember that|remember)[:\s,-]*/i,""));var m1=t.match(/(?:mera naam|my name is|main)\s+([a-zA-Z]{2,20})(?:\s+hai|\s+hoon|\s+hun|\b)/i);if(m1&&m1[1]&&!/^(kya|kaun|kaise|kyu|the|a|an|going|here)$/i.test(m1[1]))addF("User ka naam "+m1[1]+" hai");var ms=getM(),mp=(MODES[curMode]&&MODES[curMode].prompt)||"",p="";if(mp)p+="[Mode: "+mp+"] ";if(ms.length)p+="[User Memory: "+ms.join("; ")+"]";if(p){d.veduPrefix=p;o.body=JSON.stringify(d);}}}catch(e){}}return of.apply(this,arguments);};
  setInterval(function(){if(!document.body)return;if(!document.getElementById("vedu-mem-modal")){var md=document.createElement("div");md.id="vedu-mem-modal";md.onclick=function(e){if(e.target===md)md.style.display="none";};md.innerHTML="<div id=\"vedu-mem-box\"><div style=\"display:flex;justify-content:space-between;margin-bottom:10px\"><strong>🧠 VEDU AI Memory</strong><button onclick=\"document.getElementById('vedu-mem-modal').style.display='none'\" style=\"background:none;border:none;color:#9aa0a6;font-size:18px\">✕</button></div><div style=\"display:flex;gap:6px\"><input id=\"vedu-mem-input\" placeholder=\"Mera naam Swyam hai...\" style=\"flex:1;background:#131314;border:1px solid #333537;border-radius:10px;padding:8px;color:#e3e3e3\"><button id=\"vedu-mem-save\" style=\"background:#a8c7fa;color:#062e6f;border:none;border-radius:10px;padding:0 14px;font-weight:600\">Save</button></div><div id=\"vedu-mem-list\" style=\"max-height:200px;overflow-y:auto;margin-top:8px\"></div></div>";document.body.appendChild(md);document.getElementById("vedu-mem-save").onclick=function(){var i=document.getElementById("vedu-mem-input");addF(i.value);i.value="";};}if(!document.getElementById("vedu-mem-btn")){var b=document.createElement("button");b.id="vedu-mem-btn";b.onclick=function(){renM();document.getElementById("vedu-mem-modal").style.display="flex";};document.body.appendChild(b);renM();}var inp=document.getElementById("input"),w=inp&&inp.parentElement;if(w&&!document.getElementById("vedu-gems-bar")){var bar=document.createElement("div");bar.id="vedu-gems-bar";Object.keys(MODES).forEach(function(k){var p=document.createElement("button");p.type="button";p.className="vedu-gem-pill"+(curMode===k?" active":"");p.textContent=MODES[k].label;p.onclick=function(){curMode=k;localStorage.setItem("vedu_mode",k);document.querySelectorAll(".vedu-gem-pill").forEach(function(x){x.classList.remove("active");});p.classList.add("active");};bar.appendChild(p);});w.parentNode.insertBefore(bar,w);}},800);
})();
</script>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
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
@keyframes pulse{50%{opacity:.35}}
.note{text-align:center;color:#888;font-size:11px;margin:9px}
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
<script>
(function(){
  var MODES = {
    default: { label: "✨ Default", prompt: "" },
    gym: { label: "💪 Gym Coach", prompt: "Act as a strict Indian Gym Coach. Focus on muscle building, fat loss, and Indian diet macros." },
    coder: { label: "💻 Fast Coder", prompt: "Act as a senior full-stack developer. Give clean copy-paste-ready working code." },
    creative: { label: "🎬 Creative Director", prompt: "Act as a cinematic creative director and AI prompt engineer." }
  };
  var currentMode = localStorage.getItem("vedu_mode") || "default";
  function getMems(){ try { return JSON.parse(localStorage.getItem("vedu_memories") || "[]"); } catch(e){ return []; } }
  function setMems(arr){ localStorage.setItem("vedu_memories", JSON.stringify(arr)); renderMems(); }
  function addFact(fact){ fact = (fact || "").trim(); if(!fact) return; var arr = getMems(); if(arr.indexOf(fact) === -1){ arr.push(fact); setMems(arr); } }
  window.delVeduMem = function(idx){ var arr = getMems(); arr.splice(idx, 1); setMems(arr); };
  function renderMems(){
    var list = document.getElementById("vedu-mem-list");
    var btn = document.getElementById("vedu-mem-btn");
    var arr = getMems();
    if (btn) btn.textContent = "🧠 Memory (" + arr.length + ")";
    if (!list) return;
    list.innerHTML = arr.length ? arr.map(function(m, i){ return "<div class=\"vedu-mem-item\"><span>" + m.replace(/</g,"&lt;") + "</span><button onclick=\"delVeduMem(" + i + ")\" style=\"background:none;border:none;color:#f28b82;cursor:pointer;\">🗑️</button></div>"; }).join("") : "<div style=\"color:#8e918f;font-size:12px;margin-top:10px;\">Abhi koi memory saved nahi hai.</div>";
  }
  function autoExtractFact(txt){
    if (!txt) return;
    if (/^(yaad rakhna|yaad rakh|remember that|remember)/i.test(txt)) {
      addFact(txt.replace(/^(yaad rakhna|yaad rakh|remember that|remember)[:\s,-]*/i, ""));
    }
    var m1 = txt.match(/(?:mera naam|my name is|i am|main)\s+([a-zA-Z]{2,20})(?:\s+hai|\s+hoon|\s+hun|\b)/i);
    if (m1 && m1[1] && !/^(kya|kaun|kaise|kyu|the|a|an|going|here)$/i.test(m1[1])) {
      addFact("User ka naam " + m1[1] + " hai");
    }
    var m2 = txt.match(/(?:mera weight|my weight is)\s*([0-9]{2,3}\s*kg)/i);
    if (m2 && m2[1]) addFact("User ka weight " + m2[1] + " hai");
  }
  var origFetch = window.fetch;
  window.fetch = async function(url, opts){
    if (typeof url === "string" && url.indexOf("/api/chat") !== -1 || url.indexOf("/api/stream") !== -1 && opts && opts.body) {
      try {
        var data = JSON.parse(opts.body);
        if (Array.isArray(data.messages) && data.messages.length > 0) {
          var last = data.messages[data.messages.length - 1];
          var txt = ((last && (last.text || last.content)) || "").trim();
          autoExtractFact(txt);
          var mems = getMems();
          var modePrompt = (MODES[currentMode] && MODES[currentMode].prompt) || "";
          var prefix = "";
          if (modePrompt) prefix += "[Active Mode: " + modePrompt + "] ";
          if (mems.length) prefix += "[Permanent User Memory - ALWAYS use this info when relevant: " + mems.join("; ") + "]";
          if (prefix) { data.veduPrefix = prefix; opts.body = JSON.stringify(data); }
        }
      } catch(e){}
    }
    return origFetch.apply(this, arguments);
  };
  function mountUI(){
    if (!document.body) return;
    if (!document.getElementById("vedu-mem-modal")) {
      var modal = document.createElement("div");
      modal.id = "vedu-mem-modal";
      modal.onclick = function(e){ if (e.target === modal) modal.style.display = "none"; };
      modal.innerHTML = "<div id=\"vedu-mem-box\"><div style=\"display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;\"><strong style=\"font-size:16px;\">🧠 VEDU AI Memory</strong><button id=\"vedu-mem-close\" style=\"background:none;border:none;color:#9aa0a6;font-size:18px;cursor:pointer;\">✕</button></div><div style=\"font-size:12px;color:#9aa0a6;margin-bottom:10px;\">Jo yahan save hai, VEDU AI har nayi chat mein yaad rakhega.</div><div style=\"display:flex;gap:6px;\"><input id=\"vedu-mem-input\" placeholder=\"Jaise: Mera naam Swyam hai\" style=\"flex:1;background:#131314;border:1px solid #333537;border-radius:10px;padding:8px 10px;color:#e3e3e3;font-size:13px;outline:none;\"><button id=\"vedu-mem-save\" style=\"background:#a8c7fa;color:#062e6f;border:none;border-radius:10px;padding:0 14px;font-weight:600;cursor:pointer;\">Save</button></div><div id=\"vedu-mem-list\" style=\"max-height:220px;overflow-y:auto;margin-top:8px;\"></div></div>";
      document.body.appendChild(modal);
      document.getElementById("vedu-mem-close").onclick = function(){ modal.style.display = "none"; };
      document.getElementById("vedu-mem-save").onclick = function(){
        var inp = document.getElementById("vedu-mem-input");
        addFact(inp.value);
        inp.value = "";
      };
    }
    if (!document.getElementById("vedu-mem-btn")) {
      var mb = document.createElement("button");
      mb.id = "vedu-mem-btn";
      mb.type = "button";
      mb.onclick = function(){ renderMems(); document.getElementById("vedu-mem-modal").style.display = "flex"; };
      document.body.appendChild(mb);
      renderMems();
    }
    var inp = document.getElementById("input");
    var inpWrap = inp && inp.parentElement;
    if (inpWrap && !document.getElementById("vedu-gems-bar")) {
      var bar = document.createElement("div");
      bar.id = "vedu-gems-bar";
      Object.keys(MODES).forEach(function(k){
        var b = document.createElement("button");
        b.type = "button";
        b.className = "vedu-gem-pill" + (currentMode === k ? " active" : "");
        b.textContent = MODES[k].label;
        b.onclick = function(){
          currentMode = k;
          localStorage.setItem("vedu_mode", k);
          document.querySelectorAll(".vedu-gem-pill").forEach(function(x){ x.classList.remove("active"); });
          b.classList.add("active");
        };
        bar.appendChild(b);
      });
      inpWrap.parentNode.insertBefore(bar, inpWrap);
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mountUI);
  else mountUI();
  setInterval(mountUI, 1000);
})();
</script>
</head>
<body>
<div class="app">
<aside class="sidebar" id="sidebar"><div style="display:flex;justify-content:flex-end;margin-bottom:8px"><button type="button" onclick="toggleMenu()" style="background:#2d2f31;color:#fff;border:none;border-radius:50%;width:32px;height:32px;font-size:16px;cursor:pointer">✕</button></div>
<div class="logo">✦ VEDU AI</div>
<button class="new" onclick="newChat()">＋ New chat</button>
<div class="history">Your conversations</div><div id="historyList" class="history-list"></div>
</aside>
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
<div class="bottom">
<div class="img-preview-bar" id="imgPreviewBar"><img id="imgPreviewThumb" src=""/><span id="imgPreviewName" style="font-size:13px;color:#ccc">Photo</span><button type="button" class="img-remove-btn" onclick="clearSelectedImage()">✕</button></div><div class="inputbox"><div class="plus-wrap"><button type="button" class="plus-btn" onclick="toggleAttachMenu()"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg></button><div class="attach-menu" id="attachMenu"><button type="button" class="attach-item" onclick="openGalleryPicker()">🖼️ Gallery / Image</button><button type="button" class="attach-item" onclick="openCameraPicker()">📷 Camera</button><button type="button" class="attach-item" onclick="openDocPicker()">📄 File / PDF</button></div><input type="file" id="docInput" accept=".pdf,.txt,.csv,.json,.js,.py,.html,.md" style="display:none" onchange="handleDocFile(event)"/><input type="file" id="galleryInput" accept="image/*" style="display:none" onchange="handleImageFile(event)"/><input type="file" id="cameraInput" accept="image/*" capture="environment" style="display:none" onchange="handleImageFile(event)"/></div>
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
 document.getElementById('sidebar').classList.remove('open');
 chat.scrollTop=999999;
}

renderChatList();

function toggleMenu(){
 document.getElementById('sidebar').classList.toggle('open');
}
function newChat(){
 saveCurrentChat();
 history=[];
 currentChatId=null;
 chat.innerHTML='';
 welcome.style.display='block';
 document.getElementById('sidebar').classList.remove('open');
}
async function _checkImg(){const t=input.value.trim();if(/(draw|generate|create|banao|dikhao|imagine).*(image|photo|pic|picture|tasveer|art|wallpaper|bike|car|boy|girl)|(image|photo|pic|picture|tasveer).*(draw|generate|create|banao|dikhao)|^(draw|imagine)\b/i.test(t)){welcome.style.display="none";addMessage(t,"user");input.value="";const b=addMessage("🎨 Photo bana raha hoon...","bot");const u="https://image.pollinations.ai/prompt/"+encodeURIComponent(t)+"?width=768&height=768&nologo=true&seed="+Math.floor(Math.random()*99999);const im=document.createElement("img");im.src=u;im.style.cssText="max-width:100%;border-radius:14px;display:block;margin-bottom:8px";const a=document.createElement("a");a.href=u;a.download="vedu-ai.jpg";a.target="_blank";a.textContent="⬇ Download Photo";a.style.cssText="display:inline-block;padding:6px 12px;background:#282a2c;color:#8ab4f8;border-radius:8px;text-decoration:none;font-size:13px";im.onload=()=>{b.textContent="";b.appendChild(im);b.appendChild(a);if(typeof saveCurrentChat==="function")saveCurrentChat()};im.onerror=()=>{b.textContent="Photo load nahi ho payi."};return true}return false}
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
  regenerate,'regen');

 bar.append(copy,like,dislike,regen);
 div.after(bar);
}

async function regenerate(){
 if(sendButton.disabled || !history.length)return;
 if(history[history.length-1].role==='model')history.pop();
 if(!history.length || history[history.length-1].role!=='user')return;
 const last=chat.lastElementChild;
 if(last)last.remove();
 saveCurrentChat();
 await requestReply();
}

async function requestReply(){
 sendButton.disabled=true;
 sendButton.style.display='none';
 document.getElementById('stop').style.display='flex';
 requestController=new AbortController();
 const loading=addMessage('','bot typing');
 let reply='';
 try{
  const result=await fetch('/api/stream',{
   method:'POST',
   headers:{'Content-Type':'application/json'},
   body:JSON.stringify({messages:history}),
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
    const a=document.createElement("a");a.href=u;a.download="vedu-ai.jpg";a.target="_blank";a.textContent="⬇ Download Photo";a.style.cssText="display:inline-block;padding:6px 12px;background:#282a2c;color:#8ab4f8;border-radius:8px;text-decoration:none;font-size:13px";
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
    setup: {model:'models/gemini-3.1-flash-live-preview'}
   }));
  };

  liveSocket.onmessage = async (event) => {
   const msg = JSON.parse(event.data);

   if(msg.setupComplete) {
    voiceStatus('VEDU Listening...');
    await startLiveMic();
   }

   if(msg.serverContent && msg.serverContent.interrupted) {
    stopLiveAudio();
    voiceStatus('VEDU Listening...');
   }

   const parts = msg.serverContent?.modelTurn?.parts || [];
   for(const part of parts) {
    const audio = part.inlineData || part.inline_data;
    if(audio && audio.data) playLiveAudio(audio.data);
   }

   if(msg.serverContent?.turnComplete) {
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
  micProcessor = audioContext.createScriptProcessor(4096, 1, 1);
  micGain = audioContext.createGain();
  micGain.gain.value = 0;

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


/* Fast Chrome Speech-to-Text & Voice Reply Engine */
let veduRec = null;
let veduIsListening = false;

function startVeduSpeech() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    voiceStatus("Browser mic support nahi hai");
    return;
  }
  if (veduRec) { try { veduRec.abort(); } catch(e){} }

  veduRec = new SR();
  veduRec.lang = "hi-IN";
  veduRec.interimResults = true;
  veduRec.continuous = false;

  veduRec.onstart = () => {
    veduIsListening = true;
    voiceStatus("VEDU Listening...");
    const sub = document.querySelector(".voice-sub");
    if (sub) sub.innerText = "Boliye, main sun raha hoon...";
  };

  veduRec.onresult = async (event) => {
    let interim = "";
    let finalTxt = "";
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const t = event.results[i][0].transcript;
      if (event.results[i].isFinal) finalTxt += t;
      else interim += t;
    }
    const sub = document.querySelector(".voice-sub");
    if (sub) sub.innerText = finalTxt || interim;

    if (finalTxt.trim()) {
      veduIsListening = false;
      voiceStatus("VEDU Thinking...");
      await askVeduByVoice(finalTxt.trim());
    }
  };

  veduRec.onerror = (e) => {
    veduIsListening = false;
    voiceStatus("Mic Error: " + e.error);
  };

  veduRec.onend = () => {
    veduIsListening = false;
  };

  veduRec.start();
}

async function askVeduByVoice(userText) {
  try {
    window.speechSynthesis.cancel();
    history.push({ role: "user", text: userText });
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: history })
    });
    const data = await res.json();
    const reply = data.reply || data.error || "Koi jawab nahi mila.";
    history.push({ role: "model", text: reply });

    const sub = document.querySelector(".voice-sub");
    if (sub) sub.innerText = reply.slice(0, 140) + (reply.length > 140 ? "..." : "");
    voiceStatus("VEDU Speaking...");

    const clean = reply.replace(/[*#_\`]/g, "");
    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = "hi-IN";
    utter.rate = 1.05;
    utter.onend = () => {
      if (document.getElementById("voiceScreen").classList.contains("open")) {
        startVeduSpeech();
      }
    };
    window.speechSynthesis.speak(utter);
  } catch (err) {
    voiceStatus("Connection error");
  }
}

openVoiceMode = function() {
  document.getElementById("voiceScreen").classList.add("open");
  startVeduSpeech();
};

toggleVoiceMic = function() {
  window.speechSynthesis.cancel();
  if (veduIsListening && veduRec) {
    veduRec.stop();
    voiceStatus("Mic Paused");
  } else {
    startVeduSpeech();
  }
};

closeVoiceMode = function() {
  window.speechSynthesis.cancel();
  if (veduRec) { try { veduRec.abort(); } catch(e){} }
  veduIsListening = false;
  document.getElementById("voiceScreen").classList.remove("open");
};

let selectedImage=null;function toggleAttachMenu(){document.getElementById("attachMenu").classList.toggle("open")}document.addEventListener("click",e=>{if(!e.target.closest(".plus-wrap")){let m=document.getElementById("attachMenu");if(m)m.classList.remove("open")}});function openGalleryPicker(){document.getElementById("attachMenu").classList.remove("open");document.getElementById("galleryInput").click()}function openCameraPicker(){document.getElementById("attachMenu").classList.remove("open");document.getElementById("cameraInput").click()}function clearSelectedImage(){selectedImage=null;document.getElementById("imgPreviewBar").classList.remove("show");document.getElementById("imgPreviewThumb").src=""}
function handleImageFile(ev){let f=ev.target.files[0];if(!f)return;let r=new FileReader();r.onload=e=>{let i=new Image();i.onload=()=>{let cv=document.createElement("canvas"),w=i.width,h=i.height,m=1024;if(w>m||h>m){if(w>h){h=Math.round(h*m/w);w=m}else{w=Math.round(w*m/h);h=m}}cv.width=w;cv.height=h;cv.getContext("2d").drawImage(i,0,0,w,h);let u=cv.toDataURL("image/jpeg",0.85);selectedImage={mimeType:"image/jpeg",data:u.split(",")[1],dataUrl:u};document.getElementById("imgPreviewThumb").src=u;document.getElementById("imgPreviewName").textContent=f.name||"Camera Photo";document.getElementById("imgPreviewBar").classList.add("show")};i.src=e.target.result};r.readAsDataURL(f);ev.target.value=""}const origSendMessage=sendMessage;sendMessage=async function(){if(!selectedImage)return origSendMessage();let t=input.value.trim()||"Is photo ke baare me batao";if(sendButton.disabled)return;welcome.style.display="none";let d=addMessage(t,"user");if(d){let im=document.createElement("img");im.src=selectedImage.dataUrl;im.className="chat-img-thumb";d.prepend(im)}history.push({role:"user",text:t,image:{mimeType:selectedImage.mimeType,data:selectedImage.data}});clearSelectedImage();if(typeof saveCurrentChat==="function")saveCurrentChat();input.value="";await requestReply();input.focus()};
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
    getAuth, onAuthStateChanged, GoogleAuthProvider, signInWithPopup,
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
    try {
      await signInWithPopup(auth, provider);
    } catch (e) {
      errEl.textContent = e.message.replace('Firebase: ', '');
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
    const avatarBtn = document.getElementById('gemini-avatar-btn');
    const menu = document.getElementById('gemini-profile-menu');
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
<div id="vedu-mem-modal" onclick="if(event.target===this)this.style.display='none'">
  <div id="vedu-mem-box">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
      <strong style="font-size:16px;">🧠 VEDU AI Memory</strong>
      <button onclick="document.getElementById('vedu-mem-modal').style.display='none'" style="background:none;border:none;color:#9aa0a6;font-size:18px;cursor:pointer;">✕</button>
    </div>
    <div style="font-size:12px;color:#9aa0a6;margin-bottom:10px;">Jo yahan save hai, VEDU AI har nayi chat mein yaad rakhega (ya chat mein "yaad rakhna..." likho).</div>
    <div style="display:flex;gap:6px;">
      <input id="vedu-mem-input" placeholder="Nayi baat save karo..." style="flex:1;background:#131314;border:1px solid #333537;border-radius:10px;padding:8px 10px;color:#e3e3e3;font-size:13px;outline:none;">
      <button onclick="addVeduMem()" style="background:#a8c7fa;color:#062e6f;border:none;border-radius:10px;padding:0 14px;font-weight:600;cursor:pointer;">Save</button>
    </div>
    <div id="vedu-mem-list" style="max-height:220px;overflow-y:auto;margin-top:8px;"></div>
  </div>
</div>
<script>
(function(){
  const MODES = {
    default: { label: "✨ Default", prompt: "" },
    gym: { label: "💪 Gym Coach", prompt: "Act as a strict, practical Indian Gym & Nutrition Coach. Focus on muscle hypertrophy, fat loss, Indian diet macros, and workout form. Keep advice direct and actionable." },
    coder: { label: "💻 Fast Coder", prompt: "Act as a senior full-stack developer. Give clean, copy-paste-ready working code with minimal fluff and exact commands." },
    creative: { label: "🎬 Creative Director", prompt: "Act as a cinematic creative director and AI prompt engineer. Craft vivid, high-impact visual prompts, hooks, and scripts." }
  };
  let currentMode = localStorage.getItem("vedu_mode") || "default";
  function getMems(){ try { return JSON.parse(localStorage.getItem("vedu_memories") || "[]"); } catch(e){ return []; } }
  function setMems(arr){ localStorage.setItem("vedu_memories", JSON.stringify(arr)); renderMems(); }
  window.addVeduMem = function(){
    const inp = document.getElementById("vedu-mem-input");
    const val = (inp.value || "").trim();
    if(!val) return;
    const arr = getMems();
    if(!arr.includes(val)) arr.push(val);
    setMems(arr);
    inp.value = "";
  };
  window.delVeduMem = function(idx){
    const arr = getMems();
    arr.splice(idx, 1);
    setMems(arr);
  };
  function renderMems(){
    const list = document.getElementById("vedu-mem-list");
    const btn = document.getElementById("vedu-mem-btn");
    const arr = getMems();
    if(btn) btn.textContent = "🧠 Memory (" + arr.length + ")";
    if(!list) return;
    list.innerHTML = arr.length ? arr.map((m, i) => "<div class='vedu-mem-item'><span>" + m.replace(/</g,"&lt;") + "</span><button onclick='delVeduMem(" + i + ")' style='background:none;border:none;color:#f28b82;cursor:pointer;'>🗑️</button></div>").join("") : "<div style='color:#8e918f;font-size:12px;margin-top:10px;'>Abhi koi memory saved nahi hai.</div>";
  }
  function initUI(){
    const inpWrap = document.querySelector("div:has(> #input)");
    if(inpWrap && !document.getElementById("vedu-gems-bar")){
      const bar = document.createElement("div");
      bar.id = "vedu-gems-bar";
      Object.keys(MODES).forEach(k => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "vedu-gem-pill" + (currentMode === k ? " active" : "");
        b.textContent = MODES[k].label;
        b.onclick = () => {
          currentMode = k;
          localStorage.setItem("vedu_mode", k);
          document.querySelectorAll(".vedu-gem-pill").forEach(x => x.classList.remove("active"));
          b.classList.add("active");
        };
        bar.appendChild(b);
      });
      inpWrap.parentNode.insertBefore(bar, inpWrap);
    }
    const prof = document.getElementById("gemini-profile-wrap") || document.querySelector("header button:last-child, .header button:last-child, nav button:last-child");
    if(prof && !document.getElementById("vedu-mem-btn")){
      const mb = document.createElement("button");
      mb.id = "vedu-mem-btn";
      mb.type = "button";
      mb.onclick = () => { renderMems(); document.getElementById("vedu-mem-modal").style.display = "flex"; };
      prof.parentNode.insertBefore(mb, prof);
      renderMems();
    }
  }
  setInterval(initUI, 800);
  const origFetch = window.fetch;
  window.fetch = async function(url, opts){
    if(typeof url === "string" && url.includes("/api/chat") || url.includes("/api/stream") && opts && opts.body){
      try {
        const data = JSON.parse(opts.body);
        if(Array.isArray(data.messages) && data.messages.length > 0){
          const last = data.messages[data.messages.length - 1];
          const txt = (last && (last.text || last.content) || "").trim();
          if(/^(yaad rakhna|yaad rakh|remember that|remember)/i.test(txt)){
            const fact = txt.replace(/^(yaad rakhna|yaad rakh|remember that|remember)[:s,-]*/i, "").trim();
            if(fact){
              const arr = getMems();
              if(!arr.includes(fact)){ arr.push(fact); setMems(arr); }
            }
          }
          const mems = getMems();
          const modePrompt = (MODES[currentMode] && MODES[currentMode].prompt) || "";
          let prefix = "";
          if(modePrompt) prefix += "[Active Mode Instruction: " + modePrompt + "]
";
          if(mems.length) prefix += "[User Saved Memories - always remember these facts about the user: " + mems.join("; ") + "]
";
          if(prefix){ data.veduPrefix = prefix; opts.body = JSON.stringify(data); }
        }
      } catch(e){}
    }
    return origFetch.apply(this, arguments);
  };
})();

(function(){
  if (window.__veduMemInit) return;
  window.__veduMemInit = true;
  var st = document.createElement("style");
  st.textContent = "#vedu-gems-bar{display:flex;gap:6px;overflow-x:auto;padding:4px 12px 6px;max-width:760px;margin:0 auto;scrollbar-width:none}#vedu-gems-bar::-webkit-scrollbar{display:none}.vedu-gem-pill{background:#1e1f20;color:#c4c7c5;border:1px solid #333537;border-radius:16px;padding:5px 12px;font-size:12.5px;white-space:nowrap;cursor:pointer}.vedu-gem-pill.active{background:#004a77;color:#c2e7ff;border-color:#7fcfff}#vedu-mem-btn{position:fixed;top:14px;right:64px;z-index:9998;background:#1e1f20;color:#c4c7c5;border:1px solid #333537;border-radius:20px;padding:5px 11px;font-size:12px;cursor:pointer}#vedu-mem-modal{display:none;position:fixed;inset:0;background:rgba(0,0,0,0.75);z-index:99999;align-items:center;justify-content:center;padding:16px}#vedu-mem-box{background:#1e1f20;border:1px solid #333537;border-radius:20px;width:100%;max-width:420px;padding:18px;color:#e3e3e3}.vedu-mem-item{display:flex;justify-content:space-between;align-items:center;background:#131314;padding:8px 12px;border-radius:10px;margin-top:8px;font-size:13px;gap:8px}";
  document.head.appendChild(st);
  var modal = document.createElement("div");
  modal.id = "vedu-mem-modal";
  modal.onclick = function(e){ if (e.target === modal) modal.style.display = "none"; };
  modal.innerHTML = "<div id=\"vedu-mem-box\"><div style=\"display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;\"><strong style=\"font-size:16px;\">🧠 VEDU AI Memory</strong><button id=\"vedu-mem-close\" style=\"background:none;border:none;color:#9aa0a6;font-size:18px;cursor:pointer;\">✕</button></div><div style=\"font-size:12px;color:#9aa0a6;margin-bottom:10px;\">Jo yahan save hai, VEDU AI har nayi chat mein yaad rakhega (ya chat mein yaad rakhna... likho).</div><div style=\"display:flex;gap:6px;\"><input id=\"vedu-mem-input\" placeholder=\"Nayi baat save karo...\" style=\"flex:1;background:#131314;border:1px solid #333537;border-radius:10px;padding:8px 10px;color:#e3e3e3;font-size:13px;outline:none;\"><button id=\"vedu-mem-save\" style=\"background:#a8c7fa;color:#062e6f;border:none;border-radius:10px;padding:0 14px;font-weight:600;cursor:pointer;\">Save</button></div><div id=\"vedu-mem-list\" style=\"max-height:220px;overflow-y:auto;margin-top:8px;\"></div></div>";
  document.body.appendChild(modal);
  var MODES = { default: { label: "✨ Default", prompt: "" }, gym: { label: "💪 Gym Coach", prompt: "Act as a strict Indian Gym Coach. Focus on hypertrophy, fat loss, and Indian diet macros." }, coder: { label: "💻 Fast Coder", prompt: "Act as a senior developer. Give clean copy-paste working code." }, creative: { label: "🎬 Creative Director", prompt: "Act as a cinematic creative director and AI prompt engineer." } };
  var currentMode = localStorage.getItem("vedu_mode") || "default";
  function getMems(){ try { return JSON.parse(localStorage.getItem("vedu_memories") || "[]"); } catch(e){ return []; } }
  function setMems(arr){ localStorage.setItem("vedu_memories", JSON.stringify(arr)); renderMems(); }
  window.delVeduMem = function(idx){ var arr = getMems(); arr.splice(idx, 1); setMems(arr); };
  function renderMems(){
    var list = document.getElementById("vedu-mem-list");
    var btn = document.getElementById("vedu-mem-btn");
    var arr = getMems();
    if (btn) btn.textContent = "🧠 Memory (" + arr.length + ")";
    if (!list) return;
    list.innerHTML = arr.length ? arr.map(function(m, i){ return "<div class=\"vedu-mem-item\"><span>" + m.replace(/</g,"&lt;") + "</span><button onclick=\"delVeduMem(" + i + ")\" style=\"background:none;border:none;color:#f28b82;cursor:pointer;\">🗑️</button></div>"; }).join("") : "<div style=\"color:#8e918f;font-size:12px;margin-top:10px;\">Abhi koi memory saved nahi hai.</div>";
  }
  document.getElementById("vedu-mem-close").onclick = function(){ modal.style.display = "none"; };
  document.getElementById("vedu-mem-save").onclick = function(){
    var inp = document.getElementById("vedu-mem-input");
    var val = (inp.value || "").trim();
    if (!val) return;
    var arr = getMems();
    if (arr.indexOf(val) === -1) arr.push(val);
    setMems(arr);
    inp.value = "";
  };
  var mb = document.createElement("button");
  mb.id = "vedu-mem-btn";
  mb.type = "button";
  mb.onclick = function(){ renderMems(); modal.style.display = "flex"; };
  document.body.appendChild(mb);
  renderMems();
  setInterval(function(){
    var inp = document.getElementById("input");
    var inpWrap = inp && inp.parentElement;
    if (inpWrap && !document.getElementById("vedu-gems-bar")) {
      var bar = document.createElement("div");
      bar.id = "vedu-gems-bar";
      Object.keys(MODES).forEach(function(k){
        var b = document.createElement("button");
        b.type = "button";
        b.className = "vedu-gem-pill" + (currentMode === k ? " active" : "");
        b.textContent = MODES[k].label;
        b.onclick = function(){
          currentMode = k;
          localStorage.setItem("vedu_mode", k);
          document.querySelectorAll(".vedu-gem-pill").forEach(function(x){ x.classList.remove("active"); });
          b.classList.add("active");
        };
        bar.appendChild(b);
      });
      inpWrap.parentNode.insertBefore(bar, inpWrap);
    }
  }, 600);
  var origFetch = window.fetch;
  window.fetch = async function(url, opts){
    if (typeof url === "string" && url.indexOf("/api/chat") !== -1 || url.indexOf("/api/stream") !== -1 && opts && opts.body) {
      try {
        var data = JSON.parse(opts.body);
        if (Array.isArray(data.messages) && data.messages.length > 0) {
          var last = data.messages[data.messages.length - 1];
          var txt = ((last && (last.text || last.content)) || "").trim();
          if (/^(yaad rakhna|yaad rakh|remember that|remember)/i.test(txt)) {
            var fact = txt.replace(/^(yaad rakhna|yaad rakh|remember that|remember)[:\s,-]*/i, "").trim();
            if (fact) { var arr = getMems(); if (arr.indexOf(fact) === -1) { arr.push(fact); setMems(arr); } }
          }
          var mems = getMems();
          var modePrompt = (MODES[currentMode] && MODES[currentMode].prompt) || "";
          var prefix = "";
          if (modePrompt) prefix += "[Active Mode: " + modePrompt + "] ";
          if (mems.length) prefix += "[Remember these facts about the user: " + mems.join("; ") + "]";
          if (prefix) { data.veduPrefix = prefix; opts.body = JSON.stringify(data); }
        }
      } catch(e){}
    }
    return origFetch.apply(this, arguments);
  };
})();
</script>

<script src="/vedu-ext.js"></script>
</body>

</html>`));

serve({
  fetch: app.fetch,
  port: 3000
}, (info) => {
  console.log('VEDU AI running on port ' + info.port);
});
