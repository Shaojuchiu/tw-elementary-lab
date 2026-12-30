/* 國小中高年級數學館 UI — 程式碼授權 PolyForm Noncommercial 1.0.0；教材 CC BY-NC-SA 4.0 */
(function () {
  'use strict';

  var S = window.TW_EL_STORAGE || {};
  var A = window.TW_EL_AUDIO || {};
  var LABS = window.TW_EL_MATH_UPPER_LABS || {};
  var RAW_Q = window.TW_EL_MATH_UPPER_QUIZZES || {};
  var THEMES = Array.isArray(RAW_Q) ? RAW_Q : (Array.isArray(RAW_Q.themes) ? RAW_Q.themes : []);
  var PROG_KEY = 'tw_el_math_upper_progress';
  var MAX_IMPORT_BYTES = 262144;

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function safe(fn, dflt) { try { var r = fn(); return r === undefined ? dflt : r; } catch (e) { return dflt; } }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function randInt(lo, hi) { return lo + Math.floor(Math.random() * (hi - lo + 1)); }
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a || 1; }

  /* ---------- 語音（防禦） ---------- */
  function synthFallback(text, rate) {
    if (!('speechSynthesis' in window) || !text) return;
    try {
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text); u.lang = 'zh-TW'; u.rate = rate || 0.9;
      speechSynthesis.speak(u);
    } catch (e) {}
  }
  function speak(text, optsOrRate) {
    var opts = typeof optsOrRate === 'number' ? { rate: optsOrRate } : Object.assign({}, optsOrRate || {});
    if (!text) return;
    if (typeof A.speakZh === 'function') safe(function () { A.speakZh(text, opts); });
    else synthFallback(text, opts.rate);
  }
  function sfx(name, arg) { if (typeof A[name] === 'function') safe(function () { A[name](arg); }); }

  /* ---------- 儲存與進度 ---------- */
  function getLevel() {
    var v = safe(function () { return S.getDifficulty(); }, null);
    return v === 'advanced' ? 'advanced' : 'standard';
  }
  var level = getLevel();
  function setLevel(v) {
    level = v === 'advanced' ? 'advanced' : 'standard';
    safe(function () { S.setDifficulty(level); });
    safe(function () {
      if (window.history && typeof window.history.replaceState === 'function') {
        var u = new URL(window.location.href);
        u.searchParams.set('level', level);
        window.history.replaceState(null, '', u.toString());
      }
    });
    renderLevel();
  }
  function loadProgress() {
    var p = null;
    if (typeof S.getProgress === 'function') p = safe(function () { return S.getProgress('math_upper'); }, null);
    if (!p || typeof p !== 'object') p = safe(function () { return JSON.parse(localStorage.getItem(PROG_KEY)); }, null);
    if (!p || typeof p !== 'object') p = {};
    if (!p.quizStats || typeof p.quizStats !== 'object') p.quizStats = {};
    if (typeof p.roundsDone !== 'number') p.roundsDone = 0;
    return p;
  }
  function saveProgress(p) {
    if (typeof S.saveProgress === 'function') safe(function () { S.saveProgress('math_upper', p); });
    safe(function () { localStorage.setItem(PROG_KEY, JSON.stringify(p)); });
  }
  function recordQuizStat(qId, type) {
    if (!qId) return;
    var p = loadProgress();
    var st = p.quizStats[qId] || (p.quizStats[qId] = { seen: 0, ok: 0, miss: 0 });
    if (type === 'miss') st.miss = (st.miss || 0) + 1;
    else {
      st.seen = (st.seen || 0) + 1;
      if (type === 'done-first') st.ok = (st.ok || 0) + 1;
    }
    saveProgress(p);
  }
  function starCount() {
    var r = safe(function () { return S.getStars(); }, 0);
    if (typeof r === 'number') return r;
    if (r && typeof r === 'object') return r.stars || r.total || r.count || 0;
    return 0;
  }
  function addStars(n) {
    for (var i = 0; i < n; i++) safe(function () { S.addStar(); });
    renderStars();
  }
  function renderStars() { $('mu-star-count').textContent = String(starCount()); }

  /* ---------- 提示、撒花、晃動 ---------- */
  var toastTimer;
  function toast(msg) {
    var t = $('mu-toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.hidden = true; }, 2200);
  }
  function confetti() {
    var box = document.createElement('div'); box.className = 'mu-confetti'; box.setAttribute('aria-hidden', 'true');
    var em = ['⭐', '🎉', '✨', '🌟', '🎈'];
    for (var i = 0; i < 26; i++) {
      var s = document.createElement('span'); s.textContent = em[i % em.length];
      s.style.left = Math.random() * 94 + '%'; s.style.animationDelay = Math.random() * 0.5 + 's';
      box.appendChild(s);
    }
    document.body.appendChild(box); setTimeout(function () { box.remove(); }, 2400);
    sfx('playSuccess');
  }
  function shake(el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); sfx('playGentleTryAgain'); }

  /* ---------- 頂部與分頁 ---------- */
  function renderLevel() {
    document.querySelectorAll('.mu-diff-btn').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.level === level));
    });
    $('mu-back').setAttribute('href', '../index.html?level=' + level);
    $('mu-low-link').setAttribute('href', '../math/index.html?level=' + level);
    if (MU.mode === 'challenge') nextMultChallenge(); else renderMult();
    if (FR.mode === 'challenge') nextFracChallenge(); else renderFraction();
    if (AG.mode === 'challenge') nextAngleChallenge(); else renderAngle();
    nextBridgeEq(true);
    resetQuizView();
  }
  var tabs = ['mult', 'fraction', 'geometry', 'bridge', 'quiz'];
  function showTab(name) {
    tabs.forEach(function (t) { $('panel-' + t).hidden = t !== name; });
    document.querySelectorAll('.mu-tab').forEach(function (b) {
      b.setAttribute('aria-selected', String(b.dataset.tab === name));
    });
    $('panel-parent').hidden = true;
    sfx('playClick');
    if (name === 'geometry') renderAngle();
  }

  /* ---------- Tab 1：九九乘法面積矩陣 ---------- */
  var MU = { mode: 'free', a: 4, b: 6, chal: null, guess: 0, passed: false, recent: [] };
  function maxMultDim() { return level === 'advanced' ? 12 : 9; }
  function multGridHtml(a, b, splitDist) {
    var html = '<div class="mu-matrix" style="grid-template-columns:repeat(' + b + ',auto)">';
    for (var r = 0; r < a; r++) {
      for (var c = 0; c < b; c++) {
        var cls = 'mu-sq';
        if (splitDist) {
          var rHi = a > 10 && r >= 10, cHi = b > 10 && c >= 10;
          if (rHi && cHi) cls += ' c4';
          else if (cHi) cls += ' c2';
          else if (rHi) cls += ' c3';
        }
        html += '<span class="' + cls + '"></span>';
      }
    }
    return html + '</div>';
  }
  function renderMult() {
    var maxD = maxMultDim();
    if (MU.mode === 'free') {
      MU.a = Math.min(MU.a, maxD); MU.b = Math.min(MU.b, maxD);
      $('mu-ma-val').textContent = String(MU.a);
      $('mu-mb-val').textContent = String(MU.b);
      $('mu-mult-eq').textContent = MU.a + ' × ' + MU.b + ' = ' + (MU.a * MU.b);
      var showSplit = level === 'advanced' && (MU.a > 10 || MU.b > 10);
      $('mu-mult-grid').innerHTML = multGridHtml(MU.a, MU.b, showSplit);
      if (showSplit) {
        var txt = '';
        if (MU.b > 10 && MU.a <= 10) txt = '分配律拆解：' + MU.a + ' × ' + MU.b + ' = (' + MU.a + ' × 10) + (' + MU.a + ' × ' + (MU.b - 10) + ') = ' + (MU.a * 10) + ' + ' + (MU.a * (MU.b - 10)) + ' = ' + (MU.a * MU.b);
        else if (MU.a > 10 && MU.b <= 10) txt = '分配律拆解：' + MU.a + ' × ' + MU.b + ' = (10 × ' + MU.b + ') + (' + (MU.a - 10) + ' × ' + MU.b + ') = ' + (10 * MU.b) + ' + ' + ((MU.a - 10) * MU.b) + ' = ' + (MU.a * MU.b);
        else txt = '分配律拆解：10×10 + 10×' + (MU.b - 10) + ' + ' + (MU.a - 10) + '×10 + ' + (MU.a - 10) + '×' + (MU.b - 10) + ' = ' + (MU.a * MU.b);
        $('mu-mult-split').textContent = txt; $('mu-mult-split').hidden = false;
      } else {
        $('mu-mult-split').hidden = true;
      }
      $('mu-mult-msg').textContent = level === 'advanced' ? '進階 1–12 乘法：超過 10 會自動用色塊呈現分配律拆解！' : '調整直排與橫排數量，看看矩形面積格子怎麼算出積！';
      $('mu-mult-free').hidden = false; $('mu-mult-chal').hidden = true;
    } else {
      var ch = MU.chal; if (!ch) return;
      var sa = ch.hide === 'a' ? (MU.passed ? ch.a : '?') : ch.a;
      var sb = ch.hide === 'b' ? (MU.passed ? ch.b : '?') : ch.b;
      var sp = ch.hide === 'product' ? (MU.passed ? ch.a * ch.b : '?') : (ch.a * ch.b);
      $('mu-mult-eq').textContent = sa + ' × ' + sb + ' = ' + sp;
      $('mu-mult-split').hidden = true;
      $('mu-mult-grid').innerHTML = multGridHtml(ch.a, ch.b, level === 'advanced' && (ch.a > 10 || ch.b > 10));
      $('mu-mc-val').textContent = String(MU.guess);
      $('mu-mult-free').hidden = true; $('mu-mult-chal').hidden = false;
    }
  }
  function nextMultChallenge() {
    var src = LABS.multChallenges && (LABS.multChallenges[level] || LABS.multChallenges.standard);
    var pool = Array.isArray(src) ? src : [];
    var picked = null;
    if (pool.length) {
      var avail = pool.filter(function (_, i) { return MU.recent.indexOf(level + i) === -1; });
      if (!avail.length) { MU.recent = []; avail = pool; }
      picked = avail[Math.floor(Math.random() * avail.length)];
      MU.recent.push(level + pool.indexOf(picked));
    } else {
      var a = level === 'advanced' ? randInt(6, 12) : randInt(2, 9);
      var b = level === 'advanced' ? randInt(6, 12) : randInt(2, 9);
      picked = { a: a, b: b, hide: 'product', tip: '把格子分成 5 或 10 一組來數更快！' };
    }
    var hide = picked.hide || 'product';
    var ans = hide === 'a' ? picked.a : (hide === 'b' ? picked.b : picked.a * picked.b);
    MU.chal = { a: picked.a, b: picked.b, hide: hide, ans: ans, tip: picked.tip || '' };
    MU.guess = 0; MU.passed = false; MU.rewarded = false;
    $('mu-mc-fb').hidden = true;
    var msg = hide === 'product'
      ? (picked.a + ' 乘以 ' + picked.b + ' 等於多少？')
      : ('哪一個數填進問號裡，能讓算式成立？');
    $('mu-mult-msg').textContent = '🎲 ' + msg;
    renderMult();
    speak(msg);
  }
  function checkMultChallenge() {
    if (!MU.chal || MU.passed) return;
    var fb = $('mu-mc-fb'); fb.hidden = false;
    if (MU.guess === MU.chal.ans) {
      MU.passed = true; confetti(); if (!MU.rewarded) { MU.rewarded = true; addStars(1); }
      fb.className = 'mu-tip mu-hint is-ok';
      fb.textContent = '🌟 答對了！' + MU.chal.a + ' × ' + MU.chal.b + ' = ' + (MU.chal.a * MU.chal.b) + '！';
      renderMult();
    } else {
      shake($('mu-mult-eq'));
      fb.className = 'mu-tip mu-hint is-warn';
      fb.textContent = MU.chal.tip ? ('💡 ' + MU.chal.tip) : (MU.guess < MU.chal.ans ? '💡 再大一點點喔！' : '💡 稍微太大了一點，減一些試試看！');
    }
  }

  /* ---------- Tab 2：分數面積切割 ---------- */
  var FR = { mode: 'free', view: 'pie', num: 1, den: 2, shaded: [true, false], chal: null, passed: false, recent: [] };
  function setShadedCount(n, den) {
    var arr = [];
    for (var i = 0; i < den; i++) arr.push(i < n);
    return arr;
  }
  function pieSvgHtml(den, shadedArr, clickable, size) {
    var s = size || 200, cx = s / 2, cy = s / 2, r = s * 0.42, out = '';
    for (var i = 0; i < den; i++) {
      var a1 = (i * 360 / den - 90) * Math.PI / 180;
      var a2 = ((i + 1) * 360 / den - 90) * Math.PI / 180;
      var x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
      var x2 = cx + r * Math.cos(a2), y2 = cy + r * Math.sin(a2);
      var large = (360 / den) > 180 ? 1 : 0;
      var d = 'M ' + cx + ' ' + cy + ' L ' + x1.toFixed(1) + ' ' + y1.toFixed(1) + ' A ' + r.toFixed(1) + ' ' + r.toFixed(1) + ' 0 ' + large + ' 1 ' + x2.toFixed(1) + ' ' + y2.toFixed(1) + ' Z';
      var fill = shadedArr[i] ? '#f08a4b' : '#fffdf7';
      out += '<path d="' + d + '" fill="' + fill + '" stroke="#3b5998" stroke-width="2.5"' +
        (clickable ? ' class="mu-slice" data-slice="' + i + '"' : '') + '/>';
    }
    return '<svg viewBox="0 0 ' + s + ' ' + s + '" width="' + s + '" height="' + s + '" role="img" aria-label="分數圓餅圖">' + out + '</svg>';
  }
  function barSvgHtml(den, shadedArr, clickable, w) {
    var width = w || 280, h = 68, sw = (width - 12) / den, out = '';
    for (var i = 0; i < den; i++) {
      var fill = shadedArr[i] ? '#f08a4b' : '#fffdf7';
      out += '<rect x="' + (6 + i * sw).toFixed(1) + '" y="8" width="' + sw.toFixed(1) + '" height="52" fill="' + fill + '" stroke="#3b5998" stroke-width="2.5"' +
        (clickable ? ' class="mu-slice" data-slice="' + i + '"' : '') + '/>';
    }
    return '<svg viewBox="0 0 ' + width + ' ' + h + '" width="' + width + '" height="' + h + '" role="img" aria-label="分數長條圖">' + out + '</svg>';
  }
  function fracSvg(den, shadedArr, clickable, size) {
    return FR.view === 'bar' ? barSvgHtml(den, shadedArr, clickable, size ? size + 60 : 280) : pieSvgHtml(den, shadedArr, clickable, size || 200);
  }
  function shadedCount() { return FR.shaded.filter(Boolean).length; }
  function renderFraction() {
    if (FR.mode === 'free') {
      var n = shadedCount(), d = FR.den;
      $('mu-fn-val').textContent = String(n);
      $('mu-fd-val').textContent = String(d);
      var g = gcd(n, d);
      var simp = (n > 0 && g > 1) ? (' = ' + (n / g) + '/' + (d / g)) : '';
      $('mu-frac-eq').textContent = n + ' / ' + d + simp;
      $('mu-frac-stage').innerHTML = '<div class="mu-frac-box">' + fracSvg(d, FR.shaded, true, 200) + '</div>';
      var eqs = [];
      for (var mul = 2; mul <= 3; mul++) {
        if (d * mul <= 24) eqs.push('<span class="mu-equiv-pill">' + n + '/' + d + ' = ' + (n * mul) + '/' + (d * mul) + '</span>');
      }
      $('mu-frac-equiv').innerHTML = eqs.join('');
      $('mu-frac-msg').textContent = '點選切片即可著色，也可以調整分母觀察等值分數！';
      $('mu-frac-free').hidden = false; $('mu-frac-chal').hidden = true;
    } else {
      var ch = FR.chal; if (!ch) return;
      $('mu-frac-free').hidden = true; $('mu-frac-chal').hidden = false;
      $('mu-frac-eq').textContent = FR.passed ? (shadedCount() + ' / ' + ch.targetDen) : ('已塗 ' + shadedCount() + ' 份（共 ' + ch.targetDen + ' 份）');
      if (ch.mode === 'equiv') {
        $('mu-frac-stage').innerHTML =
          '<div class="mu-frac-box"><strong>題目：' + ch.num + '/' + ch.den + '</strong>' + fracSvg(ch.den, setShadedCount(ch.num, ch.den), false, 150) + '</div>' +
          '<div class="mu-frac-box"><strong>請塗出等值分數（分母 ' + ch.targetDen + '）</strong>' + fracSvg(ch.targetDen, FR.shaded, true, 170) + '</div>';
      } else {
        $('mu-frac-stage').innerHTML = '<div class="mu-frac-box">' + fracSvg(ch.targetDen, FR.shaded, true, 210) + '</div>';
      }
    }
  }
  function nextFracChallenge() {
    var src = LABS.fractionChallenges && (LABS.fractionChallenges[level] || LABS.fractionChallenges.standard);
    var pool = Array.isArray(src) ? src : [];
    var picked = null;
    if (pool.length) {
      var avail = pool.filter(function (_, i) { return FR.recent.indexOf(level + i) === -1; });
      if (!avail.length) { FR.recent = []; avail = pool; }
      picked = avail[Math.floor(Math.random() * avail.length)];
      FR.recent.push(level + pool.indexOf(picked));
    } else {
      picked = level === 'advanced'
        ? { mode: 'equiv', prompt: '請在右圖塗出和 1/2 一樣大的分數！', num: 1, den: 2, targetNum: 3, targetDen: 6, tip: '把圓餅切細成 6 份，一半就是 3 份！' }
        : { mode: 'shade', prompt: '請在圖上塗出 3/4！', num: 3, den: 4, targetNum: 3, targetDen: 4, tip: '總共分成 4 份，塗滿其中 3 份。' };
    }
    FR.chal = picked; FR.passed = false; FR.rewarded = false;
    FR.shaded = setShadedCount(0, picked.targetDen || picked.den || 4);
    $('mu-fc-fb').hidden = true;
    $('mu-frac-msg').textContent = '🎲 ' + picked.prompt;
    renderFraction();
    speak(picked.prompt);
  }
  function checkFracChallenge() {
    if (!FR.chal || FR.passed) return;
    var cnt = shadedCount(), fb = $('mu-fc-fb'); fb.hidden = false;
    var ok = cnt * FR.chal.den === FR.chal.num * FR.chal.targetDen || cnt === FR.chal.targetNum;
    if (ok) {
      FR.passed = true; confetti(); if (!FR.rewarded) { FR.rewarded = true; addStars(1); }
      fb.className = 'mu-tip mu-hint is-ok';
      fb.textContent = '🌟 塗得剛剛好！就是 ' + cnt + '/' + FR.chal.targetDen + '！';
      renderFraction();
    } else {
      shake($('mu-frac-stage'));
      fb.className = 'mu-tip mu-hint is-warn';
      fb.textContent = FR.chal.tip ? ('💡 ' + FR.chal.tip) : '💡 再數數看總共分成幾份，需要塗幾份喔！';
    }
  }

  /* ---------- Tab 3A：互動量角器 Canvas（Pointer Events） ---------- */
  var AG = { mode: 'free', deg: 60, dragging: false, pid: null, chal: null, passed: false, recent: [] };
  function angleKind(d) { return d === 90 ? '直角' : d === 180 ? '平角' : d < 90 ? '銳角' : '鈍角'; }
  function drawAngleCanvas() {
    var cv = $('mu-ang-cv'), ctx = cv.getContext('2d');
    var cx = 150, cy = 225, r = 122;
    ctx.clearRect(0, 0, 300, 300);
    // 半圓量角器底板
    ctx.fillStyle = '#f8fbff'; ctx.strokeStyle = '#5c85d6'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI, 0, false); ctx.closePath(); ctx.fill(); ctx.stroke();
    // 刻度
    for (var d = 0; d <= 180; d += 5) {
      var rad = (180 - d) * Math.PI / 180;
      var big = d % 30 === 0, mid = d % 10 === 0;
      var r1 = big ? r - 18 : mid ? r - 12 : r - 7;
      ctx.strokeStyle = big ? '#243042' : '#94a9c9'; ctx.lineWidth = big ? 2.5 : 1.2;
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(rad) * r1, cy - Math.sin(rad) * r1); ctx.lineTo(cx + Math.cos(rad) * r, cy - Math.sin(rad) * r); ctx.stroke();
      if (big) {
        ctx.fillStyle = '#243042'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(d), cx + Math.cos(rad) * (r - 30), cy - Math.sin(rad) * (r - 30));
      }
    }
    // 角度扇形著色
    var aRad = AG.deg * Math.PI / 180;
    ctx.fillStyle = 'rgba(240,138,75,0.28)';
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, 68, 0, -aRad, true); ctx.closePath(); ctx.fill();
    // 基準線 (0°)
    ctx.strokeStyle = '#243042'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + r, cy); ctx.stroke();
    // 可拖曳藍色射線
    var tx = cx + Math.cos(aRad) * r, ty = cy - Math.sin(aRad) * r;
    ctx.strokeStyle = '#2b7de9'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(tx, ty); ctx.stroke();
    ctx.fillStyle = '#2b7de9'; ctx.beginPath(); ctx.arc(tx, ty, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#243042'; ctx.beginPath(); ctx.arc(cx, cy, 7, 0, Math.PI * 2); ctx.fill();
  }
  function renderAngle() {
    drawAngleCanvas();
    if (AG.mode === 'free') {
      $('mu-ang-read').hidden = false;
      $('mu-ang-read').textContent = AG.deg + '°（' + angleKind(AG.deg) + '）';
      $('mu-ang-speak').hidden = false;
      $('mu-ang-check').hidden = true; $('mu-ang-next').hidden = true; $('mu-ang-fb').hidden = true;
      $('mu-ang-msg').textContent = '用手指或滑鼠拖曳藍色射線，或按下方按鈕調整角度！';
    } else {
      $('mu-ang-read').hidden = !AG.passed;
      if (AG.passed) $('mu-ang-read').textContent = AG.deg + '°（' + angleKind(AG.deg) + '）';
      $('mu-ang-speak').hidden = true;
      $('mu-ang-check').hidden = false; $('mu-ang-next').hidden = false;
    }
  }
  function bindAngleDrag() {
    var cv = $('mu-ang-cv');
    function update(e) {
      var r = cv.getBoundingClientRect();
      var x = (e.clientX - r.left) * 300 / r.width;
      var y = (e.clientY - r.top) * 300 / r.height;
      var dx = x - 150, dy = 225 - y;
      if (dy < 0) dy = 0;
      var deg = Math.round(Math.atan2(dy, dx) * 180 / Math.PI);
      AG.deg = Math.max(0, Math.min(180, deg));
      if (AG.mode === 'challenge') { AG.passed = false; $('mu-ang-fb').hidden = true; }
      renderAngle();
    }
    cv.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault(); safe(function () { cv.setPointerCapture(e.pointerId); });
      AG.dragging = true; AG.pid = e.pointerId; update(e);
    });
    cv.addEventListener('pointermove', function (e) {
      if (!AG.dragging || e.pointerId !== AG.pid) return;
      e.preventDefault(); update(e);
    });
    function end(e) {
      if (!AG.dragging || (e && e.pointerId !== AG.pid)) return;
      AG.dragging = false; safe(function () { cv.releasePointerCapture(e.pointerId); });
    }
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  }
  function nextAngleChallenge() {
    var src = LABS.angleChallenges && (LABS.angleChallenges[level] || LABS.angleChallenges.standard);
    var pool = Array.isArray(src) ? src : [];
    var picked = null;
    if (pool.length) {
      var avail = pool.filter(function (_, i) { return AG.recent.indexOf(level + i) === -1; });
      if (!avail.length) { AG.recent = []; avail = pool; }
      picked = avail[Math.floor(Math.random() * avail.length)];
      AG.recent.push(level + pool.indexOf(picked));
    } else {
      var td = level === 'advanced' ? randInt(3, 33) * 5 : [30, 45, 60, 90, 120, 135, 150][randInt(0, 6)];
      picked = { targetDeg: td, kind: angleKind(td), prompt: '請把量角器撥出 ' + td + '°！', tip: '對準量角器上的數字刻度慢慢調整！' };
    }
    AG.chal = picked; AG.passed = false; AG.rewarded = false;
    AG.deg = Math.abs(45 - picked.targetDeg) <= 10 ? 120 : 45; // 確保初始角不等於目標角
    $('mu-ang-fb').hidden = true;
    $('mu-ang-msg').textContent = '🎲 ' + picked.prompt;
    renderAngle();
    speak(picked.prompt);
  }
  function checkAngleChallenge() {
    if (!AG.chal || AG.passed) return;
    var fb = $('mu-ang-fb'); fb.hidden = false;
    if (Math.abs(AG.deg - AG.chal.targetDeg) <= 3) {
      AG.passed = true; AG.deg = AG.chal.targetDeg; confetti(); if (!AG.rewarded) { AG.rewarded = true; addStars(1); }
      fb.className = 'mu-tip mu-hint is-ok';
      fb.textContent = '🌟 太精準了！就是 ' + AG.chal.targetDeg + '°（' + angleKind(AG.chal.targetDeg) + '）！';
      renderAngle();
    } else {
      shake($('mu-ang-cv'));
      fb.className = 'mu-tip mu-hint is-warn';
      fb.textContent = AG.chal.tip ? ('💡 ' + AG.chal.tip) : (AG.deg < AG.chal.targetDeg ? '💡 角度還太小，再張開一點點！' : '💡 角度太大囉，合起來一點點！');
    }
  }

  /* ---------- Tab 3B：正方體 11 種展開圖實驗室 ---------- */
  var NET = { mode: 'explore', idx: 0, showPairs: true, quizNet: null, answered: false };
  var PAIR_COLORS = ['#ffd166', '#9be7a8', '#9ec5fe'];
  function netsList() {
    return Array.isArray(LABS.cubeNets) && LABS.cubeNets.length ? LABS.cubeNets : [
      { name: '1-4-1 十字型', valid: true, cells: [[0, 1], [1, 0], [1, 1], [1, 2], [1, 3], [2, 1]], oppositePairs: [[0, 5], [1, 3], [2, 4]], reason: '中間四格圍成側面，上下兩格剛好當頂面和底面！' }
    ];
  }
  function netSvgHtml(net, colorPairs) {
    var cells = net && Array.isArray(net.cells) ? net.cells : [];
    var pairOf = {};
    if (colorPairs && net.valid && Array.isArray(net.oppositePairs)) {
      net.oppositePairs.forEach(function (pair, pi) {
        pair.forEach(function (idx) { pairOf[idx] = PAIR_COLORS[pi % 3]; });
      });
    }
    var sz = 44, ox = 15, oy = 12, out = '';
    for (var r = 0; r < 4; r++) {
      for (var c = 0; c < 5; c++) {
        out += '<rect x="' + (ox + c * sz) + '" y="' + (oy + r * sz) + '" width="' + sz + '" height="' + sz + '" fill="none" stroke="#e2eaf5" stroke-width="1"/>';
      }
    }
    cells.forEach(function (rc, i) {
      var fill = pairOf[i] || '#d8e6ff';
      out += '<rect x="' + (ox + rc[1] * sz + 2) + '" y="' + (oy + rc[0] * sz + 2) + '" width="' + (sz - 4) + '" height="' + (sz - 4) + '" rx="6" fill="' + fill + '" stroke="#3b5998" stroke-width="2.5"/>' +
        '<text x="' + (ox + rc[1] * sz + sz / 2) + '" y="' + (oy + rc[0] * sz + sz / 2 + 6) + '" text-anchor="middle" font-size="16" font-weight="800" fill="#243042">' + (i + 1) + '</text>';
    });
    return '<svg viewBox="0 0 250 200" role="img" aria-label="正方體展開圖">' + out + '</svg>';
  }
  function renderNet() {
    var list = netsList();
    if (NET.mode === 'explore') {
      var net = list[NET.idx % list.length];
      $('mu-net-svg').innerHTML = netSvgHtml(net, NET.showPairs);
      $('mu-net-info').textContent = (NET.idx + 1) + '/' + list.length + '【' + net.name + '】' + (net.valid ? '✅ 可以摺成正方體！' : '🧩 無法摺成正方體：') + ' ' + (net.reason || '');
      $('mu-net-explore').hidden = false; $('mu-net-quiz').hidden = true;
    } else {
      $('mu-net-explore').hidden = true; $('mu-net-quiz').hidden = false;
      if (!NET.quizNet) nextNetQuiz();
      else $('mu-net-svg').innerHTML = netSvgHtml(NET.quizNet, NET.answered);
    }
  }
  function nextNetQuiz() {
    var list = netsList();
    NET.quizNet = list[Math.floor(Math.random() * list.length)];
    NET.answered = false;
    $('mu-nq-fb').hidden = true; $('mu-nq-next').hidden = true;
    $('mu-net-msg').textContent = '🎲 想想看，這張展開圖能不能剛好摺成一個正方體？';
    $('mu-net-svg').innerHTML = netSvgHtml(NET.quizNet, false);
  }
  function answerNetQuiz(guessValid) {
    if (!NET.quizNet || NET.answered) return;
    var fb = $('mu-nq-fb'); fb.hidden = false;
    if (guessValid === !!NET.quizNet.valid) {
      NET.answered = true; confetti(); addStars(1);
      $('mu-net-svg').innerHTML = netSvgHtml(NET.quizNet, true);
      fb.className = 'mu-tip mu-hint is-ok';
      fb.textContent = '🌟 答對了！【' + NET.quizNet.name + '】' + (NET.quizNet.reason || '');
      $('mu-nq-next').hidden = false;
    } else {
      shake($('mu-net-svg'));
      fb.className = 'mu-tip mu-hint is-warn';
      fb.textContent = '💡 試著在腦中把 6 個面往內摺起來，看看會不會有兩個面重疊喔！';
    }
  }

  /* ---------- Tab 4：小六先修天平方程式（juniorBridge） ---------- */
  var BR = { idx: 0, eq: null, coeff: 1, cnst: 4, rhs: 11, steps: [], solved: false };
  function bridgeList() {
    var src = Array.isArray(LABS.bridgeEquations) ? LABS.bridgeEquations : [];
    var f = src.filter(function (e) { return e.level === level; });
    return f.length ? f : (src.length ? src : [
      { id: 'br1', level: 'standard', eqText: 'x + 4 = 11', leftCoeff: 1, leftConst: 4, rightVal: 11, ans: 7, tip: '兩邊同時減 4 就能把 x 單獨留下來！' }
    ]);
  }
  function fmtExpr(coeff, cnst) {
    var xPart = coeff === 1 ? 'x' : (coeff + 'x');
    if (cnst === 0) return xPart;
    return cnst > 0 ? (xPart + ' + ' + cnst) : (xPart + ' - ' + Math.abs(cnst));
  }
  function scaleSvgHtml(leftTxt, rightTxt, solved) {
    var col = solved ? '#3da35d' : '#5c85d6';
    return '<svg viewBox="0 0 360 155" role="img" aria-label="平衡天平方程式">' +
      '<polygon points="180,145 155,145 180,95 205,145" fill="' + col + '"/>' +
      '<line x1="60" y1="95" x2="300" y2="95" stroke="' + col + '" stroke-width="6" stroke-linecap="round"/>' +
      '<rect x="30" y="45" width="110" height="44" rx="12" fill="#fff4d6" stroke="#e09a1a" stroke-width="3"/>' +
      '<text x="85" y="74" text-anchor="middle" font-size="22" font-weight="800" fill="#243042">' + esc(leftTxt) + '</text>' +
      '<rect x="220" y="45" width="110" height="44" rx="12" fill="#e8f4ff" stroke="#5c85d6" stroke-width="3"/>' +
      '<text x="275" y="74" text-anchor="middle" font-size="22" font-weight="800" fill="#243042">' + esc(rightTxt) + '</text>' +
      '<text x="180" y="76" text-anchor="middle" font-size="26" font-weight="800" fill="' + col + '">=</text></svg>';
  }
  function renderBridge() {
    var lTxt = fmtExpr(BR.coeff, BR.cnst), rTxt = String(BR.rhs);
    $('mu-br-eq').textContent = lTxt + ' = ' + rTxt;
    $('mu-br-svg').innerHTML = scaleSvgHtml(lTxt, rTxt, BR.solved);
    $('mu-br-steps').innerHTML = BR.steps.map(function (s) { return '<span class="mu-br-step">' + esc(s) + '</span>'; }).join('');
    var ops = [];
    if (!BR.solved) {
      if (BR.cnst > 0) ops.push('<button type="button" class="mu-btn mu-primary" data-br-op="subC">兩邊同減 ' + BR.cnst + '</button>');
      if (BR.cnst < 0) ops.push('<button type="button" class="mu-btn mu-primary" data-br-op="addC">兩邊同加 ' + Math.abs(BR.cnst) + '</button>');
      if (BR.cnst === 0 && BR.coeff > 1) ops.push('<button type="button" class="mu-btn mu-accent" data-br-op="divA">兩邊同除以 ' + BR.coeff + '</button>');
      ops.push('<button type="button" class="mu-btn" data-br-op="sub1">兩邊 -1</button>');
      ops.push('<button type="button" class="mu-btn" data-br-op="add1">兩邊 +1</button>');
    }
    $('mu-br-ops').innerHTML = ops.join('');
  }
  function loadBridgeEq(eq) {
    BR.eq = eq; BR.coeff = eq.leftCoeff || 1; BR.cnst = eq.leftConst || 0; BR.rhs = eq.rightVal;
    BR.solved = false; BR.steps = [fmtExpr(BR.coeff, BR.cnst) + ' = ' + BR.rhs];
    $('mu-br-fb').hidden = true;
    $('mu-br-msg').textContent = '天平兩邊做一樣的運算，把 x 單獨留在左邊！';
    renderBridge();
  }
  function nextBridgeEq(resetIdx) {
    var list = bridgeList();
    BR.idx = resetIdx ? 0 : (BR.idx + 1) % list.length;
    loadBridgeEq(list[BR.idx]);
  }
  function applyBridgeOp(op) {
    if (BR.solved) return;
    if (op === 'subC') { BR.rhs -= BR.cnst; BR.cnst = 0; }
    else if (op === 'addC') { BR.rhs += Math.abs(BR.cnst); BR.cnst = 0; }
    else if (op === 'divA' && BR.coeff > 1) { BR.rhs = BR.rhs / BR.coeff; BR.coeff = 1; }
    else if (op === 'sub1') { BR.cnst -= 1; BR.rhs -= 1; }
    else if (op === 'add1') { BR.cnst += 1; BR.rhs += 1; }
    BR.steps.push(fmtExpr(BR.coeff, BR.cnst) + ' = ' + BR.rhs);
    if (BR.coeff === 1 && BR.cnst === 0) {
      BR.solved = true; confetti(); addStars(1);
      var fb = $('mu-br-fb'); fb.hidden = false; fb.className = 'mu-tip mu-hint is-ok';
      fb.textContent = '🌟 太厲害了！解出 x = ' + BR.rhs + '！';
    } else {
      sfx('playClick');
    }
    renderBridge();
  }

  /* ---------- Tab 5：240 題綜合闖關 ---------- */
  var Q = { theme: null, qs: [], idx: 0, firstTry: 0, answered: false, tried: false, lastRoundIds: {} };
  function themeItems(t) { return (t && (Array.isArray(t.items) ? t.items : (Array.isArray(t.questions) ? t.questions : []))) || []; }
  function themeByLevel(t, lv) { return themeItems(t).filter(function (q) { return q.difficulty === lv; }); }
  function themeProgress(t, lv) {
    var pool = themeByLevel(t, lv), stats = loadProgress().quizStats, practiced = 0;
    pool.forEach(function (q) { if (stats[q.id] && stats[q.id].seen > 0) practiced++; });
    return { practiced: practiced, total: pool.length };
  }
  function renderQuizMenu() {
    $('mu-quiz-menu').innerHTML = THEMES.map(function (t) {
      var prog = themeProgress(t, level);
      var badge = prog.practiced > 0 ? ('已練 ' + prog.practiced + ' / ' + prog.total + ' 題') : ('共 ' + prog.total + ' 題庫');
      return '<button type="button" class="mu-btn mu-quiz-card" data-theme="' + esc(t.id) + '">' +
        '<span class="mu-quiz-icon" aria-hidden="true">' + esc(t.icon || '🏆') + '</span>' +
        '<span>' + esc(t.title) + '</span><small>' + esc(t.desc || '') + '</small>' +
        '<span class="mu-quiz-prog' + (prog.practiced > 0 ? ' has-prog' : '') + '">' + esc(badge) + '</span></button>';
    }).join('') || '<p class="mu-tip">題庫載入中…</p>';
  }
  function resetQuizView() {
    renderQuizMenu();
    $('mu-quiz-menu').hidden = false; $('mu-quiz-play').hidden = true; $('mu-quiz-end').hidden = true;
  }
  function startQuizTheme(id) {
    var t = THEMES.filter(function (x) { return x.id === id; })[0]; if (!t) return;
    var pool = themeByLevel(t, level);
    if (!pool.length) pool = themeItems(t);
    if (!pool.length) return;
    var roundSize = level === 'advanced' ? 8 : 6;
    var stats = loadProgress().quizStats;
    var prevKey = id + '|' + level, prevMap = Q.lastRoundIds[prevKey] || {};
    var weak = [], unseen = [], rest = [];
    pool.forEach(function (q) {
      var st = stats[q.id];
      if (st && (st.miss || 0) > (st.ok || 0)) weak.push(q);
      else if (!st || !st.seen) unseen.push(q);
      else rest.push(q);
    });
    weak = shuffle(weak); unseen = shuffle(unseen);
    rest = shuffle(rest).sort(function (a, b) {
      var sa = (stats[a.id] && stats[a.id].seen) || 0, sb = (stats[b.id] && stats[b.id].seen) || 0;
      if (sa !== sb) return sa - sb;
      return (prevMap[a.id] ? 1 : 0) - (prevMap[b.id] ? 1 : 0);
    });
    var picked = weak.concat(unseen, rest).slice(0, roundSize);
    var nextPrev = {}; picked.forEach(function (q) { nextPrev[q.id] = true; });
    Q.lastRoundIds[prevKey] = nextPrev;
    Q.theme = t; Q.qs = shuffle(picked); Q.idx = 0; Q.firstTry = 0;
    $('mu-quiz-menu').hidden = true; $('mu-quiz-end').hidden = true; $('mu-quiz-play').hidden = false;
    showQuizQ();
  }
  function renderShields(brokenCount) {
    var total = Q.qs.length, left = Math.max(0, total - brokenCount), shields = [];
    for (var i = 0; i < total; i++) {
      var b = i < brokenCount;
      shields.push('<span class="mu-shield' + (b ? ' broken' : '') + '" aria-hidden="true">' + (b ? '💥' : '🛡️') + '</span>');
    }
    $('mu-quiz-dots').innerHTML = '<span class="mu-shield-txt">護盾 ' + left + '/' + total + '</span><span class="mu-shield-list">' + shields.join('') + '</span>';
  }
  function renderQuizVisual(v) {
    if (!v || typeof v !== 'object') return '';
    if (v.type === 'mult') {
      var a = Math.min(12, v.a || 1), b = Math.min(12, v.b || 1);
      return '<div>' + multGridHtml(a, b, a > 10 || b > 10) + '<div class="mu-sub-tip">' + a + ' × ' + b + ' = ?</div></div>';
    }
    if (v.type === 'fraction') {
      return pieSvgHtml(v.den || 4, setShadedCount(v.num || 1, v.den || 4), false, 150);
    }
    if (v.type === 'angle') {
      var deg = v.deg || 60, rad = deg * Math.PI / 180, r = 74, cx = 90, cy = 96;
      var tx = cx + Math.cos(rad) * r, ty = cy - Math.sin(rad) * r;
      var degLabel = '';
      if (v.hideDeg === false) {
        var mid = (deg / 2) * Math.PI / 180;
        var lx = Math.max(24, Math.min(156, cx + Math.cos(mid) * 50));
        var ly = Math.max(20, Math.min(86, cy - Math.sin(mid) * 50));
        degLabel = '<text x="' + lx.toFixed(1) + '" y="' + ly.toFixed(1) + '" text-anchor="middle" font-size="16" font-weight="800" fill="#b55309">' + esc(deg + '°') + '</text>';
      }
      return '<svg viewBox="0 0 180 115" width="180" height="115" role="img" aria-label="角度示意">' +
        '<path d="M ' + cx + ' ' + cy + ' L ' + (cx + 34) + ' ' + cy + ' A 34 34 0 0 0 ' + (cx + Math.cos(rad) * 34).toFixed(1) + ' ' + (cy - Math.sin(rad) * 34).toFixed(1) + ' Z" fill="rgba(240,138,75,0.3)"/>' +
        '<line x1="' + cx + '" y1="' + cy + '" x2="' + (cx + r) + '" y2="' + cy + '" stroke="#243042" stroke-width="4" stroke-linecap="round"/>' +
        '<line x1="' + cx + '" y1="' + cy + '" x2="' + tx.toFixed(1) + '" y2="' + ty.toFixed(1) + '" stroke="#2b7de9" stroke-width="4" stroke-linecap="round"/>' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="4" fill="#243042"/>' + degLabel + '</svg>';
    }
    if (v.type === 'balance') {
      return scaleSvgHtml(v.leftText || '?', v.rightText || '?', false);
    }
    return '';
  }
  function showQuizQ() {
    var q = Q.qs[Q.idx]; Q.answered = false; Q.tried = false;
    renderShields(Q.idx);
    var vHtml = renderQuizVisual(q.visual);
    $('mu-q-visual').innerHTML = vHtml; $('mu-q-visual').hidden = !vHtml;
    $('mu-q-prompt').textContent = q.prompt || '';
    $('mu-q-hint').hidden = true; $('mu-q-next').hidden = true;
    var indexed = (q.options || []).map(function (label, idx) { return { label: label, idx: idx }; });
    $('mu-q-options').innerHTML = shuffle(indexed).map(function (o) {
      return '<button type="button" class="mu-btn mu-opt" data-opt-idx="' + o.idx + '">' + esc(o.label) + '</button>';
    }).join('');
    speak(q.speakText || q.prompt);
  }
  function answerQuiz(btn) {
    var q = Q.qs[Q.idx]; if (!q || Q.answered) return;
    var picked = Number(btn.dataset.optIdx);
    if (picked === Number(q.answer)) {
      Q.answered = true; btn.classList.add('ok');
      if (!Q.tried) Q.firstTry++;
      recordQuizStat(q.id, Q.tried ? 'done-retry' : 'done-first');
      sfx('playSuccess'); renderShields(Q.idx + 1);
      var h = $('mu-q-hint'); h.hidden = false; h.className = 'mu-tip mu-hint is-ok';
      h.textContent = '🌟 答對了！答案就是「' + (q.options[q.answer] || '') + '」，超棒！';
      $('mu-q-next').hidden = false;
      $('mu-q-next').textContent = Q.idx + 1 >= Q.qs.length ? '完成 🎉' : '下一題 ➡️';
    } else {
      Q.tried = true; recordQuizStat(q.id, 'miss');
      shake(btn);
      var hh = $('mu-q-hint'); hh.hidden = false; hh.className = 'mu-tip mu-hint is-warn';
      hh.textContent = '💡 ' + (q.hint || '再算一次，慢慢想一定可以！');
      speak(q.hint || q.speakText || q.prompt);
    }
  }
  function nextQuizQ() { if (Q.idx + 1 >= Q.qs.length) return endQuiz(); Q.idx++; showQuizQ(); }
  function endQuiz() {
    $('mu-quiz-play').hidden = true; $('mu-quiz-end').hidden = false;
    var n = Q.qs.length, stars = Math.max(1, Math.min(3, Math.round(3 * Q.firstTry / n) || 1));
    $('mu-end-stars').textContent = '⭐'.repeat(stars);
    $('mu-end-title').textContent = Q.theme.title + ' 闖關成功！';
    var prog = themeProgress(Q.theme, level);
    $('mu-end-prog').textContent = '🗺️ 已探索 ' + prog.practiced + ' / ' + prog.total + ' 題';
    $('mu-end-again').textContent = prog.practiced < prog.total ? '挑戰下一組新題 🔄' : '再來一輪 🔄';
    addStars(stars); confetti();
    var p = loadProgress(); p.roundsDone = (p.roundsDone || 0) + 1; saveProgress(p);
    safe(function () { S.recordRoundCompleted(); });
    renderQuizMenu(); afterRound();
  }

  /* ---------- 護眼提醒 ---------- */
  var restTimer;
  function afterRound() {
    var p = loadProgress();
    if (p.roundsDone > 0 && p.roundsDone % 3 === 0) setTimeout(openRest, 1800);
  }
  function openRest() {
    var sec = 30; $('mu-rest').hidden = false; $('mu-rest-sec').textContent = sec;
    clearInterval(restTimer);
    restTimer = setInterval(function () {
      sec--; $('mu-rest-sec').textContent = Math.max(0, sec);
      if (sec <= 0) closeRest();
    }, 1000);
  }
  function closeRest() { clearInterval(restTimer); $('mu-rest').hidden = true; }

  /* ---------- 家長專區（長按 2 秒鎖） ---------- */
  var gateTimer;
  function bindGate() {
    var g = $('mu-gate'), ring = $('mu-ring-fg');
    function start(e) {
      e.preventDefault(); ring.classList.add('go'); clearTimeout(gateTimer);
      gateTimer = setTimeout(function () { stop(); openParent(); }, 2000);
    }
    function stop() { clearTimeout(gateTimer); ring.classList.remove('go'); }
    g.addEventListener('pointerdown', start);
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (n) { g.addEventListener(n, stop); });
    g.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }
  function openParent() {
    tabs.forEach(function (t) { $('panel-' + t).hidden = true; });
    $('panel-parent').hidden = false;
    renderParentHeat();
    if (typeof A.renderVoiceSelector === 'function') safe(function () { A.renderVoiceSelector($('mu-parent-voice')); });
    window.scrollTo(0, 0);
  }
  function closeParent() { $('panel-parent').hidden = true; showTab('mult'); }
  function renderParentHeat() {
    var stats = loadProgress().quizStats;
    $('mu-heat-grid').innerHTML = THEMES.map(function (t) {
      var qs = themeItems(t), seen = 0, ok = 0, miss = 0;
      qs.forEach(function (q) {
        var st = stats[q.id];
        if (st) { if (st.seen > 0) seen++; ok += (st.ok || 0); miss += (st.miss || 0); }
      });
      var rate = (ok + miss) ? Math.round(ok * 100 / (ok + miss)) : null;
      var cls = rate == null ? 'h0' : (rate >= 80 ? 'h3' : rate >= 55 ? 'h2' : 'h1');
      return '<div class="mu-heat-card ' + cls + '"><div>' + esc((t.icon || '') + ' ' + t.title) + '</div>' +
        '<div>已練：' + seen + ' / ' + qs.length + ' 題</div>' +
        '<div>首次答對率：' + (rate == null ? '尚未練習' : rate + '%') + '</div></div>';
    }).join('');
  }
  function download(name, text) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function exportBackup() {
    var json = safe(function () { return S.exportBackupJson(); }, null);
    if (json && typeof json !== 'string') json = JSON.stringify(json, null, 2);
    if (!json) {
      var o = {}; for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k.indexOf('tw_el_') === 0) o[k] = localStorage.getItem(k); }
      json = JSON.stringify(o, null, 2);
    }
    download('tw_el_backup.json', json);
    $('mu-backup-msg').textContent = '已匯出備份檔。';
  }
  function importBackup(file) {
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES) { $('mu-backup-msg').textContent = '檔案超過 256 KB 上限，已攔截匯入。'; return; }
    var r = new FileReader();
    r.onload = function () {
      var res = safe(function () { return S.importBackupJson(String(r.result)); }, false);
      var okk = res === undefined || res === true || (res && res.ok !== false);
      $('mu-backup-msg').textContent = okk && res !== false ? '匯入完成！' : '匯入失敗，請確認檔案格式。';
      if (okk && res !== false) {
        var savedLv = safe(function () { return localStorage.getItem('tw_el_difficulty'); }, null);
        if (savedLv === 'standard' || savedLv === 'advanced') setLevel(savedLv);
        else { level = getLevel(); renderLevel(); }
      }
      renderStars(); renderParentHeat();
    };
    r.readAsText(file);
  }

  /* ---------- 事件綁定 ---------- */
  function bind() {
    document.addEventListener('click', function (e) {
      var sl = e.target.closest('[data-slice]');
      if (sl) {
        var idx = Number(sl.dataset.slice);
        FR.shaded[idx] = !FR.shaded[idx];
        if (FR.mode === 'challenge') { FR.passed = false; $('mu-fc-fb').hidden = true; }
        sfx('playClick'); renderFraction();
        return;
      }
      var t = e.target.closest('button, [data-tab]'); if (!t) return;
      if (t.dataset.level) return setLevel(t.dataset.level);
      if (t.dataset.tab) return showTab(t.dataset.tab);
      if (t.dataset.multMode) {
        MU.mode = t.dataset.multMode;
        document.querySelectorAll('[data-mult-mode]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.multMode === MU.mode)); });
        if (MU.mode === 'challenge') nextMultChallenge(); else renderMult();
        return;
      }
      if (t.dataset.fracMode) {
        FR.mode = t.dataset.fracMode;
        document.querySelectorAll('[data-frac-mode]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.fracMode === FR.mode)); });
        if (FR.mode === 'challenge') nextFracChallenge(); else { FR.shaded = setShadedCount(FR.num, FR.den); renderFraction(); }
        return;
      }
      if (t.dataset.fracView) {
        FR.view = t.dataset.fracView;
        document.querySelectorAll('[data-frac-view]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.fracView === FR.view)); });
        renderFraction(); return;
      }
      if (t.dataset.geoSub) {
        var sub = t.dataset.geoSub;
        document.querySelectorAll('[data-geo-sub]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.geoSub === sub)); });
        $('geo-sub-angle').hidden = sub !== 'angle';
        $('geo-sub-net').hidden = sub !== 'net';
        if (sub === 'net') renderNet(); else renderAngle();
        return;
      }
      if (t.dataset.angMode) {
        AG.mode = t.dataset.angMode;
        document.querySelectorAll('[data-ang-mode]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.angMode === AG.mode)); });
        if (AG.mode === 'challenge') nextAngleChallenge(); else renderAngle();
        return;
      }
      if (t.dataset.angAdd != null) {
        AG.deg = Math.max(0, Math.min(180, AG.deg + Number(t.dataset.angAdd)));
        if (AG.mode === 'challenge') { AG.passed = false; $('mu-ang-fb').hidden = true; }
        sfx('playClick'); renderAngle(); return;
      }
      if (t.dataset.netMode) {
        NET.mode = t.dataset.netMode;
        document.querySelectorAll('[data-net-mode]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.netMode === NET.mode)); });
        if (NET.mode === 'quiz') nextNetQuiz();
        renderNet(); return;
      }
      if (t.dataset.brOp) return applyBridgeOp(t.dataset.brOp);
      if (t.dataset.theme) return startQuizTheme(t.dataset.theme);
      if (t.dataset.optIdx != null) return answerQuiz(t);
    });
    $('mu-ma-minus').onclick = function () { if (MU.a > 1) { MU.a--; sfx('playClick'); renderMult(); } };
    $('mu-ma-plus').onclick = function () { if (MU.a < maxMultDim()) { MU.a++; sfx('playClick'); renderMult(); } };
    $('mu-mb-minus').onclick = function () { if (MU.b > 1) { MU.b--; sfx('playClick'); renderMult(); } };
    $('mu-mb-plus').onclick = function () { if (MU.b < maxMultDim()) { MU.b++; sfx('playClick'); renderMult(); } };
    $('mu-mult-speak').onclick = function () { speak(MU.a + ' 乘以 ' + MU.b + ' 等於 ' + (MU.a * MU.b)); };
    $('mu-mult-rand').onclick = function () { MU.a = randInt(2, maxMultDim()); MU.b = randInt(2, maxMultDim()); renderMult(); };
    $('mu-mc-m10').onclick = function () { MU.guess = Math.max(0, MU.guess - 10); MU.passed = false; $('mu-mc-fb').hidden = true; sfx('playClick'); renderMult(); };
    $('mu-mc-m1').onclick = function () { MU.guess = Math.max(0, MU.guess - 1); MU.passed = false; $('mu-mc-fb').hidden = true; sfx('playClick'); renderMult(); };
    $('mu-mc-p1').onclick = function () { MU.guess = Math.min(200, MU.guess + 1); MU.passed = false; $('mu-mc-fb').hidden = true; sfx('playClick'); renderMult(); };
    $('mu-mc-p10').onclick = function () { MU.guess = Math.min(200, MU.guess + 10); MU.passed = false; $('mu-mc-fb').hidden = true; sfx('playClick'); renderMult(); };
    $('mu-mc-check').onclick = checkMultChallenge;
    $('mu-mc-next').onclick = nextMultChallenge;
    $('mu-mc-speak').onclick = function () { speak($('mu-mult-msg').textContent.replace(/^🎲\s*/, '')); };
    $('mu-fn-minus').onclick = function () { var c = Math.max(0, shadedCount() - 1); FR.num = c; FR.shaded = setShadedCount(c, FR.den); sfx('playClick'); renderFraction(); };
    $('mu-fn-plus').onclick = function () { var c = Math.min(FR.den, shadedCount() + 1); FR.num = c; FR.shaded = setShadedCount(c, FR.den); sfx('playClick'); renderFraction(); };
    $('mu-fd-minus').onclick = function () { if (FR.den > 2) { FR.den--; FR.num = Math.min(FR.num, FR.den); FR.shaded = setShadedCount(FR.num, FR.den); sfx('playClick'); renderFraction(); } };
    $('mu-fd-plus').onclick = function () { if (FR.den < 12) { FR.den++; FR.shaded = setShadedCount(FR.num, FR.den); sfx('playClick'); renderFraction(); } };
    $('mu-frac-speak').onclick = function () { speak(FR.den + ' 分之 ' + shadedCount()); };
    $('mu-fc-check').onclick = checkFracChallenge;
    $('mu-fc-next').onclick = nextFracChallenge;
    $('mu-fc-clear').onclick = function () { if (FR.chal) { FR.shaded = setShadedCount(0, FR.chal.targetDen || FR.chal.den); FR.passed = false; $('mu-fc-fb').hidden = true; renderFraction(); } };
    $('mu-ang-speak').onclick = function () { speak(AG.deg + ' 度，是' + angleKind(AG.deg)); };
    $('mu-ang-check').onclick = checkAngleChallenge;
    $('mu-ang-next').onclick = nextAngleChallenge;
    $('mu-net-prev').onclick = function () { var n = netsList().length; NET.idx = (NET.idx - 1 + n) % n; renderNet(); };
    $('mu-net-next').onclick = function () { var n = netsList().length; NET.idx = (NET.idx + 1) % n; renderNet(); };
    $('mu-net-pairs').onclick = function () { NET.showPairs = !NET.showPairs; $('mu-net-pairs').setAttribute('aria-pressed', String(NET.showPairs)); renderNet(); };
    $('mu-nq-yes').onclick = function () { answerNetQuiz(true); };
    $('mu-nq-no').onclick = function () { answerNetQuiz(false); };
    $('mu-nq-next').onclick = nextNetQuiz;
    $('mu-br-reset').onclick = function () { if (BR.eq) loadBridgeEq(BR.eq); };
    $('mu-br-next').onclick = function () { nextBridgeEq(false); };
    $('mu-br-speak').onclick = function () { if (BR.eq) speak(BR.eq.tip || '兩邊做一樣的運算，把 x 單獨留下來！'); };
    $('mu-q-speak').onclick = function () { var q = Q.qs[Q.idx]; q && speak(q.speakText || q.prompt); };
    $('mu-q-next').onclick = nextQuizQ;
    $('mu-quiz-quit').onclick = resetQuizView;
    $('mu-end-again').onclick = function () { startQuizTheme(Q.theme.id); };
    $('mu-end-menu').onclick = resetQuizView;
    $('mu-voice-open').onclick = function () {
      $('mu-voice-dlg').hidden = false;
      if (typeof A.renderVoiceSelector === 'function') safe(function () { A.renderVoiceSelector($('mu-voice-box')); });
      else $('mu-voice-box').textContent = '人聲選擇器載入中…';
    };
    $('mu-voice-close').onclick = function () { $('mu-voice-dlg').hidden = true; };
    $('mu-rest-skip').onclick = closeRest;
    $('mu-parent-close').onclick = closeParent;
    $('mu-export').onclick = exportBackup;
    $('mu-import-file').onchange = function (e) { if (e.target.files[0]) importBackup(e.target.files[0]); e.target.value = ''; };
    bindAngleDrag(); bindGate();
    window.addEventListener('hashchange', syncHashTab);
  }

  function syncHashTab() {
    var h = String(window.location.hash || '').replace(/^#/, '').trim();
    if (tabs.indexOf(h) !== -1) showTab(h);
  }

  function init() {
    if (typeof A.init === 'function') safe(function () { A.init(); });
    bind(); renderLevel(); renderStars(); renderNet();
    syncHashTab();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
