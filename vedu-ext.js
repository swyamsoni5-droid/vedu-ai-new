/* VEDU AI: Clean Speaker + Single Mic Only */
(function () {
  var activeBtn = null;
  function readAloud(btn, raw) {
    if (!('speechSynthesis' in window)) return;
    if (window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
      if (activeBtn) activeBtn.classList.remove('active');
      if (activeBtn === btn) { activeBtn = null; return; }
    }
    var txt = String(raw || '').replace(/[*#`_~]/g, '').trim();
    if (!txt) return;
    var u = new SpeechSynthesisUtterance(txt);
    u.lang = /[\u0900-\u097F]/.test(txt) ? 'hi-IN' : 'en-IN';
    btn.classList.add('active');
    activeBtn = btn;
    u.onend = u.onerror = function () { btn.classList.remove('active'); activeBtn = null; };
    window.speechSynthesis.speak(u);
  }

  function addSpeakers() {
    document.querySelectorAll('#chat .message-actions').forEach(function (bar) {
      if (bar.querySelector('.vedu-speak-btn')) return;
      var msg = bar.previousElementSibling;
      if (!msg) return;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.title = 'Listen';
      btn.className = 'vedu-speak-btn';
      btn.innerHTML = '<svg viewBox="0 0 24 24"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>';
      btn.onclick = function () { readAloud(btn, msg.innerText || msg.textContent); };
      bar.prepend(btn);
    });
  }

  function addSingleMic() {
    var input = document.getElementById('input');
    var sendBtn = document.getElementById('send');
    if (!input || !sendBtn) return;
    if (document.querySelector('.voice-launch') || document.getElementById('veduMicBtn')) return;
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;
    var mic = document.createElement('button');
    mic.id = 'veduMicBtn';
    mic.type = 'button';
    mic.title = 'Voice Input';
    mic.style.cssText = 'background:transparent;border:none;color:#aeb2c0;cursor:pointer;padding:6px;display:inline-flex;align-items:center;';
    mic.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>';
    var rec = new SR();
    rec.interimResults = true;
    rec.lang = 'hi-IN';
    var on = false;
    mic.onclick = function () { if (on) { rec.stop(); return; } try { rec.start(); } catch (e) {} };
    rec.onstart = function () { on = true; mic.style.color = '#ef4444'; };
    rec.onend = function () { on = false; mic.style.color = '#aeb2c0'; };
    rec.onresult = function (e) {
      var t = '';
      for (var i = 0; i < e.results.length; i++) t += e.results[i][0].transcript;
      input.value = t;
      input.dispatchEvent(new Event('input'));
    };
    sendBtn.parentNode.insertBefore(mic, sendBtn);
  }

  var obs = new MutationObserver(function () { addSpeakers(); addSingleMic(); });
  window.addEventListener('DOMContentLoaded', function () {
    addSpeakers();
    addSingleMic();
    obs.observe(document.body, { childList: true, subtree: true });
  });
})();
(function () {
  if (window.__VEDU_MD_INSTALLED__) return;
  window.__VEDU_MD_INSTALLED__ = true;

  const style = document.createElement('style');
  style.textContent = `
    .vedu-md { line-height: 1.65; word-break: break-word; }
    .vedu-md p { margin: 0 0 10px 0; }
    .vedu-md p:last-child { margin-bottom: 0; }
    .vedu-md h1, .vedu-md h2, .vedu-md h3 {
      margin: 14px 0 8px 0; font-weight: 700; color: #e2d9ff; line-height: 1.3;
    }
    .vedu-md h1 { font-size: 1.25em; }
    .vedu-md h2 { font-size: 1.12em; }
    .vedu-md h3 { font-size: 1.02em; }
    .vedu-md ul, .vedu-md ol { margin: 6px 0 10px 0; padding-left: 22px; }
    .vedu-md li { margin-bottom: 4px; }
    .vedu-md strong { color: #ffffff; font-weight: 700; }
    .vedu-md code.vedu-inline {
      background: rgba(197, 138, 249, 0.16); color: #e9d5ff;
      padding: 2px 6px; border-radius: 5px; font-family: ui-monospace, monospace; font-size: 0.9em;
    }
    .vedu-code-wrap {
      margin: 10px 0; border-radius: 10px; overflow: hidden;
      background: #0f1016; border: 1px solid rgba(197, 138, 249, 0.25);
    }
    .vedu-code-head {
      display: flex; justify-content: space-between; align-items: center;
      padding: 6px 12px; background: #1c1e29; color: #aeb2c0;
      font-size: 12px; font-family: ui-monospace, monospace;
    }
    .vedu-copy-btn {
      background: rgba(197, 138, 249, 0.18); color: #e9d5ff; border: none;
      border-radius: 6px; padding: 3px 10px; font-size: 12px; cursor: pointer;
    }
    .vedu-copy-btn:active { opacity: 0.8; }
    .vedu-code-wrap pre {
      margin: 0; padding: 12px; overflow-x: auto; color: #eceef2;
      font-family: ui-monospace, monospace; font-size: 13px; line-height: 1.5;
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
      const label = (lang || 'code').toUpperCase();
      const cleanCode = code.replace(/\n$/, '');
      codeBlocks.push(
        '<div class="vedu-code-wrap">' +
          '<div class="vedu-code-head"><span>' + escHtml(label) + '</span>' +
          '<button type="button" class="vedu-copy-btn" data-copy-idx="' + idx + '">Copy</button></div>' +
          '<pre><code>' + escHtml(cleanCode) + '</code></pre>' +
        '</div>'
      );
      return '\n@@VEDU_CODE_' + idx + '@@\n';
    });

    text = escHtml(text);

    text = text.replace(/`([^`\n]+)`/g, '<code class="vedu-inline">$1</code>');
    text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    text = text.replace(/\*([^*\n]+)\*/g, '<em>$1</em>');

    const lines = text.split('\n');
    const out = [];
    let inUl = false;
    let inOl = false;

    function closeLists() {
      if (inUl) { out.push('</ul>'); inUl = false; }
      if (inOl) { out.push('</ol>'); inOl = false; }
    }

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const codeMatch = line.trim().match(/^@@VEDU_CODE_(\d+)@@$/);
      if (codeMatch) {
        closeLists();
        out.push(codeBlocks[Number(codeMatch[1])]);
        continue;
      }
      if (/^###\s+/.test(line)) {
        closeLists();
        out.push('<h3>' + line.replace(/^###\s+/, '') + '</h3>');
      } else if (/^##\s+/.test(line)) {
        closeLists();
        out.push('<h2>' + line.replace(/^##\s+/, '') + '</h2>');
      } else if (/^#\s+/.test(line)) {
        closeLists();
        out.push('<h1>' + line.replace(/^#\s+/, '') + '</h1>');
      } else if (/^[-*•]\s+/.test(line)) {
        if (inOl) { out.push('</ol>'); inOl = false; }
        if (!inUl) { out.push('<ul>'); inUl = true; }
        out.push('<li>' + line.replace(/^[-*•]\s+/, '') + '</li>');
      } else if (/^\d+\.\s+/.test(line)) {
        if (inUl) { out.push('</ul>'); inUl = false; }
        if (!inOl) { out.push('<ol>'); inOl = true; }
        out.push('<li>' + line.replace(/^\d+\.\s+/, '') + '</li>');
      } else if (line.trim() === '') {
        closeLists();
      } else {
        closeLists();
        out.push('<p>' + line + '</p>');
      }
    }
    closeLists();
    return out.join('');
  }

  document.addEventListener('click', function (e) {
    const btn = e.target.closest('.vedu-copy-btn');
    if (!btn) return;
    const wrap = btn.closest('.vedu-code-wrap');
    const pre = wrap && wrap.querySelector('pre');
    if (!pre) return;
    navigator.clipboard.writeText(pre.innerText).then(function () {
      const old = btn.textContent;
      btn.textContent = 'Copied!';
      setTimeout(function () { btn.textContent = old; }, 1500);
    });
  });

  function formatBotBubbles() {
    const candidates = document.querySelectorAll(
      '.msg.model .bubble, .msg.bot .bubble, .message.model .text, .message.assistant .content, [data-role="model"] .bubble'
    );
    candidates.forEach(function (el) {
      if (el.querySelector('textarea, input')) return;
      const raw = el.dataset.veduRaw || el.innerText;
      if (!raw || !raw.trim()) return;
      if (el.dataset.veduLastRendered === raw) return;
      el.dataset.veduRaw = raw;
      el.dataset.veduLastRendered = raw;
      el.classList.add('vedu-md');
      el.innerHTML = renderVeduMarkdown(raw);
    });
  }

  let timer = null;
  const observer = new MutationObserver(function () {
    clearTimeout(timer);
    timer = setTimeout(formatBotBubbles, 180);
  });

  window.addEventListener('DOMContentLoaded', function () {
    formatBotBubbles();
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  });
})();
