(function () {
  if (window.__VEDU_EXT_V5__) return;
  window.__VEDU_EXT_V5__ = true;

  const style = document.createElement('style');
  style.textContent = `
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
    #vedu-home-stage {
      width: 100%; max-width: 640px; margin: 18px auto; padding: 14px 16px;
      display: flex; flex-direction: column; align-items: center; position: relative; z-index: 2;
    }
    .vedu-hero-title {
      font-size: 27px; font-weight: 700; margin: 0 0 6px 0; text-align: center;
      background: linear-gradient(95deg, #9bb8ff 0%, #c9a0ff 52%, #e6bcf5 100%);
      -webkit-background-clip: text; -webkit-text-fill-color: transparent;
    }
    .vedu-hero-sub { font-size: 14px; color: #9ea4b8; margin: 0 0 20px 0; text-align: center; }
    .vedu-cards-grid {
      display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 11px; width: 100%;
    }
    .vedu-glow-card {
      text-align: left;
      background: linear-gradient(145deg, rgba(28, 31, 48, 0.92), rgba(20, 22, 35, 0.96));
      border: 1px solid rgba(167, 139, 250, 0.35);
      border-radius: 16px; padding: 14px; color: #eceef2; cursor: pointer;
      box-shadow: 0 6px 24px rgba(124, 58, 237, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.08);
    }
    .vedu-glow-card:active { transform: scale(0.98); border-color: rgba(196, 181, 253, 0.8); }
    .vedu-card-icon {
      width: 30px; height: 30px; border-radius: 9px; display: inline-flex;
      align-items: center; justify-content: center; font-size: 15px; margin-bottom: 8px;
      background: rgba(139, 92, 246, 0.2); border: 1px solid rgba(167, 139, 250, 0.32);
    }
    .vedu-card-title { font-size: 14px; font-weight: 600; color: #f1f3f9; margin: 0 0 3px 0; }
    .vedu-card-desc { font-size: 12px; line-height: 1.35; color: #989eb3; margin: 0; }
    #vedu-profile-popover {
      position: fixed; top: 58px; right: 14px; width: 220px; z-index: 9999;
      background: #1a1d2e; border: 1px solid rgba(167, 139, 250, 0.35);
      border-radius: 14px; padding: 12px; color: #f1f3f9;
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.6); font-size: 13px;
    }
    #vedu-profile-popover button {
      width: 100%; margin-top: 8px; padding: 8px 10px; border-radius: 9px;
      border: 1px solid rgba(167, 139, 250, 0.3); background: rgba(139, 92, 246, 0.2);
      color: #fff; cursor: pointer; font-weight: 600;
    }
    .vedu-mic-listening {
      box-shadow: 0 0 0 3px rgba(167, 139, 250, 0.65) !important;
      background: rgba(139, 92, 246, 0.35) !important;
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
  function startFallbackMic(micBtn) {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      alert('Is browser mein Voice Typing supported nahi hai. Chrome use karein.');
      return;
    }
    if (activeRec) {
      activeRec.stop();
      activeRec = null;
      micBtn.classList.remove('vedu-mic-listening');
      return;
    }
    const rec = new SpeechRec();
    rec.lang = 'hi-IN';
    rec.interimResults = true;
    rec.continuous = false;
    activeRec = rec;
    micBtn.classList.add('vedu-mic-listening');
    const inputEl = document.getElementById('input') || document.querySelector('textarea, input[type="text"]');
    rec.onresult = function (ev) {
      let transcript = '';
      for (let i = 0; i < ev.results.length; i++) {
        transcript += ev.results[i][0].transcript;
      }
      if (inputEl) {
        inputEl.value = transcript;
        inputEl.dispatchEvent(new Event('input', { bubbles: true }));
      }
    };
    rec.onend = function () {
      activeRec = null;
      micBtn.classList.remove('vedu-mic-listening');
    };
    rec.onerror = function (err) {
      activeRec = null;
      micBtn.classList.remove('vedu-mic-listening');
      alert('Mic permission check karein: ' + err.error);
    };
    rec.start();
  }

  document.addEventListener('click', function (e) {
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

    const btn = e.target.closest('button, [role="button"], .avatar, #profileBtn, #userBtn');
    if (btn && btn.getBoundingClientRect().top < 75 && btn.getBoundingClientRect().right > window.innerWidth - 90) {
      const existingPop = document.getElementById('vedu-profile-popover');
      if (existingPop) { existingPop.remove(); return; }
      const pop = document.createElement('div');
      pop.id = 'vedu-profile-popover';
      pop.innerHTML =
        '<div style="font-weight:700;color:#c9a0ff;">Shreyansh Soni</div>' +
        '<div style="font-size:11px;color:#9ea4b8;margin-top:2px;">VEDU AI Account</div>' +
        '<button type="button" id="vedu-force-newchat">+ New Chat</button>' +
        '<button type="button" id="vedu-force-logout" style="background:rgba(239,68,68,0.2);border-color:rgba(239,68,68,0.4);">Sign Out / Switch Account</button>';
      document.body.appendChild(pop);
      document.getElementById('vedu-force-newchat').onclick = function () {
        pop.remove();
        location.reload();
      };
      document.getElementById('vedu-force-logout').onclick = function () {
        localStorage.clear();
        sessionStorage.clear();
        if (window.firebase && firebase.auth) { firebase.auth().signOut(); }
        location.reload();
      };
      return;
    }

    if (btn && btn.getBoundingClientRect().top > window.innerHeight - 130 && /mic|voice/i.test((btn.id || '') + ' ' + (btn.className || '') + ' ' + (btn.getAttribute('aria-label') || '') + ' ' + (btn.innerHTML || ''))) {
      startFallbackMic(btn);
    }
  });

  function updateUI() {
    document.querySelectorAll('.msg.model .bubble, .msg.bot .bubble, .message.model .text, .message.assistant .content, [data-role="model"] .bubble').forEach(function (el) {
      if (el.querySelector('textarea, input')) return;
      const raw = el.dataset.veduRaw || el.innerText;
      if (!raw || !raw.trim() || el.dataset.veduLastRendered === raw) return;
      el.dataset.veduRaw = raw;
      el.dataset.veduLastRendered = raw;
      el.classList.add('vedu-md');
      el.innerHTML = renderVeduMarkdown(raw);
    });

    const existing = document.getElementById('vedu-home-stage');
    const hasChatMsgs = document.querySelectorAll('.msg, .message, [data-role="user"], [data-role="model"]').length > 0;
    if (hasChatMsgs) {
      if (existing) existing.remove();
      return;
    }

    const heading = Array.from(document.querySelectorAll('h1, h2, h3, p, div, span')).find(function (el) {
      return !el.closest('#vedu-home-stage') && el.children.length === 0 && /How can I help you today/i.test(el.textContent || '');
    });

    if (heading) {
      const parent = heading.parentElement;
      if (parent && parent.id !== 'vedu-home-stage') {
        Array.from(parent.children).forEach(function (c) {
          if (c.id !== 'vedu-home-stage') c.style.display = 'none';
        });
        if (!existing) {
          const stage = document.createElement('div');
          stage.id = 'vedu-home-stage';
          stage.innerHTML =
            '<h1 class="vedu-hero-title">Hello, Shreyansh</h1>' +
            '<p class="vedu-hero-sub">Where should we start?</p>' +
            '<div class="vedu-cards-grid">' +
              '<button type="button" class="vedu-glow-card" data-prompt="Create a realistic, high-detail image of " data-send="0"><div class="vedu-card-icon">🎨</div><div class="vedu-card-title">Create image</div><p class="vedu-card-desc">Generate a cinematic photo or poster</p></button>' +
              '<button type="button" class="vedu-glow-card" data-prompt="Help me write something impactful. Ask me what I need and my preferred tone." data-send="1"><div class="vedu-card-icon">✍️</div><div class="vedu-card-title">Help me write</div><p class="vedu-card-desc">Draft an email, caption, or message</p></button>' +
              '<button type="button" class="vedu-glow-card" data-prompt="Let us brainstorm fresh ideas. Ask me what project I am working on." data-send="1"><div class="vedu-card-icon">💡</div><div class="vedu-card-title">Brainstorm ideas</div><p class="vedu-card-desc">Get fresh concepts for any project</p></button>' +
              '<button type="button" class="vedu-glow-card" data-prompt="Explain a complex topic in simple steps. Ask me which topic I want to learn." data-send="1"><div class="vedu-card-icon">🧠</div><div class="vedu-card-title">Explain simply</div><p class="vedu-card-desc">Break down any tough topic step-by-step</p></button>' +
            '</div>';
          parent.appendChild(stage);
        }
      }
    }
  }

  setInterval(updateUI, 400);
  updateUI();
})();
