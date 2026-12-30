/* 國小國語互動課本 UI — 程式碼授權 PolyForm Noncommercial 1.0.0；教材 CC BY-NC-SA 4.0 */
(function () {
  'use strict';

  var S = window.TW_EL_STORAGE || {};
  var A = window.TW_EL_AUDIO || {};
  var CHARS = Array.isArray(window.TW_EL_CHINESE_CHARS) ? window.TW_EL_CHINESE_CHARS : [];
  var GLYPHS = window.TW_EL_CHINESE_GLYPHS || {};
  var LESSONS = Array.isArray(window.TW_EL_CHINESE_LESSONS) ? window.TW_EL_CHINESE_LESSONS : [];
  var RADS = Array.isArray(window.TW_EL_CHINESE_RADICALS) ? window.TW_EL_CHINESE_RADICALS : [];
  var QUESTS = Array.isArray(window.TW_EL_CHINESE_QUESTS) ? window.TW_EL_CHINESE_QUESTS : [];
  var PROG_KEY = 'tw_el_chinese_progress';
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
  function charByCh(ch) { for (var i = 0; i < CHARS.length; i++) if (CHARS[i].ch === ch) return CHARS[i]; return null; }
  function lessonById(id) { for (var i = 0; i < LESSONS.length; i++) if (LESSONS[i].id === id) return LESSONS[i]; return null; }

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
    if (typeof S.getProgress === 'function') p = safe(function () { return S.getProgress('chinese'); }, null);
    if (!p || typeof p !== 'object') p = safe(function () { return JSON.parse(localStorage.getItem(PROG_KEY)); }, null);
    if (!p || typeof p !== 'object') p = {};
    if (!p.chars || typeof p.chars !== 'object') p.chars = {};
    if (!p.questStats || typeof p.questStats !== 'object') p.questStats = {};
    if (!p.lessonsDone || typeof p.lessonsDone !== 'object') p.lessonsDone = {};
    if (!p.sentenceDone || typeof p.sentenceDone !== 'object') p.sentenceDone = {};
    if (typeof p.roundsDone !== 'number') p.roundsDone = 0;
    return p;
  }
  function saveProgress(p) {
    if (typeof S.saveProgress === 'function') safe(function () { S.saveProgress('chinese', p); });
    safe(function () { localStorage.setItem(PROG_KEY, JSON.stringify(p)); });
  }
  function bumpChar(ch, field) {
    if (!ch) return;
    var p = loadProgress();
    var c = p.chars[ch] || (p.chars[ch] = { listen: 0, write: 0, ok: 0, miss: 0 });
    c[field] = (c[field] || 0) + 1;
    saveProgress(p);
  }
  function recordQuestStat(qId, type) {
    if (!qId) return;
    var p = loadProgress();
    var st = p.questStats[qId] || (p.questStats[qId] = { seen: 0, ok: 0, miss: 0 });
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
  function renderStars() { $('ch-star-count').textContent = String(starCount()); }

  /* ---------- 提示、撒花、晃動 ---------- */
  var toastTimer;
  function toast(msg) {
    var t = $('ch-toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.hidden = true; }, 2200);
  }
  function confetti() {
    var box = document.createElement('div'); box.className = 'ch-confetti'; box.setAttribute('aria-hidden', 'true');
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

  /* ---------- 頂部與主分頁 ---------- */
  function renderLevel() {
    document.querySelectorAll('.ch-diff-btn').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.level === level));
    });
    $('ch-back').setAttribute('href', '../index.html?level=' + level);
    if (curChar) $('ch-d-tip').hidden = level === 'advanced' || !curChar.tip;
    if (!$('step-vocab').hidden) drawGhost();
    renderSentenceBuilders();
    resetQuestView();
  }
  var tabs = ['textbook', 'radicals', 'quests'];
  function showTab(name) {
    tabs.forEach(function (t) { $('panel-' + t).hidden = t !== name; });
    document.querySelectorAll('.ch-tab').forEach(function (b) {
      b.setAttribute('aria-selected', String(b.dataset.tab === name));
    });
    $('panel-parent').hidden = true;
    sfx('playClick');
    if (name === 'textbook' && curStep === 'vocab') setupTrace();
  }

  /* ---------- 主區 1：國語課本（年級 → 課次 → 4 步） ---------- */
  var curGrade = 1;
  var curLesson = null;
  var curStep = 'read';
  var curChar = null;
  var hideRt = false;
  var sbValues = {}; // { [sbId]: ['...', '...'] }

  function lessonsByGrade(g) {
    return LESSONS.filter(function (l) { return Number(l.grade) === Number(g); });
  }
  function setGrade(g) {
    curGrade = Number(g) === 2 ? 2 : 1;
    document.querySelectorAll('.ch-grade-btn').forEach(function (b) {
      b.setAttribute('aria-pressed', String(Number(b.dataset.grade) === curGrade));
    });
    renderLessonList();
    var list = lessonsByGrade(curGrade);
    if (!curLesson || Number(curLesson.grade) !== curGrade) {
      if (list.length) selectLesson(list[0].id);
    }
  }
  function renderLessonList() {
    var list = lessonsByGrade(curGrade);
    var done = loadProgress().lessonsDone;
    $('ch-lesson-list').innerHTML = list.map(function (l) {
      var isCur = curLesson && curLesson.id === l.id;
      var badge = done[l.id] ? '✅' : '';
      return '<button type="button" class="ch-btn ch-lesson-btn" data-lesson="' + esc(l.id) + '" aria-pressed="' + isCur + '">' +
        '<span class="ch-lesson-num"><span>第 ' + esc(l.num) + ' 課</span><span>' + badge + '</span></span>' +
        '<span class="ch-lesson-name">' + esc(l.title) + '</span></button>';
    }).join('') || '<p class="ch-tip">課本資料載入中…</p>';
  }
  function selectLesson(id) {
    var l = lessonById(id); if (!l) return;
    curLesson = l;
    if (Number(l.grade) !== curGrade) {
      curGrade = Number(l.grade);
      document.querySelectorAll('.ch-grade-btn').forEach(function (b) {
        b.setAttribute('aria-pressed', String(Number(b.dataset.grade) === curGrade));
      });
    }
    renderLessonList();
    renderReadStep();
    renderVocabStep();
    renderSentenceBuilders();
    startLessonCheck();
    showStep('read');
  }
  var steps = ['read', 'vocab', 'sentence', 'check'];
  function showStep(step) {
    curStep = step;
    steps.forEach(function (s) { $('step-' + s).hidden = s !== step; });
    document.querySelectorAll('.ch-step-btn').forEach(function (b) {
      b.setAttribute('aria-selected', String(b.dataset.step === step));
    });
    if (step === 'vocab') setupTrace();
    if (step === 'check' && curLesson) {
      var q = CK.qs[CK.idx];
      if (q && !$('ch-check-play').hidden) speak(q.speakText || q.promptText);
    }
  }

  /* 步驟 1：讀課文 */
  function renderReadStep() {
    if (!curLesson) return;
    $('ch-lsn-svg').innerHTML = curLesson.sceneSvg || '';
    $('ch-lsn-genre').textContent = (curLesson.gradeLabel || '') + '・' + (curLesson.genre || '課文');
    $('ch-lsn-title').textContent = '第 ' + curLesson.num + ' 課《' + curLesson.title + '》';
    $('ch-lsn-tip').textContent = curLesson.themeTip ? '🎯 ' + curLesson.themeTip : '';
    var newSet = {};
    (curLesson.newChars || []).forEach(function (c) { newSet[c] = true; });
    var lines = Array.isArray(curLesson.lines) ? curLesson.lines : [];
    $('ch-lsn-lines').innerHTML = lines.map(function (ln, idx) {
      var content = Array.isArray(ln.ruby) && ln.ruby.length
        ? ln.ruby.map(function (r) {
          var unit = rubyCharHtml(r.ch, r.zy);
          return newSet[r.ch]
            ? '<mark class="ch-new-ch" tabindex="0" data-jump-char="' + esc(r.ch) + '" title="點我學寫「' + esc(r.ch) + '」">' + unit + '</mark>'
            : unit;
        }).join('')
        : esc(ln.text || '');
      return '<div class="ch-line-item" data-line-idx="' + idx + '" tabindex="0">' + content + '</div>';
    }).join('');
    $('ch-lsn-lines').classList.toggle('hide-rt', hideRt);
  }
  function speakLessonAll(rate) {
    if (!curLesson || !Array.isArray(curLesson.lines)) return;
    var full = curLesson.lines.map(function (l) { return l.text || ''; }).join(' ');
    speak(full, rate);
  }

  /* 步驟 2：學字詞與內嵌描紅 */
  function renderVocabStep() {
    if (!curLesson) return;
    var list = Array.isArray(curLesson.newChars) ? curLesson.newChars : [];
    $('ch-vocab-pick').innerHTML = list.map(function (ch) {
      return '<button type="button" class="ch-btn" data-vchar="' + esc(ch) + '" aria-pressed="false">' + esc(ch) + '</button>';
    }).join('');
    if (list.length) selectVocabChar(list[0], true);
  }
  function selectVocabChar(ch, quiet) {
    var c = charByCh(ch) || { ch: ch, zy: '', radical: '—', strokes: 0, structure: '獨體', tip: '', words: [], sentence: '', sentenceRuby: [] };
    curChar = c; T.ch = c.ch;
    document.querySelectorAll('#ch-vocab-pick .ch-btn').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.vchar === ch));
    });
    $('ch-d-char').innerHTML = rubyCharHtml(c.ch, c.zy);
    $('ch-d-pills').innerHTML =
      '<span class="ch-pill">部首：' + esc(c.radical || '—') + '</span>' +
      '<span class="ch-pill">' + esc(c.strokes || 0) + ' 畫</span>' +
      '<span class="ch-pill">結構：' + esc(c.structure || '獨體') + '</span>';
    $('ch-d-tip').textContent = c.tip ? '💡 ' + c.tip : '';
    $('ch-d-tip').hidden = level === 'advanced' || !c.tip;
    var words = Array.isArray(c.words) ? c.words : [];
    $('ch-d-words').innerHTML = words.map(function (w) {
      return '<button type="button" class="ch-btn ch-word-btn" data-say="' + esc(w.word) + '">' +
        (w.ruby ? rubyHtml(w.ruby) : esc(w.word)) + '</button>';
    }).join('');
    $('ch-d-sentence').innerHTML = Array.isArray(c.sentenceRuby) && c.sentenceRuby.length ? rubyHtml(c.sentenceRuby) : esc(c.sentence || '');
    setupTrace();
    if (!quiet) {
      var fw = words[0] ? words[0].word : '';
      speak(fw ? (c.ch + '，' + fw) : c.ch);
      bumpChar(c.ch, 'listen');
    }
  }

  /* 描紅 Canvas（Make Me a Hanzi 1024×1024 y-up） */
  var W = 320, PAD = 24, SC = (W - PAD * 2) / 1024;
  var T = { ch: null, glyph: null, passed: false, drawing: false, pid: null, last: null, demoRaf: 0 };
  function glyphOf(ch) {
    var g = ch && GLYPHS[ch];
    return g && Array.isArray(g.strokes) && g.strokes.length ? g : null;
  }
  function m2c(pt) { return [PAD + pt[0] * SC, PAD + (900 - pt[1]) * SC]; }
  function drawGrid(ctx) {
    ctx.save();
    ctx.strokeStyle = 'rgba(220,180,110,.4)'; ctx.lineWidth = 1.5;
    ctx.strokeRect(PAD, PAD, W - PAD * 2, W - PAD * 2);
    ctx.strokeStyle = 'rgba(220,180,110,.3)'; ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(W / 2, PAD); ctx.lineTo(W / 2, W - PAD);
    ctx.moveTo(PAD, W / 2); ctx.lineTo(W - PAD, W / 2);
    ctx.moveTo(PAD, PAD); ctx.lineTo(W - PAD, W - PAD);
    ctx.moveTo(W - PAD, PAD); ctx.lineTo(PAD, W - PAD);
    ctx.stroke();
    ctx.restore();
  }
  function drawStartDot(ctx, x, y, num) {
    var cx = Math.max(13, Math.min(W - 13, x));
    var cy = Math.max(13, Math.min(W - 13, y));
    ctx.fillStyle = '#2fae57';
    ctx.beginPath(); ctx.arc(cx, cy, 10, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(num), cx, cy + 1);
  }
  function placeStartDots(ctx, list) {
    var placed = [];
    function clamp(v) { return Math.max(13, Math.min(W - 13, v)); }
    function overlaps(x, y) {
      for (var j = 0; j < placed.length; j++) if (Math.hypot(x - placed[j][0], y - placed[j][1]) < 22) return true;
      return false;
    }
    list.forEach(function (pts, i) {
      if (!pts || !pts.length) return;
      var x0 = clamp(pts[0][0]), y0 = clamp(pts[0][1]), x = x0, y = y0;
      if (overlaps(x, y)) {
        var ux = 1, uy = 0;
        if (pts.length > 1) {
          var dx = pts[1][0] - pts[0][0], dy = pts[1][1] - pts[0][1], len = Math.hypot(dx, dy);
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
            var fx = clamp(x0 + Math.cos(rad) * 24), fy = clamp(y0 + Math.sin(rad) * 24);
            if (!overlaps(fx, fy)) { x = fx; y = fy; break; }
          }
        }
      }
      placed.push([x, y]);
      drawStartDot(ctx, x, y, i + 1);
    });
  }
  function partial(pts, f) {
    var lens = [], tot = 0, i;
    for (i = 1; i < pts.length; i++) { var d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); lens.push(d); tot += d; }
    var want = tot * f, out = [pts[0]];
    for (i = 0; i < lens.length; i++) {
      if (want >= lens[i]) { out.push(pts[i + 1]); want -= lens[i]; }
      else { var r = lens[i] ? want / lens[i] : 0; out.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * r, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * r]); break; }
    }
    return out;
  }
  function rawPath(ctx, pts) {
    ctx.beginPath();
    for (var i = 0; i < pts.length; i++) {
      if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]); else ctx.lineTo(pts[i][0], pts[i][1]);
    }
  }
  function drawGhost(demoStroke, demoFrac) {
    var c = $('ch-ghost'), ctx = c.getContext('2d');
    ctx.clearRect(0, 0, W, W);
    drawGrid(ctx);
    if (!T.glyph) return;
    ctx.save();
    ctx.translate(PAD, PAD);
    ctx.scale(SC, -SC);
    ctx.translate(0, -900);
    ctx.fillStyle = level === 'advanced' ? 'rgba(90,70,40,.14)' : 'rgba(90,70,40,.28)';
    T.glyph.strokes.forEach(function (d) { if (d) ctx.fill(new Path2D(d)); });
    if (demoStroke != null) {
      for (var k = 0; k <= demoStroke; k++) {
        var dStr = T.glyph.strokes[k]; if (!dStr) continue;
        var p2 = new Path2D(dStr);
        var med = T.glyph.medians && T.glyph.medians[k];
        if (k < demoStroke || demoFrac >= 1 || !med || med.length < 2) {
          ctx.fillStyle = '#e86f2c'; ctx.fill(p2);
        } else {
          ctx.save();
          ctx.clip(p2);
          ctx.strokeStyle = '#e86f2c'; ctx.lineWidth = 170; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
          rawPath(ctx, partial(med, demoFrac));
          ctx.stroke();
          ctx.restore();
        }
      }
    }
    ctx.restore();
    if (Array.isArray(T.glyph.medians)) {
      placeStartDots(ctx, T.glyph.medians.map(function (m) {
        return Array.isArray(m) ? m.map(m2c) : [];
      }));
    }
  }
  function setupTrace() {
    cancelAnimationFrame(T.demoRaf);
    T.glyph = glyphOf(T.ch);
    var info = charByCh(T.ch);
    var strokeLabel = '';
    if (T.glyph) {
      strokeLabel = (info && info.strokes && info.strokes !== T.glyph.strokes.length)
        ? (' <small>（教育部標準 ' + info.strokes + ' 畫｜描紅字模 ' + T.glyph.strokes.length + ' 筆）</small>')
        : (' <small>（共 ' + T.glyph.strokes.length + ' 畫）</small>');
    }
    $('ch-trace-head').innerHTML = T.ch
      ? (rubyCharHtml(T.ch, info && info.zy ? info.zy : '') + strokeLabel)
      : '';
    drawGhost(); clearDraw();
    $('ch-trace-msg').textContent = T.ch ? '從綠點 1 開始，沿著「' + T.ch + '」描一描！' : '資料載入中…';
  }
  function clearDraw() {
    $('ch-draw').getContext('2d').clearRect(0, 0, W, W);
    T.passed = false; setMeter(0);
  }
  function setMeter(v) { $('ch-meter-fill').style.width = Math.round(Math.min(1, v) * 100) + '%'; }
  function demo() {
    if (!T.glyph || !T.glyph.strokes.length) return;
    cancelAnimationFrame(T.demoRaf);
    var count = T.glyph.strokes.length, idx = 0, t0 = performance.now(), dur = 750;
    function frame(now) {
      var f = (now - t0) / dur;
      if (f >= 1) {
        drawGhost(idx, 1); idx++; t0 = now; f = 0;
        if (idx >= count) { setTimeout(function () { drawGhost(); }, 600); return; }
      }
      drawGhost(idx, f);
      T.demoRaf = requestAnimationFrame(frame);
    }
    T.demoRaf = requestAnimationFrame(frame);
  }
  function pt(e) {
    var r = $('ch-draw').getBoundingClientRect();
    return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * W / r.height];
  }
  function brush(e) {
    if (e.pointerType === 'touch') return 26;
    if (e.pointerType === 'pen') return 16 + (e.pressure > 0 ? e.pressure * 10 : 4);
    return 20;
  }
  function bindDraw() {
    var cv = $('ch-draw'), ctx = cv.getContext('2d', { willReadFrequently: true });
    cv.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      safe(function () { cv.setPointerCapture(e.pointerId); });
      T.drawing = true; T.pid = e.pointerId; T.last = pt(e);
      ctx.fillStyle = '#d95018'; ctx.beginPath(); ctx.arc(T.last[0], T.last[1], brush(e) / 2, 0, Math.PI * 2); ctx.fill();
    });
    cv.addEventListener('pointermove', function (e) {
      if (!T.drawing || e.pointerId !== T.pid) return;
      e.preventDefault();
      var evs = (e.getCoalescedEvents && e.getCoalescedEvents()) || [e];
      if (!evs.length) evs = [e];
      ctx.strokeStyle = '#d95018'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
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
    if (T.glyph) {
      x.save();
      x.translate(PAD, PAD);
      x.scale(SC, -SC);
      x.translate(0, -900);
      x.fillStyle = '#000'; x.strokeStyle = '#000'; x.lineCap = 'round'; x.lineJoin = 'round'; x.lineWidth = 110;
      T.glyph.strokes.forEach(function (d) {
        if (!d) return;
        var p2 = new Path2D(d);
        x.fill(p2);
        if (isFat) x.stroke(p2);
      });
      x.restore();
    }
    return x.getImageData(0, 0, W, W).data;
  }
  function evaluate() {
    if (!T.glyph || T.passed) return;
    var user = $('ch-draw').getContext('2d').getImageData(0, 0, W, W).data;
    var thin = mask(false), fat = mask(true);
    var tpl = 0, hit = 0, ink = 0, inside = 0;
    for (var i = 3; i < user.length; i += 4) {
      var u = user[i] > 40;
      if (thin[i] > 40) { tpl++; if (u) hit++; }
      if (u) { ink++; if (fat[i] > 40) inside++; }
    }
    var cov = tpl ? hit / tpl : 0, prec = ink ? inside / ink : 0;
    setMeter(cov);
    if (cov >= 0.75 && prec >= 0.50) {
      T.passed = true;
      confetti(); addStars(1);
      $('ch-trace-msg').textContent = '🎉 好棒！「' + T.ch + '」寫得真端正！';
      bumpChar(T.ch, 'write'); bumpChar(T.ch, 'ok');
      var p = loadProgress(); p.roundsDone = (p.roundsDone || 0) + 1; saveProgress(p);
      safe(function () { S.recordRoundCompleted(); });
      afterRound();
    } else if (ink > 0) {
      $('ch-trace-msg').textContent = cov < 0.75 ? '再描一點點，把每個筆畫都填滿～' : '沿著字模慢慢描，會更漂亮喔！';
    }
  }

  /* 步驟 3：我會造句・語文天地 */
  function sbArr(sb) {
    if (!sbValues[sb.id]) sbValues[sb.id] = (sb.slots || []).map(function () { return ''; });
    return sbValues[sb.id];
  }
  function sbRenderPreview(sb) {
    var vals = sbArr(sb);
    return (sb.template || []).map(function (seg) {
      var m = /^\{(\d+)\}$/.exec(seg);
      if (!m) return esc(seg);
      var idx = Number(m[1]), v = vals[idx] || '';
      var lbl = (sb.slots && sb.slots[idx] && sb.slots[idx].label) || '＿＿';
      return '<span class="ch-sb-blank' + (v ? '' : ' empty') + '">' + esc(v || lbl) + '</span>';
    }).join('');
  }
  function sbComposeText(sb) {
    var vals = sbArr(sb);
    return (sb.template || []).map(function (seg) {
      var m = /^\{(\d+)\}$/.exec(seg);
      return m ? (vals[Number(m[1])] || '') : seg;
    }).join('');
  }
  function renderSentenceBuilders() {
    var box = $('ch-sb-list'); if (!box) return;
    if (!curLesson || !Array.isArray(curLesson.sentenceBuilders) || !curLesson.sentenceBuilders.length) {
      box.innerHTML = '<p class="ch-tip">本課造句資料載入中…</p>'; return;
    }
    var doneMap = loadProgress().sentenceDone;
    box.innerHTML = curLesson.sentenceBuilders.map(function (sb) {
      var vals = sbArr(sb);
      var doneBadge = doneMap[sb.id] ? ' ⭐已完成' : '';
      var slotsHtml = (sb.slots || []).map(function (sl, si) {
        var curV = vals[si] || '';
        var btns = (sl.choices || []).map(function (c) {
          return '<button type="button" class="ch-btn" data-sb-id="' + esc(sb.id) + '" data-sb-slot="' + si + '" data-sb-val="' + esc(c) + '" aria-pressed="' + (curV === c) + '">' + esc(c) + '</button>';
        }).join('');
        var advInput = level === 'advanced'
          ? '<input type="text" class="ch-input ch-slot-input" maxlength="12" data-sb-in="' + esc(sb.id) + '" data-sb-slot="' + si + '" value="' + esc(curV) + '" placeholder="進階自創：自己輸入「' + esc(sl.label) + '」（最多12字）" aria-label="輸入' + esc(sl.label) + '">'
          : '';
        return '<div class="ch-slot-group"><div class="ch-slot-label">' + (si + 1) + '. ' + esc(sl.label) + '：</div><div class="ch-slot-choices">' + btns + '</div>' + advInput + '</div>';
      }).join('');
      return '<article class="ch-sb-card" data-sb-card="' + esc(sb.id) + '">' +
        '<h3>🧱 ' + esc(sb.title) + '<small>' + doneBadge + '</small></h3>' +
        '<p class="ch-sub-hint">句型：' + esc(sb.patternLabel || '') + '</p>' +
        '<div class="ch-sb-example"><span>例句：<strong>' + esc(sb.example || '') + '</strong></span><button type="button" class="ch-btn" data-say="' + esc(sb.example || '') + '">🔊 聽例句</button></div>' +
        '<div class="ch-sb-preview" id="sb-prev-' + esc(sb.id) + '">' + sbRenderPreview(sb) + '</div>' +
        slotsHtml +
        '<div class="ch-row ch-center-row">' +
        '<button type="button" class="ch-btn ch-primary" data-sb-speak="' + esc(sb.id) + '">✅ 檢查並唸出句子</button>' +
        '<button type="button" class="ch-btn" data-sb-reset="' + esc(sb.id) + '">🧹 重新造句</button></div>' +
        '<p class="ch-tip ch-sb-fb" id="sb-fb-' + esc(sb.id) + '" hidden></p>' +
        (sb.tip ? '<p class="ch-tip">💡 ' + esc(sb.tip) + '</p>' : '') +
        '</article>';
    }).join('');
  }
  function findSb(sbId) {
    if (!curLesson || !Array.isArray(curLesson.sentenceBuilders)) return null;
    for (var i = 0; i < curLesson.sentenceBuilders.length; i++) {
      if (curLesson.sentenceBuilders[i].id === sbId) return curLesson.sentenceBuilders[i];
    }
    return null;
  }
  function clearSbFeedback(sbId) {
    var prev = $('sb-prev-' + sbId);
    if (prev) prev.classList.remove('ok');
    var fb = $('sb-fb-' + sbId);
    if (fb) { fb.hidden = true; fb.textContent = ''; }
  }
  function updateSbPreview(sb) {
    var prev = $('sb-prev-' + sb.id);
    if (prev) prev.innerHTML = sbRenderPreview(sb);
    clearSbFeedback(sb.id);
  }
  function validateSentenceBuilder(sb, vals) {
    var slots = sb.slots || [];
    var trimmed = slots.map(function (_, i) { return String(vals[i] || '').trim(); });
    for (var i = 0; i < trimmed.length; i++) {
      if (!trimmed[i]) return { ok: false, msg: '💡 先把每個空格都填好，再來檢查喔！' };
    }
    var hasDup = false;
    if (Array.isArray(sb.distinctSlots) && sb.distinctSlots.length >= 2) {
      var seen = {};
      for (var d = 0; d < sb.distinctSlots.length; d++) {
        var idx = sb.distinctSlots[d];
        var v = trimmed[idx];
        if (v && seen[v]) { hasDup = true; break; }
        if (v) seen[v] = true;
      }
    }
    if (!hasDup) {
      for (var j = 0; j < trimmed.length - 1; j++) {
        if (trimmed[j] === trimmed[j + 1]) { hasDup = true; break; }
      }
    }
    if (!hasDup && trimmed.length >= 3 && trimmed.every(function (x) { return x === trimmed[0]; })) {
      hasDup = true;
    }
    if (hasDup) {
      return { ok: false, msg: '💡 兩個空格選到一樣的詞囉！換一個不同的詞，句子會更豐富喔！' };
    }
    var allFromChoices = slots.every(function (sl, k) {
      return Array.isArray(sl.choices) && sl.choices.indexOf(trimmed[k]) !== -1;
    });
    if (allFromChoices) {
      if (Array.isArray(sb.validCombos) && sb.validCombos.length) {
        if (sb.validCombos.indexOf(trimmed.join('|')) === -1) {
          var tip = sb.mismatchTip || '再想想看這樣說通不通順，換一塊積木試試看！';
          return { ok: false, msg: '💡 這個搭配好像怪怪的喔！' + tip, speakMsg: tip };
        }
      }
      return { ok: true, mode: 'preset', msg: '🌟 好棒！這句話很通順喔！' };
    }
    for (var m = 0; m < trimmed.length; m++) {
      var tv = trimmed[m];
      if (!/[\u4e00-\u9fff]/.test(tv) || /(.)\1{2,}/.test(tv) || /[<>@#$%^&*_=+\\|~`\[\]{}]/.test(tv)) {
        return { ok: false, msg: '💡 請輸入有意義的中文詞彙，再試一次喔！' };
      }
    }
    return { ok: true, mode: 'custom', msg: '✨ 你自己想了新詞！快唸給爸爸媽媽或老師聽聽看通不通順喔！' };
  }
  function speakSentenceBuilder(sbId) {
    var sb = findSb(sbId); if (!sb) return;
    var vals = sbArr(sb);
    var res = validateSentenceBuilder(sb, vals);
    var prev = $('sb-prev-' + sb.id);
    var fb = $('sb-fb-' + sb.id);
    if (!res.ok) {
      if (prev) { prev.classList.remove('ok'); shake(prev); }
      if (fb) { fb.hidden = false; fb.className = 'ch-tip ch-sb-fb is-warn'; fb.textContent = res.msg; }
      if (res.speakMsg) speak(res.speakMsg);
      return;
    }
    var sent = sbComposeText(sb);
    speak(sent);
    if (res.mode === 'preset') {
      confetti();
      var p = loadProgress();
      if (!p.sentenceDone[sb.id]) {
        p.sentenceDone[sb.id] = true;
        saveProgress(p);
        addStars(1);
        renderSentenceBuilders();
        prev = $('sb-prev-' + sb.id);
        fb = $('sb-fb-' + sb.id);
      }
    } else {
      sfx('playSuccess');
    }
    if (prev) prev.classList.add('ok');
    if (fb) { fb.hidden = false; fb.className = 'ch-tip ch-sb-fb is-ok'; fb.textContent = res.msg; }
  }

  /* 步驟 4：課後小練（每課 5 題） */
  var CK = { qs: [], idx: 0, firstTry: 0, answered: false, tried: false };
  function startLessonCheck() {
    if (!curLesson || !Array.isArray(curLesson.quiz) || !curLesson.quiz.length) return;
    CK.qs = curLesson.quiz.slice(); CK.idx = 0; CK.firstTry = 0;
    $('ch-check-play').hidden = false; $('ch-check-end').hidden = true;
    $('ch-check-label').textContent = '第 ' + curLesson.num + ' 課隨堂練';
    showCheckQ(true);
  }
  function renderShieldsInto(elId, total, brokenCount) {
    var left = Math.max(0, total - brokenCount);
    var shields = [];
    for (var i = 0; i < total; i++) {
      var broken = i < brokenCount;
      shields.push('<span class="ch-shield' + (broken ? ' broken' : '') + '" aria-hidden="true">' + (broken ? '💥' : '🛡️') + '</span>');
    }
    $(elId).innerHTML = '<span class="ch-shield-txt">護盾 ' + left + '/' + total + '</span><span class="ch-shield-list">' + shields.join('') + '</span>';
  }
  function showCheckQ(quiet) {
    var q = CK.qs[CK.idx]; if (!q) return;
    CK.answered = false; CK.tried = false;
    renderShieldsInto('ch-check-dots', CK.qs.length, CK.idx);
    $('ch-ck-prompt').textContent = q.promptText || '';
    $('ch-ck-hint').hidden = true; $('ch-ck-next').hidden = true;
    $('ch-ck-options').innerHTML = shuffle(q.options || []).map(function (o) {
      return '<button type="button" class="ch-btn ch-opt" data-ck-opt="' + esc(o.id) + '">' + esc(o.label) + '</button>';
    }).join('');
    if (!quiet) speak(q.speakText || q.promptText);
  }
  function answerCheckQ(btn) {
    var q = CK.qs[CK.idx]; if (!q || CK.answered) return;
    if (btn.dataset.ckOpt === q.answerId) {
      CK.answered = true; btn.classList.add('ok');
      if (!CK.tried) CK.firstTry++;
      sfx('playSuccess');
      renderShieldsInto('ch-check-dots', CK.qs.length, CK.idx + 1);
      var h = $('ch-ck-hint'); h.hidden = false;
      var praise = esc(q.praiseText || '答對了，好棒！');
      if (Array.isArray(q.revealRuby) && q.revealRuby.length) {
        h.innerHTML = '<div class="ch-reveal"><span>🌟 答案揭曉：</span><span class="ch-reveal-ruby">' + rubyHtml(q.revealRuby) + '</span><span>— ' + praise + '</span></div>';
      } else {
        h.textContent = '🌟 ' + (q.praiseText || '答對了，好棒！');
      }
      $('ch-ck-next').hidden = false;
      $('ch-ck-next').textContent = CK.idx + 1 >= CK.qs.length ? '完成本課 🎉' : '下一題 ➡️';
    } else {
      CK.tried = true; shake(btn);
      var hh = $('ch-ck-hint'); hh.hidden = false;
      hh.textContent = '💡 ' + (q.hintTip || '再聽一次，回想課文內容！');
      speak(q.speakText || q.promptText);
    }
  }
  function nextCheckQ() {
    if (CK.idx + 1 >= CK.qs.length) return endLessonCheck();
    CK.idx++; showCheckQ(false);
  }
  function endLessonCheck() {
    $('ch-check-play').hidden = true; $('ch-check-end').hidden = false;
    var n = CK.qs.length, stars = Math.max(1, Math.min(3, Math.round(3 * CK.firstTry / n) || 1));
    $('ch-ck-end-stars').textContent = '⭐'.repeat(stars);
    $('ch-ck-end-title').textContent = '第 ' + curLesson.num + ' 課《' + curLesson.title + '》完成！';
    var p = loadProgress();
    p.lessonsDone[curLesson.id] = true;
    p.roundsDone = (p.roundsDone || 0) + 1;
    saveProgress(p);
    var doneCount = LESSONS.filter(function (l) { return p.lessonsDone[l.id]; }).length;
    $('ch-ck-end-prog').textContent = '📚 已完成 ' + doneCount + ' / ' + LESSONS.length + ' 課';
    var curIdx = LESSONS.indexOf(curLesson);
    $('ch-ck-next-lesson').hidden = !(curIdx >= 0 && curIdx + 1 < LESSONS.length);
    addStars(stars); confetti();
    safe(function () { S.recordRoundCompleted(); });
    renderLessonList();
    afterRound();
  }

  /* ---------- 主區 2：部首家族 ---------- */
  var R = { activeId: null, recent: [], quiz: null, answered: false };
  function renderRadicals() {
    if (!RADS.length) { $('ch-rad-grid').innerHTML = '<p class="ch-tip">部首資料載入中…</p>'; return; }
    $('ch-rad-grid').innerHTML = RADS.map(function (r) {
      return '<button type="button" class="ch-btn ch-rad-card" data-rad="' + esc(r.id) + '" aria-pressed="' + (R.activeId === r.id) + '">' +
        (r.iconSvg || '') + '<strong>' + esc(r.radical) + ' ' + esc(r.baseName) + '</strong><small>' + esc(r.meaning || '') + '</small></button>';
    }).join('');
  }
  function selectRadical(id) {
    var r = RADS.filter(function (x) { return x.id === id; })[0]; if (!r) return;
    R.activeId = id;
    $('ch-rad-quiz').hidden = true; $('ch-rad-detail').hidden = false;
    document.querySelectorAll('.ch-rad-card').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.rad === id)); });
    $('ch-rad-head').innerHTML = (r.iconSvg || '') + '<div><h3>' + esc(r.baseName) + '（' + esc(r.radical) + '）</h3><p class="ch-tip">' + esc(r.meaning || '') + '</p></div>';
    $('ch-rad-members').innerHTML = (r.members || []).map(function (m) {
      return '<div class="ch-mem-card"><div class="ch-formula"><span>' + esc(r.radical) + '</span><span>+</span><span>' + esc(m.part || '') + '</span><span>=</span><span class="eq-ch">' + esc(m.ch) + '</span></div>' +
        '<div class="ch-row"><span>' + (m.ruby ? rubyHtml(m.ruby) : esc(m.word || m.ch)) + '</span><button type="button" class="ch-btn" data-say="' + esc(m.word || m.ch) + '" aria-label="朗讀 ' + esc(m.word || m.ch) + '">🔊</button></div>' +
        '<small>' + esc(m.hint || '') + '</small></div>';
    }).join('');
    speak(r.baseName + '，' + (r.meaning || ''));
    if ($('ch-rad-detail').scrollIntoView) $('ch-rad-detail').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  function startRadQuiz() {
    var pool = [];
    RADS.forEach(function (r) { (r.members || []).forEach(function (m) { pool.push({ rad: r, mem: m, key: r.id + '|' + m.ch }); }); });
    if (!pool.length || RADS.length < 3) return;
    var avail = pool.filter(function (x) { return R.recent.indexOf(x.key) === -1; });
    if (!avail.length) { R.recent = []; avail = pool; }
    var item = avail[Math.floor(Math.random() * avail.length)];
    R.recent.push(item.key); if (R.recent.length > 20) R.recent.shift();
    var optCount = level === 'advanced' ? 4 : 3;
    var opts = shuffle([item.rad].concat(shuffle(RADS.filter(function (r) { return r.id !== item.rad.id; })).slice(0, optCount - 1)));
    R.quiz = item; R.answered = false;
    $('ch-rad-detail').hidden = true; $('ch-rad-quiz').hidden = false;
    $('ch-rq-char').textContent = item.mem.ch;
    $('ch-rq-prompt').textContent = '「' + item.mem.word + '」的「' + item.mem.ch + '」屬於哪一個部首家族？';
    $('ch-rq-hint').hidden = true; $('ch-rq-next').hidden = true;
    $('ch-rq-options').innerHTML = opts.map(function (o) {
      return '<button type="button" class="ch-btn ch-opt" data-rq-opt="' + esc(o.id) + '">' + esc(o.radical + ' ' + o.baseName) + '</button>';
    }).join('');
    speak(item.mem.word + '的' + item.mem.ch);
  }
  function answerRadQuiz(btn) {
    if (!R.quiz || R.answered) return;
    var item = R.quiz;
    if (btn.dataset.rqOpt === item.rad.id) {
      R.answered = true; btn.classList.add('ok');
      confetti(); addStars(1); bumpChar(item.mem.ch, 'ok');
      var h = $('ch-rq-hint'); h.hidden = false;
      h.innerHTML = '<div class="ch-reveal"><span>🌟 ' + esc(item.rad.radical) + ' + ' + esc(item.mem.part) + ' = </span><span class="ch-reveal-ruby">' +
        (item.mem.ruby ? rubyHtml(item.mem.ruby) : esc(item.mem.word)) + '</span><span>— ' + esc(item.mem.hint || '答對了，好棒！') + '</span></div>';
      $('ch-rq-next').hidden = false;
    } else {
      shake(btn); bumpChar(item.mem.ch, 'miss');
      var hh = $('ch-rq-hint'); hh.hidden = false;
      hh.textContent = '💡 想想看：「' + item.mem.word + '」' + (level === 'standard' && item.mem.hint ? '（' + item.mem.hint + '）' : '和什麼東西有關呢？');
      speak(item.mem.word);
    }
  }

  /* ---------- 主區 3：綜合挑戰（200 題大題庫＋智慧輪抽） ---------- */
  var Q = { quest: null, qs: [], idx: 0, firstTry: 0, answered: false, tried: false, lastRoundIds: {} };
  function questBankProgress(quest, lv) {
    var pool = (quest && quest.rounds && (quest.rounds[lv] || quest.rounds.standard)) || [];
    var stats = loadProgress().questStats, practiced = 0;
    pool.forEach(function (q) { if (stats[q.id] && stats[q.id].seen > 0) practiced++; });
    return { practiced: practiced, total: pool.length };
  }
  function renderQuestMenu() {
    $('ch-quest-menu').innerHTML = QUESTS.map(function (q) {
      var prog = questBankProgress(q, level);
      var badge = prog.practiced > 0 ? ('已練 ' + prog.practiced + ' / ' + prog.total + ' 題') : ('共 ' + prog.total + ' 題庫');
      return '<button type="button" class="ch-btn ch-quest-card" data-quest="' + esc(q.id) + '">' +
        (q.iconSvg || '<span style="font-size:44px">🏆</span>') +
        '<span>' + esc(q.title) + '</span><small>' + esc(q.subtitle || '') + '</small>' +
        '<span class="ch-quest-prog' + (prog.practiced > 0 ? ' has-prog' : '') + '">' + esc(badge) + '</span></button>';
    }).join('') || '<p class="ch-tip">闖關資料載入中…</p>';
  }
  function resetQuestView() {
    renderQuestMenu();
    $('ch-quest-menu').hidden = false; $('ch-quest-play').hidden = true; $('ch-quest-end').hidden = true;
  }
  function startQuest(id) {
    var quest = QUESTS.filter(function (x) { return x.id === id; })[0]; if (!quest) return;
    var pool = (quest.rounds && (quest.rounds[level] || quest.rounds.standard)) || [];
    if (!pool.length) return;
    var roundSize = level === 'advanced' ? 8 : 6;
    var stats = loadProgress().questStats;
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
    Q.quest = quest; Q.qs = shuffle(picked); Q.idx = 0; Q.firstTry = 0;
    $('ch-quest-menu').hidden = true; $('ch-quest-end').hidden = true; $('ch-quest-play').hidden = false;
    showQuestQ();
  }
  function showQuestQ() {
    var q = Q.qs[Q.idx]; Q.answered = false; Q.tried = false;
    renderShieldsInto('ch-quest-dots', Q.qs.length, Q.idx);
    if (q.passage) { $('ch-q-passage').hidden = false; $('ch-q-passage-text').textContent = q.passage; }
    else { $('ch-q-passage').hidden = true; $('ch-q-passage-text').textContent = ''; }
    $('ch-q-prompt').textContent = q.promptText || '';
    $('ch-q-hint').hidden = true; $('ch-q-next').hidden = true;
    $('ch-q-options').innerHTML = shuffle(q.options || []).map(function (o) {
      return '<button type="button" class="ch-btn ch-opt" data-opt="' + esc(o.id) + '">' + esc(o.label) + '</button>';
    }).join('');
    speak(q.speakText || (q.passage ? q.passage + '。' + q.promptText : q.promptText));
  }
  function answerQuest(btn) {
    var q = Q.qs[Q.idx]; if (Q.answered) return;
    if (btn.dataset.opt === q.answerId) {
      Q.answered = true; btn.classList.add('ok');
      if (!Q.tried) Q.firstTry++;
      recordQuestStat(q.id, Q.tried ? 'done-retry' : 'done-first');
      bumpChar(q.targetChar, 'ok'); sfx('playSuccess');
      renderShieldsInto('ch-quest-dots', Q.qs.length, Q.idx + 1);
      var h = $('ch-q-hint'); h.hidden = false;
      var praise = esc(q.praiseText || '答對了，好棒！');
      if (Array.isArray(q.revealRuby) && q.revealRuby.length) {
        h.innerHTML = '<div class="ch-reveal"><span>🌟 答案揭曉：</span><span class="ch-reveal-ruby">' + rubyHtml(q.revealRuby) + '</span><span>— ' + praise + '</span></div>';
      } else {
        h.textContent = '🌟 ' + (q.praiseText || '答對了，好棒！');
      }
      $('ch-q-next').hidden = false;
      $('ch-q-next').textContent = Q.idx + 1 >= Q.qs.length ? '完成 🎉' : '下一題 ➡️';
    } else {
      Q.tried = true; recordQuestStat(q.id, 'miss'); bumpChar(q.targetChar, 'miss');
      shake(btn);
      var hh = $('ch-q-hint'); hh.hidden = false;
      hh.textContent = '💡 ' + (q.hintTip || '再聽一次，仔細想想看！');
      speak(q.speakText || q.promptText);
    }
  }
  function nextQuestQ() {
    if (Q.idx + 1 >= Q.qs.length) return endQuest();
    Q.idx++; showQuestQ();
  }
  function endQuest() {
    $('ch-quest-play').hidden = true; $('ch-quest-end').hidden = false;
    var n = Q.qs.length, stars = Math.max(1, Math.min(3, Math.round(3 * Q.firstTry / n) || 1));
    $('ch-end-stars').textContent = '⭐'.repeat(stars);
    $('ch-end-title').textContent = Q.quest.title + ' 闖關成功！';
    var prog = questBankProgress(Q.quest, level);
    $('ch-end-prog').textContent = '🗺️ 已探索 ' + prog.practiced + ' / ' + prog.total + ' 題';
    $('ch-end-again').textContent = prog.practiced < prog.total ? '挑戰下一組新題 🔄' : '再來一輪 🔄';
    addStars(stars); confetti();
    var p = loadProgress(); p.roundsDone = (p.roundsDone || 0) + 1; saveProgress(p);
    safe(function () { S.recordRoundCompleted(); });
    renderQuestMenu();
    afterRound();
  }

  /* ---------- 護眼提醒 ---------- */
  var restTimer;
  function afterRound() {
    var p = loadProgress();
    if (p.roundsDone > 0 && p.roundsDone % 3 === 0) setTimeout(openRest, 1800);
  }
  function openRest() {
    var sec = 30; $('ch-rest').hidden = false; $('ch-rest-sec').textContent = sec;
    clearInterval(restTimer);
    restTimer = setInterval(function () {
      sec--; $('ch-rest-sec').textContent = Math.max(0, sec);
      if (sec <= 0) closeRest();
    }, 1000);
  }
  function closeRest() { clearInterval(restTimer); $('ch-rest').hidden = true; }

  /* ---------- 家長專區（長按 2 秒鎖） ---------- */
  var gateTimer;
  function bindGate() {
    var g = $('ch-gate'), ring = $('ch-ring-fg');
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
    renderParentLessons(); renderHeat(); renderDict();
    if (typeof A.renderVoiceSelector === 'function') safe(function () { A.renderVoiceSelector($('ch-parent-voice')); });
    window.scrollTo(0, 0);
  }
  function closeParent() { $('panel-parent').hidden = true; showTab('textbook'); }
  function renderParentLessons() {
    var done = loadProgress().lessonsDone;
    $('ch-parent-lessons').innerHTML = LESSONS.map(function (l) {
      var ok = !!done[l.id];
      return '<div class="ch-pl-item' + (ok ? ' done' : '') + '">' + (ok ? '✅ ' : '⬜ ') + '第 ' + esc(l.num) + ' 課 ' + esc(l.title) + '</div>';
    }).join('');
  }
  function renderHeat() {
    var p = loadProgress();
    $('ch-heat').innerHTML = CHARS.map(function (c) {
      var d = p.chars[c.ch], cls = 'h0';
      if (d) {
        var ok = (d.ok || 0) + (d.write || 0), miss = d.miss || 0, tot = ok + miss + (d.listen || 0) * 0.2;
        if (miss > ok) cls = 'h1'; else if (ok >= 3 && miss <= ok / 2) cls = 'h3'; else if (tot > 0) cls = 'h2';
      }
      return '<div class="ch-cell ' + cls + '" title="' + esc(c.ch) + '">' + esc(c.ch) + '</div>';
    }).join('');
  }
  function getDict() { var l = safe(function () { return S.getDictationList(); }, []); return Array.isArray(l) ? l : []; }
  function setDict(l) { safe(function () { S.saveDictationList(l); }); }
  function renderDict() {
    var l = getDict();
    $('ch-dict-list').innerHTML = l.map(function (w, i) {
      var txt = typeof w === 'string' ? w : (w && (w.word || w.text)) || '';
      return '<li><span>' + esc(txt) + '</span><span><button type="button" class="ch-btn" data-dict-say="' + i + '" aria-label="朗讀">🔊</button><button type="button" class="ch-btn" data-dict-del="' + i + '" aria-label="刪除">🗑️</button></span></li>';
    }).join('') || '<li>還沒有詞彙，先新增一個吧！</li>';
  }
  function dictText(i) { var w = getDict()[i]; return typeof w === 'string' ? w : (w && (w.word || w.text)) || ''; }
  var dictIdx = -1;
  function dictSay() { var t = dictText(dictIdx); if (t) { speak(t, 0.78); $('ch-dict-status').textContent = '第 ' + (dictIdx + 1) + ' / ' + getDict().length + ' 個'; } }
  function dictStart() {
    if (!getDict().length) { $('ch-dict-status').textContent = '請先新增詞彙。'; return; }
    dictIdx = 0; $('ch-dict-again').hidden = false; $('ch-dict-next').hidden = false; dictSay();
  }
  function dictNext() {
    if (dictIdx + 1 >= getDict().length) { $('ch-dict-status').textContent = '🎉 聽寫完成！'; $('ch-dict-again').hidden = true; $('ch-dict-next').hidden = true; return; }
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
    $('ch-backup-msg').textContent = '已匯出備份檔。';
  }
  function importBackup(file) {
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES) {
      $('ch-backup-msg').textContent = '檔案超過 256 KB 上限，已攔截匯入。';
      return;
    }
    var r = new FileReader();
    r.onload = function () {
      var res = safe(function () { return S.importBackupJson(String(r.result)); }, false);
      var okk = res === undefined || res === true || (res && res.ok !== false);
      $('ch-backup-msg').textContent = okk && res !== false ? '匯入完成！' : '匯入失敗，請確認檔案格式。';
      if (okk && res !== false) {
        var savedLv = safe(function () { return localStorage.getItem('tw_el_difficulty'); }, null);
        if (savedLv === 'standard' || savedLv === 'advanced') setLevel(savedLv);
        else { level = getLevel(); renderLevel(); }
      }
      renderStars(); renderLessonList(); renderParentLessons(); renderHeat(); renderDict();
    };
    r.readAsText(file);
  }

  /* ---------- 事件綁定 ---------- */
  function bind() {
    document.addEventListener('click', function (e) {
      var jump = e.target.closest('[data-jump-char]');
      if (jump) {
        e.stopPropagation();
        selectVocabChar(jump.dataset.jumpChar, false);
        showStep('vocab');
        return;
      }
      var line = e.target.closest('.ch-line-item');
      if (line && curLesson) {
        var ln = curLesson.lines && curLesson.lines[Number(line.dataset.lineIdx)];
        if (ln && ln.text) {
          document.querySelectorAll('.ch-line-item').forEach(function (x) { x.classList.remove('playing'); });
          line.classList.add('playing');
          speak(ln.text);
        }
        return;
      }
      var t = e.target.closest('button, [data-tab]'); if (!t) return;
      if (t.dataset.level) return setLevel(t.dataset.level);
      if (t.dataset.tab) return showTab(t.dataset.tab);
      if (t.dataset.grade) return setGrade(t.dataset.grade);
      if (t.dataset.lesson) return selectLesson(t.dataset.lesson);
      if (t.dataset.step) return showStep(t.dataset.step);
      if (t.dataset.vchar) return selectVocabChar(t.dataset.vchar, false);
      if (t.dataset.say) return speak(t.dataset.say);
      if (t.dataset.sbId != null && t.dataset.sbSlot != null) {
        var sb = findSb(t.dataset.sbId); if (!sb) return;
        var si = Number(t.dataset.sbSlot);
        sbArr(sb)[si] = t.dataset.sbVal;
        renderSentenceBuilders();
        speak(t.dataset.sbVal);
        return;
      }
      if (t.dataset.sbSpeak) return speakSentenceBuilder(t.dataset.sbSpeak);
      if (t.dataset.sbReset) {
        var sb2 = findSb(t.dataset.sbReset); if (!sb2) return;
        sbValues[sb2.id] = (sb2.slots || []).map(function () { return ''; });
        renderSentenceBuilders();
        return;
      }
      if (t.dataset.ckOpt != null) return answerCheckQ(t);
      if (t.dataset.rad) return selectRadical(t.dataset.rad);
      if (t.dataset.rqOpt) return answerRadQuiz(t);
      if (t.dataset.quest) return startQuest(t.dataset.quest);
      if (t.dataset.opt != null) return answerQuest(t);
      if (t.dataset.dictSay != null) return speak(dictText(+t.dataset.dictSay), 0.78);
      if (t.dataset.dictDel != null) { var l = getDict(); l.splice(+t.dataset.dictDel, 1); setDict(l); return renderDict(); }
    });
    document.addEventListener('input', function (e) {
      var inp = e.target.closest('[data-sb-in]'); if (!inp) return;
      var sb = findSb(inp.dataset.sbIn); if (!sb) return;
      var val = inp.value.replace(/\s+/g, '').slice(0, 12);
      sbArr(sb)[Number(inp.dataset.sbSlot)] = val;
      updateSbPreview(sb);
    });
    $('ch-read-all').onclick = function () { speakLessonAll(); };
    $('ch-read-slow').onclick = function () { speakLessonAll(0.75); };
    $('ch-toggle-rt').onclick = function () {
      hideRt = !hideRt;
      $('ch-lsn-lines').classList.toggle('hide-rt', hideRt);
      $('ch-toggle-rt').setAttribute('aria-pressed', String(hideRt));
      $('ch-toggle-rt').textContent = hideRt ? '👀 顯示注音' : '👀 隱藏注音';
    };
    $('ch-d-speak').onclick = function () {
      if (!curChar) return;
      var w = curChar.words && curChar.words[0] ? curChar.words[0].word : '';
      speak(w ? (curChar.ch + '，' + w) : curChar.ch);
    };
    $('ch-d-slow').onclick = function () {
      if (!curChar) return;
      var w = curChar.words && curChar.words[0] ? curChar.words[0].word : '';
      speak(w ? (curChar.ch + '，' + w) : curChar.ch, 0.75);
    };
    $('ch-d-sent-btn').onclick = function () { curChar && speak(curChar.sentence); };
    $('ch-trace-demo').onclick = demo;
    $('ch-trace-clear').onclick = function () { clearDraw(); $('ch-trace-msg').textContent = '重新來，慢慢描，加油！'; };
    $('ch-trace-speak').onclick = function () {
      if (!T.ch) return;
      var info = charByCh(T.ch);
      var w = info && info.words && info.words[0] ? info.words[0].word : '';
      speak(w ? (T.ch + '，' + w) : T.ch);
    };
    $('ch-ck-speak').onclick = function () { var q = CK.qs[CK.idx]; q && speak(q.speakText || q.promptText); };
    $('ch-ck-next').onclick = nextCheckQ;
    $('ch-ck-again').onclick = function () { startLessonCheck(); var q = CK.qs[0]; q && speak(q.speakText || q.promptText); };
    $('ch-ck-next-lesson').onclick = function () {
      var idx = LESSONS.indexOf(curLesson);
      if (idx >= 0 && idx + 1 < LESSONS.length) selectLesson(LESSONS[idx + 1].id);
    };
    $('ch-rad-quiz-btn').onclick = startRadQuiz;
    $('ch-rad-quiz-close').onclick = function () { $('ch-rad-quiz').hidden = true; };
    $('ch-rq-speak').onclick = function () { R.quiz && speak(R.quiz.mem.word + '的' + R.quiz.mem.ch); };
    $('ch-rq-next').onclick = startRadQuiz;
    $('ch-q-passage-speak').onclick = function () { var q = Q.qs[Q.idx]; q && q.passage && speak(q.passage); };
    $('ch-q-speak').onclick = function () { var q = Q.qs[Q.idx]; q && speak(q.speakText || q.promptText); };
    $('ch-q-next').onclick = nextQuestQ;
    $('ch-quest-quit').onclick = resetQuestView;
    $('ch-end-again').onclick = function () { startQuest(Q.quest.id); };
    $('ch-end-menu').onclick = resetQuestView;
    $('ch-voice-open').onclick = function () {
      $('ch-voice-dlg').hidden = false;
      if (typeof A.renderVoiceSelector === 'function') safe(function () { A.renderVoiceSelector($('ch-voice-box')); });
      else $('ch-voice-box').textContent = '人聲選擇器載入中…';
    };
    $('ch-voice-close').onclick = function () { $('ch-voice-dlg').hidden = true; };
    $('ch-rest-skip').onclick = closeRest;
    $('ch-parent-close').onclick = closeParent;
    $('ch-dict-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var v = $('ch-dict-input').value.trim(); if (!v) return;
      var l = getDict(); l.push(v); setDict(l); $('ch-dict-input').value = ''; renderDict();
    });
    $('ch-dict-start').onclick = dictStart; $('ch-dict-again').onclick = dictSay; $('ch-dict-next').onclick = dictNext;
    $('ch-export').onclick = exportBackup;
    $('ch-import-file').onchange = function (e) { if (e.target.files[0]) importBackup(e.target.files[0]); e.target.value = ''; };
    bindDraw(); bindGate();
  }

  function init() {
    if (typeof A.init === 'function') safe(function () { A.init(); });
    renderRadicals();
    setGrade(1);
    bind(); renderLevel(); renderStars();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
