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
