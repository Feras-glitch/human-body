/* جسر أندرويد لـ«أنا وجسمي» — يُحقن أول الصفحة في نسخة الـAPK فقط (نظير packaging/android/android-bridge.js).
   الفرق: النطق بثلاث لغات (العربية والإنجليزية والصينية) بصوت مثبّت على الجهاز فقط،
   وإشعار انتهاء النطق (onend) لتمضي الأنشطة بعد انتهاء الجملة لا قبلها. */
(function () {
  var A = window.AndroidApp;
  if (!A) return;
  var LANGS = [['ar', 'ar'], ['en', 'en-US'], ['zh', 'zh-CN']];

  function Utterance(text) {
    this.text = text || ''; this.lang = 'ar'; this.rate = 1; this.pitch = 1; this.volume = 1;
    this.voice = null; this.onstart = null; this.onend = null; this.onerror = null;
  }
  var cur = null, timer = null;
  function finish(u) {
    if (timer) { clearInterval(timer); timer = null; }
    if (cur === u) cur = null;
    if (u && typeof u.onend === 'function') { try { u.onend({}); } catch (e) {} }
  }
  function has(tag) { try { return A.ttsHas ? !!A.ttsHas(tag) : (tag === 'ar' && !!A.ttsArabic()); } catch (e) { return false; } }
  var synth = {
    pending: false, paused: false, onvoiceschanged: null,
    get speaking() { try { return A.isSpeaking(); } catch (e) { return false; } },
    speak: function (u) {
      if (cur) finish(cur);
      cur = u;
      var lang = String(u && (u.voice && u.voice.lang || u.lang) || 'ar');
      try { A.speak(String(u && u.text || ''), lang, Number(u && u.rate || 1)); } catch (e) {}
      if (u && typeof u.onstart === 'function') { try { u.onstart({}); } catch (e) {} }
      /* انتهاء النطق: يبدأ المحرك بعد لحظة، ثم يُنتظر حتى يسكت */
      var started = Date.now(), heard = false;
      timer = setInterval(function () {
        var on = false; try { on = A.isSpeaking(); } catch (e) {}
        if (on) heard = true;
        if ((heard && !on) || (!heard && Date.now() - started > 1500) || Date.now() - started > 30000) finish(u);
      }, 120);
    },
    cancel: function () { try { A.stop(); } catch (e) {} if (cur) finish(cur); },
    pause: function () { this.cancel(); },
    resume: function () {},
    getVoices: function () {
      var out = [];
      for (var i = 0; i < LANGS.length; i++) if (has(LANGS[i][0])) out.push({ name: 'Android ' + LANGS[i][0], lang: LANGS[i][1], voiceURI: 'android-' + LANGS[i][0], localService: true, default: i === 0 });
      return out;
    },
    addEventListener: function () {}, removeEventListener: function () {}
  };
  try { Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: Utterance, configurable: true, writable: true }); } catch (e) { window.SpeechSynthesisUtterance = Utterance; }
  try { Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true }); } catch (e) { window.speechSynthesis = synth; }

  /* محرك النطق يجهز بعد فتح الصفحة: تُعاد قراءة الأصوات حين يجهز */
  var tries = 0, poll = setInterval(function () {
    var ready = false; try { ready = A.ttsReady(); } catch (e) {}
    if (ready || ++tries > 40) { clearInterval(poll); if (typeof synth.onvoiceschanged === 'function') { try { synth.onvoiceschanged({}); } catch (e) {} } }
  }, 250);

  /* حفظ ملف التصدير من الاستوديو: نافذة النظام لاختيار المكان */
  function saveLink(a) {
    var name = a.getAttribute('download') || 'file';
    fetch(a.href).then(function (r) { return r.blob(); }).then(function (b) {
      var fr = new FileReader();
      fr.onload = function () { var s = String(fr.result); A.saveFile(name, b.type || 'application/octet-stream', s.slice(s.indexOf(',') + 1)); };
      fr.readAsDataURL(b);
    });
  }
  var isLocalData = function (h) { return /^(data|blob):/.test(h || ''); };
  var origClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (this.hasAttribute('download') && isLocalData(this.href)) { saveLink(this); return; }
    return origClick.call(this);
  };
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[download]') : null;
    if (a && isLocalData(a.href)) { e.preventDefault(); saveLink(a); }
  }, true);
})();
