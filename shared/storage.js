/* 台灣國小互動學習網 共用儲存層 window.TW_EL_STORAGE（命名空間 tw_el_*）| PolyForm Noncommercial 1.0.0 */
(function () {
  'use strict';
  var K = {
    difficulty: 'tw_el_difficulty',
    voice: 'tw_el_voice_prefs',
    stars: 'tw_el_stars',
    dictation: 'tw_el_dictation',
  };
  var PREFIX = 'tw_el_';
  var LEVELS = ['standard', 'advanced'];
  var DEFAULT_VOICE = { zhVoiceURI: '', enVoiceURI: '', zhRate: 0.9, enRate: 0.85, preferRecordedAudio: true };
  var mem = {};

  function lsGet(k) {
    try {
      var v = window.localStorage.getItem(k);
      return v === null ? (k in mem ? mem[k] : null) : v;
    } catch (e) {
      return k in mem ? mem[k] : null;
    }
  }
  function lsSet(k, v) {
    mem[k] = v;
    try {
      window.localStorage.setItem(k, v);
    } catch (e) {}
  }
  function readJson(k, fallback) {
    var raw = lsGet(k);
    if (raw == null) return fallback;
    try {
      var o = JSON.parse(raw);
      return o == null ? fallback : o;
    } catch (e) {
      return fallback;
    }
  }
  function writeJson(k, o) {
    lsSet(k, JSON.stringify(o));
  }
  function validLevel(v) {
    return LEVELS.indexOf(v) >= 0 ? v : null;
  }
  function modKey(mod) {
    return PREFIX + String(mod || 'misc').replace(/[^a-z0-9_]/gi, '') + '_progress';
  }

  var api = {
    LEVELS: LEVELS,
    getDifficulty: function () {
      var q = null;
      try {
        q = new URLSearchParams(window.location.search).get('level');
      } catch (e) {}
      var fromUrl = validLevel(q);
      if (fromUrl) return fromUrl;
      return validLevel(lsGet(K.difficulty)) || 'standard';
    },
    setDifficulty: function (level) {
      var v = validLevel(level) || 'standard';
      lsSet(K.difficulty, v);
      try {
        window.dispatchEvent(new CustomEvent('tw-el-difficulty-change', { detail: { level: v } }));
      } catch (e) {}
      return v;
    },
    getVoicePrefs: function () {
      var o = readJson(K.voice, {});
      var out = {};
      for (var k in DEFAULT_VOICE) out[k] = DEFAULT_VOICE[k];
      if (o && typeof o === 'object') for (var j in DEFAULT_VOICE) if (typeof o[j] === typeof DEFAULT_VOICE[j]) out[j] = o[j];
      return out;
    },
    setVoicePrefs: function (patch) {
      var cur = api.getVoicePrefs();
      if (patch && typeof patch === 'object') for (var k in patch) if (k in DEFAULT_VOICE) cur[k] = patch[k];
      writeJson(K.voice, cur);
      return cur;
    },
    getStars: function () {
      var o = readJson(K.stars, {});
      return {
        stars: Math.max(0, Number(o.stars) || 0),
        roundsCompleted: Math.max(0, Number(o.roundsCompleted) || 0),
        badges: Array.isArray(o.badges) ? o.badges : [],
      };
    },
    addStar: function (count, badgeId) {
      var s = api.getStars();
      s.stars += Math.max(0, Math.floor(Number(count) || 1));
      if (badgeId && s.badges.indexOf(badgeId) < 0) s.badges.push(badgeId);
      writeJson(K.stars, s);
      try {
        window.dispatchEvent(new CustomEvent('tw-el-stars-change', { detail: s }));
      } catch (e) {}
      return s;
    },
    recordRoundCompleted: function () {
      var s = api.getStars();
      s.roundsCompleted += 1;
      writeJson(K.stars, s);
      return { roundsCompleted: s.roundsCompleted, needEyeBreak: s.roundsCompleted % 3 === 0 };
    },
    getProgress: function (mod) {
      var o = readJson(modKey(mod), {});
      return o && typeof o === 'object' ? o : {};
    },
    saveProgress: function (mod, obj) {
      writeJson(modKey(mod), obj && typeof obj === 'object' ? obj : {});
    },
    getDictationList: function () {
      var a = readJson(K.dictation, []);
      return Array.isArray(a) ? a.filter(function (x) { return typeof x === 'string'; }) : [];
    },
    saveDictationList: function (arr) {
      writeJson(K.dictation, (Array.isArray(arr) ? arr : []).map(String));
    },
    exportBackupJson: function () {
      var data = {};
      var keys = {};
      try {
        for (var i = 0; i < window.localStorage.length; i++) keys[window.localStorage.key(i)] = 1;
      } catch (e) {}
      for (var m in mem) keys[m] = 1;
      Object.keys(keys).forEach(function (k) {
        if (k.indexOf(PREFIX) === 0) data[k] = lsGet(k);
      });
      return JSON.stringify({ app: 'tw-el', version: 1, exportedAt: new Date().toISOString(), data: data }, null, 2);
    },
    importBackupJson: function (str) {
      try {
        var o = JSON.parse(str);
        if (!o || o.app !== 'tw-el' || !o.data || typeof o.data !== 'object') return { ok: false, count: 0 };
        var n = 0;
        Object.keys(o.data).forEach(function (k) {
          if (k.indexOf(PREFIX) !== 0 || typeof o.data[k] !== 'string') return;
          if (k === K.difficulty && !validLevel(o.data[k])) return;
          lsSet(k, o.data[k]);
          n++;
        });
        return { ok: true, count: n };
      } catch (e) {
        return { ok: false, count: 0 };
      }
    },
  };
  window.TW_EL_STORAGE = api;
})();
