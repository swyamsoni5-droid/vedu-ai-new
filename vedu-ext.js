(function () {
  if (window.__VEDU_EXT_V8__) return;
  window.__VEDU_EXT_V8__ = true;

  const style = document.createElement('style');
  style.textContent = `
    /* 1. Designer Classic Top Header Fix */
    .top {
      min-height: 62px !important;
      height: 62px !important;
      padding: 0 14px !important;
      display: flex !important;
      align-items: center !important;
      justify-content: space-between !important;
      background: rgba(20, 22, 34, 0.94) !important;
      backdrop-filter: blur(14px) !important;
      border-bottom: 1px solid rgba(167, 139, 250, 0.2) !important;
      position: sticky !important;
      top: 0 !important;
      z-index: 900 !important;
      flex-shrink: 0 !important;
    }
    .top .menu {
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      width: 40px !important;
      height: 40px !important;
      border-radius: 12px !important;
      font-size: 20px !important;
      color: #e4e7f5 !important;
    }
    .top .topname {
      font-size: 18px !important;
      font-weight: 700 !important;
      letter-spacing: 0.4px !important;
      background: linear-gradient(95deg, #9bb8ff 0%, #c9a0ff 55%, #f0abfc 100%) !important;
      -webkit-background-clip: text !important;
      -webkit-text-fill-color: transparent !important;
    }

    /* 2. Dropdown menu overlap fix */
    [role="menu"], .dropdown, .menu-popup, #chatMenu, #moreMenu {
      background: #1a1d2e !important;
      backdrop-filter: none !important;
      z-index: 9998 !important;
      border: 1px solid rgba(167, 139, 250, 0.35) !important;
      box-shadow: 0 14px 36px rgba(0, 0, 0, 0.82) !important;
    }

    /* 3. Markdown & Code Copy Box */
    .vedu-md { line-height: 1.65; word-break: break-word; }
    .vedu-md p { margin: 0 0 10px 0; }
    .vedu-md p:last-child { margin-bottom: 0; }
    .vedu-md h1, .vedu-md h2, .vedu-md h3 { margin: 14px 0 8px 0; font-weight: 700; color: #e2d9ff; }
    .vedu-md ul, .vedu-md ol { margin: 6px 0 10px 0; padding-left: 22px; }
    .vedu-md li { margin-bottom: 4px; }
    .vedu-md strong { color: #ffffff; font-weight: 700; }
    .vedu-md code.vedu-inline {
      background: rgba(167, 139, 250, 0.16); color: #e9d5ff;
      padding: 2px 6px; border-radius: 5px; font-family: ui-monospace, monospace; font-size: 0.9em;
    }
    .vedu-code-wrap {
      margin: 10px 0; border-radius: 10px; overflow: hidden;
      background: #0f111a; border: 1px solid rgba(167, 139, 250, 0.25);
    }
    .vedu-code-head {
      display: flex; justify-content: space-between; align-items: center;
      padding: 6px 12px; background: #191c2b; color: #aeb2c0; font-size: 12px;
    }
    .vedu-copy-btn {
      background: rgba(167, 139, 250, 0.18); color: #e9d5ff; border: none;
      border-radius: 6px; padding: 3px 10px; font-size: 12px; cursor: pointer;
    }
    .vedu-code-wrap pre {
      margin: 0; padding: 12px; overflow-x: auto; color: #eceef2;
      font-family: ui-monospace, monospace; font-size: 13px; line-height: 1.5;
    }

    /* 4. Designer Classic Welcome Cards */
    .welcome { padding: 0 16px !important; margin-top: 6vh !important; }
    .welcome > h1, .welcome > p { display: none !important; }
    #vedu-home-stage {
      width: 100%; max-width: 640px; margin: 0 auto;
      display: flex; flex-direction: column; align-items: center;
    }
    .vedu-hero-badge {
      font-size: 11px; font-weight: 600; letter-spacing: 1.2px; text-transform: uppercase;
      color: #c4b5fd; background: rgba(139, 92, 246, 0.14);
      border: 1px solid rgba(167, 139, 250, 0.32);
      padding: 4px 12px; border-radius: 999px; margin-bottom: 12px;
    }
    .vedu-hero-title {
      font-size: 28px; font-weight: 700; margin: 0 0 6px 0; text-align: center;
      letter-spacing: -0.3px;
      background: linear-gradient(95deg, #9bb8ff 0%, #c9a0ff 52%, #e6bcf5 100%);
      -webkit-background-clip: text; -webkit-text-fill-color: transparent;
    }
    .vedu-hero-sub { font-size: 14px; color: #9ea4b8; margin: 0 0 22px 0; text-align: center; }
    .vedu-cards-grid {
      display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; width: 100%;
    }
    .vedu-glow-card {
      text-align: left; position: relative; overflow: hidden;
      background: linear-gradient(155deg, rgba(30, 33, 52, 0.96), rgba(18, 20, 32, 0.99));
      border: 1px solid rgba(167, 139, 250, 0.34);
      border-radius: 18px; padding: 15px; color: #eceef2; cursor: pointer;
      box-shadow: 0 8px 26px rgba(124, 58, 237, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.1);
      transition: transform 0.15s ease, border-color 0.2s ease, box-shadow 0.2s ease;
    }
    .vedu-glow-card:active {
      transform: scale(0.97);
      border-color: rgba(196, 181, 253, 0.9);
      box-shadow: 0 8px 30px rgba(139, 92, 246, 0.35);
    }
    .vedu-card-icon {
      width: 32px; height: 32px; border-radius: 10px; display: inline-flex;
      align-items: center; justify-content: center; font-size: 16px; margin-bottom: 10px;
      background: linear-gradient(135deg, rgba(139, 92, 246, 0.28), rgba(99, 102, 241, 0.18));
      border: 1px solid rgba(167, 139, 250, 0.38);
    }
    .vedu-card-title { font-size: 14px; font-weight: 600; color: #f4f6fb; margin: 0 0 4px 0; }
    .vedu-card-desc { font-size: 12px; line-height: 1.38; color: #9aa0b6; margin: 0; }

    /* 5. Sidebar [S] Profile Popup & Classic Styling */
    .vedu-s-styled {
      background: linear-gradient(135deg, #6d28d9, #4f46e5) !important;
      color: #ffffff !important;
      border: 1px solid rgba(196, 181, 253, 0.6) !important;
      box-shadow: 0 4px 16px rgba(124, 58, 237, 0.45) !important;
      font-weight: 700 !important;
      cursor: pointer !important;
    }
    #vedu-s-popup {
      position: fixed; bottom: 76px; left: 16px; width: 250px; z-index: 100960;
      background: #1a1d2e; border: 1px solid rgba(167, 139, 250, 0.45);
      border-radius: 16px; padding: 14px; color: #f1f3f9;
      box-shadow: 0 16px 40px rgba(0, 0, 0, 0.8); font-size: 13px;
    }
    #vedu-s-popup button {
      width: 100%; margin-top: 8px; padding: 9px 12px; border-radius: 10px;
      border: 1px solid rgba(167, 139, 250, 0.3); background: rgba(139, 92, 246, 0.22);
      color: #fff; cursor: pointer; font-weight: 600; text-align: left;
    }
    .vedu-mic-active {
      box-shadow: 0 0 0 3px rgba(167, 139, 250, 0.85) !important;
      background: rgba(139, 92, 246, 0.42) !important;
      border-radius: 50% !important;
    }
  `;
  document.head.appendChild(style);

  function escHtml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function renderVeduMarkdown(raw) {
    const codeBlocks = [];
    let text = String(raw || '').replace(/\r\n/g, '\n');
    text = text.replace(/```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g, function (_, lang, code) {
      const idx = codeBlocks.length;
      codeBlocks.push(
        '<div class="vedu-code-wrap"><div class="vedu-code-head"><span>' +
        escHtml((lang || 'code').toUpperCase()) +
        '</span><button type="button" class="vedu-copy-btn">Copy</button></div><pre><code>' +
        escHtml(code.replace(/\n$/, '')) + '</code></pre></div>'
      );
      return '\n@@VEDU_CODE_' + idx + '@@\n';
    });
    text = escHtml(text)
      .replace(/`([^`\n]+)`/g, '<code class="vedu-inline">$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
    const lines = text.split('\n');
    const out = [];
    function cells(row) {
      return row.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(function (cell) { return cell.trim(); });
    }
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const next = lines[i + 1] || '';
      if (line.indexOf('|') !== -1 && /^\s*\|?\s*:?-{3,}/.test(next) && next.indexOf('|') !== -1) {
        const headers = cells(line);
        i++;
        let table = '<table><thead><tr>' + headers.map(function (cell) { return '<th>' + cell + '</th>'; }).join('') + '</tr></thead><tbody>';
        while (i + 1 < lines.length && lines[i + 1].indexOf('|') !== -1 && lines[i + 1].trim()) {
          i++;
          const row = cells(lines[i]);
          table += '<tr>' + headers.map(function (_, col) { return '<td>' + (row[col] || '') + '</td>'; }).join('') + '</tr>';
        }
        out.push(table + '</tbody></table>');
        continue;
      }
      const m = line.trim().match(/^@@VEDU_CODE_(\d+)@@$/);
      if (m) out.push(codeBlocks[Number(m[1])]);
      else if (/^###\s+/.test(line)) out.push('<h3>' + line.replace(/^###\s+/, '') + '</h3>');
      else if (/^##\s+/.test(line)) out.push('<h2>' + line.replace(/^##\s+/, '') + '</h2>');
      else if (/^#\s+/.test(line)) out.push('<h1>' + line.replace(/^#\s+/, '') + '</h1>');
      else if (/^[-*•]\s+/.test(line)) out.push('<p>• ' + line.replace(/^[-*•]\s+/, '') + '</p>');
      else out.push(line.trim() ? '<p>' + line + '</p>' : '');
    }
    return out.join('');
  }

  let activeRec = null;
  function toggleVoiceInput(micBtn) {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      alert('Voice typing ke liye Google Chrome use karein.');
      return;
    }
    if (activeRec) {
      activeRec.stop();
      activeRec = null;
      if (micBtn) micBtn.classList.remove('vedu-mic-active');
      return;
    }
    const rec = new SpeechRec();
    rec.lang = 'hi-IN';
    rec.interimResults = true;
    activeRec = rec;
    if (micBtn) micBtn.classList.add('vedu-mic-active');
    const inputEl = document.getElementById('input') || document.querySelector('textarea, input[type="text"]');
    rec.onresult = function (ev) {
      let txt = '';
      for (let i = 0; i < ev.results.length; i++) txt += ev.results[i][0].transcript;
      if (inputEl) {
        inputEl.value = txt;
        inputEl.dispatchEvent(new Event('input', { bubbles: true }));
      }
    };
    rec.onend = function () {
      activeRec = null;
      if (micBtn) micBtn.classList.remove('vedu-mic-active');
    };
    rec.onerror = function (err) {
      activeRec = null;
      if (micBtn) micBtn.classList.remove('vedu-mic-active');
      alert('Address bar ke lock icon se Microphone Allow karein (' + err.error + ')');
    };
    rec.start();
  }

  function openProfilePopup() {
    const existing = document.getElementById('vedu-s-popup');
    if (existing) { existing.remove(); return; }
    const pop = document.createElement('div');
    pop.id = 'vedu-s-popup';
    pop.innerHTML =
      '<div style="font-weight:700;color:#c9a0ff;font-size:15px;">Shreyansh Soni</div>' +
      '<div style="font-size:11px;color:#9ea4b8;margin-top:2px;">Owner • VEDU AI</div>' +
      '<button type="button" id="vedu-s-new">✨ Start New Chat</button>' +
      '<button type="button" id="vedu-s-out" style="background:rgba(239,68,68,0.22);border-color:rgba(239,68,68,0.45);">🚪 Sign Out</button>';
    document.body.appendChild(pop);
    document.getElementById('vedu-s-new').onclick = function () {
      pop.remove();
      const newBtn = Array.from(document.querySelectorAll('button, div, a')).find(function (b) {
        return /new chat/i.test(b.textContent || '');
      });
      if (newBtn) newBtn.click(); else location.reload();
    };
    document.getElementById('vedu-s-out').onclick = function () {
      localStorage.clear();
      sessionStorage.clear();
      if (window.firebase && firebase.auth) { firebase.auth().signOut(); }
      location.reload();
    };
  }

  window.veduOpenProfilePopup = openProfilePopup;

  document.addEventListener('click', function (e) {
    const sPop = document.getElementById('vedu-s-popup');
    if (sPop && !e.target.closest('#vedu-s-popup') && (e.target.textContent || '').trim() !== 'S') {
      sPop.remove();
    }

    const copyBtn = e.target.closest('.vedu-copy-btn');
    if (copyBtn) {
      const pre = copyBtn.closest('.vedu-code-wrap') && copyBtn.closest('.vedu-code-wrap').querySelector('pre');
      if (pre) {
        navigator.clipboard.writeText(pre.innerText).then(function () {
          copyBtn.textContent = 'Copied!';
          setTimeout(function () { copyBtn.textContent = 'Copy'; }, 1500);
        });
      }
      return;
    }

    const card = e.target.closest('.vedu-glow-card');
    if (card) {
      const inputEl = document.getElementById('input') || document.querySelector('textarea, input[type="text"]');
      const sendBtn = document.getElementById('send');
      if (!inputEl) return;
      inputEl.value = card.getAttribute('data-prompt') || '';
      inputEl.dispatchEvent(new Event('input', { bubbles: true }));
      inputEl.focus();
      if (card.getAttribute('data-send') === '1' && sendBtn) {
        setTimeout(function () { sendBtn.click(); }, 80);
      }
      return;
    }

    const sButton = e.target.closest('.vedu-side-account');
    if (sButton) {
      e.preventDefault();
      e.stopPropagation();
      openProfilePopup();
      return;
    }

  }, true);

  function updateUI() {
    document.querySelectorAll('button, div, span').forEach(function (el) {
      if (el.children.length === 0 && (el.textContent || '').trim() === 'S') {
        const r = el.getBoundingClientRect();
        if (r.width > 18 && r.width < 75 && r.top > window.innerHeight - 140) {
          el.classList.add('vedu-s-styled');
        }
      }
    });

    document.querySelectorAll('.msg.bot').forEach(function (el) {
      if (el.querySelector('textarea, input')) return;
      const raw = el.dataset.veduRaw || el.innerText;
      if (!raw || !raw.trim() || el.dataset.veduLastRendered === raw) return;
      el.dataset.veduRaw = raw;
      el.dataset.veduLastRendered = raw;
      el.classList.add('vedu-md');
      el.innerHTML = renderVeduMarkdown(raw);
    });

    const welcomeBox = document.querySelector('.welcome');
    const hasMessages = document.querySelectorAll('.msg').length > 0;
    if (welcomeBox) {
      if (hasMessages) {
        welcomeBox.style.display = 'none';
      } else {
        welcomeBox.style.display = 'block';
        if (!document.getElementById('vedu-home-stage')) {
          const stage = document.createElement('div');
          stage.id = 'vedu-home-stage';
          stage.innerHTML =
            '<div class="vedu-hero-badge">✦ VEDU AI • Designer Edition</div>' +
            '<h1 class="vedu-hero-title">Hello, Shreyansh</h1>' +
            '<p class="vedu-hero-sub">Where should we start?</p>' +
            '<div class="vedu-cards-grid">' +
              '<button type="button" class="vedu-glow-card" data-prompt="Create a realistic, high-detail image of " data-send="0"><div class="vedu-card-icon">🎨</div><div class="vedu-card-title">Create image</div><p class="vedu-card-desc">Generate a cinematic photo or poster</p></button>' +
              '<button type="button" class="vedu-glow-card" data-prompt="Help me write something impactful. Ask me what I need and my preferred tone." data-send="1"><div class="vedu-card-icon">✍️</div><div class="vedu-card-title">Help me write</div><p class="vedu-card-desc">Draft an email, caption, or message</p></button>' +
              '<button type="button" class="vedu-glow-card" data-prompt="Let us brainstorm fresh ideas. Ask me what project I am working on." data-send="1"><div class="vedu-card-icon">💡</div><div class="vedu-card-title">Brainstorm ideas</div><p class="vedu-card-desc">Get fresh concepts for any project</p></button>' +
              '<button type="button" class="vedu-glow-card" data-prompt="Explain a complex topic in simple steps. Ask me which topic I want to learn." data-send="1"><div class="vedu-card-icon">🧠</div><div class="vedu-card-title">Explain simply</div><p class="vedu-card-desc">Break down any tough topic step-by-step</p></button>' +
            '</div>';
          welcomeBox.appendChild(stage);
        }
      }
    }
  }


  /* VEDU_PREMIUM_PHASE6: responsive polish, real settings panel and account dashboard */
  (function premiumPhase6(){
    const css = document.createElement('style');
    css.id = 'vedu-premium-phase6-style';
    css.textContent = [
      ":root{--vedu-accent:#a78bfa;--vedu-accent-soft:rgba(167,139,250,.16);--vedu-font-scale:1}",
      "body{font-size:calc(16px * var(--vedu-font-scale))}",
      ".msg.bot{line-height:1.78!important;letter-spacing:.005em}",
      ".vedu-md h1,.vedu-md h2,.vedu-md h3{line-height:1.3;letter-spacing:-.02em}",
      ".vedu-md h1{font-size:1.5em}.vedu-md h2{font-size:1.28em}.vedu-md h3{font-size:1.1em}",
      ".vedu-md table{width:100%;border-collapse:collapse;display:block;overflow-x:auto;margin:12px 0;border:1px solid #414154;border-radius:10px}",
      ".vedu-md th,.vedu-md td{padding:9px 11px;border-bottom:1px solid #414154;text-align:left;white-space:normal;min-width:90px}",
      ".vedu-md th{background:var(--vedu-accent-soft);color:#e9ddff}.vedu-md tr:last-child td{border-bottom:0}",
      ".top{gap:12px}.vedu-top-actions{margin-left:auto;display:flex;align-items:center;gap:8px}",
      ".vedu-top-settings{width:38px;height:38px;border-radius:12px;border:1px solid rgba(167,139,250,.25);background:rgba(167,139,250,.09);color:#e9ddff;font-size:18px;cursor:pointer}",
      ".vedu-top-settings:active{transform:scale(.95)}",
      ".vedu-premium-modal{position:fixed;inset:0;z-index:101100;display:none;align-items:center;justify-content:center;padding:16px;background:rgba(5,7,14,.72);backdrop-filter:blur(10px)}",
      ".vedu-premium-modal.open{display:flex}",
      ".vedu-premium-panel{width:min(520px,100%);max-height:min(82dvh,760px);overflow:auto;background:linear-gradient(155deg,#202235,#171923 72%);border:1px solid rgba(167,139,250,.32);border-radius:22px;padding:18px;color:#f2f3f8;box-shadow:0 24px 70px #0009}",
      ".vedu-premium-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px}.vedu-premium-head h2{font-size:19px;margin:0}",
      ".vedu-premium-close{width:34px;height:34px;border:1px solid #48485b;border-radius:50%;background:#292b3b;color:#eee;font-size:20px;cursor:pointer}",
      ".vedu-setting-group{padding:13px 0;border-top:1px solid rgba(255,255,255,.08)}.vedu-setting-title{font-size:13px;font-weight:700;color:#d8c9ff;margin-bottom:9px}",
      ".vedu-setting-options{display:flex;flex-wrap:wrap;gap:8px}.vedu-setting-option{min-height:38px;padding:8px 12px;border-radius:11px;border:1px solid #45465a;background:#252738;color:#e8e9f1;font-size:13px;cursor:pointer}",
      ".vedu-setting-option[aria-pressed=true]{border-color:#b69bff;background:rgba(139,92,246,.22);color:#fff}",
      ".vedu-setting-switch{display:flex;align-items:center;justify-content:space-between;gap:14px;color:#e7e8ef;font-size:13px;padding:8px 0}.vedu-setting-switch input{width:19px;height:19px;accent-color:#9b7bea}",
      ".vedu-premium-foot{font-size:11px;color:#85899b;line-height:1.5;margin-top:12px}",
      ".vedu-account-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin-top:12px}.vedu-account-stat{background:rgba(255,255,255,.055);border:1px solid rgba(255,255,255,.08);border-radius:11px;padding:9px 6px;text-align:center}.vedu-account-stat b{display:block;font-size:17px;color:#e6d8ff}.vedu-account-stat span{font-size:10px;color:#a8aabd}",
      "body.vedu-compact .messages{padding-top:12px}body.vedu-compact .msg{margin-top:4px;margin-bottom:4px;padding-top:8px;padding-bottom:8px}",
      "body.vedu-reduce-motion *,body.vedu-reduce-motion *:before,body.vedu-reduce-motion *:after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important;scroll-behavior:auto!important}",
      "body.vedu-light .vedu-premium-panel{background:#fff;color:#20212a;border-color:#ddd}body.vedu-light .vedu-setting-option{background:#f4f3f8;color:#222;border-color:#ddd}body.vedu-light .vedu-setting-switch{color:#222}body.vedu-light .vedu-premium-close{background:#f1f1f5;color:#222;border-color:#ddd}",
      "@media(max-width:650px){.vedu-premium-modal{padding:10px;align-items:flex-end}.vedu-premium-panel{max-height:88dvh;border-radius:20px 20px 14px 14px;padding:16px}.vedu-top-settings{width:36px;height:36px}.msg.bot{font-size:calc(15.5px * var(--vedu-font-scale))}}"
    ].join('');
    document.head.appendChild(css);

    function getPrefs(){
      try{return Object.assign({theme:localStorage.getItem('veduTheme')||'dark',accent:'violet',font:'normal',compact:false,reducedMotion:false},JSON.parse(localStorage.getItem('veduPremiumPrefs')||'{}'))}
      catch(e){return {theme:localStorage.getItem('veduTheme')||'dark',accent:'violet',font:'normal',compact:false,reducedMotion:false}}
    }
    function applyPrefs(){
      const p=getPrefs();
      const systemLight=p.theme==='system'&&window.matchMedia&&window.matchMedia('(prefers-color-scheme: light)').matches;
      document.body.classList.toggle('vedu-light',p.theme==='light'||systemLight);
      document.body.classList.toggle('vedu-compact',!!p.compact);
      document.body.classList.toggle('vedu-reduce-motion',!!p.reducedMotion);
      document.documentElement.style.setProperty('--vedu-font-scale',p.font==='large'?'1.12':'1');
      const accents={violet:['#a78bfa','rgba(167,139,250,.16)'],blue:['#8ab4f8','rgba(138,180,248,.16)'],mint:['#79d8bd','rgba(121,216,189,.15)']};
      const a=accents[p.accent]||accents.violet;
      document.documentElement.style.setProperty('--vedu-accent',a[0]);
      document.documentElement.style.setProperty('--vedu-accent-soft',a[1]);
    }
    function savePrefs(p){localStorage.setItem('veduPremiumPrefs',JSON.stringify(p));if(p.theme==='dark'||p.theme==='light')localStorage.setItem('veduTheme',p.theme);else localStorage.removeItem('veduTheme');applyPrefs();renderSettings()}
    function addModal(){
      if(document.getElementById('vedu-premium-modal'))return;
      const m=document.createElement('div');m.id='vedu-premium-modal';m.className='vedu-premium-modal';
      m.innerHTML='<section class="vedu-premium-panel" role="dialog" aria-modal="true" aria-labelledby="vedu-premium-title"><div class="vedu-premium-head"><h2 id="vedu-premium-title">VEDU Settings</h2><button class="vedu-premium-close" type="button" aria-label="Close">×</button></div><div id="vedu-premium-content"></div><div class="vedu-premium-foot">Preferences stay on this browser. <span id="vedu-cloud-status">Sign in to enable cloud sync</span>. Cloud chat sync needs Firestore enabled and the VEDU rules published.</div></section>';
      m.addEventListener('click',e=>{if(e.target===m||e.target.closest('.vedu-premium-close'))m.classList.remove('open')});
      document.addEventListener('keydown',e=>{if(e.key==='Escape')m.classList.remove('open')});
      document.body.appendChild(m);
    }
    function renderSettings(){
      const p=getPrefs(),host=document.getElementById('vedu-premium-content');if(!host)return;
      host.innerHTML=
        '<div class="vedu-setting-group"><div class="vedu-setting-title">Appearance</div><div class="vedu-setting-options">'+
        ['dark','light','system'].map(v=>'<button type="button" class="vedu-setting-option" data-pref="theme" data-value="'+v+'" aria-pressed="'+(p.theme===v)+'">'+({dark:'Dark',light:'Light',system:'System'}[v])+'</button>').join('')+
        '</div></div>'+
        '<div class="vedu-setting-group"><div class="vedu-setting-title">Accent colour</div><div class="vedu-setting-options">'+
        ['violet','blue','mint'].map(v=>'<button type="button" class="vedu-setting-option" data-pref="accent" data-value="'+v+'" aria-pressed="'+(p.accent===v)+'">'+({violet:'Violet',blue:'Blue',mint:'Mint'}[v])+'</button>').join('')+
        '</div></div>'+
        '<div class="vedu-setting-group"><div class="vedu-setting-title">Text size</div><div class="vedu-setting-options"><button type="button" class="vedu-setting-option" data-pref="font" data-value="normal" aria-pressed="'+(p.font==='normal')+'">Default</button><button type="button" class="vedu-setting-option" data-pref="font" data-value="large" aria-pressed="'+(p.font==='large')+'">Larger text</button></div></div>'+
        '<div class="vedu-setting-group"><div class="vedu-setting-title">Chat layout</div><label class="vedu-setting-switch"><span>Compact chat spacing</span><input type="checkbox" data-toggle="compact" '+(p.compact?'checked':'')+'></label><label class="vedu-setting-switch"><span>Reduce animations</span><input type="checkbox" data-toggle="reducedMotion" '+(p.reducedMotion?'checked':'')+'></label></div>'+
        '<div class="vedu-setting-group"><div class="vedu-setting-title">VEDU Memory</div><p style="font-size:12px;color:#a8aabd;line-height:1.5">Save preferences or facts VEDU should remember. Avoid passwords and sensitive secrets.</p><textarea id="vedu-memory-editor" maxlength="5000" rows="4" style="width:100%;box-sizing:border-box;background:#151725;color:#f2f3f8;border:1px solid #45465a;border-radius:11px;padding:10px;font:13px/1.5 inherit;resize:vertical"></textarea><button type="button" class="vedu-setting-option" id="vedu-memory-save" style="margin-top:8px">Save memory</button></div>'+
        '<div class="vedu-setting-group"><button type="button" class="vedu-setting-option" data-reset="1">Reset appearance settings</button></div>';
      const memoryEditor=host.querySelector('#vedu-memory-editor');
      if(memoryEditor)memoryEditor.value=localStorage.getItem('veduMemory')||'';
      const memorySave=host.querySelector('#vedu-memory-save');
      if(memorySave)memorySave.addEventListener('click',async()=>{const value=memoryEditor?memoryEditor.value:'';if(window.veduCloudSaveMemory)await window.veduCloudSaveMemory(value);else{localStorage.setItem('veduMemory',value);localStorage.setItem('veduMemoryUpdatedAt',String(Date.now()))}memorySave.textContent='Saved ✓';setTimeout(()=>memorySave.textContent='Save memory',1400)});
      host.querySelectorAll('[data-pref]').forEach(b=>b.addEventListener('click',()=>{const q=getPrefs();q[b.dataset.pref]=b.dataset.value;savePrefs(q)}));
      host.querySelectorAll('[data-toggle]').forEach(el=>el.addEventListener('change',()=>{const q=getPrefs();q[el.dataset.toggle]=el.checked;savePrefs(q)}));
      const reset=host.querySelector('[data-reset]');if(reset)reset.addEventListener('click',()=>{localStorage.removeItem('veduPremiumPrefs');localStorage.removeItem('veduTheme');applyPrefs();renderSettings()});
    }
    function openSettings(){addModal();renderSettings();document.getElementById('vedu-premium-modal').classList.add('open')}
    window.veduOpenPremiumSettings=openSettings;
    applyPrefs();

    const top=document.querySelector('.top');
    if(top&&!document.getElementById('vedu-top-actions')){
      const actions=document.createElement('div');actions.className='vedu-top-actions';actions.id='vedu-top-actions';
      const b=document.createElement('button');b.className='vedu-top-settings';b.type='button';b.title='Settings';b.setAttribute('aria-label','Open settings');b.textContent='⚙';b.addEventListener('click',openSettings);
      actions.appendChild(b);top.appendChild(actions);
    }
    const originalSidebarAction=window.veduSidebarAction;
    if(typeof originalSidebarAction==='function'){
      window.veduSidebarAction=function(which){
        if(which==='customize'){if(typeof window.closeSidebar==='function')window.closeSidebar();openSettings();return}
        return originalSidebarAction.apply(this,arguments)
      };
    }

    document.addEventListener('click',function(e){
      if(e.target.closest('.vedu-side-account')){
        setTimeout(function(){
          const pop=document.getElementById('vedu-s-popup');if(!pop||pop.querySelector('.vedu-account-stats'))return;
          let chatCount=0,projectCount=0;
          try{chatCount=JSON.parse(localStorage.getItem('veduChats')||'[]').length}catch(_){}
          try{projectCount=JSON.parse(localStorage.getItem('veduProjects')||'[]').length}catch(_){}
          const stats=document.createElement('div');stats.className='vedu-account-stats';
          stats.innerHTML='<div class="vedu-account-stat"><b>'+chatCount+'</b><span>Chats</span></div><div class="vedu-account-stat"><b>'+projectCount+'</b><span>Projects</span></div><div class="vedu-account-stat"><b>Local</b><span>Storage</span></div>';
          pop.appendChild(stats);
          const settings=document.createElement('button');settings.type='button';settings.textContent='⚙ Settings';settings.addEventListener('click',function(){pop.remove();openSettings()});pop.insertBefore(settings,pop.lastElementChild);
        },0);
      }
    },true);
  })();

  setInterval(updateUI, 300);
  updateUI();
})();