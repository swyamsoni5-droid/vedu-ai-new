(function () {
  if (window.__VEDU_EXT_V3__) return;
  window.__VEDU_EXT_V3__ = true;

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
      background: rgba(167, 139, 250, 0.16); color: #e9d5ff;
      padding: 2px 6px; border-radius: 5px; font-family: ui-monospace, monospace; font-size: 0.9em;
    }
    .vedu-code-wrap {
      margin: 10px 0; border-radius: 10px; overflow: hidden;
      background: #0f111a; border: 1px solid rgba(167, 139, 250, 0.25);
    }
    .vedu-code-head {
      display: flex; justify-content: space-between; align-items: center;
      padding: 6px 12px; background: #191c2b; color: #aeb2c0;
      font-size: 12px; font-family: ui-monospace, monospace;
    }
    .vedu-copy-btn {
      background: rgba(167, 139, 250, 0.18); color: #e9d5ff; border: none;
      border-radius: 6px; padding: 3px 10px; font-size: 12px; cursor: pointer;
    }
    .vedu-copy-btn:active { opacity: 0.8; }
    .vedu-code-wrap pre {
      margin: 0; padding: 12px; overflow-x: auto; color: #eceef2;
      font-family: ui-monospace, monospace; font-size: 13px; line-height: 1.5;
    }

    #vedu-home-stage {
      width: 100%;
      max-width: 680px;
      margin: 0 auto;
      padding: 18px 16px 14px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      position: relative;
      z-index: 5;
      animation: veduFadeIn 0.4s ease;
    }
    #vedu-home-stage::before {
      content: "";
      position: absolute;
      width: 280px;
      height: 160px;
      top: 6px;
      background: radial-gradient(circle, rgba(139, 92, 246, 0.22) 0%, rgba(59, 130, 246, 0.1) 50%, transparent 75%);
      filter: blur(26px);
      pointer-events: none;
      z-index: -1;
    }
    .vedu-hero-title {
      font-size: 27px;
      font-weight: 700;
      letter-spacing: -0.3px;
      margin: 0 0 6px 0;
      text-align: center;
      background: linear-gradient(95deg, #9bb8ff 0%, #c9a0ff 52%, #e6bcf5 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .vedu-hero-sub {
      font-size: 14px;
      color: #9ea4b8;
      margin: 0 0 20px 0;
      text-align: center;
      font-weight: 400;
    }
    .vedu-cards-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 11px;
      width: 100%;
    }
    .vedu-glow-card {
      position: relative;
      text-align: left;
      background: linear-gradient(145deg, rgba(28, 31, 48, 0.88), rgba(20, 22, 35, 0.94));
      border: 1px solid rgba(167, 139, 250, 0.26);
      border-radius: 16px;
      padding: 13px 13px 14px;
      color: #eceef2;
      cursor: pointer;
      overflow: hidden;
      box-shadow: 0 6px 22px rgba(10, 12, 22, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.06);
      transition: transform 0.2s ease, border-color 0.25s ease, box-shadow 0.25s ease;
      -webkit-tap-highlight-color: transparent;
    }
    .vedu-glow-card::after {
      content: "";
      position: absolute;
      inset: 0;
      background: radial-gradient(circle at top right, rgba(167, 139, 250, 0.18), transparent 65%);
      opacity: 0.8;
      pointer-events: none;
    }
    .vedu-glow-card:hover, .vedu-glow-card:active {
      transform: translateY(-2px);
      border-color: rgba(196, 181, 253, 0.6);
      box-shadow: 0 8px 26px rgba(124, 58, 237, 0.24), inset 0 1px 0 rgba(255, 255, 255, 0.12);
    }
    .vedu-card-icon {
      width: 30px;
      height: 30px;
      border-radius: 9px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 15px;
      margin-bottom: 8px;
      background: rgba(139, 92, 246, 0.18);
      border: 1px solid rgba(167, 139, 250, 0.28);
    }
    .vedu-card-title {
      font-size: 14px;
      font-weight: 600;
      color: #f1f3f9;
      margin: 0 0 3px 0;
    }
    .vedu-card-desc {
      font-size: 12px;
      line-height: 1.35;
      color: #989eb3;
      margin: 0;
    }
    @keyframes veduFadeIn {
      from { opacity: 0; transform: translateY(6px); }
      to { opacity: 1; transform: translateY(0); }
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

  function triggerPrompt(promptText, autoSend) {
    const inputEl = document.getElementById('input') || document.querySelector('textarea, input[type="text"]');
    const sendBtn = document.getElementById('send');
    if (!inputEl) return;
    inputEl.value = promptText;
    inputEl.dispatchEvent(new Event('input', { bubbles: true }));
    inputEl.focus();
    if (autoSend && sendBtn) {
      setTimeout(function () { sendBtn.click(); }, 80);
    }
  }

  function buildStage() {
    const stage = document.createElement('div');
    stage.id = 'vedu-home-stage';
    stage.innerHTML =
      '<h1 class="vedu-hero-title">Hello, Shreyansh</h1>' +
      '<p class="vedu-hero-sub">Where should we start?</p>' +
      '<div class="vedu-cards-grid">' +
        '<button type="button" class="vedu-glow-card" data-prompt="Create a realistic, high-detail image of " data-send="0">' +
          '<div class="vedu-card-icon">🎨</div>' +
          '<div class="vedu-card-title">Create image</div>' +
          '<p class="vedu-card-desc">Generate a cinematic photo or poster</p>' +
        '</button>' +
        '<button type="button" class="vedu-glow-card" data-prompt="Help me write something impactful. Ask me what I need (email, caption, or message) and my preferred tone." data-send="1">' +
          '<div class="vedu-card-icon">✍️</div>' +
          '<div class="vedu-card-title">Help me write</div>' +
          '<p class="vedu-card-desc">Draft an email, caption, or message</p>' +
        '</button>' +
        '<button type="button" class="vedu-glow-card" data-prompt="Let us brainstorm fresh, practical ideas. Ask me what project or topic I am working on." data-send="1">' +
          '<div class="vedu-card-icon">💡</div>' +
          '<div class="vedu-card-title">Brainstorm ideas</div>' +
          '<p class="vedu-card-desc">Get fresh concepts for any project</p>' +
        '</button>' +
        '<button type="button" class="vedu-glow-card" data-prompt="Explain a complex topic in simple, easy-to-understand steps. Ask me which topic I want to learn." data-send="1">' +
          '<div class="vedu-card-icon">🧠</div>' +
          '<div class="vedu-card-title">Explain simply</div>' +
          '<p class="vedu-card-desc">Break down any tough topic step-by-step</p>' +
        '</button>' +
      '</div>';

    stage.addEventListener('click', function (e) {
      const card = e.target.closest('.vedu-glow-card');
      if (!card) return;
      triggerPrompt(card.getAttribute('data-prompt') || '', card.getAttribute('data-send') === '1');
    });
    return stage;
  }

  function syncHomeCards() {
    const allNodes = document.querySelectorAll('h1, h2, h3, p, div');
    let welcomeBlock = null;
    for (let i = 0; i < allNodes.length; i++) {
      const el = allNodes[i];
      if (el.closest('#vedu-home-stage') || el.closest('#sidebar')) continue;
      const txt = (el.textContent || '').trim();
      if (/^How can I help you today\??$/i.test(txt)) {
        welcomeBlock = el.parentElement || el;
        break;
      }
    }

    const existingStage = document.getElementById('vedu-home-stage');
    if (!welcomeBlock || welcomeBlock.offsetParent === null) {
      if (existingStage) existingStage.remove();
      return;
    }

    Array.from(welcomeBlock.children).forEach(function (child) {
      if (child.id !== 'vedu-home-stage') {
        child.style.display = 'none';
      }
    });

    if (!existingStage) {
      welcomeBlock.appendChild(buildStage());
    }
  }

  function runAll() {
    formatBotBubbles();
    syncHomeCards();
  }

  let timer = null;
  const observer = new MutationObserver(function () {
    clearTimeout(timer);
    timer = setTimeout(runAll, 120);
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', runAll);
  } else {
    runAll();
  }
  setTimeout(runAll, 300);
  setTimeout(runAll, 1000);
  observer.observe(document.documentElement, { childList: true, subtree: true, characterData: true });
})();
