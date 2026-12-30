/* 注音冒險島 UI — 程式碼授權 PolyForm Noncommercial 1.0.0；教材 CC BY-NC-SA 4.0 */
(function () {
  'use strict';

  var S = window.TW_EL_STORAGE || {};
  var A = window.TW_EL_AUDIO || {};
  var SYMS = Array.isArray(window.TW_EL_BOPOMOFO_SYMBOLS) ? window.TW_EL_BOPOMOFO_SYMBOLS : [];
  var SYL = window.TW_EL_BOPOMOFO_SYLLABLES || { initials: [], medials: ['', 'ㄧ', 'ㄨ', 'ㄩ'], finals: [], validSyllables: {} };
  var BOSSES = Array.isArray(window.TW_EL_BOPOMOFO_BOSSES) ? window.TW_EL_BOPOMOFO_BOSSES : [];
  var MOE = window.TW_EL_BOPOMOFO_MOE_GLYPHS || {};
  var VALID = SYL.validSyllables || {};
  var PROG_KEY = 'tw_el_bopomofo_progress';

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function safe(fn, dflt) { try { var r = fn(); return r === undefined ? dflt : r; } catch (e) { return dflt; } }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function rubyCharHtml(ch, zy) {
    if (!ch) return '';
    var z = String(zy || '').trim();
    if (!z) return esc(ch);
    var isLight = false;
    if (z.charAt(0) === '˙' || z.charAt(z.length - 1) === '˙') {
      isLight = true;
      z = z.replace(/˙/g, '');
    }
    var tone = '';
    var last = z.charAt(z.length - 1);
    if (last === 'ˊ' || last === 'ˇ' || last === 'ˋ') {
      tone = last;
      z = z.slice(0, -1);
    }
    var col = '<span class="tw-zy-col">' + (isLight ? '<span class="tw-zy-dot">˙</span>' : '') + '<span class="tw-zy-body">' + esc(z) + '</span></span>';
    return '<ruby class="tw-ruby">' + esc(ch) + '<rt class="tw-rt">' + col + (tone ? '<span class="tw-zy-tone">' + esc(tone) + '</span>' : '') + '</rt></ruby>';
  }
  function rubyHtml(arr) {
    if (!Array.isArray(arr)) return '';
    return arr.map(function (r) { return r && r.ch ? rubyCharHtml(r.ch, r.zy) : ''; }).join('');
  }
  function symById(id) { for (var i = 0; i < SYMS.length; i++) if (SYMS[i].id === id) return SYMS[i]; return null; }
  function symByChar(c) { for (var i = 0; i < SYMS.length; i++) if (SYMS[i].symbol === c) return SYMS[i]; return null; }

  /* ---------- 語音（防禦） ---------- */
  var synthFallback = function (text, rate) {
    if (!('speechSynthesis' in window)) return;
    try {
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text); u.lang = 'zh-TW'; u.rate = rate || 0.9;
      speechSynthesis.speak(u);
    } catch (e) { /* ignore */ }
  };
  function speak(text, optsOrRate, recordedKey) {
    var opts = typeof optsOrRate === 'number' ? { rate: optsOrRate } : Object.assign({}, optsOrRate || {});
    if (recordedKey) opts.recordedKey = recordedKey;
    if (!text && !opts.recordedKey) return;
    if (typeof A.speakZh === 'function') { safe(function () { A.speakZh(text || '', opts); }); }
    else synthFallback(text, opts.rate);
  }
  function symKey(s) { return s ? (s.audioKey || ('zh:' + s.id)) : null; }
  function sfx(name, arg) { if (typeof A[name] === 'function') safe(function () { A[name](arg); }); }

  /* ---------- 儲存 ---------- */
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
    if (typeof S.getProgress === 'function') p = safe(function () { return S.getProgress('bopomofo'); }, null);
    if (!p || typeof p !== 'object') {
      p = safe(function () { return JSON.parse(localStorage.getItem(PROG_KEY)); }, null);
    }
    if (!p || typeof p !== 'object') p = {};
    if (!p.symbols || typeof p.symbols !== 'object') p.symbols = {};
    if (!p.bossStats || typeof p.bossStats !== 'object') p.bossStats = {};
    if (typeof p.roundsDone !== 'number') p.roundsDone = 0;
    return p;
  }
  function recordBossStat(qId, type) {
    if (!qId) return;
    var p = loadProgress();
    var st = p.bossStats[qId] || (p.bossStats[qId] = { seen: 0, ok: 0, miss: 0 });
    if (type === 'miss') st.miss = (st.miss || 0) + 1;
    else {
      st.seen = (st.seen || 0) + 1;
      if (type === 'done-first') st.ok = (st.ok || 0) + 1;
    }
    saveProgress(p);
  }
  function saveProgress(p) {
    var ok = false;
    if (typeof S.saveProgress === 'function') ok = safe(function () { S.saveProgress('bopomofo', p); return true; }, false);
    safe(function () { localStorage.setItem(PROG_KEY, JSON.stringify(p)); });
    return ok;
  }
  function bump(id, field) {
    if (!id) return;
    var p = loadProgress();
    var s = p.symbols[id] || (p.symbols[id] = { listen: 0, write: 0, ok: 0, miss: 0 });
    s[field] = (s[field] || 0) + 1;
    saveProgress(p);
  }
  function bumpChars(str, field) {
    if (!str) return;
    var seen = {};
    String(str).split('').forEach(function (ch) {
      var sy = symByChar(ch);
      if (sy && !seen[sy.id]) {
        seen[sy.id] = true;
        bump(sy.id, field);
      }
    });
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
  function renderStars() { $('bpm-star-count').textContent = String(starCount()); }

  /* ---------- 提示、撒花 ---------- */
  var toastTimer;
  function toast(msg) {
    var t = $('bpm-toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.hidden = true; }, 2200);
  }
  function confetti() {
    var box = document.createElement('div'); box.className = 'bpm-confetti'; box.setAttribute('aria-hidden', 'true');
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

  /* ---------- 頂部 ---------- */
  function renderLevel() {
    document.querySelectorAll('.bpm-diff-btn').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.level === level)); });
    $('bpm-back').setAttribute('href', '../index.html?level=' + level);
    renderTracePick(); resetBossView(); renderBricks();
  }
  var tabs = ['wall', 'trace', 'lego', 'boss'];
  function showTab(name) {
    tabs.forEach(function (t) {
      $('panel-' + t).hidden = t !== name;
    });
    document.querySelectorAll('.bpm-tab').forEach(function (b) { b.setAttribute('aria-selected', String(b.dataset.tab === name)); });
    $('panel-parent').hidden = true;
    sfx('playClick');
    if (name === 'trace') setupTrace();
  }

  /* ---------- 分頁 1：37 音牆 ---------- */
  var curSym = null;
  function renderWall() {
    var groups = [['initial', '聲母'], ['medial', '介音'], ['final', '韻母']];
    var html = '';
    groups.forEach(function (g) {
      var list = SYMS.filter(function (s) { return s.group === g[0]; });
      html += '<div class="bpm-group"><h3>' + g[1] + '（' + list.length + '）</h3><div class="bpm-wall-grid">' +
        list.map(function (s) {
          return '<button type="button" class="bpm-btn bpm-sym is-' + g[0] + '" data-sym="' + esc(s.id) + '" aria-pressed="false" aria-label="' + esc(s.symbol) + '">' + esc(s.symbol) + '</button>';
        }).join('') + '</div></div>';
    });
    $('bpm-wall').innerHTML = html || '<p class="bpm-tip">資料載入中…</p>';
  }
  function selectSymbol(id, quiet) {
    var s = symById(id); if (!s) return;
    curSym = s;
    document.querySelectorAll('.bpm-sym').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.sym === id)); });
    $('bpm-detail').hidden = false;
    $('bpm-d-sym').textContent = s.symbol;
    $('bpm-d-svg').innerHTML = s.svgDiagram || '';
    $('bpm-d-mouth').textContent = s.mouthTip ? '👄 ' + s.mouthTip : '';
    $('bpm-d-mnemonic').textContent = s.mnemonic ? '💡 ' + s.mnemonic : '';
    $('bpm-d-ruby').innerHTML = rubyHtml(s.exampleRuby) || esc(s.exampleWord);
    $('bpm-d-sentence').textContent = s.exampleSentence || '';
    $('bpm-d-trace').hidden = !(moeGlyph(s) || (s.strokes && s.strokes.length));
    if (level === 'advanced') $('bpm-d-mnemonic').hidden = true; else $('bpm-d-mnemonic').hidden = !s.mnemonic;
    if (!quiet) { speak(s.speakText || s.symbol, null, symKey(s)); bump(id, 'listen'); }
    $('bpm-detail').scrollIntoView && $('bpm-detail').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  /* ---------- 分頁 2：描紅 ---------- */
  var T = { sym: null, moe: null, strokes: [], passed: false, drawing: false, last: null, ink: 0, demoRaf: 0 };
  var W = 320, PAD = 24, SC = (W - PAD * 2) / 2048;
  function moeGlyph(sym) {
    var g = sym && MOE[sym.id];
    return g && Array.isArray(g.strokes) && g.strokes.length ? g : null;
  }
  function traceList() {
    return SYMS.filter(function (s) { return !!(moeGlyph(s) || (s.strokes && s.strokes.length)); });
  }
  function renderTracePick() {
    var list = traceList();
    $('bpm-trace-pick').innerHTML = list.map(function (s) {
      return '<button type="button" class="bpm-btn" data-trace="' + esc(s.id) + '" aria-pressed="false">' + esc(s.symbol) + '</button>';
    }).join('');
    if (!T.sym || !list.some(function (s) { return s.id === T.sym.id; })) T.sym = list[0] || null;
    markTracePick();
    if (!$('panel-trace').hidden) setupTrace();
  }
  function markTracePick() {
    document.querySelectorAll('#bpm-trace-pick .bpm-btn').forEach(function (b) { b.setAttribute('aria-pressed', String(T.sym && b.dataset.trace === T.sym.id)); });
  }
  function scrollToCanvas() {
    var box = $('bpm-canvas-wrap');
    if (box && typeof box.scrollIntoView === 'function') box.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  function P(v) { return 30 + v * 2.6; }
  function strokePath(ctx, st) {
    ctx.beginPath();
    for (var i = 0; i < st.length; i++) {
      var x = P(st[i][0]), y = P(st[i][1]);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
  }
  function trackPath(ctx, tr) {
    ctx.beginPath();
    for (var i = 0; i < tr.length; i++) {
      if (i === 0) ctx.moveTo(tr[i][0], tr[i][1]); else ctx.lineTo(tr[i][0], tr[i][1]);
    }
  }
  function drawGrid(ctx) {
    ctx.save();
    ctx.strokeStyle = 'rgba(220,185,120,.38)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(PAD, PAD, W - PAD * 2, W - PAD * 2);
    ctx.strokeStyle = 'rgba(220,185,120,.28)';
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(W / 2, PAD); ctx.lineTo(W / 2, W - PAD);
    ctx.moveTo(PAD, W / 2); ctx.lineTo(W - PAD, W / 2);
    ctx.moveTo(PAD, PAD); ctx.lineTo(W - PAD, W - PAD);
    ctx.moveTo(W - PAD, PAD); ctx.lineTo(PAD, W - PAD);
    ctx.stroke();
    ctx.restore();
  }
  function drawStartDot(ctx, x, y, num) {
    var cx = Math.max(14, Math.min(W - 14, x));
    var cy = Math.max(14, Math.min(W - 14, y));
    ctx.fillStyle = '#2fae57';
    ctx.beginPath(); ctx.arc(cx, cy, 11, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(num), cx, cy + 1);
  }
  function placeStartDots(ctx, list) {
    var placed = [];
    function clamp(v) { return Math.max(14, Math.min(W - 14, v)); }
    function overlaps(x, y) {
      for (var j = 0; j < placed.length; j++) {
        if (Math.hypot(x - placed[j][0], y - placed[j][1]) < 24) return true;
      }
      return false;
    }
    list.forEach(function (pts, i) {
      if (!pts || !pts.length) return;
      var x0 = clamp(pts[0][0]), y0 = clamp(pts[0][1]);
      var x = x0, y = y0;
      if (overlaps(x, y)) {
        var ux = 1, uy = 0;
        if (pts.length > 1) {
          var dx = pts[1][0] - pts[0][0], dy = pts[1][1] - pts[0][1];
          var len = Math.hypot(dx, dy);
          if (len > 0.01) { ux = dx / len; uy = dy / len; }
        }
        var found = false;
        for (var d = 2; d <= 72; d += 2) {
          var nx = clamp(x0 + ux * d), ny = clamp(y0 + uy * d);
          if (!overlaps(nx, ny)) { x = nx; y = ny; found = true; break; }
        }
        if (!found) {
          for (var a = 0; a < 12; a++) {
            var rad = a * Math.PI / 6;
            var fx = clamp(x0 + Math.cos(rad) * 26), fy = clamp(y0 + Math.sin(rad) * 26);
            if (!overlaps(fx, fy)) { x = fx; y = fy; break; }
          }
        }
      }
      placed.push([x, y]);
      drawStartDot(ctx, x, y, i + 1);
    });
  }
  function drawGhost(demoStroke, demoFrac) {
    var c = $('bpm-ghost'), ctx = c.getContext('2d');
    ctx.clearRect(0, 0, W, W);
    if (!T.sym) return;
    drawGrid(ctx);
    if (T.moe) {
      ctx.save();
      ctx.translate(PAD, PAD);
      ctx.scale(SC, SC);
      ctx.fillStyle = level === 'advanced' ? 'rgba(90,70,40,.14)' : 'rgba(90,70,40,.28)';
      T.moe.strokes.forEach(function (st) {
        if (st.outline) ctx.fill(new Path2D(st.outline));
      });
      if (demoStroke != null) {
        for (var k = 0; k <= demoStroke; k++) {
          var st = T.moe.strokes[k];
          if (!st || !st.outline) continue;
          var p2 = new Path2D(st.outline);
          if (k < demoStroke || demoFrac >= 1) {
            ctx.fillStyle = '#f08a4b';
            ctx.fill(p2);
          } else if (st.track && st.track.length > 1) {
            ctx.save();
            ctx.clip(p2);
            ctx.strokeStyle = '#f08a4b';
            ctx.lineWidth = 340;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            trackPath(ctx, partial(st.track, demoFrac));
            ctx.stroke();
            ctx.restore();
          }
        }
      }
      ctx.restore();
      placeStartDots(ctx, T.moe.strokes.map(function (st) {
        return (st.track || []).map(function (p) { return [PAD + p[0] * SC, PAD + p[1] * SC]; });
      }));
      return;
    }
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = level === 'advanced' ? 'rgba(90,70,40,.14)' : 'rgba(90,70,40,.28)';
    ctx.lineWidth = 24;
    T.strokes.forEach(function (st) { strokePath(ctx, st); ctx.stroke(); });
    if (demoStroke != null) {
      ctx.strokeStyle = '#f08a4b'; ctx.lineWidth = 16;
      for (var m = 0; m <= demoStroke; m++) {
        var st2 = T.strokes[m], pts = st2;
        if (m === demoStroke && demoFrac < 1) pts = partial(st2, demoFrac);
        strokePath(ctx, pts); ctx.stroke();
      }
    }
    placeStartDots(ctx, T.strokes.map(function (st) {
      return st.map(function (p) { return [P(p[0]), P(p[1])]; });
    }));
  }
  function partial(st, f) {
    var lens = [], tot = 0, i;
    for (i = 1; i < st.length; i++) { var d = Math.hypot(st[i][0] - st[i - 1][0], st[i][1] - st[i - 1][1]); lens.push(d); tot += d; }
    var want = tot * f, out = [st[0]];
    for (i = 0; i < lens.length; i++) {
      if (want >= lens[i]) { out.push(st[i + 1]); want -= lens[i]; }
      else { var r = lens[i] ? want / lens[i] : 0; out.push([st[i][0] + (st[i + 1][0] - st[i][0]) * r, st[i][1] + (st[i + 1][1] - st[i][1]) * r]); break; }
    }
    return out;
  }
  function setupTrace() {
    cancelAnimationFrame(T.demoRaf);
    var s = T.sym;
    T.moe = moeGlyph(s);
    T.strokes = s && Array.isArray(s.strokes) ? s.strokes.filter(function (x) { return Array.isArray(x) && x.length > 1; }) : [];
    drawGhost();
    clearDraw();
    markTracePick();
    $('bpm-trace-msg').textContent = s ? '從綠點開始，沿著「' + s.symbol + '」描一描！' : '資料載入中…';
  }
  function clearDraw() {
    $('bpm-draw').getContext('2d').clearRect(0, 0, W, W);
    T.passed = false; T.ink = 0; setMeter(0);
  }
  function setMeter(v) { $('bpm-meter-fill').style.width = Math.round(Math.min(1, v) * 100) + '%'; }
  function demo() {
    var count = T.moe ? T.moe.strokes.length : T.strokes.length;
    if (!count) return;
    cancelAnimationFrame(T.demoRaf);
    var idx = 0, t0 = performance.now(), dur = 900;
    function frame(now) {
      var f = (now - t0) / dur;
      if (f >= 1) { drawGhost(idx, 1); idx++; t0 = now; f = 0; if (idx >= count) { setTimeout(function () { drawGhost(); }, 500); return; } }
      drawGhost(idx, f);
      T.demoRaf = requestAnimationFrame(frame);
    }
    T.demoRaf = requestAnimationFrame(frame);
  }
  function pt(e) {
    var r = $('bpm-draw').getBoundingClientRect();
    return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * W / r.height];
  }
  function brush(e) {
    if (e.pointerType === 'touch') return 28;
    if (e.pointerType === 'pen') return 18 + (e.pressure > 0 ? e.pressure * 10 : 4);
    return 22;
  }
  function bindDraw() {
    var cv = $('bpm-draw'), ctx = cv.getContext('2d', { willReadFrequently: true });
    cv.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      safe(function () { cv.setPointerCapture(e.pointerId); });
      T.drawing = true; T.pid = e.pointerId; T.last = pt(e);
      ctx.fillStyle = '#e0561b'; ctx.beginPath(); ctx.arc(T.last[0], T.last[1], brush(e) / 2, 0, 7); ctx.fill();
    });
    cv.addEventListener('pointermove', function (e) {
      if (!T.drawing || e.pointerId !== T.pid) return;
      e.preventDefault();
      var evs = (e.getCoalescedEvents && e.getCoalescedEvents()) || [e];
      if (!evs.length) evs = [e];
      ctx.strokeStyle = '#e0561b'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      evs.forEach(function (ev) {
        var p = pt(ev);
        ctx.lineWidth = brush(ev);
        ctx.beginPath(); ctx.moveTo(T.last[0], T.last[1]); ctx.lineTo(p[0], p[1]); ctx.stroke();
        T.last = p;
      });
    });
    function end(e) {
      if (!T.drawing || (e && e.pointerId !== T.pid)) return;
      T.drawing = false;
      safe(function () { cv.releasePointerCapture(e.pointerId); });
      if (e.type === 'pointerup') evaluate();
    }
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', end);
    cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }
  function mask(isFat) {
    var c = document.createElement('canvas'); c.width = W; c.height = W;
    var x = c.getContext('2d');
    if (T.moe) {
      x.save();
      x.translate(PAD, PAD);
      x.scale(SC, SC);
      x.fillStyle = '#000';
      x.strokeStyle = '#000';
      x.lineCap = 'round';
      x.lineJoin = 'round';
      x.lineWidth = 220;
      T.moe.strokes.forEach(function (st) {
        if (!st.outline) return;
        var p2 = new Path2D(st.outline);
        x.fill(p2);
        if (isFat) x.stroke(p2);
      });
      x.restore();
    } else {
      x.lineCap = 'round'; x.lineJoin = 'round'; x.lineWidth = isFat ? 44 : 12; x.strokeStyle = '#000';
      T.strokes.forEach(function (st) { strokePath(x, st); x.stroke(); });
    }
    return x.getImageData(0, 0, W, W).data;
  }
  function evaluate() {
    if (!(T.moe || T.strokes.length) || T.passed) return;
    var user = $('bpm-draw').getContext('2d').getImageData(0, 0, W, W).data;
    var thin = mask(false), fat = mask(true);
    var tpl = 0, hit = 0, ink = 0, inside = 0;
    for (var i = 3; i < user.length; i += 4) {
      var u = user[i] > 40;
      if (thin[i] > 40) { tpl++; if (u) hit++; }
      if (u) { ink++; if (fat[i] > 40) inside++; }
    }
    var cov = tpl ? hit / tpl : 0, prec = ink ? inside / ink : 0;
    setMeter(cov);
    if (cov >= 0.75 && prec >= 0.55) {
      T.passed = true;
      confetti(); addStars(1);
      $('bpm-trace-msg').textContent = '🎉 好棒！「' + T.sym.symbol + '」寫得真漂亮！';
      bump(T.sym.id, 'write'); bump(T.sym.id, 'ok');
      var p = loadProgress(); p.roundsDone = (p.roundsDone || 0) + 1; saveProgress(p); safe(function () { S.recordRoundCompleted(); });
      afterRound();
    } else if (ink > 0) {
      $('bpm-trace-msg').textContent = cov < 0.75 ? '再描一點點，跟著綠點走～' : '沿著字模描，會更漂亮喔！';
    }
  }

  /* ---------- 分頁 3：積木 ---------- */
  var L = { i: null, m: null, f: null, t: null, target: null, recent: [] };
  var TONE_MARK = { 1: '', 2: 'ˊ', 3: 'ˇ', 4: 'ˋ', 5: '˙' };
  var TRIPLES = [];
  function buildTriples() {
    TRIPLES = Object.keys(VALID).map(function (k) { var p = k.split('|'); return { k: k, i: p[0] || '', m: p[1] || '', f: p[2] || '', e: VALID[k] }; });
  }
  function matches(tr, sel) {
    return (sel.i === null || tr.i === sel.i) && (sel.m === null || tr.m === sel.m) && (sel.f === null || tr.f === sel.f) &&
      (sel.t === null || sel.t === undefined || !!(tr.e && tr.e.tones && tr.e.tones[sel.t]));
  }
  function legal(slot, val) {
    var sel = { i: L.i, m: L.m, f: L.f, t: L.t };
    sel[slot] = val;
    return TRIPLES.some(function (tr) { return matches(tr, sel); });
  }
  function brickRow(id, slot, vals, labelFor) {
    $(id).innerHTML = vals.map(function (v) {
      var ok = legal(slot, v), sel = L[slot] === v;
      return '<button type="button" class="bpm-btn bpm-brick' + (sel ? ' sel' : '') + (ok ? ' glow' : ' dim') + '" data-slot="' + slot + '" data-val="' + esc(v) + '" aria-pressed="' + sel + '" aria-disabled="' + (!ok) + '">' + esc(labelFor(v)) + '</button>';
    }).join('');
  }
  function renderBricks() {
    if (!TRIPLES.length) buildTriples();
    brickRow('bpm-bricks-i', 'i', [''].concat(SYL.initials || []), function (v) { return v || '無'; });
    brickRow('bpm-bricks-m', 'm', (SYL.medials && SYL.medials.length ? SYL.medials : ['', 'ㄧ', 'ㄨ', 'ㄩ']), function (v) { return v || '無'; });
    brickRow('bpm-bricks-f', 'f', [''].concat(SYL.finals || []), function (v) { return v || '無'; });
    brickRow('bpm-bricks-t', 't', [1, 2, 3, 4, 5], function (v) { return v === 1 ? '一聲' : v === 2 ? 'ˊ二聲' : v === 3 ? 'ˇ三聲' : v === 4 ? 'ˋ四聲' : '˙輕聲'; });
    // 聲調鈕值是數字
    document.querySelectorAll('#bpm-bricks-t .bpm-brick').forEach(function (b) { b.dataset.val = b.dataset.val; });
    renderLegoOut();
  }
  function curKey() {
    if (L.i === null && L.m === null && L.f === null) return null;
    return (L.i || '') + '|' + (L.m || '') + '|' + (L.f || '');
  }
  function curEntry() {
    var k = curKey();
    return k ? (VALID[k] || null) : null;
  }
  function composeZy() {
    var e = curEntry();
    var base = e ? e.zhuyin : (L.i || '') + (L.m || '') + (L.f || '');
    if (!base) return '';
    var t = L.t;
    if (t === 5) return '˙' + base;
    return base + (t ? TONE_MARK[t] : '');
  }
  function renderLegoOut() {
    var zy = composeZy();
    $('bpm-lego-zy').textContent = zy || '　';
    var replayBtn = $('bpm-lego-replay');
    if (replayBtn) replayBtn.hidden = !L.target;
    var e = curEntry(), card = '';
    if (!L.target && e && e.tones && L.t && e.tones[L.t]) {
      var d = e.tones[L.t];
      card = '<div class="bpm-word-card"><span>' + rubyHtml(d.ruby || [{ ch: d.char, zy: '' }]) + '</span><button type="button" class="bpm-btn" data-lego-word="' + esc(d.word || d.char) + '">🔊 ' + esc(d.word || d.char) + '</button></div>';
    }
    $('bpm-lego-card').innerHTML = card;
  }
  function singleLegoKey() {
    var parts = [L.i, L.m, L.f].filter(function (x) { return !!x; });
    if (parts.length !== 1) return null;
    if (L.t && L.t !== 1) return null;
    return symKey(symByChar(parts[0]));
  }
  function speakTarget() {
    if (!L.target) return;
    var e = VALID[L.target.k];
    var d = e && e.tones && e.tones[L.target.t];
    if (!d) return;
    var parts = L.target.k.split('|').filter(function (x) { return !!x; });
    var rk = (parts.length === 1 && L.target.t === 1) ? symKey(symByChar(parts[0])) : null;
    var text = d.word ? (d.char + '，' + d.word) : d.char;
    speak(text, null, rk);
  }
  function legoPick(slot, val) {
    if (slot === 't') val = Number(val);
    if (!legal(slot, val)) {
      shake($('bpm-lego-zy')); $('bpm-lego-msg').textContent = '這塊現在拼不起來，換亮亮的積木試試！'; return;
    }
    L[slot] = L[slot] === val ? null : val;
    renderBricks();
    var e = curEntry(), rk = singleLegoKey();
    if (e) {
      if (!L.t) {
        $('bpm-lego-msg').textContent = L.target ? '🎲 聲韻快完成囉，再選一個聲調！' : '再選一個聲調！';
        return;
      }
      var d = e.tones && e.tones[L.t];
      if (!L.target) {
        $('bpm-lego-msg').textContent = '拼好了！按「唸唸看」聽聽它。';
        if (d) speak(d.char || d.word, null, rk);
      }
      bumpChars((L.i || '') + (L.m || '') + (L.f || ''), 'listen');
      checkChallenge();
    } else if (rk && slot !== 't' && L[slot] !== null && !L.target) {
      speak(L[slot], null, rk);
    }
  }
  function legoSpeak() {
    var e = curEntry(), rk = singleLegoKey();
    if (e && L.t && e.tones && e.tones[L.t]) speak(e.tones[L.t].char || e.tones[L.t].word, null, rk);
    else if (e && !L.t) toast('再選一個聲調喔！');
    else if (rk) speak(L.i || L.m || L.f, null, rk);
    else toast('先拼出一個完整的音吧！');
  }
  function legoRandom() {
    var all = [];
    Object.keys(VALID).forEach(function (k) {
      var e = VALID[k];
      if (!e || !e.tones) return;
      Object.keys(e.tones).forEach(function (t) {
        all.push({ k: k, t: Number(t), id: k + '|' + t });
      });
    });
    if (!all.length) return;
    var avail = all.filter(function (x) { return L.recent.indexOf(x.id) === -1; });
    if (!avail.length) { L.recent = []; avail = all; }
    var pick = avail[Math.floor(Math.random() * avail.length)];
    L.recent.push(pick.id);
    if (L.recent.length > 20) L.recent.shift();
    L.i = L.m = L.f = L.t = null;
    L.target = { k: pick.k, t: pick.t };
    $('bpm-lego-msg').textContent = '🎲 聽聽看，用積木拼出你聽到的注音和聲調！';
    renderBricks(); speakTarget();
  }
  function checkChallenge() {
    if (!L.target) return;
    var k = curKey(), e = curEntry();
    if (!e || !L.t) return;
    if (k === L.target.k && L.t === L.target.t) {
      var d = e.tones && e.tones[L.t];
      var label = d ? (d.word || d.char) : '';
      L.target = null;
      renderLegoOut();
      confetti(); addStars(1);
      $('bpm-lego-msg').textContent = '🎉 太棒了，拼對了！' + (label ? '就是「' + label + '」！' : '');
    } else {
      shake($('bpm-lego-zy'));
      if (k === L.target.k) {
        $('bpm-lego-msg').textContent = '快對囉！注音對了，再聽聽看是第幾聲～';
        if (level === 'standard') sfx('playToneCurve', L.target.t);
      } else {
        $('bpm-lego-msg').textContent = '再聽聽看題目，換塊積木試試看！';
      }
    }
  }

  /* ---------- 分頁 4：魔王 ---------- */
  var B = { boss: null, qs: [], idx: 0, firstTry: 0, answered: false, tried: false, lastRoundIds: {} };
  var TONE_LV = { 1: [5, 5], 2: [3, 5], 3: [2, 1, 4], 4: [5, 1], 5: [2, 2] };
  function toneSvg(n) {
    var lv = TONE_LV[n] || TONE_LV[1], y = function (v) { return 74 - (v - 1) * 14; };
    var grid = '';
    for (var g = 1; g <= 5; g++) grid += '<line x1="10" x2="110" y1="' + y(g) + '" y2="' + y(g) + '" stroke="#eadfc4" stroke-width="1"/>';
    var pts = lv.map(function (v, i) { return (14 + i * (92 / Math.max(1, lv.length - 1))).toFixed(1) + ',' + y(v); });
    if (lv.length === 2 && lv[0] === lv[1] && n === 5) pts = ['50,' + y(2), '70,' + y(2)];
    return '<svg viewBox="0 0 120 90" role="img" aria-label="聲調五度標調曲線">' + grid +
      '<polyline points="' + pts.join(' ') + '" fill="none" stroke="#f08a4b" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<circle cx="' + pts[0].split(',')[0] + '" cy="' + pts[0].split(',')[1] + '" r="6" fill="#2fae57"/></svg>';
  }
  function bossBankProgress(boss, lv) {
    var pool = (boss && boss.rounds && (boss.rounds[lv] || boss.rounds.standard)) || [];
    var stats = loadProgress().bossStats;
    var practiced = 0;
    pool.forEach(function (q) {
      var st = stats[q.id];
      if (st && st.seen > 0) practiced++;
    });
    return { practiced: practiced, total: pool.length };
  }
  function renderBossMenu() {
    $('bpm-boss-menu').innerHTML = BOSSES.map(function (b) {
      var prog = bossBankProgress(b, level);
      var badge = prog.practiced > 0 ? ('已練 ' + prog.practiced + ' / ' + prog.total + ' 題') : ('共 ' + prog.total + ' 題庫');
      return '<button type="button" class="bpm-btn bpm-boss-card" data-boss="' + esc(b.id) + '">' + (b.iconSvg || '<span style="font-size:44px">👾</span>') + '<span>' + esc(b.title) + '</span><small>' + esc(b.subtitle || '') + '</small><span class="bpm-boss-prog' + (prog.practiced > 0 ? ' has-prog' : '') + '">' + esc(badge) + '</span></button>';
    }).join('') || '<p class="bpm-tip">魔王資料載入中…</p>';
  }
  function resetBossView() {
    renderBossMenu();
    $('bpm-boss-menu').hidden = false; $('bpm-boss-play').hidden = true; $('bpm-boss-end').hidden = true;
  }
  function startBoss(id) {
    var b = BOSSES.filter(function (x) { return x.id === id; })[0]; if (!b) return;
    var pool = (b.rounds && (b.rounds[level] || b.rounds.standard)) || [];
    if (!pool.length) return;
    var roundSize = level === 'advanced' ? 8 : 6;
    var stats = loadProgress().bossStats;
    var prevKey = id + '|' + level;
    var prevMap = B.lastRoundIds[prevKey] || {};
    var weak = [], unseen = [], rest = [];
    pool.forEach(function (q) {
      var st = stats[q.id];
      if (st && (st.miss || 0) > (st.ok || 0)) weak.push(q);
      else if (!st || !st.seen) unseen.push(q);
      else rest.push(q);
    });
    weak = shuffle(weak);
    unseen = shuffle(unseen);
    rest = shuffle(rest).sort(function (a, bq) {
      var sa = (stats[a.id] && stats[a.id].seen) || 0;
      var sb = (stats[bq.id] && stats[bq.id].seen) || 0;
      if (sa !== sb) return sa - sb;
      return (prevMap[a.id] ? 1 : 0) - (prevMap[bq.id] ? 1 : 0);
    });
    var picked = weak.concat(unseen, rest).slice(0, roundSize);
    var nextPrev = {};
    picked.forEach(function (q) { nextPrev[q.id] = true; });
    B.lastRoundIds[prevKey] = nextPrev;
    B.boss = b; B.qs = shuffle(picked); B.idx = 0; B.firstTry = 0;
    $('bpm-boss-menu').hidden = true; $('bpm-boss-end').hidden = true; $('bpm-boss-play').hidden = false;
    showQ();
  }
  function renderShields(brokenCount) {
    var total = B.qs.length, left = Math.max(0, total - brokenCount);
    var shields = B.qs.map(function (_, i) {
      var broken = i < brokenCount;
      return '<span class="bpm-shield' + (broken ? ' broken' : '') + '" aria-hidden="true">' + (broken ? '💥' : '🛡️') + '</span>';
    }).join('');
    $('bpm-boss-dots').innerHTML = '<span class="bpm-shield-txt">護盾 ' + left + '/' + total + '</span><span class="bpm-shield-list">' + shields + '</span>';
  }
  function showToneHelper(q) {
    if (!q || !q.toneNum) return;
    $('bpm-q-tone').hidden = false;
    $('bpm-q-curve').hidden = false;
    $('bpm-q-curve').innerHTML = toneSvg(q.toneNum);
  }
  function showQ() {
    var q = B.qs[B.idx]; B.answered = false; B.tried = false;
    renderShields(B.idx);
    $('bpm-q-prompt').textContent = q.promptText || '';
    $('bpm-q-hint').hidden = true; $('bpm-q-next').hidden = true;
    $('bpm-q-tone').hidden = true;
    $('bpm-q-curve').hidden = true;
    $('bpm-q-curve').innerHTML = '';
    $('bpm-q-options').innerHTML = shuffle(q.options || []).map(function (o) {
      return '<button type="button" class="bpm-btn bpm-opt" data-opt="' + esc(o.id) + '">' + esc(o.label) + (o.sub ? '<small>' + esc(o.sub) + '</small>' : '') + '</button>';
    }).join('');
    speak(q.speakText || q.promptText, null, q.recordedKey || q.audioKey || null);
  }
  function answer(btn) {
    var q = B.qs[B.idx]; if (B.answered) return;
    if (btn.dataset.opt === q.answerId) {
      B.answered = true; btn.classList.add('ok');
      if (!B.tried) B.firstTry++;
      recordBossStat(q.id, B.tried ? 'done-retry' : 'done-first');
      bumpChars(q.targetSymbol, 'ok'); sfx('playSuccess');
      renderShields(B.idx + 1);
      if (q.toneNum) showToneHelper(q);
      var h = $('bpm-q-hint'); h.hidden = false;
      var praise = esc(q.praiseText || '答對了，好棒！');
      if (Array.isArray(q.revealRuby) && q.revealRuby.length) {
        h.innerHTML = '<div class="bpm-reveal"><span>🌟 答案揭曉：</span><span class="bpm-reveal-ruby">' + rubyHtml(q.revealRuby) + '</span><span>— ' + praise + '</span></div>';
      } else {
        h.textContent = '🌟 ' + (q.praiseText || '答對了，好棒！');
      }
      $('bpm-q-next').hidden = false; $('bpm-q-next').textContent = B.idx + 1 >= B.qs.length ? '完成 🎉' : '下一題 ➡️';
    } else {
      B.tried = true; recordBossStat(q.id, 'miss'); bumpChars(q.targetSymbol, 'miss');
      shake(btn);
      if (q.toneNum && level === 'standard') showToneHelper(q);
      var hh = $('bpm-q-hint'); hh.hidden = false; hh.textContent = '💡 ' + (q.hintTip || '再聽一次，仔細聽聽看！');
      speak(q.speakText || q.promptText, null, q.recordedKey || q.audioKey || null);
    }
  }
  function nextQ() {
    if (B.idx + 1 >= B.qs.length) return endBoss();
    B.idx++; showQ();
  }
  function endBoss() {
    $('bpm-boss-play').hidden = true; $('bpm-boss-end').hidden = false;
    var n = B.qs.length, stars = Math.max(1, Math.min(3, Math.round(3 * B.firstTry / n) || 1));
    $('bpm-end-stars').textContent = '⭐'.repeat(stars);
    $('bpm-end-title').textContent = B.boss.title + ' 闖關成功！';
    var prog = bossBankProgress(B.boss, level);
    var progEl = $('bpm-end-prog');
    if (!progEl) {
      progEl = document.createElement('p');
      progEl.id = 'bpm-end-prog';
      progEl.className = 'bpm-tip bpm-end-prog';
      $('bpm-end-title').insertAdjacentElement('afterend', progEl);
    }
    progEl.textContent = '🗺️ 已探索 ' + prog.practiced + ' / ' + prog.total + ' 題';
    $('bpm-end-again').textContent = prog.practiced < prog.total ? '挑戰下一組新題 🔄' : '再來一輪 🔄';
    addStars(stars); confetti();
    var p = loadProgress(); p.roundsDone = (p.roundsDone || 0) + 1; saveProgress(p);
    safe(function () { S.recordRoundCompleted(); });
    renderBossMenu();
    afterRound();
  }

  /* ---------- 護眼 ---------- */
  var restTimer;
  function afterRound() {
    var p = loadProgress();
    if (p.roundsDone > 0 && p.roundsDone % 3 === 0) setTimeout(openRest, 1800);
  }
  function openRest() {
    var sec = 30; $('bpm-rest').hidden = false; $('bpm-rest-sec').textContent = sec;
    clearInterval(restTimer);
    restTimer = setInterval(function () {
      sec--; $('bpm-rest-sec').textContent = Math.max(0, sec);
      if (sec <= 0) closeRest();
    }, 1000);
  }
  function closeRest() { clearInterval(restTimer); $('bpm-rest').hidden = true; }

  /* ---------- 家長專區 ---------- */
  var gateTimer;
  function bindGate() {
    var g = $('bpm-gate'), ring = $('bpm-ring-fg');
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
    renderHeat(); renderDict();
    if (typeof A.renderVoiceSelector === 'function') safe(function () { A.renderVoiceSelector($('bpm-parent-voice')); });
    window.scrollTo(0, 0);
  }
  function closeParent() { $('panel-parent').hidden = true; showTab('wall'); }
  function renderHeat() {
    var p = loadProgress();
    $('bpm-heat').innerHTML = SYMS.map(function (s) {
      var d = p.symbols[s.id], cls = 'h0';
      if (d) {
        var ok = (d.ok || 0) + (d.write || 0), miss = d.miss || 0, tot = ok + miss + (d.listen || 0) * 0.2;
        if (miss > ok) cls = 'h1'; else if (ok >= 3 && miss <= ok / 2) cls = 'h3'; else if (tot > 0) cls = 'h2';
      }
      return '<div class="bpm-cell ' + cls + '" title="' + esc(s.symbol) + '">' + esc(s.symbol) + '</div>';
    }).join('');
  }
  function getDict() { var l = safe(function () { return S.getDictationList(); }, []); return Array.isArray(l) ? l : []; }
  function setDict(l) { safe(function () { S.saveDictationList(l); }); }
  function renderDict() {
    var l = getDict();
    $('bpm-dict-list').innerHTML = l.map(function (w, i) {
      var txt = typeof w === 'string' ? w : (w && (w.word || w.text)) || '';
      return '<li><span>' + esc(txt) + '</span><span><button type="button" class="bpm-btn" data-dict-say="' + i + '" aria-label="朗讀">🔊</button><button type="button" class="bpm-btn" data-dict-del="' + i + '" aria-label="刪除">🗑️</button></span></li>';
    }).join('') || '<li>還沒有詞彙，先新增一個吧！</li>';
  }
  function dictText(i) { var w = getDict()[i]; return typeof w === 'string' ? w : (w && (w.word || w.text)) || ''; }
  var dictIdx = -1;
  function dictSay() { var t = dictText(dictIdx); if (t) { speak(t, { rate: 0.75 }); $('bpm-dict-status').textContent = '第 ' + (dictIdx + 1) + ' / ' + getDict().length + ' 個'; } }
  function dictStart() {
    if (!getDict().length) { $('bpm-dict-status').textContent = '請先新增詞彙。'; return; }
    dictIdx = 0; $('bpm-dict-again').hidden = false; $('bpm-dict-next').hidden = false; dictSay();
  }
  function dictNext() {
    if (dictIdx + 1 >= getDict().length) { $('bpm-dict-status').textContent = '🎉 聽寫完成！'; $('bpm-dict-again').hidden = true; $('bpm-dict-next').hidden = true; return; }
    dictIdx++; dictSay();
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
    $('bpm-backup-msg').textContent = '已匯出備份檔。';
  }
  function importBackup(file) {
    if (!file || file.size > 262144) {
      $('bpm-backup-msg').textContent = '檔案超過 256 KB 安全上限，請確認選擇正確的備份 JSON 檔。';
      return;
    }
    var r = new FileReader();
    r.onload = function () {
      var res = safe(function () { return S.importBackupJson(String(r.result)); }, false);
      var okk = res === undefined || res === true || (res && res.ok !== false);
      $('bpm-backup-msg').textContent = okk && res !== false ? '匯入完成！' : '匯入失敗，請確認檔案格式。';
      if (okk && res !== false) {
        var savedLv = safe(function () { return localStorage.getItem('tw_el_difficulty'); }, null);
        if (savedLv === 'standard' || savedLv === 'advanced') setLevel(savedLv);
        else { level = getLevel(); renderLevel(); }
      }
      renderStars(); renderHeat(); renderDict();
    };
    r.readAsText(file);
  }

  /* ---------- 事件 ---------- */
  function bind() {
    document.addEventListener('click', function (e) {
      var t = e.target.closest('button, [data-tab]'); if (!t) return;
      if (t.dataset.level) return setLevel(t.dataset.level);
      if (t.dataset.tab) return showTab(t.dataset.tab);
      if (t.dataset.sym) return selectSymbol(t.dataset.sym);
      if (t.dataset.trace) { T.sym = symById(t.dataset.trace); setupTrace(); speak(T.sym.speakText || T.sym.symbol, null, symKey(T.sym)); scrollToCanvas(); return; }
      if (t.dataset.slot) return legoPick(t.dataset.slot, t.dataset.val);
      if (t.dataset.legoWord) return speak(t.dataset.legoWord);
      if (t.dataset.boss) return startBoss(t.dataset.boss);
      if (t.dataset.opt != null) return answer(t);
      if (t.dataset.dictSay != null) return speak(dictText(+t.dataset.dictSay), { rate: 0.75 });
      if (t.dataset.dictDel != null) { var l = getDict(); l.splice(+t.dataset.dictDel, 1); setDict(l); return renderDict(); }
    });
    $('bpm-d-speak').onclick = function () { curSym && speak(curSym.speakText || curSym.symbol, null, symKey(curSym)); };
    $('bpm-d-slow').onclick = function () { curSym && speak(curSym.speakText || curSym.symbol, 0.78, symKey(curSym)); };
    $('bpm-d-word').onclick = function () { curSym && speak(curSym.exampleWord); };
    $('bpm-d-sent').onclick = function () { curSym && speak(curSym.exampleSentence); };
    $('bpm-d-trace').onclick = function () { if (curSym) { T.sym = curSym; showTab('trace'); scrollToCanvas(); } };
    $('bpm-trace-demo').onclick = demo;
    $('bpm-trace-clear').onclick = function () { clearDraw(); $('bpm-trace-msg').textContent = '重新來，加油！'; };
    $('bpm-trace-speak').onclick = function () { T.sym && speak(T.sym.speakText || T.sym.symbol, null, symKey(T.sym)); };
    $('bpm-lego-speak').onclick = legoSpeak;
    $('bpm-lego-reset').onclick = function () { L.i = L.m = L.f = L.t = L.target = null; $('bpm-lego-msg').textContent = '選一塊積木，亮亮的就是可以拼的喔！'; renderBricks(); };
    $('bpm-lego-rand').onclick = legoRandom;
    $('bpm-lego-replay').onclick = speakTarget;
    $('bpm-q-speak').onclick = function () { var q = B.qs[B.idx]; q && speak(q.speakText || q.promptText, null, q.recordedKey || q.audioKey || null); };
    $('bpm-q-tone').onclick = function () { var q = B.qs[B.idx]; if (q && q.toneNum) sfx('playToneCurve', q.toneNum); };
    $('bpm-q-next').onclick = nextQ;
    $('bpm-boss-quit').onclick = resetBossView;
    $('bpm-end-again').onclick = function () { startBoss(B.boss.id); };
    $('bpm-end-menu').onclick = resetBossView;
    $('bpm-voice-open').onclick = function () {
      $('bpm-voice-dlg').hidden = false;
      if (typeof A.renderVoiceSelector === 'function') safe(function () { A.renderVoiceSelector($('bpm-voice-box')); });
      else $('bpm-voice-box').textContent = '人聲選擇器載入中…';
    };
    $('bpm-voice-close').onclick = function () { $('bpm-voice-dlg').hidden = true; };
    $('bpm-rest-skip').onclick = closeRest;
    $('bpm-parent-close').onclick = closeParent;
    $('bpm-dict-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var v = $('bpm-dict-input').value.trim(); if (!v) return;
      var l = getDict(); l.push(v); setDict(l); $('bpm-dict-input').value = ''; renderDict();
    });
    $('bpm-dict-start').onclick = dictStart; $('bpm-dict-again').onclick = dictSay; $('bpm-dict-next').onclick = dictNext;
    $('bpm-export').onclick = exportBackup;
    $('bpm-import-file').onchange = function (e) { if (e.target.files[0]) importBackup(e.target.files[0]); e.target.value = ''; };
    bindDraw(); bindGate();
  }

  function init() {
    if (typeof A.init === 'function') safe(function () { A.init(); });
    renderWall(); renderBossMenu(); buildTriples();
    bind(); renderLevel(); renderStars();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
