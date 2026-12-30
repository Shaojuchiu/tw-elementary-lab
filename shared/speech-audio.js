/* 台灣國小互動學習網 三層人聲架構 window.TW_EL_AUDIO | PolyForm Noncommercial 1.0.0 */
(function () {
  'use strict';
  var S = function () { return window.TW_EL_STORAGE; };
  var synth = window.speechSynthesis || null;
  var allVoices = [];
  var initDone = false;
  var recKeys = {};
  var curAudio = null;
  var actx = null;

  var ZH_RANK = [/natural/i, /neural/i, /online/i, /hsiaochen/i, /hsiaoyu/i, /yunjhe/i, /meijia|mei-jia/i, /google/i];
  var EN_RANK = [/natural/i, /neural/i, /aria/i, /jenny/i, /\bguy\b/i, /samantha/i, /karen/i, /google us english/i, /google uk english/i];
  var ROBOTIC_RE = /hanhan|yating|zhiwei|desktop/i;
  var NATURAL_RE = /natural|neural|online|hsiaochen|hsiaoyu|yunjhe|meijia|mei-jia|google|aria|jenny|samantha/i;

  function norm(l) { return String(l || '').replace('_', '-').toLowerCase(); }
  function isZh(v) {
    var l = norm(v.lang);
    return l === 'zh-tw' || l === 'zh-hant-tw' || l === 'cmn-tw';
  }
  function isEn(v) {
    var l = norm(v.lang);
    return l === 'en-us' || l === 'en-gb';
  }
  function score(v, rank) {
    var s = 0;
    for (var i = 0; i < rank.length; i++) if (rank[i].test(v.name)) s += (rank.length - i) * 10;
    if (v.localService === false) s += 8;
    if (ROBOTIC_RE.test(v.name) && !/natural|neural|online/i.test(v.name)) s -= 40;
    return s;
  }
  function loadVoices() {
    if (!synth) return;
    try { allVoices = synth.getVoices() || []; } catch (e) { allVoices = []; }
  }
  function getVoices(group) {
    var isG = group === 'en' ? isEn : isZh;
    var rank = group === 'en' ? EN_RANK : ZH_RANK;
    return allVoices.filter(isG).sort(function (a, b) { return score(b, rank) - score(a, rank); });
  }
  function pickVoice(group) {
    var list = getVoices(group);
    var prefs = S().getVoicePrefs();
    var uri = group === 'en' ? prefs.enVoiceURI : prefs.zhVoiceURI;
    if (uri) {
      for (var i = 0; i < list.length; i++) if (list[i].voiceURI === uri) return list[i];
    }
    if (group === 'en') {
      var us = list.filter(function (v) { return norm(v.lang) === 'en-us'; });
      return us[0] || list[0] || null;
    }
    return list[0] || null;
  }

  /* Tier 1：離線真人音檔（manifest 或家長本機錄音） */
  function openDb(cb) {
    try {
      var rq = window.indexedDB.open('tw_el_audio', 1);
      rq.onupgradeneeded = function () { rq.result.createObjectStore('rec'); };
      rq.onsuccess = function () { cb(rq.result); };
      rq.onerror = function () { cb(null); };
    } catch (e) { cb(null); }
  }
  function loadRecKeys(done) {
    openDb(function (db) {
      if (!db) return done();
      try {
        var r = db.transaction('rec', 'readonly').objectStore('rec').getAllKeys();
        r.onsuccess = function () { (r.result || []).forEach(function (k) { recKeys[k] = 1; }); done(); };
        r.onerror = function () { done(); };
      } catch (e) { done(); }
    });
  }
  function saveRecording(key, blob, cb) {
    openDb(function (db) {
      if (!db) return cb && cb(false);
      try {
        var tx = db.transaction('rec', 'readwrite');
        tx.objectStore('rec').put(blob, key);
        tx.oncomplete = function () { recKeys[key] = 1; cb && cb(true); };
        tx.onerror = function () { cb && cb(false); };
      } catch (e) { cb && cb(false); }
    });
  }
  function playBlobOrUrl(src, rate, done) {
    try {
      if (curAudio) curAudio.pause();
      var a = new Audio(src);
      curAudio = a;
      a.preservesPitch = true;
      a.webkitPreservesPitch = true;
      a.mozPreservesPitch = true;
      a.playbackRate = rate || 1;
      var finished = false;
      var fin = function (ok) { if (!finished) { finished = true; done(ok); } };
      a.onended = function () { fin(true); };
      a.onerror = function () { fin(false); };
      var p = a.play();
      if (p && p.catch) p.catch(function () { fin(false); });
    } catch (e) { done(false); }
  }
  function tryRecorded(key, prefs, rate, cb) {
    if (!key || !prefs.preferRecordedAudio) return cb(false);
    var man = window.TW_EL_AUDIO_MANIFEST;
    if (recKeys[key]) {
      return openDb(function (db) {
        if (!db) return cb(false);
        try {
          var r = db.transaction('rec', 'readonly').objectStore('rec').get(key);
          r.onsuccess = function () {
            if (!r.result) return cb(false);
            var url = URL.createObjectURL(r.result);
            playBlobOrUrl(url, rate, function (ok) { URL.revokeObjectURL(url); cb(ok); });
          };
          r.onerror = function () { cb(false); };
        } catch (e) { cb(false); }
      });
    }
    if (man && typeof man === 'object' && Object.prototype.hasOwnProperty.call(man, key) && man[key]) {
      return playBlobOrUrl(man[key], rate, cb);
    }
    cb(false);
  }

  /* Tier 2：speechSynthesis */
  function speakTts(group, text, opts, done) {
    if (!synth || !text) return done(false);
    if (!allVoices.length) loadVoices();
    if (curAudio) { try { curAudio.pause(); } catch (e) {} }
    var prefs = S().getVoicePrefs();
    var rate = opts.rate || (group === 'en' ? prefs.enRate : prefs.zhRate);
    try { synth.cancel(); } catch (e) {}
    var u = new SpeechSynthesisUtterance(String(text));
    var v = pickVoice(group);
    if (group === 'en') {
      u.lang = v && norm(v.lang) === 'en-gb' ? 'en-GB' : 'en-US';
    } else {
      u.lang = 'zh-TW';
    }
    if (v) u.voice = v;
    if (!opts.rate && v && ROBOTIC_RE.test(v.name) && !/natural|neural|online/i.test(v.name) && rate < 0.95) {
      rate = 1.0;
    }
    u.rate = rate;
    u.pitch = opts.pitch || 1;
    u.onend = function () { done(true); };
    u.onerror = function () { done(false); };
    try { synth.speak(u); } catch (e) { done(false); }
  }
  function speak(group, text, opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
      var prefs = S().getVoicePrefs();
      var rate = opts.rate || (group === 'en' ? prefs.enRate : prefs.zhRate);
      try { if (synth) synth.cancel(); } catch (e) {}
      tryRecorded(opts.recordedKey || opts.audioKey, prefs, rate, function (ok) {
        if (ok) {
          if (opts.onend) opts.onend(true);
          return resolve(true);
        }
        speakTts(group, text, opts, function (r) {
          if (opts.onend) opts.onend(r);
          resolve(r);
        });
      });
    });
  }

  /* Tier 3：Web Audio 音效 */
  function ctx() {
    if (!actx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { actx = new AC(); } catch (e) { return null; }
    }
    if (actx.state === 'suspended') { try { actx.resume(); } catch (e) {} }
    return actx;
  }
  function tone(freq, start, dur, type, vol, endFreq) {
    var c = ctx();
    if (!c) return;
    var o = c.createOscillator();
    var g = c.createGain();
    var t0 = c.currentTime + start;
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (endFreq) o.frequency.linearRampToValueAtTime(endFreq, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.15, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(c.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }
  var TONES = { 1: [5, 5], 2: [3, 5], 3: [2, 1, 4], 4: [5, 1], 5: [3, 3] };
  var DEG = { 1: 262, 2: 294, 3: 330, 4: 392, 5: 523 };

  function renderVoiceSelector(el) {
    if (!el) return;
    el.textContent = '';
    var st = S();
    var prefs = st.getVoicePrefs();
    function mk(tag, cls, txt) {
      var n = document.createElement(tag);
      if (cls) n.className = cls;
      if (txt != null) n.textContent = txt;
      return n;
    }
    var wrap = mk('div', 'voice-selector');
    function row(group, label, sample) {
      var r = mk('div', 'voice-row');
      var lab = mk('label', 'voice-label', label);
      var sel = mk('select', 'voice-select');
      sel.setAttribute('aria-label', label);
      var list = getVoices(group);
      var auto = mk('option', null, list.length ? '自動挑選最自然人聲' : '（此裝置沒有可用人聲）');
      auto.value = '';
      sel.appendChild(auto);
      list.forEach(function (v) {
        var o = mk('option', null, v.name + '（' + v.lang + '）');
        o.value = v.voiceURI;
        sel.appendChild(o);
      });
      sel.value = group === 'en' ? prefs.enVoiceURI : prefs.zhVoiceURI;
      if (sel.value !== (group === 'en' ? prefs.enVoiceURI : prefs.zhVoiceURI)) sel.value = '';
      sel.addEventListener('change', function () {
        st.setVoicePrefs(group === 'en' ? { enVoiceURI: sel.value } : { zhVoiceURI: sel.value });
        previewVoice(group, sel.value);
      });
      var btn = mk('button', 'btn btn-ghost', '試聽');
      btn.type = 'button';
      btn.addEventListener('click', function () { previewVoice(group, sel.value); });
      r.appendChild(lab);
      r.appendChild(sel);
      r.appendChild(btn);
      return r;
    }
    wrap.appendChild(row('zh', '中文人聲', '你好'));
    wrap.appendChild(row('en', '英文人聲', 'Hello'));
    var rates = mk('div', 'voice-rates');
    rates.appendChild(mk('span', 'voice-label', '跟讀語速'));
    [0.75, 0.85, 1.0].forEach(function (r) {
      var b = mk('button', 'btn btn-ghost rate-btn', r.toFixed(2).replace(/0$/, '') + 'x');
      b.type = 'button';
      var cur = Math.abs(prefs.zhRate - 0.9) < 0.001 ? null : prefs.zhRate;
      b.setAttribute('aria-pressed', String(cur === r || (cur === null && false)));
      b.addEventListener('click', function () {
        st.setVoicePrefs({ zhRate: r, enRate: r });
        prefs = st.getVoicePrefs();
        Array.prototype.forEach.call(rates.querySelectorAll('.rate-btn'), function (x) { x.setAttribute('aria-pressed', 'false'); });
        b.setAttribute('aria-pressed', 'true');
        previewVoice('zh', st.getVoicePrefs().zhVoiceURI);
      });
      rates.appendChild(b);
    });
    wrap.appendChild(rates);
    var zhList = getVoices('zh');
    if (zhList.length && !zhList.some(function (v) { return NATURAL_RE.test(v.name); })) {
      var note = mk('p', 'voice-note', '💡 目前瀏覽器僅提供系統基本音，聽起來較機械；Windows 電腦建議改用 Microsoft Edge 開啟，即可免費享有更溫柔的台灣自然人聲（HsiaoChen Natural）。');
      note.style.cssText = 'margin:4px 0 0;font-size:14px;color:#7a5c3a;background:#fff4d4;padding:8px 10px;border-radius:12px;';
      wrap.appendChild(note);
    }
    el.appendChild(wrap);
  }
  function previewVoice(group, uri) {
    if (uri != null) {
      var list = getVoices(group);
      var found = list.filter(function (v) { return v.voiceURI === uri; })[0];
      if (found) {
        try { if (synth) synth.cancel(); } catch (e) {}
        var u = new SpeechSynthesisUtterance(group === 'en' ? 'Hello! Nice to meet you.' : '你好，我們一起學注音。');
        u.lang = group === 'en' ? (norm(found.lang) === 'en-gb' ? 'en-GB' : 'en-US') : 'zh-TW';
        u.voice = found;
        var p = S().getVoicePrefs();
        u.rate = group === 'en' ? p.enRate : p.zhRate;
        try { synth.speak(u); } catch (e) {}
        return;
      }
    }
    return group === 'en' ? speakEn('Hello! Nice to meet you.') : speakZh('你好，我們一起學注音。');
  }
  function speakZh(text, opts) { return speak('zh', text, opts); }
  function speakEn(text, opts) { return speak('en', text, opts); }

  function init(cb) {
    loadVoices();
    if (!initDone) {
      initDone = true;
      if (synth) {
        var again = function () { loadVoices(); document.dispatchEvent(new CustomEvent('tw-el-voices-ready')); };
        if (synth.addEventListener) synth.addEventListener('voiceschanged', again);
        else synth.onvoiceschanged = again;
        setTimeout(loadVoices, 300);
        setTimeout(loadVoices, 1200);
      }
      loadRecKeys(function () {});
    }
    if (cb) {
      if (allVoices.length || !synth) cb();
      else setTimeout(function () { loadVoices(); cb(); }, 350);
    }
  }

  window.TW_EL_AUDIO = {
    init: init,
    getVoices: function (g) { loadVoices(); return getVoices(g); },
    speakZh: speakZh,
    speakEn: speakEn,
    previewVoice: previewVoice,
    renderVoiceSelector: function (el) {
      init();
      renderVoiceSelector(el);
      if (el && !el._twElVoicesBound) {
        el._twElVoicesBound = true;
        document.addEventListener('tw-el-voices-ready', function () {
          if (el.isConnected) renderVoiceSelector(el);
        });
      }
    },
    saveRecording: saveRecording,
    stop: function () { try { if (synth) synth.cancel(); } catch (e) {} if (curAudio) curAudio.pause(); },
    playSuccess: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, i * 0.09, 0.22, 'triangle', 0.14); }); },
    playGentleTryAgain: function () { tone(392, 0, 0.18, 'sine', 0.1); tone(330, 0.16, 0.26, 'sine', 0.08); },
    playClick: function () { tone(660, 0, 0.07, 'sine', 0.08); },
    playToneCurve: function (n) {
      var seq = TONES[n] || TONES[1];
      var base = DEG[seq[0]];
      if (n === 1 || n === 5) return tone(n === 1 ? DEG[5] : DEG[3], 0, 0.5, 'sine', 0.12);
      var step = 0.22;
      for (var i = 0; i < seq.length - 1; i++) tone(DEG[seq[i]], i * step, step, 'sine', 0.12, DEG[seq[i + 1]]);
      if (!base) return;
    },
  };
})();
