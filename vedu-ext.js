(function () {
  if (window.__veduExtLoaded) return;
  window.__veduExtLoaded = true;

  const MODES = {
    default: { label: "✨ Default", prompt: "" },
    gym: { label: "💪 Gym Coach", prompt: "Act as a strict Indian Gym Coach. Focus on muscle hypertrophy, fat loss, workout programming and Indian diet macros. Give practical advice." },
    coder: { label: "💻 Fast Coder", prompt: "Act as a senior software developer. Give accurate, clean, copy-paste-ready code and step-by-step debugging instructions." },
    creative: { label: "🎬 Creative Director", prompt: "Act as a professional cinematic creative director and AI prompt engineer. Give original, detailed creative ideas." }
  };

  let mode = localStorage.getItem("vedu_mode") || "default";
  const getM = () => {
    try { return JSON.parse(localStorage.getItem("vedu_memories") || "[]"); }
    catch (e) { return []; }
  };
  const saveM = a => {
    localStorage.setItem("vedu_memories", JSON.stringify(a));
    renderM();
  };
  const addM = value => {
    const v = String(value || "").trim();
    if (!v) return;
    const a = getM();
    if (!a.includes(v)) { a.push(v); saveM(a); }
  };

  window.delVM = i => {
    const a = getM();
    a.splice(i, 1);
    saveM(a);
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
      del.style.cssText = "background:none;border:0;color:#f28b82;cursor:pointer";
      del.onclick = () => window.delVM(i);
      item.append(span, del);
      list.appendChild(item);
    });
  }

  const style = document.createElement("style");
  style.textContent = `
    #vedu-mem-btn{position:fixed;top:14px;right:64px;z-index:99999;background:#1e1f20;color:#e3e3e3;border:1px solid #444;border-radius:20px;padding:7px 12px;font-size:12px;cursor:pointer}
    #vedu-gems-bar{display:flex;gap:6px;overflow-x:auto;padding:5px 12px 8px;max-width:760px;margin:0 auto;scrollbar-width:none}
    .vedu-gem-pill{background:#1e1f20;color:#c4c7c5;border:1px solid #444;border-radius:16px;padding:6px 12px;font-size:12px;white-space:nowrap;cursor:pointer}
    .vedu-gem-pill.active{background:#004a77;color:#c2e7ff;border-color:#7fcfff}
    #vedu-mem-modal{display:none;position:fixed;inset:0;background:#000c;z-index:100000;align-items:center;justify-content:center;padding:16px}
    #vedu-mem-box{background:#1e1f20;border:1px solid #444;border-radius:18px;width:100%;max-width:420px;padding:18px;color:#eee;font-family:Arial,sans-serif}
    .vedu-mem-item{display:flex;justify-content:space-between;align-items:center;background:#131314;padding:9px 12px;border-radius:10px;margin-top:8px;font-size:13px;gap:8px}
  `;
  document.head.appendChild(style);

  function mount() {
    if (!document.body) return;

    if (!document.getElementById("vedu-mem-modal")) {
      const modal = document.createElement("div");
      modal.id = "vedu-mem-modal";
      modal.innerHTML = `
        <div id="vedu-mem-box">
          <div style="display:flex;justify-content:space-between;margin-bottom:12px">
            <strong>🧠 VEDU AI Memory</strong>
            <button id="vedu-mem-close" style="background:none;border:0;color:#aaa;font-size:20px">✕</button>
          </div>
          <div style="display:flex;gap:7px">
            <input id="vedu-mem-input" placeholder="Mera naam Swyam hai..." style="min-width:0;flex:1;background:#131314;border:1px solid #444;border-radius:10px;padding:9px;color:white">
            <button id="vedu-mem-save" style="background:#a8c7fa;color:#062e6f;border:0;border-radius:10px;padding:0 14px">Save</button>
          </div>
          <div id="vedu-mem-list" style="max-height:220px;overflow-y:auto;margin-top:10px"></div>
        </div>`;
      document.body.appendChild(modal);
      modal.onclick = e => { if (e.target === modal) modal.style.display = "none"; };
      document.getElementById("vedu-mem-close").onclick = () => modal.style.display = "none";
      document.getElementById("vedu-mem-save").onclick = () => {
        const input = document.getElementById("vedu-mem-input");
        addM(input.value);
        input.value = "";
      };
    }


    const saveBtn = document.getElementById("vedu-mem-save");
    const memInput = document.getElementById("vedu-mem-input");
    const closeBtn = document.getElementById("vedu-mem-close");
    const modal = document.getElementById("vedu-mem-modal");

    if (saveBtn && memInput) {
      saveBtn.onclick = () => {
        if (!memInput.value.trim()) return;
        addM(memInput.value);
        memInput.value = "";
      };
    }
    if (closeBtn && modal) {
      closeBtn.onclick = () => modal.style.display = "none";
    }

    if (!document.getElementById("vedu-mem-btn")) {
      const b = document.createElement("button");
      b.id = "vedu-mem-btn";
      b.type = "button";
      b.onclick = () => {
        renderM();
        document.getElementById("vedu-mem-modal").style.display = "flex";
      };
      document.body.appendChild(b);
    }
    renderM();

    const input = document.getElementById("input");
    const wrapper = input && input.parentElement;
    if (wrapper && !document.getElementById("vedu-gems-bar")) {
      const bar = document.createElement("div");
      bar.id = "vedu-gems-bar";
      Object.keys(MODES).forEach(k => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "vedu-gem-pill" + (mode === k ? " active" : "");
        b.textContent = MODES[k].label;
        b.onclick = () => {
          mode = k;
          localStorage.setItem("vedu_mode", k);
          bar.querySelectorAll("button").forEach(x => x.classList.remove("active"));
          b.classList.add("active");
        };
        bar.appendChild(b);
      });
      wrapper.parentNode.insertBefore(bar, wrapper);
    }
  }

  const originalFetch = window.fetch;
  window.fetch = async function (url, options) {
    if (typeof url === "string" &&
        (url.includes("/api/chat") || url.includes("/api/stream")) &&
        options && options.body) {
      try {
        const data = JSON.parse(options.body);
        if (Array.isArray(data.messages) && data.messages.length) {
          const last = data.messages[data.messages.length - 1];
          const t = String((last && (last.text || last.content)) || "").trim();

          if (/^(yaad rakhna|yaad rakh|remember)/i.test(t)) {
            addM(t.replace(/^(yaad rakhna|yaad rakh|remember that|remember)[:\s,-]*/i, ""));
          }
          const name = t.match(/(?:mera naam|my name is)\s+([a-zA-Z]{2,20})/i);
          if (name && name[1]) addM("User ka naam " + name[1] + " hai");

          const weight = t.match(/(?:mera weight|my weight|weight)\s*([0-9]{2,3}\s*kg)/i);
          if (weight && weight[1]) addM("User ka weight " + weight[1] + " hai");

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
    return originalFetch.call(this, url, options);
  };

  mount();
  setInterval(mount, 800);

  if (!window.__veduSaveCapture) {
    window.__veduSaveCapture = true;

    function refreshAllMemoryLists() {
      const memories = getM();
      document.querySelectorAll('[id="vedu-mem-list"]').forEach(list => {
        list.replaceChildren();
        if (!memories.length) {
          const empty = document.createElement("div");
          empty.textContent = "Abhi koi memory saved nahi hai.";
          list.appendChild(empty);
        }
        memories.forEach((m, i) => {
          const item = document.createElement("div");
          item.className = "vedu-mem-item";
          const span = document.createElement("span");
          span.textContent = m;
          const del = document.createElement("button");
          del.type = "button";
          del.textContent = "🗑️";
          del.onclick = () => {
            const a = getM();
            a.splice(i, 1);
            localStorage.setItem("vedu_memories", JSON.stringify(a));
            refreshAllMemoryLists();
          };
          item.append(span, del);
          list.appendChild(item);
        });
      });
      document.querySelectorAll('[id="vedu-mem-btn"]').forEach(b => {
        b.textContent = "🧠 Memory (" + memories.length + ")";
      });
    }

    document.addEventListener("click", function(e) {
      const btn = e.target.closest && e.target.closest('[id="vedu-mem-save"]');
      if (!btn) return;

      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();

      const box = btn.closest("#vedu-mem-box");
      const input = box && box.querySelector('[id="vedu-mem-input"]');
      const value = input ? input.value.trim() : "";
      if (!value) {
        if (input) input.focus();
        return;
      }

      const memories = getM();
      if (!memories.includes(value)) memories.push(value);
      localStorage.setItem("vedu_memories", JSON.stringify(memories));
      if (input) input.value = "";
      refreshAllMemoryLists();
      btn.textContent = "Saved ✓";
      setTimeout(() => { btn.textContent = "Save"; }, 1200);
    }, true);
  }

})();
