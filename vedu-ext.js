/* VEDU AI: Complete Clean Extension (Zero-Backtick) */
(function () {
  var st = document.createElement('style');
  st.textContent =
    '#sidebar{transition:transform .25s ease!important}' +
    '#sidebar:not(.open){transform:translateX(-105%)!important;pointer-events:none!important}' +
    '#sidebar.open{transform:translateX(0)!important;pointer-events:auto!important}' +
    '.vedu-ext-panel{position:fixed;inset:0;background:rgba(7,10,20,.84);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px}' +
    '.vedu-ext-card{background:#13182b;border:1px solid #2b3558;color:#eef2ff;border-radius:16px;width:100%;max-width:420px;padding:18px;box-shadow:0 16px 40px rgba(0,0,0,.5)}' +
    '.vedu-ext-head{display:flex;justify-content:space-between;align-items:center;font-weight:600;font-size:17px;margin-bottom:12px}' +
    '.vedu-ext-close{background:none;border:none;color:#aeb2c0;font-size:22px;cursor:pointer}';
  document.head.appendChild(st);

  function closeSb() {
    var sb = document.getElementById('sidebar');
    var bd = document.getElementById('sidebarBackdrop');
    if (sb) sb.classList.remove('open');
    if (bd) bd.classList.remove('open', 'show');
  }

  function showBox(title, html) {
    closeSb();
    var old = document.querySelector('.vedu-ext-panel');
    if (old) old.remove();
    var w = document.createElement('div');
    w.className = 'vedu-ext-panel';
    w.innerHTML =
      '<div class="vedu-ext-card">' +
      '<div class="vedu-ext-head"><span>' + title + '</span>' +
      '<button class="vedu-ext-close" type="button">✕</button></div>' +
      '<div>' + html + '</div></div>';
    w.onclick = function (e) {
      if (e.target === w || e.target.classList.contains('vedu-ext-close')) w.remove();
    };
    document.body.appendChild(w);
  }

  function bindSb() {
    var sb = document.getElementById('sidebar');
    if (!sb || sb.dataset.veduBound) return;
    sb.dataset.veduBound = '1';
    sb.addEventListener('click', function (e) {
      var item = e.target.closest('button, a, div');
      if (!item || !sb.contains(item)) return;
      var label = (item.innerText || '').trim();
      var input = document.getElementById('input');

      if (label === 'New chat') {
        closeSb();
        if (typeof window.newChat === 'function') window.newChat();
      } else if (label === 'Images') {
        closeSb();
        if (input) { input.value = 'Generate an image of '; input.focus(); }
      } else if (label === 'Library') {
        var imgs = Array.prototype.map.call(document.querySelectorAll('#chat img'), function (i) {
          return '<img src="' + i.src + '" style="width:100%;border-radius:10px;margin-bottom:8px;">';
        }).join('');
        showBox('Library', imgs || '<p style="color:#aeb2c0;">Abhi chat mein koi saved image nahi hai.</p>');
      } else if (label === 'Customize') {
        var saved = localStorage.getItem('veduCustomPrompt') || '';
        showBox(
          'Customize VEDU AI',
          '<textarea id="veduCustBox" rows="4" style="width:100%;background:#0c1020;color:#fff;border:1px solid #2b3558;border-radius:10px;padding:10px;" placeholder="VEDU AI ko kaise jawab dena chahiye...">' +
            saved +
            '</textarea>' +
            '<button id="veduSaveCust" type="button" style="margin-top:10px;width:100%;padding:10px;border:none;border-radius:10px;background:#3b82f6;color:#fff;font-weight:600;">Save</button>'
        );
        var b = document.getElementById('veduSaveCust');
        if (b) {
          b.onclick = function () {
            localStorage.setItem('veduCustomPrompt', document.getElementById('veduCustBox').value);
            var p = document.querySelector('.vedu-ext-panel');
            if (p) p.remove();
          };
        }
      } else if (label === 'Projects') {
        showBox('Projects', '<p style="color:#aeb2c0;">Apne project ka naam chat mein likh kar shuru karein.</p>');
      } else if (label === 'Remote') {
        showBox('Remote Status', '<p style="color:#a5f3fc;">Server: Online</p><p style="color:#aeb2c0;font-size:13px;">URL: ' + location.origin + '</p>');
      } else if (label === 'Explore') {
        closeSb();
        if (input) { input.value = 'Aaj ki top tech aur AI news batao'; input.focus(); }
      }
    });
  }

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

  var obs = new MutationObserver(function () { bindSb(); addSpeakers(); addSingleMic(); });
  window.addEventListener('DOMContentLoaded', function () {
    bindSb();
    addSpeakers();
    addSingleMic();
    obs.observe(document.body, { childList: true, subtree: true });
  });
})();

window.veduDeleteProject = window.veduDeleteProject || function (id) {
  if (!id) return;
  try {
    var list = JSON.parse(localStorage.getItem('veduProjects') || '[]').filter(function (p) { return p && p.id !== id; });
    localStorage.setItem('veduProjects', JSON.stringify(list));
  } catch (e) {}
};
