(function () {
  if (window.__veduExtLoaded) return;
  window.__veduExtLoaded = true;

  const MODES = {
    default: { label: "✨ Default", prompt: "" },
    gym: { label: "💪 Gym Coach", prompt: "Act as a strict Indian Gym Coach. Focus on muscle hypertrophy, fat loss, workout programming and Indian diet macros. Give practical advice." },
    coder: { label: "💻 Fast Coder", prompt: "Act as a senior software developer. Give accurate, clean, copy-paste-ready code and step-by-step debugging instructions." },
    creative: { label: "🎬 Creative Director", prompt: "Act as a professional cinematic creative director and AI prompt engineer. Give original, detailed creative ideas." }
  };

  let mode = "default";
  try {
    const savedMode = localStorage.getItem("vedu_mode");
    if (savedMode && MODES[savedMode]) mode = savedMode;
  } catch (e) {}

  const getM = () => {
    try {
      const parsed = JSON.parse(localStorage.getItem("vedu_memories") || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  };

  const saveM = (a) => {
    try {
      localStorage.setItem("vedu_memories", JSON.stringify(a));
    } catch (e) {
      alert("Memory storage full or unavailable.");
    }
    renderM();
  };

  const addM = (value) => {
    const v = String(value || "").trim().slice(0, 300);
    if (!v) return;
    const a = getM();
    if (!a.includes(v)) {
      a.push(v);
      saveM(a);
    }
  };

  window.delVM = (i) => {
    const a = getM();
    if (i >= 0 && i < a.length) {
      a.splice(i, 1);
      saveM(a);
    }
  };

  window.veduSetMode = (k) => {
    if (!MODES[k]) return;
    mode = k;
    try { localStorage.setItem("vedu_mode", k); } catch (e) {}
    const bar = document.getElementById("vedu-gems-bar");
    if (bar) {
      bar.querySelectorAll("button").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.mode === k);
      });
    }
  };

  window.veduOpenMemoryModal = () => {
    mount();
    renderM();
    const modal = document.getElementById("vedu-mem-modal");
    if (modal) modal.style.display = "flex";
  };

  function renderM() {
    const list = document.getElementById("vedu-mem-list");
    const btn = document.getElementById("vedu-mem-btn");
    const a = getM();
    if (btn) btn.textContent = "🧠 Memory (" + a.length + ")";
    if (!list) return;
    list.replaceChildren();
    if (!a.length) {
      const empty = document.createElement("div");
      empty.textContent = "Abhi koi memory saved nahi hai.";
      empty.style.cssText = "color:#8e918f;font-size:12px;margin-top:10px";
      list.appendChild(empty);
      return;
    }
    a.forEach((m, i) => {
      const item = document.createElement("div");
      item.className = "vedu-mem-item";
      const span = document.createElement("span");
      span.textContent = m;
      const del = document.createElement("button");
      del.textContent = "🗑️";
      del.type = "button";
      del.setAttribute("aria-label", "Delete memory");
      del.style.cssText = "background:none;border:0;color:#f28b82;cursor:pointer;font-size:15px";
      del.onclick = () => window.delVM(i);
      item.append(span, del);
      list.appendChild(item);
    });
  }

  if (!document.getElementById("vedu-ext-style")) {
    const style = document.createElement("style");
    style.id = "vedu-ext-style";
    style.textContent = `
      #vedu-mem-btn{position:static!important;display:flex!important;align-items:center!important;justify-content:center!important;align-self:flex-start!important;margin:4px 0 10px!important;width:100%!important;background:rgba(30,31,40,.92)!important;color:#e3e3e3!important;border:1px solid rgba(180,170,210,.24)!important;border-radius:12px!important;padding:9px 12px!important;font-size:13px!important;line-height:1.2!important;cursor:pointer!important}
      #vedu-gems-bar{display:flex;gap:6px;overflow-x:auto;padding:4px 12px 7px;max-width:760px;margin:0 auto;scrollbar-width:none}
      #vedu-gems-bar::-webkit-scrollbar{display:none}
      .vedu-gem-pill{background:#1e1f20;color:#c4c7c5;border:1px solid #444;border-radius:16px;padding:6px 12px;font-size:12px;white-space:nowrap;cursor:pointer;transition:.15s}
      .vedu-gem-pill.active{background:#004a77;color:#c2e7ff;border-color:#7fcfff}
      #vedu-mem-modal{display:none;position:fixed;inset:0;background:rgba(0,0,0,0.78);z-index:100950;align-items:center;justify-content:center;padding:16px}
      #vedu-mem-box{background:#1e1f20;border:1px solid #444;border-radius:18px;width:100%;max-width:420px;padding:18px;color:#eee;font-family:Arial,sans-serif}
      .vedu-mem-item{display:flex;justify-content:space-between;align-items:center;background:#131314;padding:9px 12px;border-radius:10px;margin-top:8px;font-size:13px;gap:8px}
      body.vedu-light #vedu-mem-btn,body.vedu-light .vedu-gem-pill{background:#fff!important;color:#222!important;border-color:#d0d0d0!important}
      body.vedu-light .vedu-gem-pill.active{background:#d3e3fd!important;color:#062e6f!important;border-color:#1a73e8!important}
    `;
    document.head.appendChild(style);
  }

  function mount() {
    if (!document.body) return;

    if (!document.getElementById("vedu-mem-modal")) {
      const modal = document.createElement("div");
      modal.id = "vedu-mem-modal";
      modal.innerHTML = `
        <div id="vedu-mem-box">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
            <strong>🧠 VEDU AI Memory</strong>
            <button id="vedu-mem-close" type="button" aria-label="Close memory" style="background:none;border:0;color:#aaa;font-size:22px;cursor:pointer">✕</button>
          </div>
          <div style="display:flex;gap:7px">
            <input id="vedu-mem-input" placeholder="Jaise: Mera naam Shreyansh hai..." style="min-width:0;flex:1;background:#131314;border:1px solid #444;border-radius:10px;padding:10px;color:white">
            <button id="vedu-mem-save" type="button" style="background:#a8c7fa;color:#062e6f;border:0;border-radius:10px;padding:0 14px;font-weight:600;cursor:pointer">Save</button>
          </div>
          <div id="vedu-mem-list" style="max-height:220px;overflow-y:auto;margin-top:10px"></div>
        </div>`;
      document.body.appendChild(modal);
      modal.addEventListener("click", (e) => {
        if (e.target === modal) modal.style.display = "none";
      });
      document.getElementById("vedu-mem-close").addEventListener("click", () => {
        modal.style.display = "none";
      });
      const saveAction = () => {
        const inp = document.getElementById("vedu-mem-input");
        if (!inp || !inp.value.trim()) return;
        addM(inp.value);
        inp.value = "";
      };
      document.getElementById("vedu-mem-save").addEventListener("click", saveAction);
      document.getElementById("vedu-mem-input").addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          saveAction();
        }
      });
    }

    let memButton = document.getElementById("vedu-mem-btn");
    if (!memButton) {
      memButton = document.createElement("button");
      memButton.id = "vedu-mem-btn";
      memButton.type = "button";
      memButton.addEventListener("click", () => {
        if (typeof window.closeSidebar === "function") window.closeSidebar();
        renderM();
        const modal = document.getElementById("vedu-mem-modal");
        if (modal) modal.style.display = "flex";
      });
    }

    const sidebar = document.getElementById("sidebar");
    const historyTitle = sidebar && sidebar.querySelector(".history");
    if (historyTitle && memButton.parentElement !== sidebar) {
      historyTitle.insertAdjacentElement("beforebegin", memButton);
    } else if (!historyTitle && memButton.parentElement !== document.body) {
      document.body.appendChild(memButton);
    }
    renderM();

    const input = document.getElementById("input");
    const wrapper = input && input.parentElement;
    if (wrapper && wrapper.parentNode && !document.getElementById("vedu-gems-bar")) {
      const bar = document.createElement("div");
      bar.id = "vedu-gems-bar";
      Object.keys(MODES).forEach((k) => {
        const b = document.createElement("button");
        b.type = "button";
        b.dataset.mode = k;
        b.className = "vedu-gem-pill" + (mode === k ? " active" : "");
        b.textContent = MODES[k].label;
        b.addEventListener("click", () => window.veduSetMode(k));
        bar.appendChild(b);
      });
      wrapper.parentNode.insertBefore(bar, wrapper);
    }
  }

  // Single fetch wrapper for VEDU memory & mode context injection
  const originalFetch = window.fetch.bind(window);
  window.fetch = async function (resource, options) {
    const url = typeof resource === "string" ? resource : (resource && resource.url) || "";
    if ((url.includes("/api/chat") || url.includes("/api/stream")) && options && typeof options.body === "string") {
      try {
        const data = JSON.parse(options.body);
        if (Array.isArray(data.messages) && data.messages.length) {
          const last = data.messages[data.messages.length - 1];
          const t = String((last && (last.text || last.content)) || "").trim();

          if (/^(yaad rakhna|yaad rakh|remember that|remember)[:\s,-]/i.test(t)) {
            addM(t.replace(/^(yaad rakhna|yaad rakh|remember that|remember)[:\s,-]*/i, ""));
          }
          const name = t.match(/^(?:mera naam|my name is)\s+([a-zA-Z]{2,25})(?:\s+hai)?[.!]?$/i);
          if (name && name[1]) addM("User ka naam " + name[1] + " hai");

          const memories = getM();
          const modePrompt = MODES[mode] ? MODES[mode].prompt : "";
          let prefix = "";
          if (modePrompt) prefix += "[Selected AI Mode: " + modePrompt + "]\n";
          if (memories.length) prefix += "[User Memory: " + memories.join("; ") + "]";
          data.veduPrefix = prefix;
          options = { ...options, body: JSON.stringify(data) };
        }
      } catch (e) {}
    }
    return originalFetch(resource, options);
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount);
  } else {
    mount();
  }
})();
/* VEDU AI: Speaker (Read Aloud) + Mic (Speech-to-Text) */
(function () {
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

  function attachSpeakerButtons() {
    document.querySelectorAll('#chat .message-actions').forEach((bar) => {
      if (bar.querySelector('.vedu-speak-btn')) return;
      const msgDiv = bar.previousElementSibling;
      if (!msgDiv) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.title = 'Listen';
      btn.className = 'vedu-speak-btn';
      btn.innerHTML = '<svg viewBox="0 0 24 24"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>';
      btn.onclick = () => toggleReadAloud(btn, msgDiv.innerText || msgDiv.textContent);
      bar.prepend(btn);
    });
  }

  function attachMicButton() {
    const input = document.getElementById('input');
    const sendBtn = document.getElementById('send');
    if (!input || !sendBtn || document.getElementById('veduMicBtn')) return;
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) return;

    const micBtn = document.createElement('button');
    micBtn.id = 'veduMicBtn';
    micBtn.type = 'button';
    micBtn.title = 'Voice Input (Mic)';
    micBtn.style.cssText = 'background:transparent;border:none;color:#aeb2c0;cursor:pointer;padding:6px;display:inline-flex;align-items:center;justify-content:center;';
    micBtn.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>';

    const rec = new SpeechRec();
    rec.interimResults = true;
    rec.lang = 'hi-IN';
    let listening = false;

    micBtn.onclick = () => {
      if (listening) { rec.stop(); return; }
      try { rec.start(); } catch (e) {}
    };
    rec.onstart = () => { listening = true; micBtn.style.color = '#ef4444'; };
    rec.onend = () => { listening = false; micBtn.style.color = '#aeb2c0'; };
    rec.onresult = (e) => {
      let transcript = '';
      for (let i = 0; i < e.results.length; i++) transcript += e.results[i][0].transcript;
      input.value = transcript;
      input.dispatchEvent(new Event('input'));
    };

    sendBtn.parentNode.insertBefore(micBtn, sendBtn);
  }

  const obs = new MutationObserver(() => { attachSpeakerButtons(); attachMicButton(); });
  window.addEventListener('DOMContentLoaded', () => {
    attachSpeakerButtons();
    attachMicButton();
    obs.observe(document.body, { childList: true, subtree: true });
  });
})();
/* VEDU AI: Speaker + Mic + Project Delete Handler */
(function () {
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

  function attachSpeakerButtons() {
    document.querySelectorAll('#chat .message-actions').forEach((bar) => {
      if (bar.querySelector('.vedu-speak-btn')) return;
      const msgDiv = bar.previousElementSibling;
      if (!msgDiv) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.title = 'Listen';
      btn.className = 'vedu-speak-btn';
      btn.innerHTML = '<svg viewBox="0 0 24 24"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>';
      btn.onclick = () => toggleReadAloud(btn, msgDiv.innerText || msgDiv.textContent);
      bar.prepend(btn);
    });
  }

  function attachMicButton() {
    const input = document.getElementById('input');
    const sendBtn = document.getElementById('send');
    if (!input || !sendBtn || document.getElementById('veduMicBtn')) return;
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) return;

    const micBtn = document.createElement('button');
    micBtn.id = 'veduMicBtn';
    micBtn.type = 'button';
    micBtn.title = 'Voice Input (Mic)';
    micBtn.style.cssText = 'background:transparent;border:none;color:#aeb2c0;cursor:pointer;padding:6px;display:inline-flex;align-items:center;justify-content:center;';
    micBtn.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>';

    const rec = new SpeechRec();
    rec.interimResults = true;
    rec.lang = 'hi-IN';
    let listening = false;

    micBtn.onclick = () => {
      if (listening) { rec.stop(); return; }
      try { rec.start(); } catch (e) {}
    };
    rec.onstart = () => { listening = true; micBtn.style.color = '#ef4444'; };
    rec.onend = () => { listening = false; micBtn.style.color = '#aeb2c0'; };
    rec.onresult = (e) => {
      let transcript = '';
      for (let i = 0; i < e.results.length; i++) transcript += e.results[i][0].transcript;
      input.value = transcript;
      input.dispatchEvent(new Event('input'));
    };

    sendBtn.parentNode.insertBefore(micBtn, sendBtn);
  }

  const obs = new MutationObserver(() => { attachSpeakerButtons(); attachMicButton(); });
  window.addEventListener('DOMContentLoaded', () => {
    attachSpeakerButtons();
    attachMicButton();
    obs.observe(document.body, { childList: true, subtree: true });
  });
})();

window.veduDeleteProject = window.veduDeleteProject || function (id) {
  if (!id) return;
  try {
    const list = JSON.parse(localStorage.getItem('veduProjects') || '[]').filter((p) => p && p.id !== id);
    localStorage.setItem('veduProjects', JSON.stringify(list));
  } catch (e) {}
};
