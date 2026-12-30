/* 台灣國小互動學習網 首頁控制（獨立檔以配合嚴格 CSP script-src 'self'）| PolyForm Noncommercial 1.0.0 */
(function () {
  'use strict';
  var ST = window.TW_EL_STORAGE;
  var AU = window.TW_EL_AUDIO;
  var link = document.getElementById('home-bopomofo-link');
  var chineseLink = document.getElementById('home-chinese-link');
  var mathLink = document.getElementById('home-math-link');
  var mathUpperLink = document.getElementById('home-math-upper-link');
  var bridgeLink = document.getElementById('home-bridge-link');
  var btns = document.querySelectorAll('.level-switch button');

  function setUrlLevel(lv) {
    try {
      var u = new URL(window.location.href);
      u.searchParams.set('level', lv);
      window.history.replaceState(null, '', u.toString());
    } catch (e) {}
  }

  function sync(explicitLv) {
    var lv = (explicitLv === 'advanced' || explicitLv === 'standard') ? explicitLv : ST.getDifficulty();
    link.setAttribute('href', 'bopomofo/index.html?level=' + lv);
    if (chineseLink) chineseLink.setAttribute('href', 'chinese/index.html?level=' + lv);
    if (mathLink) mathLink.setAttribute('href', 'math/index.html?level=' + lv);
    if (mathUpperLink) mathUpperLink.setAttribute('href', 'math-upper/index.html?level=' + lv);
    if (bridgeLink) bridgeLink.setAttribute('href', 'math-upper/index.html?level=' + lv + '#bridge');
    Array.prototype.forEach.call(btns, function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-level') === lv));
    });
  }

  Array.prototype.forEach.call(btns, function (b) {
    b.addEventListener('click', function () {
      var raw = b.getAttribute('data-level');
      var next = ST.setDifficulty(raw) || (raw === 'advanced' ? 'advanced' : 'standard');
      setUrlLevel(next);
      if (AU) AU.playClick();
      sync(next);
    });
  });
  sync();

  /* 家長長按 2 秒（防誤觸 UX 護欄） */
  var gate = document.getElementById('home-parent-gate');
  var panel = document.getElementById('home-parent-panel');
  var timer = null;
  function cancel() {
    clearTimeout(timer);
    timer = null;
    gate.classList.remove('holding');
  }
  gate.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    gate.classList.add('holding');
    timer = setTimeout(function () {
      cancel();
      panel.hidden = false;
      if (AU) AU.renderVoiceSelector(document.getElementById('home-voice-selector'));
      panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 2000);
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { gate.addEventListener(ev, cancel); });
  gate.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  document.getElementById('home-parent-close').addEventListener('click', function () { panel.hidden = true; });

  var txt = document.getElementById('home-backup-text');
  var msg = document.getElementById('home-backup-msg');
  document.getElementById('home-export').addEventListener('click', function () {
    var json = ST.exportBackupJson();
    txt.value = json;
    try {
      var url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      var a = document.createElement('a');
      a.href = url;
      a.download = 'tw-el-backup.json';
      a.click();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    } catch (e) {}
    msg.textContent = '已匯出備份。';
  });
  document.getElementById('home-import').addEventListener('click', function () {
    var r = ST.importBackupJson(txt.value);
    msg.textContent = r.ok ? '已匯入 ' + r.count + ' 筆設定。' : (r.reason || '內容格式不對，請再貼一次。');
    if (r.ok) {
      var importedLv = null;
      try { importedLv = window.localStorage.getItem('tw_el_difficulty'); } catch (e) {}
      if (importedLv !== 'advanced' && importedLv !== 'standard') importedLv = ST.getDifficulty();
      setUrlLevel(importedLv);
      sync(importedLv);
    }
  });

  if (AU) AU.init();
})();
