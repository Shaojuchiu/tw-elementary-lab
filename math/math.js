/* 國小低年級數學館 UI — 程式碼授權 PolyForm Noncommercial 1.0.0；教材 CC BY-NC-SA 4.0 */
(function () {
  'use strict';

  var S = window.TW_EL_STORAGE || {};
  var A = window.TW_EL_AUDIO || {};
  var LABS = window.TW_EL_MATH_LABS || {};
  var QUIZZES = Array.isArray(window.TW_EL_MATH_QUIZZES) ? window.TW_EL_MATH_QUIZZES : [];
  var PROG_KEY = 'tw_el_math_progress';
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
  function pad2(n) { return n < 10 ? '0' + n : String(n); }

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
    if (typeof S.getProgress === 'function') p = safe(function () { return S.getProgress('math'); }, null);
    if (!p || typeof p !== 'object') p = safe(function () { return JSON.parse(localStorage.getItem(PROG_KEY)); }, null);
    if (!p || typeof p !== 'object') p = {};
    if (!p.quizStats || typeof p.quizStats !== 'object') p.quizStats = {};
    if (typeof p.roundsDone !== 'number') p.roundsDone = 0;
    return p;
  }
  function saveProgress(p) {
    if (typeof S.saveProgress === 'function') safe(function () { S.saveProgress('math', p); });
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
  function renderStars() { $('mt-star-count').textContent = String(starCount()); }

  /* ---------- 提示、撒花、晃動 ---------- */
  var toastTimer;
  function toast(msg) {
    var t = $('mt-toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.hidden = true; }, 2200);
  }
  function confetti() {
    var box = document.createElement('div'); box.className = 'mt-confetti'; box.setAttribute('aria-hidden', 'true');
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
    document.querySelectorAll('.mt-diff-btn').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.level === level));
    });
    $('mt-back').setAttribute('href', '../index.html?level=' + level);
    var upperLink = $('mt-upper-link');
    if (upperLink) upperLink.setAttribute('href', '../math-upper/index.html?level=' + level);
    if (B.mode === 'challenge') nextBondChallenge(); else renderBonds();
    setupNumberLine();
    if (C.mode === 'challenge') nextClockChallenge(); else renderClock();
    if (M.mode === 'challenge') nextCoinChallenge(); else renderCoins();
    resetQuizView();
  }
  var tabs = ['bonds', 'numberline', 'clock', 'coins', 'quiz'];
  function showTab(name) {
    tabs.forEach(function (t) { $('panel-' + t).hidden = t !== name; });
    document.querySelectorAll('.mt-tab').forEach(function (b) {
      b.setAttribute('aria-selected', String(b.dataset.tab === name));
    });
    $('panel-parent').hidden = true;
    sfx('playClick');
    if (name === 'clock') renderClock();
  }

  /* ---------- Tab 1：分合積木（十格陣） ---------- */
  var B = { mode: 'free', left: 3, right: 4, chal: null, guess: 0, passed: false, recent: [] };
  function maxBondTotal() { return level === 'advanced' ? 20 : 10; }
  function renderTenFrames(left, right) {
    var total = left + right;
    var frames = (level === 'advanced' || total > 10) ? 2 : 1;
    var html = '';
    for (var f = 0; f < frames; f++) {
      html += '<div class="mt-frame">';
      for (var i = 0; i < 10; i++) {
        var idx = f * 10 + i;
        var dot = '';
        if (idx < left) dot = '<span class="mt-dot left"></span>';
        else if (idx < total) dot = '<span class="mt-dot right"></span>';
        html += '<div class="mt-cell-dot">' + dot + '</div>';
      }
      html += '</div>';
    }
    $('mt-tenframes').innerHTML = html;
  }
  function renderBonds() {
    var maxT = maxBondTotal();
    if (B.mode === 'free') {
      if (B.left + B.right > maxT) { B.left = Math.min(B.left, Math.floor(maxT / 2)); B.right = Math.min(B.right, maxT - B.left); }
      var tot = B.left + B.right;
      $('mt-bn-total').textContent = String(tot); $('mt-bn-total').classList.remove('missing');
      $('mt-bn-left').textContent = String(B.left); $('mt-bn-left').classList.remove('missing');
      $('mt-bn-right').textContent = String(B.right); $('mt-bn-right').classList.remove('missing');
      $('mt-bond-eq').textContent = B.left + ' + ' + B.right + ' = ' + tot;
      $('mt-bond-msg').textContent = level === 'advanced' ? '進階 20 以內湊十法：試著把左邊湊成 10 顆再加右邊！' : '點按左右積木按鈕，觀察十格陣裡一共有幾顆圓點！';
      renderTenFrames(B.left, B.right);
      $('mt-bond-free-ctrl').hidden = false;
      $('mt-bond-chal-ctrl').hidden = true;
    } else {
      var ch = B.chal; if (!ch) return;
      var showTot = ch.missing === 'total' ? (B.passed ? ch.answer : '?') : ch.total;
      var showL = ch.missing === 'left' ? (B.passed ? ch.answer : '?') : ch.left;
      var showR = ch.missing === 'right' ? (B.passed ? ch.answer : '?') : ch.right;
      $('mt-bn-total').textContent = String(showTot); $('mt-bn-total').classList.toggle('missing', ch.missing === 'total' && !B.passed);
      $('mt-bn-left').textContent = String(showL); $('mt-bn-left').classList.toggle('missing', ch.missing === 'left' && !B.passed);
      $('mt-bn-right').textContent = String(showR); $('mt-bn-right').classList.toggle('missing', ch.missing === 'right' && !B.passed);
      $('mt-bond-eq').textContent = showL + ' + ' + showR + ' = ' + showTot;
      $('mt-bc-val').textContent = String(B.guess);
      var visL = ch.missing === 'left' ? B.guess : ch.left;
      var visR = ch.missing === 'right' ? B.guess : ch.right;
      renderTenFrames(visL, visR);
      $('mt-bond-free-ctrl').hidden = true;
      $('mt-bond-chal-ctrl').hidden = false;
    }
  }
  function normalizeBondItem(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var t = raw.total != null ? Number(raw.total) : null;
    var l = raw.left != null ? Number(raw.left) : null;
    var r = raw.right != null ? Number(raw.right) : null;
    var hide = raw.hide || raw.missing || null;
    var tip = raw.tip || '';
    if (!hide) {
      if (t == null) hide = 'total';
      else if (l == null) hide = 'left';
      else hide = 'right';
    }
    if (t == null && l != null && r != null) t = l + r;
    if (l == null && t != null && r != null) l = t - r;
    if (r == null && t != null && l != null) r = t - l;
    if (t == null || l == null || r == null) return null;
    var ans = hide === 'total' ? t : (hide === 'left' ? l : r);
    return { total: t, left: l, right: r, missing: hide, answer: ans, tip: tip };
  }
  function nextBondChallenge() {
    var src = LABS.bondChallenges && (LABS.bondChallenges[level] || LABS.bondChallenges.standard);
    var pool = Array.isArray(src) ? src.map(normalizeBondItem).filter(Boolean) : [];
    var picked = null;
    if (pool.length) {
      var avail = pool.filter(function (x, i) { return B.recent.indexOf(level + i) === -1; });
      if (!avail.length) { B.recent = []; avail = pool; }
      picked = avail[Math.floor(Math.random() * avail.length)];
      B.recent.push(level + pool.indexOf(picked));
    } else {
      var maxT = maxBondTotal();
      var tot = level === 'advanced' ? randInt(11, 20) : randInt(4, 10);
      var lf = randInt(1, tot - 1), rt = tot - lf;
      var miss = ['right', 'left', 'total'][randInt(0, 2)];
      picked = { total: tot, left: lf, right: rt, missing: miss, answer: miss === 'total' ? tot : (miss === 'left' ? lf : rt) };
    }
    B.chal = picked; B.guess = 0; B.passed = false;
    $('mt-bc-fb').hidden = true;
    var prompt = picked.missing === 'total'
      ? (picked.left + ' 和 ' + picked.right + ' 合起來是多少？')
      : (picked.total + ' 可以分成 ' + (picked.missing === 'right' ? picked.left : picked.right) + ' 和多少？');
    $('mt-bond-msg').textContent = '🎲 ' + prompt;
    renderBonds();
    speak(prompt);
  }
  function checkBondChallenge() {
    if (!B.chal || B.passed) return;
    var fb = $('mt-bc-fb'); fb.hidden = false;
    if (B.guess === B.chal.answer) {
      B.passed = true; confetti(); addStars(1);
      fb.className = 'mt-tip mt-hint is-ok';
      fb.textContent = '🌟 太棒了！' + B.chal.left + ' + ' + B.chal.right + ' = ' + B.chal.total + '！';
      renderBonds();
    } else {
      shake($('mt-bond-tree'));
      fb.className = 'mt-tip mt-hint is-warn';
      fb.textContent = B.chal.tip
        ? ('💡 ' + B.chal.tip)
        : (B.guess < B.chal.answer ? '💡 再多一點點喔！數數十格陣的圓點試試看！' : '💡 稍微太多了一點點，減一點點試試看！');
    }
  }

  /* ---------- Tab 2：數線青蛙 ---------- */
  var NL = { mode: 'free', min: 0, max: 20, pos: 5, lastPos: 5, chal: null, passed: false };
  function setupNumberLine() {
    NL.min = 0; NL.max = level === 'advanced' ? 100 : 20;
    var hops = level === 'advanced' ? [-10, -1, 1, 10] : [-5, -2, -1, 1, 2, 5];
    $('mt-nl-hops').innerHTML = hops.map(function (h) {
      return '<button type="button" class="mt-btn' + (h > 0 ? ' mt-accent' : '') + '" data-nl-hop="' + h + '">' + (h > 0 ? '+' + h : String(h)) + '</button>';
    }).join('');
    if (NL.mode === 'challenge') nextNlChallenge();
    else {
      NL.pos = Math.min(NL.pos, NL.max); NL.lastPos = NL.pos;
      $('mt-nl-check').hidden = true; $('mt-nl-next').hidden = true; $('mt-nl-fb').hidden = true;
      $('mt-nl-msg').textContent = level === 'advanced' ? '進階 0–100 數線：試試看 ±10 大跳和 ±1 小跳！' : '點下方按鈕讓小青蛙往前或往後跳！';
      renderNumberLine();
    }
  }
  function nlSvgHtml(min, max, pos, fromPos, showQuestion) {
    var w = 600, h = 135, x0 = 36, x1 = 564, y = 92;
    var xOf = function (v) { return x0 + ((v - min) / (max - min)) * (x1 - x0); };
    var step = max > 20 ? 10 : 2;
    var ticks = '';
    for (var v = min; v <= max; v += step) {
      var tx = xOf(v).toFixed(1);
      ticks += '<line x1="' + tx + '" y1="' + (y - 8) + '" x2="' + tx + '" y2="' + (y + 8) + '" stroke="#598392" stroke-width="2.5"/>' +
        '<text x="' + tx + '" y="' + (y + 28) + '" text-anchor="middle" font-size="16" font-weight="700" fill="#263238">' + v + '</text>';
    }
    var arc = '';
    if (fromPos != null && fromPos !== pos) {
      var fx = xOf(fromPos), ex = xOf(pos), mx = (fx + ex) / 2, topY = Math.max(20, y - 48);
      arc = '<path d="M ' + fx.toFixed(1) + ' ' + (y - 10) + ' Q ' + mx.toFixed(1) + ' ' + topY.toFixed(1) + ' ' + ex.toFixed(1) + ' ' + (y - 10) + '" fill="none" stroke="#f08a4b" stroke-width="4" stroke-dasharray="6 5"/>';
    }
    var px = xOf(pos).toFixed(1);
    var marker = showQuestion
      ? '<circle cx="' + px + '" cy="' + (y - 26) + '" r="18" fill="#ffd166" stroke="#d98c16" stroke-width="3"/><text x="' + px + '" y="' + (y - 20) + '" text-anchor="middle" font-size="20" font-weight="800" fill="#5c3a00">?</text>'
      : '<circle cx="' + px + '" cy="' + (y - 28) + '" r="20" fill="#9be7a8" stroke="#3da35d" stroke-width="3"/><text x="' + px + '" y="' + (y - 21) + '" text-anchor="middle" font-size="22">🐸</text>';
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="互動數線">' +
      '<line x1="' + x0 + '" y1="' + y + '" x2="' + x1 + '" y2="' + y + '" stroke="#598392" stroke-width="4" stroke-linecap="round"/>' +
      ticks + arc + marker + '</svg>';
  }
  function renderNumberLine() {
    $('mt-nl-svg').innerHTML = nlSvgHtml(NL.min, NL.max, NL.pos, NL.lastPos, false);
    if (NL.mode === 'free') {
      $('mt-nl-eq').textContent = '🐸 小青蛙現在在 ' + NL.pos;
    } else if (NL.chal) {
      $('mt-nl-eq').textContent = NL.chal.start + ' ' + NL.chal.op + ' ' + NL.chal.step + ' = ' + (NL.passed ? NL.chal.target : '?') + '（目前：' + NL.pos + '）';
    }
  }
  function nextNlChallenge() {
    var start, step, op, target;
    if (level === 'advanced') {
      op = Math.random() < 0.55 ? '+' : '-';
      if (op === '+') { start = randInt(12, 65); step = randInt(1, 3) * 10 + randInt(1, 9); target = Math.min(100, start + step); step = target - start; }
      else { start = randInt(30, 95); step = randInt(1, 3) * 10 + randInt(1, 8); target = Math.max(0, start - step); step = start - target; }
    } else {
      op = Math.random() < 0.55 ? '+' : '-';
      if (op === '+') { start = randInt(2, 12); step = randInt(2, 20 - start); target = start + step; }
      else { start = randInt(6, 19); step = randInt(2, start - 1); target = start - step; }
    }
    NL.chal = { start: start, step: step, op: op, target: target };
    NL.pos = start; NL.lastPos = start; NL.passed = false;
    $('mt-nl-check').hidden = false; $('mt-nl-next').hidden = false; $('mt-nl-fb').hidden = true;
    var msg = '小青蛙從 ' + start + ' 開始，' + (op === '+' ? '往前跳 ' : '往後跳 ') + step + ' 格，會跳到哪裡？';
    $('mt-nl-msg').textContent = '🎲 ' + msg;
    renderNumberLine();
    speak(msg);
  }
  function checkNlChallenge() {
    if (!NL.chal || NL.passed) return;
    var fb = $('mt-nl-fb'); fb.hidden = false;
    if (NL.pos === NL.chal.target) {
      NL.passed = true; confetti(); addStars(1);
      fb.className = 'mt-tip mt-hint is-ok';
      fb.textContent = '🌟 太棒了！' + NL.chal.start + ' ' + NL.chal.op + ' ' + NL.chal.step + ' = ' + NL.chal.target + '！';
      renderNumberLine();
    } else {
      shake($('mt-nl-svg'));
      fb.className = 'mt-tip mt-hint is-warn';
      fb.textContent = NL.pos < NL.chal.target ? '💡 還沒跳夠喔！再往前多跳一點試試看！' : '💡 跳過頭囉！往回跳一點點試試看！';
    }
  }

  /* ---------- Tab 3：互動時鐘 Canvas（Pointer Events） ---------- */
  var C = { mode: 'free', h: 3, m: 0, dragging: false, pid: null, chal: null, passed: false, recent: [] };
  function timeSpeech(h, m) {
    var hh = h === 2 ? '兩' : String(h);
    if (m === 0) return hh + '點整';
    if (m === 30) return hh + '點半';
    return hh + '點' + (m < 10 ? '零' + m : m) + '分';
  }
  function drawClockCanvas() {
    var cv = $('mt-clock-cv'), ctx = cv.getContext('2d');
    var cx = 150, cy = 150, r = 136;
    ctx.clearRect(0, 0, 300, 300);
    ctx.fillStyle = '#fffdf7'; ctx.strokeStyle = '#59a5d8'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    for (var i = 0; i < 60; i++) {
      var ang = (i * 6 - 90) * Math.PI / 180;
      var big = i % 5 === 0;
      var r1 = big ? r - 18 : r - 10, r2 = r - 4;
      ctx.strokeStyle = big ? '#263238' : '#b0c4d4';
      ctx.lineWidth = big ? 3.5 : 1.5;
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1); ctx.lineTo(cx + Math.cos(ang) * r2, cy + Math.sin(ang) * r2); ctx.stroke();
    }
    ctx.fillStyle = '#263238'; ctx.font = 'bold 22px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (var n = 1; n <= 12; n++) {
      var a = (n * 30 - 90) * Math.PI / 180;
      ctx.fillText(String(n), cx + Math.cos(a) * (r - 34), cy + Math.sin(a) * (r - 34));
    }
    var hAng = (((C.h % 12) + C.m / 60) * 30 - 90) * Math.PI / 180;
    ctx.strokeStyle = '#e0561b'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(hAng) * 66, cy + Math.sin(hAng) * 66); ctx.stroke();
    var mAng = (C.m * 6 - 90) * Math.PI / 180;
    ctx.strokeStyle = '#2b7de9'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(mAng) * 98, cy + Math.sin(mAng) * 98); ctx.stroke();
    ctx.fillStyle = '#2b7de9'; ctx.beginPath(); ctx.arc(cx + Math.cos(mAng) * 98, cy + Math.sin(mAng) * 98, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#263238'; ctx.beginPath(); ctx.arc(cx, cy, 8, 0, Math.PI * 2); ctx.fill();
  }
  function renderClock() {
    drawClockCanvas();
    if (C.mode === 'free') {
      $('mt-clk-digital').textContent = pad2(C.h) + ' : ' + pad2(C.m);
      $('mt-clk-digital').hidden = false;
      $('mt-clk-speak').hidden = false;
      $('mt-clk-check').hidden = true;
      $('mt-clk-next').hidden = true;
      $('mt-clk-fb').hidden = true;
      $('mt-clk-msg').textContent = '用手指或滑鼠轉動藍色分針，或點下方按鈕調整時間！';
    } else {
      $('mt-clk-digital').hidden = !C.passed;
      if (C.passed) $('mt-clk-digital').textContent = pad2(C.h) + ' : ' + pad2(C.m);
      $('mt-clk-speak').hidden = true;
      $('mt-clk-check').hidden = false;
      $('mt-clk-next').hidden = false;
    }
  }
  function addClockMinutes(delta) {
    var total = ((C.h % 12) * 60 + C.m + delta) % 720;
    if (total < 0) total += 720;
    C.h = Math.floor(total / 60) || 12;
    C.m = total % 60;
    renderClock();
  }
  function bindClockDrag() {
    var cv = $('mt-clock-cv');
    function updateFromEvent(e) {
      var r = cv.getBoundingClientRect();
      var dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      var deg = Math.atan2(dy, dx) * 180 / Math.PI + 90;
      if (deg < 0) deg += 360;
      var newM = (Math.round(deg / 30) * 5) % 60; // snap to 5-min ticks
      var diff = newM - C.m;
      if (diff > 30) diff -= 60;
      if (diff < -30) diff += 60;
      if (diff !== 0) addClockMinutes(diff);
    }
    cv.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      safe(function () { cv.setPointerCapture(e.pointerId); });
      C.dragging = true; C.pid = e.pointerId;
      updateFromEvent(e);
    });
    cv.addEventListener('pointermove', function (e) {
      if (!C.dragging || e.pointerId !== C.pid) return;
      e.preventDefault();
      updateFromEvent(e);
    });
    function end(e) {
      if (!C.dragging || (e && e.pointerId !== C.pid)) return;
      C.dragging = false;
      safe(function () { cv.releasePointerCapture(e.pointerId); });
    }
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', end);
  }
  function nextClockChallenge() {
    var src = LABS.clockChallenges && (LABS.clockChallenges[level] || LABS.clockChallenges.standard);
    var pool = Array.isArray(src) ? src : [];
    var picked = null;
    if (pool.length) {
      var avail = pool.filter(function (_, i) { return C.recent.indexOf(level + i) === -1; });
      if (!avail.length) { C.recent = []; avail = pool; }
      picked = avail[Math.floor(Math.random() * avail.length)];
      C.recent.push(level + pool.indexOf(picked));
    } else {
      var hh = randInt(1, 12), mm = level === 'advanced' ? randInt(0, 11) * 5 : (Math.random() < 0.5 ? 0 : 30);
      picked = { h: hh, m: mm, text: '請把時鐘撥到 ' + timeSpeech(hh, mm) };
    }
    C.chal = picked; C.passed = false;
    if (picked.startH != null) {
      C.h = picked.startH; C.m = picked.startM || 0;
    } else if ((picked.h % 12) === 0 && (picked.m || 0) === 0) {
      C.h = 6; C.m = 0;
    } else {
      C.h = 12; C.m = 0;
    }
    $('mt-clk-fb').hidden = true;
    $('mt-clk-msg').textContent = '🎲 ' + (picked.text || ('請把時鐘撥到 ' + timeSpeech(picked.h, picked.m)));
    renderClock();
    speak(picked.text || ('請把時鐘撥到 ' + timeSpeech(picked.h, picked.m)));
  }
  function checkClockChallenge() {
    if (!C.chal || C.passed) return;
    var fb = $('mt-clk-fb'); fb.hidden = false;
    if ((C.h % 12) === (C.chal.h % 12) && C.m === C.chal.m) {
      C.passed = true; confetti(); addStars(1);
      fb.className = 'mt-tip mt-hint is-ok';
      fb.textContent = '🌟 撥得完全正確！現在就是 ' + timeSpeech(C.h, C.m) + '！';
      renderClock();
    } else {
      shake($('mt-clock-cv'));
      fb.className = 'mt-tip mt-hint is-warn';
      fb.textContent = '💡 再看看紅色短針（時針）和藍色長針（分針），調整一下試試看！';
    }
  }

  /* ---------- Tab 4：錢幣商店 ---------- */
  var FALLBACK_COINS = [
    { value: 1, label: '1元', color: '#d48b52' },
    { value: 5, label: '5元', color: '#b5bec6' },
    { value: 10, label: '10元', color: '#d2dae2' },
    { value: 50, label: '50元', color: '#e6c25b' }
  ];
  var M = { mode: 'free', tray: [], target: 0, passed: false, desc: '' };
  function coinList() { return Array.isArray(LABS.coins) && LABS.coins.length ? LABS.coins : FALLBACK_COINS; }
  function coinSvg(val) {
    var list = coinList();
    for (var i = 0; i < list.length; i++) {
      if (Number(list[i].value) === Number(val) && list[i].svg) return list[i].svg;
    }
    var col = val === 50 ? '#e6c25b' : val === 1 ? '#d48b52' : '#cfd8dc';
    return '<svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="26" fill="' + col + '" stroke="#6d5c45" stroke-width="3"/><text x="30" y="36" text-anchor="middle" font-size="20" font-weight="800" fill="#3b2f2f">' + esc(val) + '</text></svg>';
  }
  function renderCoinBank() {
    $('mt-coin-bank').innerHTML = coinList().map(function (c) {
      return '<button type="button" class="mt-btn mt-coin-btn" data-add-coin="' + esc(c.value) + '" aria-label="放入 ' + esc(c.label) + '">' + coinSvg(c.value) + '<span>' + esc(c.label) + '</span></button>';
    }).join('');
  }
  function traySum() { return M.tray.reduce(function (a, b) { return a + b; }, 0); }
  function renderCoins() {
    var sum = traySum();
    if (M.mode === 'free') {
      $('mt-shop-box').hidden = true;
      $('mt-coin-total').hidden = false;
      $('mt-coin-total').textContent = '托盤總計：' + sum + ' 元';
      $('mt-coin-speak').hidden = false;
      $('mt-coin-check').hidden = true;
      $('mt-coin-next').hidden = true;
      $('mt-coin-fb').hidden = true;
      $('mt-coin-msg').textContent = '點下方硬幣放入托盤，點托盤裡的硬幣可以拿回來！';
    } else {
      $('mt-shop-box').hidden = false;
      $('mt-coin-total').hidden = !M.passed;
      if (M.passed) $('mt-coin-total').textContent = '托盤總計：' + sum + ' 元';
      $('mt-coin-speak').hidden = true;
      $('mt-coin-check').hidden = false;
      $('mt-coin-next').hidden = false;
    }
    $('mt-tray').innerHTML = M.tray.length
      ? M.tray.map(function (v, idx) {
        return '<button type="button" class="mt-btn mt-tray-coin" data-rm-coin="' + idx + '" aria-label="拿回 ' + v + ' 元">' + coinSvg(v) + '</button>';
      }).join('')
      : '<span class="mt-tray-empty">托盤空空的，點下方硬幣放進來吧！</span>';
  }
  function nextCoinChallenge() {
    var items = Array.isArray(LABS.shopItems) && LABS.shopItems.length
      ? LABS.shopItems
      : [{ id: 's1', name: '蘋果', price: 12 }, { id: 's2', name: '牛奶', price: 25 }, { id: 's3', name: '麵包', price: 28 }];
    M.tray = []; M.passed = false; $('mt-coin-fb').hidden = true;
    var sh = shuffle(items);
    if (level === 'advanced' && sh.length >= 2) {
      var mode2 = Math.random() < 0.5 ? 'sum' : 'change';
      if (mode2 === 'sum') {
        var a = sh[0], b = sh[1];
        M.target = a.price + b.price;
        M.desc = '買「' + a.name + '（' + a.price + '元）」和「' + b.name + '（' + b.price + '元）」，一共要付幾元？請放進托盤！';
        $('mt-shop-box').innerHTML =
          '<div class="mt-shop-item">' + (a.svg || '🛍️') + '<span>' + esc(a.name) + ' ' + a.price + '元</span></div>' +
          '<strong>＋</strong>' +
          '<div class="mt-shop-item">' + (b.svg || '🛍️') + '<span>' + esc(b.name) + ' ' + b.price + '元</span></div>';
      } else {
        var it = sh[0];
        var paid = it.price <= 50 ? 50 : 100;
        M.target = paid - it.price;
        M.desc = '客人買「' + it.name + '（' + it.price + '元）」，付了 ' + paid + ' 元，請問要找給客人幾元？';
        $('mt-shop-box').innerHTML =
          '<div class="mt-shop-item">' + (it.svg || '🛍️') + '<span>' + esc(it.name) + ' ' + it.price + '元（付 ' + paid + ' 元）</span></div>';
      }
    } else {
      var one = sh[0];
      M.target = one.price;
      M.desc = '請用硬幣湊出「' + one.name + '」的價錢 ' + one.price + ' 元放進托盤！';
      $('mt-shop-box').innerHTML = '<div class="mt-shop-item">' + (one.svg || '🛍️') + '<span>' + esc(one.name) + ' ' + one.price + '元</span></div>';
    }
    $('mt-coin-msg').textContent = '🛒 ' + M.desc;
    renderCoins();
    speak(M.desc);
  }
  function checkCoinChallenge() {
    if (M.passed) return;
    var sum = traySum(), fb = $('mt-coin-fb'); fb.hidden = false;
    if (sum === M.target) {
      M.passed = true; confetti(); addStars(1);
      fb.className = 'mt-tip mt-hint is-ok';
      fb.textContent = '🌟 算得剛剛好，就是 ' + M.target + ' 元！你是超棒的小店長！';
      renderCoins();
    } else {
      shake($('mt-tray'));
      fb.className = 'mt-tip mt-hint is-warn';
      fb.textContent = sum < M.target ? '💡 托盤裡的錢還不夠喔，再放一些硬幣進來！' : '💡 托盤裡的錢太多囉，點托盤裡的硬幣拿回一些！';
    }
  }

  /* ---------- Tab 5：綜合挑戰（240 題＋智慧輪抽） ---------- */
  var Q = { topic: null, qs: [], idx: 0, firstTry: 0, answered: false, tried: false, lastRoundIds: {} };
  function topicQuestions(topic, lv) {
    return (topic && Array.isArray(topic.questions) ? topic.questions : []).filter(function (q) {
      return q.difficulty === lv;
    });
  }
  function topicProgress(topic, lv) {
    var pool = topicQuestions(topic, lv), stats = loadProgress().quizStats, practiced = 0;
    pool.forEach(function (q) { if (stats[q.id] && stats[q.id].seen > 0) practiced++; });
    return { practiced: practiced, total: pool.length };
  }
  function renderQuizMenu() {
    $('mt-quiz-menu').innerHTML = QUIZZES.map(function (t) {
      var prog = topicProgress(t, level);
      var badge = prog.practiced > 0 ? ('已練 ' + prog.practiced + ' / ' + prog.total + ' 題') : ('共 ' + prog.total + ' 題庫');
      return '<button type="button" class="mt-btn mt-quiz-card" data-topic="' + esc(t.id) + '">' +
        '<span class="mt-quiz-icon" aria-hidden="true">' + esc(t.icon || '🏆') + '</span>' +
        '<span>' + esc(t.title) + '</span><small>' + esc(t.desc || '') + '</small>' +
        '<span class="mt-quiz-prog' + (prog.practiced > 0 ? ' has-prog' : '') + '">' + esc(badge) + '</span></button>';
    }).join('') || '<p class="mt-tip">數學題庫載入中…</p>';
  }
  function resetQuizView() {
    renderQuizMenu();
    $('mt-quiz-menu').hidden = false; $('mt-quiz-play').hidden = true; $('mt-quiz-end').hidden = true;
  }
  function startQuizTopic(id) {
    var topic = QUIZZES.filter(function (x) { return x.id === id; })[0]; if (!topic) return;
    var pool = topicQuestions(topic, level);
    if (!pool.length) pool = topic.questions || [];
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
    Q.topic = topic; Q.qs = shuffle(picked); Q.idx = 0; Q.firstTry = 0;
    $('mt-quiz-menu').hidden = true; $('mt-quiz-end').hidden = true; $('mt-quiz-play').hidden = false;
    showQuizQ();
  }
  function renderShields(brokenCount) {
    var total = Q.qs.length, left = Math.max(0, total - brokenCount), shields = [];
    for (var i = 0; i < total; i++) {
      var b = i < brokenCount;
      shields.push('<span class="mt-shield' + (b ? ' broken' : '') + '" aria-hidden="true">' + (b ? '💥' : '🛡️') + '</span>');
    }
    $('mt-quiz-dots').innerHTML = '<span class="mt-shield-txt">護盾 ' + left + '/' + total + '</span><span class="mt-shield-list">' + shields.join('') + '</span>';
  }
  function clockSvgHtml(h, m) {
    var cx = 100, cy = 100, r = 88, ticks = '', nums = '';
    for (var i = 0; i < 60; i++) {
      var a = (i * 6 - 90) * Math.PI / 180, big = i % 5 === 0;
      var r1 = big ? r - 12 : r - 6, r2 = r - 2;
      ticks += '<line x1="' + (cx + Math.cos(a) * r1).toFixed(1) + '" y1="' + (cy + Math.sin(a) * r1).toFixed(1) + '" x2="' + (cx + Math.cos(a) * r2).toFixed(1) + '" y2="' + (cy + Math.sin(a) * r2).toFixed(1) + '" stroke="' + (big ? '#263238' : '#b0c4d4') + '" stroke-width="' + (big ? 2.5 : 1) + '"/>';
    }
    for (var n = 1; n <= 12; n++) {
      var na = (n * 30 - 90) * Math.PI / 180;
      nums += '<text x="' + (cx + Math.cos(na) * 64).toFixed(1) + '" y="' + (cy + Math.sin(na) * 64 + 6).toFixed(1) + '" text-anchor="middle" font-size="16" font-weight="800" fill="#263238">' + n + '</text>';
    }
    var ha = (((h % 12) + m / 60) * 30 - 90) * Math.PI / 180;
    var ma = (m * 6 - 90) * Math.PI / 180;
    return '<svg viewBox="0 0 200 200" width="180" height="180" role="img" aria-label="題目時鐘">' +
      '<circle cx="100" cy="100" r="88" fill="#fffdf7" stroke="#59a5d8" stroke-width="5"/>' + ticks + nums +
      '<line x1="100" y1="100" x2="' + (cx + Math.cos(ha) * 44).toFixed(1) + '" y2="' + (cy + Math.sin(ha) * 44).toFixed(1) + '" stroke="#e0561b" stroke-width="6" stroke-linecap="round"/>' +
      '<line x1="100" y1="100" x2="' + (cx + Math.cos(ma) * 64).toFixed(1) + '" y2="' + (cy + Math.sin(ma) * 64).toFixed(1) + '" stroke="#2b7de9" stroke-width="4" stroke-linecap="round"/>' +
      '<circle cx="100" cy="100" r="5" fill="#263238"/></svg>';
  }
  function renderVisual(v) {
    if (!v || typeof v !== 'object') return '';
    if (v.type === 'bond') {
      var t = v.total == null ? '?' : v.total, l = v.left == null ? '?' : v.left, r = v.right == null ? '?' : v.right;
      return '<div class="mt-bond-tree"><div class="mt-bond-node total' + (t === '?' ? ' missing' : '') + '">' + esc(t) + '</div>' +
        '<div class="mt-bond-lines" aria-hidden="true"><span></span><span></span></div>' +
        '<div class="mt-bond-pair"><div class="mt-bond-node left' + (l === '?' ? ' missing' : '') + '">' + esc(l) + '</div>' +
        '<div class="mt-bond-node right' + (r === '?' ? ' missing' : '') + '">' + esc(r) + '</div></div></div>';
    }
    if (v.type === 'numberline') {
      if (v.hideEnd) {
        var min = v.min || 0, max = v.max || 20, w = 600, h = 135, x0 = 36, x1 = 564, y = 92;
        var xOf = function (val) { return x0 + ((val - min) / (max - min)) * (x1 - x0); };
        var stepTick = max > 20 ? 10 : 2, ticks = '';
        for (var tv = min; tv <= max; tv += stepTick) {
          var tx = xOf(tv).toFixed(1);
          ticks += '<line x1="' + tx + '" y1="' + (y - 8) + '" x2="' + tx + '" y2="' + (y + 8) + '" stroke="#598392" stroke-width="2.5"/>' +
            '<text x="' + tx + '" y="' + (y + 28) + '" text-anchor="middle" font-size="16" font-weight="700" fill="#263238">' + tv + '</text>';
        }
        var sx = xOf(v.start), dir = v.op === '-' ? -1 : 1;
        var ax1 = sx + dir * 24, ax2 = Math.max(x0 + 14, Math.min(x1 - 14, sx + dir * 74));
        var head = dir > 0
          ? ((ax2 - 10).toFixed(1) + ',' + (y - 34) + ' ' + ax2.toFixed(1) + ',' + (y - 28) + ' ' + (ax2 - 10).toFixed(1) + ',' + (y - 22))
          : ((ax2 + 10).toFixed(1) + ',' + (y - 34) + ' ' + ax2.toFixed(1) + ',' + (y - 28) + ' ' + (ax2 + 10).toFixed(1) + ',' + (y - 22));
        var lx = Math.max(x0 + 48, Math.min(x1 - 48, (sx + ax2) / 2));
        var lbl = (v.op === '-' ? '-' : '+') + v.step + ' → ?';
        return '<svg viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="數線算式示意">' +
          '<line x1="' + x0 + '" y1="' + y + '" x2="' + x1 + '" y2="' + y + '" stroke="#598392" stroke-width="4" stroke-linecap="round"/>' +
          ticks +
          '<line x1="' + ax1.toFixed(1) + '" y1="' + (y - 28) + '" x2="' + ax2.toFixed(1) + '" y2="' + (y - 28) + '" stroke="#f08a4b" stroke-width="4" stroke-linecap="round"/>' +
          '<polyline points="' + head + '" fill="none" stroke="#f08a4b" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' +
          '<rect x="' + (lx - 42).toFixed(1) + '" y="14" width="84" height="28" rx="14" fill="#ffd166" stroke="#d98c16" stroke-width="2"/>' +
          '<text x="' + lx.toFixed(1) + '" y="34" text-anchor="middle" font-size="16" font-weight="800" fill="#5c3a00">' + esc(lbl) + '</text>' +
          '<circle cx="' + sx.toFixed(1) + '" cy="' + (y - 28) + '" r="20" fill="#9be7a8" stroke="#3da35d" stroke-width="3"/>' +
          '<text x="' + sx.toFixed(1) + '" y="' + (y - 21) + '" text-anchor="middle" font-size="22">🐸</text></svg>';
      }
      var end = v.op === '-' ? (v.start - v.step) : (v.start + v.step);
      return nlSvgHtml(v.min || 0, v.max || 20, Math.max(v.min || 0, Math.min(v.max || 20, end)), v.start, false);
    }
    if (v.type === 'clock') return clockSvgHtml(v.h || 12, v.m || 0);
    if (v.type === 'coins' && Array.isArray(v.coins)) {
      return '<div class="mt-q-coins">' + v.coins.map(function (c) { return coinSvg(c); }).join('') + '</div>';
    }
    return '';
  }
  function showQuizQ() {
    var q = Q.qs[Q.idx]; Q.answered = false; Q.tried = false;
    renderShields(Q.idx);
    var vHtml = renderVisual(q.visual);
    $('mt-q-visual').innerHTML = vHtml;
    $('mt-q-visual').hidden = !vHtml;
    $('mt-q-prompt').textContent = q.prompt || '';
    $('mt-q-hint').hidden = true; $('mt-q-next').hidden = true;
    var indexed = (q.options || []).map(function (label, idx) { return { label: label, idx: idx }; });
    $('mt-q-options').innerHTML = shuffle(indexed).map(function (o) {
      return '<button type="button" class="mt-btn mt-opt" data-opt-idx="' + o.idx + '">' + esc(o.label) + '</button>';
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
      sfx('playSuccess');
      renderShields(Q.idx + 1);
      var h = $('mt-q-hint'); h.hidden = false; h.className = 'mt-tip mt-hint is-ok';
      h.textContent = '🌟 答對了！答案就是「' + (q.options[q.answer] || '') + '」，好棒！';
      $('mt-q-next').hidden = false;
      $('mt-q-next').textContent = Q.idx + 1 >= Q.qs.length ? '完成 🎉' : '下一題 ➡️';
    } else {
      Q.tried = true; recordQuizStat(q.id, 'miss');
      shake(btn);
      var hh = $('mt-q-hint'); hh.hidden = false; hh.className = 'mt-tip mt-hint is-warn';
      hh.textContent = '💡 ' + (q.hint || '再算一次，慢慢想一定可以！');
      speak(q.hint || q.speakText || q.prompt);
    }
  }
  function nextQuizQ() {
    if (Q.idx + 1 >= Q.qs.length) return endQuiz();
    Q.idx++; showQuizQ();
  }
  function endQuiz() {
    $('mt-quiz-play').hidden = true; $('mt-quiz-end').hidden = false;
    var n = Q.qs.length, stars = Math.max(1, Math.min(3, Math.round(3 * Q.firstTry / n) || 1));
    $('mt-end-stars').textContent = '⭐'.repeat(stars);
    $('mt-end-title').textContent = Q.topic.title + ' 闖關成功！';
    var prog = topicProgress(Q.topic, level);
    $('mt-end-prog').textContent = '🗺️ 已探索 ' + prog.practiced + ' / ' + prog.total + ' 題';
    $('mt-end-again').textContent = prog.practiced < prog.total ? '挑戰下一組新題 🔄' : '再來一輪 🔄';
    addStars(stars); confetti();
    var p = loadProgress(); p.roundsDone = (p.roundsDone || 0) + 1; saveProgress(p);
    safe(function () { S.recordRoundCompleted(); });
    renderQuizMenu();
    afterRound();
  }

  /* ---------- 護眼提醒 ---------- */
  var restTimer;
  function afterRound() {
    var p = loadProgress();
    if (p.roundsDone > 0 && p.roundsDone % 3 === 0) setTimeout(openRest, 1800);
  }
  function openRest() {
    var sec = 30; $('mt-rest').hidden = false; $('mt-rest-sec').textContent = sec;
    clearInterval(restTimer);
    restTimer = setInterval(function () {
      sec--; $('mt-rest-sec').textContent = Math.max(0, sec);
      if (sec <= 0) closeRest();
    }, 1000);
  }
  function closeRest() { clearInterval(restTimer); $('mt-rest').hidden = true; }

  /* ---------- 家長專區（長按 2 秒鎖） ---------- */
  var gateTimer;
  function bindGate() {
    var g = $('mt-gate'), ring = $('mt-ring-fg');
    function start(e) {
      e.preventDefault();
      ring.classList.add('go'); clearTimeout(gateTimer);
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
    if (typeof A.renderVoiceSelector === 'function') safe(function () { A.renderVoiceSelector($('mt-parent-voice')); });
    window.scrollTo(0, 0);
  }
  function closeParent() { $('panel-parent').hidden = true; showTab('bonds'); }
  function renderParentHeat() {
    var stats = loadProgress().quizStats;
    $('mt-heat-grid').innerHTML = QUIZZES.map(function (t) {
      var qs = t.questions || [], seen = 0, ok = 0, miss = 0;
      qs.forEach(function (q) {
        var st = stats[q.id];
        if (st) { if (st.seen > 0) seen++; ok += (st.ok || 0); miss += (st.miss || 0); }
      });
      var rate = (ok + miss) ? Math.round(ok * 100 / (ok + miss)) : null;
      var cls = rate == null ? 'h0' : (rate >= 80 ? 'h3' : rate >= 55 ? 'h2' : 'h1');
      return '<div class="mt-heat-card ' + cls + '"><div>' + esc((t.icon || '') + ' ' + t.title) + '</div>' +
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
    $('mt-backup-msg').textContent = '已匯出備份檔。';
  }
  function importBackup(file) {
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES) { $('mt-backup-msg').textContent = '檔案超過 256 KB 上限，已攔截匯入。'; return; }
    var r = new FileReader();
    r.onload = function () {
      var res = safe(function () { return S.importBackupJson(String(r.result)); }, false);
      var okk = res === undefined || res === true || (res && res.ok !== false);
      $('mt-backup-msg').textContent = okk && res !== false ? '匯入完成！' : '匯入失敗，請確認檔案格式。';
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
      var t = e.target.closest('button, [data-tab]'); if (!t) return;
      if (t.dataset.level) return setLevel(t.dataset.level);
      if (t.dataset.tab) return showTab(t.dataset.tab);
      if (t.dataset.bondMode) {
        B.mode = t.dataset.bondMode;
        document.querySelectorAll('[data-bond-mode]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.bondMode === B.mode)); });
        if (B.mode === 'challenge') nextBondChallenge(); else renderBonds();
        return;
      }
      if (t.dataset.nlMode) {
        NL.mode = t.dataset.nlMode;
        document.querySelectorAll('[data-nl-mode]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.nlMode === NL.mode)); });
        setupNumberLine();
        return;
      }
      if (t.dataset.nlHop != null) {
        var d = Number(t.dataset.nlHop);
        NL.lastPos = NL.pos;
        NL.pos = Math.max(NL.min, Math.min(NL.max, NL.pos + d));
        sfx('playClick'); renderNumberLine();
        return;
      }
      if (t.dataset.clkMode) {
        C.mode = t.dataset.clkMode;
        document.querySelectorAll('[data-clk-mode]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.clkMode === C.mode)); });
        if (C.mode === 'challenge') nextClockChallenge(); else renderClock();
        return;
      }
      if (t.dataset.clkAdd != null) { sfx('playClick'); addClockMinutes(Number(t.dataset.clkAdd)); return; }
      if (t.dataset.coinMode) {
        M.mode = t.dataset.coinMode;
        document.querySelectorAll('[data-coin-mode]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.coinMode === M.mode)); });
        if (M.mode === 'challenge') nextCoinChallenge(); else { M.tray = []; renderCoins(); }
        return;
      }
      if (t.dataset.addCoin != null) { M.tray.push(Number(t.dataset.addCoin)); sfx('playClick'); renderCoins(); return; }
      if (t.dataset.rmCoin != null) { M.tray.splice(Number(t.dataset.rmCoin), 1); sfx('playClick'); renderCoins(); return; }
      if (t.dataset.topic) return startQuizTopic(t.dataset.topic);
      if (t.dataset.optIdx != null) return answerQuiz(t);
    });
    $('mt-bl-minus').onclick = function () { if (B.left > 0) { B.left--; sfx('playClick'); renderBonds(); } };
    $('mt-bl-plus').onclick = function () { if (B.left + B.right < maxBondTotal()) { B.left++; sfx('playClick'); renderBonds(); } };
    $('mt-br-minus').onclick = function () { if (B.right > 0) { B.right--; sfx('playClick'); renderBonds(); } };
    $('mt-br-plus').onclick = function () { if (B.left + B.right < maxBondTotal()) { B.right++; sfx('playClick'); renderBonds(); } };
    $('mt-bond-speak').onclick = function () { speak(B.left + ' 加 ' + B.right + ' 等於 ' + (B.left + B.right)); };
    $('mt-bond-rand').onclick = function () {
      var tot = level === 'advanced' ? randInt(11, 20) : randInt(3, 10);
      B.left = randInt(1, tot - 1); B.right = tot - B.left; renderBonds();
    };
    $('mt-bc-m1').onclick = function () { if (B.guess > 0) { B.guess--; sfx('playClick'); renderBonds(); } };
    $('mt-bc-p1').onclick = function () { if (B.guess < 20) { B.guess++; sfx('playClick'); renderBonds(); } };
    $('mt-bc-p5').onclick = function () { B.guess = Math.min(20, B.guess + 5); sfx('playClick'); renderBonds(); };
    $('mt-bc-check').onclick = checkBondChallenge;
    $('mt-bc-next').onclick = nextBondChallenge;
    $('mt-bc-speak').onclick = function () { speak($('mt-bond-msg').textContent.replace(/^🎲\s*/, '')); };
    $('mt-nl-check').onclick = checkNlChallenge;
    $('mt-nl-next').onclick = nextNlChallenge;
    $('mt-nl-speak').onclick = function () {
      if (NL.mode === 'free') speak('小青蛙現在在 ' + NL.pos);
      else speak($('mt-nl-msg').textContent.replace(/^🎲\s*/, ''));
    };
    $('mt-nl-reset').onclick = function () { NL.pos = NL.mode === 'challenge' && NL.chal ? NL.chal.start : 0; NL.lastPos = NL.pos; renderNumberLine(); };
    $('mt-clk-speak').onclick = function () { speak('現在是 ' + timeSpeech(C.h, C.m)); };
    $('mt-clk-check').onclick = checkClockChallenge;
    $('mt-clk-next').onclick = nextClockChallenge;
    $('mt-coin-speak').onclick = function () { speak('托盤裡一共有 ' + traySum() + ' 元'); };
    $('mt-coin-check').onclick = checkCoinChallenge;
    $('mt-coin-next').onclick = nextCoinChallenge;
    $('mt-coin-clear').onclick = function () { M.tray = []; $('mt-coin-fb').hidden = true; renderCoins(); };
    $('mt-q-speak').onclick = function () { var q = Q.qs[Q.idx]; q && speak(q.speakText || q.prompt); };
    $('mt-q-next').onclick = nextQuizQ;
    $('mt-quiz-quit').onclick = resetQuizView;
    $('mt-end-again').onclick = function () { startQuizTopic(Q.topic.id); };
    $('mt-end-menu').onclick = resetQuizView;
    $('mt-voice-open').onclick = function () {
      $('mt-voice-dlg').hidden = false;
      if (typeof A.renderVoiceSelector === 'function') safe(function () { A.renderVoiceSelector($('mt-voice-box')); });
      else $('mt-voice-box').textContent = '人聲選擇器載入中…';
    };
    $('mt-voice-close').onclick = function () { $('mt-voice-dlg').hidden = true; };
    $('mt-rest-skip').onclick = closeRest;
    $('mt-parent-close').onclick = closeParent;
    $('mt-export').onclick = exportBackup;
    $('mt-import-file').onchange = function (e) { if (e.target.files[0]) importBackup(e.target.files[0]); e.target.value = ''; };
    bindClockDrag(); bindGate();
  }

  function init() {
    if (typeof A.init === 'function') safe(function () { A.init(); });
    renderCoinBank();
    bind(); renderLevel(); renderStars();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
