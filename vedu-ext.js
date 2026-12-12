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
      position: fixed; bottom: 76px; left: 16px; width: 250px; z-index: 10000;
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
    return text.split('\n').map(function (line) {
      const m = line.trim().match(/^@@VEDU_CODE_(\d+)@@$/);
      if (m) return codeBlocks[Number(m[1])];
      if (/^###\s+/.test(line)) return '<h3>' + line.replace(/^###\s+/, '') + '</h3>';
      if (/^##\s+/.test(line)) return '<h2>' + line.replace(/^##\s+/, '') + '</h2>';
      if (/^#\s+/.test(line)) return '<h1>' + line.replace(/^#\s+/, '') + '</h1>';
      if (/^[-*•]\s+/.test(line)) return '<p>• ' + line.replace(/^[-*•]\s+/, '') + '</p>';
      return line.trim() ? '<p>' + line + '</p>' : '';
    }).join('');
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

    const sTarget = e.target.closest('button, div, span, a');
    if (sTarget && (sTarget.textContent || '').trim() === 'S') {
      const r = sTarget.getBoundingClientRect();
      if (r.width > 18 && r.width < 75 && r.top > window.innerHeight - 140) {
        e.preventDefault();
        e.stopPropagation();
        openProfilePopup();
        return;
      }
    }

    const inputBox = e.target.closest('.inputbox, .bottom');
    if (inputBox) {
      const clickedBtn = e.target.closest('button, [role="button"], svg');
      if (clickedBtn && clickedBtn.id !== 'send' && !clickedBtn.closest('#send')) {
        const label = ((clickedBtn.textContent || '') + ' ' + (clickedBtn.id || '') + ' ' + (clickedBtn.className || '') + ' ' + (clickedBtn.getAttribute('aria-label') || '')).trim();
        const r = clickedBtn.getBoundingClientRect();
        if (/mic|voice/i.test(label) || (r.left > window.innerWidth * 0.65 && label !== '+')) {
          e.preventDefault();
          e.stopPropagation();
          toggleVoiceInput(clickedBtn.closest('button') || clickedBtn);
        }
      }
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

  setInterval(updateUI, 300);
  updateUI();
})();
