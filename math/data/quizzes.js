/* 國小低年級數學館：四大主題 240 題綜合挑戰題庫（程式碼 PolyForm Noncommercial 1.0.0；教材 CC BY-NC-SA 4.0） */
(function () {
  'use strict';

  /* 確定性建構互異選項並依題號輪轉正解位置（確保 0 重複、正解均勻分布於 0..count-1） */
  function makeNumOpts(correct, count, seed, unit, minVal) {
    var u = unit || '';
    var lo = minVal == null ? 0 : minVal;
    var offsets = [-3, -2, -1, 1, 2, 3, -10, 10, 4, -4, 5, -5, 6, 7, 8];
    var pool = [correct];
    for (var i = 0; i < offsets.length && pool.length < count; i++) {
      var cand = correct + offsets[(seed + i * 3) % offsets.length];
      if (cand >= lo && pool.indexOf(cand) < 0) pool.push(cand);
    }
    var step = 1;
    while (pool.length < count) {
      if (pool.indexOf(correct + step) < 0) pool.push(correct + step);
      step++;
    }
    var pos = (seed * 5 + 1) % count;
    var arr = pool.slice(1);
    arr.splice(pos, 0, correct);
    return {
      options: arr.map(function (n) { return String(n) + u; }),
      answer: pos
    };
  }

  function fmtTime(h, m) {
    var hh = ((h - 1) % 12 + 12) % 12 + 1;
    if (m === 0) return hh + ' 點整';
    if (m === 30) return hh + ' 點半';
    return hh + ' 點 ' + (m < 10 ? '0' + m : m) + ' 分';
  }

  function addMin(h, m, delta) {
    var tot = ((h % 12) * 60 + m + delta) % 720;
    if (tot < 0) tot += 720;
    var nh = Math.floor(tot / 60);
    return { h: nh === 0 ? 12 : nh, m: tot % 60 };
  }

  function makeTimeOpts(h, m, count, seed, stepMin) {
    var correct = fmtTime(h, m);
    var deltas = stepMin === 30
      ? [30, -30, 60, -60, 90, 120]
      : [5, -5, 10, -10, 15, -15, 60, -60, 30];
    var pool = [correct];
    for (var i = 0; i < deltas.length && pool.length < count; i++) {
      var t = addMin(h, m, deltas[(seed + i * 2) % deltas.length]);
      var s = fmtTime(t.h, t.m);
      if (pool.indexOf(s) < 0) pool.push(s);
    }
    var pos = (seed * 3 + 2) % count;
    var arr = pool.slice(1);
    arr.splice(pos, 0, correct);
    return { options: arr, answer: pos };
  }

  /* ═══════════════════════════════════════════════════════════════
     1. 合成分解與湊十（bonds：25 standard + 35 advanced = 60 題）
     ═══════════════════════════════════════════════════════════════ */
  var bondStdSpec = [
    [5, 2, 3, 'right'], [5, 1, 4, 'left'], [5, 3, 2, 'total'],
    [6, 4, 2, 'right'], [6, 3, 3, 'total'], [6, 1, 5, 'left'],
    [7, 3, 4, 'right'], [7, 5, 2, 'left'], [7, 6, 1, 'total'],
    [8, 5, 3, 'right'], [8, 4, 4, 'total'], [8, 2, 6, 'left'], [8, 7, 1, 'right'],
    [9, 6, 3, 'right'], [9, 4, 5, 'total'], [9, 2, 7, 'left'], [9, 8, 1, 'right'],
    [10, 7, 3, 'right'], [10, 6, 4, 'left'], [10, 5, 5, 'total'],
    [10, 8, 2, 'right'], [10, 9, 1, 'left'], [10, 3, 7, 'right'],
    [9, 5, 4, 'left'], [7, 2, 5, 'total']
  ];

  var bondAdvSpec = [
    /* 20 以內進位湊十與分解（35 題） */
    [11, 9, 2, 'total'], [11, 8, 3, 'right'], [11, 7, 4, 'left'], [11, 6, 5, 'total'],
    [12, 9, 3, 'total'], [12, 8, 4, 'right'], [12, 7, 5, 'left'], [12, 6, 6, 'total'],
    [13, 9, 4, 'right'], [13, 8, 5, 'total'], [13, 7, 6, 'left'], [13, 5, 8, 'right'],
    [14, 9, 5, 'total'], [14, 8, 6, 'right'], [14, 7, 7, 'total'], [14, 6, 8, 'left'],
    [15, 9, 6, 'total'], [15, 8, 7, 'right'], [15, 6, 9, 'left'], [15, 7, 8, 'total'],
    [16, 9, 7, 'right'], [16, 8, 8, 'total'], [16, 7, 9, 'left'],
    [17, 9, 8, 'total'], [17, 8, 9, 'right'],
    [18, 9, 9, 'total'], [18, 10, 8, 'right'],
    [19, 10, 9, 'left'], [19, 12, 7, 'right'],
    [20, 11, 9, 'right'], [20, 13, 7, 'left'], [20, 14, 6, 'right'],
    [20, 15, 5, 'total'], [20, 16, 4, 'left'], [20, 12, 8, 'right']
  ];

  var bondsQuestions = [];
  bondStdSpec.forEach(function (r, idx) {
    var total = r[0], left = r[1], right = r[2], hide = r[3];
    var ans = hide === 'total' ? total : hide === 'left' ? left : right;
    var vis = {
      type: 'bond',
      total: hide === 'total' ? null : total,
      left: hide === 'left' ? null : left,
      right: hide === 'right' ? null : right
    };
    var prompt = hide === 'total'
      ? '左邊 ' + left + ' 顆、右邊 ' + right + ' 顆，合起來一共有幾顆？'
      : hide === 'right'
        ? '一共 ' + total + ' 顆積木，左邊有 ' + left + ' 顆，右邊有幾顆？'
        : '一共 ' + total + ' 顆積木，右邊有 ' + right + ' 顆，左邊有幾顆？';
    var hint = hide === 'total'
      ? '從 ' + left + ' 開始再往上數 ' + right + ' 個數數看！'
      : '想想看 ' + (hide === 'right' ? left : right) + ' 再加上多少會變成 ' + total + ' 喔！';
    var o = makeNumOpts(ans, 3, idx + 1, '', 1);
    bondsQuestions.push({
      id: 'mb-s' + (idx + 1),
      difficulty: 'standard',
      prompt: prompt,
      speakText: prompt,
      visual: vis,
      options: o.options,
      answer: o.answer,
      hint: hint
    });
  });

  bondAdvSpec.forEach(function (r, idx) {
    var total = r[0], left = r[1], right = r[2], hide = r[3];
    var ans = hide === 'total' ? total : hide === 'left' ? left : right;
    var vis = {
      type: 'bond',
      total: hide === 'total' ? null : total,
      left: hide === 'left' ? null : left,
      right: hide === 'right' ? null : right
    };
    var prompt = hide === 'total'
      ? '湊十法挑戰！' + left + ' 和 ' + right + ' 合起來是多少？'
      : hide === 'right'
        ? '分合挑戰！' + total + ' 可以分成 ' + left + ' 和多少？'
        : '分合挑戰！多少和 ' + right + ' 合起來是 ' + total + '？';
    var hint = hide === 'total'
      ? '試試湊十法：先把較大的數湊成 10，再加上剩下的部分！'
      : '可以想成從 ' + (hide === 'right' ? left : right) + ' 先湊到 10，再數到 ' + total + '！';
    var o = makeNumOpts(ans, 4, idx + 31, '', 1);
    bondsQuestions.push({
      id: 'mb-a' + (idx + 1),
      difficulty: 'advanced',
      prompt: prompt,
      speakText: prompt,
      visual: vis,
      options: o.options,
      answer: o.answer,
      hint: hint
    });
  });

  /* ═══════════════════════════════════════════════════════════════
     2. 數線與加減應用（word：25 standard + 35 advanced = 60 題）
     ═══════════════════════════════════════════════════════════════ */
  /* [start, step, op, max, promptTemplate(null則用青蛙數線), unit, hint] */
  var wordStdSpec = [
    [4, 3, '+', 20, null, '', '青蛙從 4 往右跳 3 步，一起數：5、6、7！'],
    [6, 4, '+', 20, null, '', '從 6 往右跳 4 步，剛好湊到 10 喔！'],
    [8, 5, '+', 20, null, '', '從 8 先跳 2 步到 10，再跳 3 步！'],
    [9, 4, '+', 20, null, '', '從 9 先跳 1 步到 10，再跳 3 步！'],
    [7, 6, '+', 20, null, '', '從 7 先跳 3 步到 10，再跳 3 步！'],
    [12, 5, '+', 20, null, '', '從 12 往右跳 5 步，個位 2 加 5！'],
    [11, 6, '+', 20, null, '', '從 11 往右跳 6 步，個位 1 加 6！'],
    [14, 4, '+', 20, null, '', '從 14 往右跳 4 步數數看！'],
    [10, 3, '-', 20, null, '', '青蛙從 10 往左跳 3 步，倒數 3 下！'],
    [12, 4, '-', 20, null, '', '從 12 先往左跳 2 步到 10，再跳 2 步！'],
    [15, 5, '-', 20, null, '', '從 15 往左跳 5 步，剛好回到 10！'],
    [14, 6, '-', 20, null, '', '從 14 先減 4 到 10，再減 2！'],
    [17, 4, '-', 20, null, '', '從 17 往左跳 4 步，個位 7 減 4！'],
    [19, 6, '-', 20, null, '', '從 19 往左跳 6 步，個位 9 減 6！'],
    [16, 7, '-', 20, null, '', '從 16 先減 6 到 10，再減 1！'],
    /* 10 題生活應用題（純文字 visual: null） */
    [5, 4, '+', 0, '樹上有 5 隻小鳥，又飛來 4 隻，現在一共有幾隻小鳥？', ' 隻', '把原本的 5 隻和飛來的 4 隻加起來！'],
    [8, 3, '+', 0, '小美有 8 顆草莓，媽媽又給她 3 顆，現在共有幾顆草莓？', ' 顆', '8 加 2 是 10，再加 1 就是答案！'],
    [6, 7, '+', 0, '筆筒裡有 6 支紅筆和 7 支藍筆，一共有幾支筆？', ' 支', '6 加 7 可以先湊十喔！'],
    [9, 5, '+', 0, '花園開了 9 朵紅花和 5 朵黃花，一共有幾朵花？', ' 朵', '9 先加 1 湊成 10，再加剩下的 4！'],
    [12, 5, '-', 0, '盤子裡有 12 塊餅乾，小傑吃了 5 塊，還剩下幾塊餅乾？', ' 塊', '吃掉了要用減法：12 減 5！'],
    [15, 6, '-', 0, '公車上有 15 位乘客，到站下車 6 位，車上還剩幾位乘客？', ' 位', '下車了要用減法：15 先減 5 再減 1！'],
    [11, 4, '-', 0, '小安有 11 張貼紙，送給好朋友 4 張，自己還剩幾張貼紙？', ' 張', '送出去要用減法：11 減 4！'],
    [14, 8, '-', 0, '書架上有 14 本繪本，借走了 8 本，書架上還剩幾本？', ' 本', '14 減 8：先算 10 減 8 得 2，再加 4！'],
    [7, 8, '+', 0, '魚缸裡原本有 7 條金魚，又放進 8 條，現在共有幾條金魚？', ' 條', '7 加 8 試試湊十法！'],
    [18, 9, '-', 0, '籃子裡有 18 顆橘子，分給大家 9 顆，還剩下幾顆橘子？', ' 顆', '18 減 9，想想 9 加多少是 18！']
  ];

  var wordAdvSpec = [
    /* 15 題 0-100 數線大跳（含 ±10 與兩位數加減） */
    [25, 10, '+', 100, null, '', '往右大跳 10 步，十位加 1、個位不變！'],
    [34, 20, '+', 100, null, '', '往右大跳 20 步，十位 3 加 2！'],
    [47, 12, '+', 100, null, '', '先加 10 到 57，再往右跳 2 步！'],
    [56, 15, '+', 100, null, '', '先加 10 到 66，再往右跳 5 步！'],
    [38, 24, '+', 100, null, '', '先加 20 到 58，再加 4！'],
    [63, 18, '+', 100, null, '', '先加 10 到 73，再加 8！'],
    [45, 36, '+', 100, null, '', '先算 45+30=75，再加 6！'],
    [29, 43, '+', 100, null, '', '把 29 想成 30 減 1，30+43=73 再減 1！'],
    [54, 10, '-', 100, null, '', '往左大跳 10 步，十位減 1！'],
    [68, 20, '-', 100, null, '', '往左大跳 20 步，十位 6 減 2！'],
    [45, 13, '-', 100, null, '', '先減 10 得 35，再減 3！'],
    [72, 15, '-', 100, null, '', '先減 10 得 62，再減 5！'],
    [81, 24, '-', 100, null, '', '先減 20 得 61，再減 4！'],
    [90, 35, '-', 100, null, '', '先減 30 得 60，再減 5！'],
    [64, 28, '-', 100, null, '', '先減 20 得 44，再減 8！'],
    /* 20 題兩位數生活應用題（含比較、進退位、兩步驟） */
    [24, 15, '+', 0, '一年甲班有 24 人，一年乙班有 15 人，兩班一共有多少人？', ' 人', '十位 2+1，個位 4+5！'],
    [36, 18, '+', 0, '小華收集了 36 張色紙，哥哥又送他 18 張，共有幾張色紙？', ' 張', '36 先加 10 是 46，再加 8！'],
    [45, 27, '+', 0, '圖書館上午借出 45 本書，下午借出 27 本，今天共借出幾本？', ' 本', '個位 5+7=12 要進位喔！'],
    [52, 19, '-', 0, '一盒蠟筆原本有 52 支，借給同學 19 支，還剩下幾支？', ' 支', '減 19 可以先減 20 再加 1！'],
    [63, 25, '-', 0, '果園採收了 63 顆蘋果，賣掉了 25 顆，還剩幾顆蘋果？', ' 顆', '63 先減 20 得 43，再減 5！'],
    [41, 16, '-', 0, '跳繩比賽小晴跳了 41 下，阿哲跳了 16 下，小晴比阿哲多跳幾下？', ' 下', '算「多幾下」要用大數減小數：41 減 16！'],
    [28, 35, '+', 0, '水族館裡有 28 條熱帶魚和 35 條小丑魚，一共有幾條魚？', ' 條', '28+30=58，再加 5！'],
    [70, 24, '-', 0, '一本故事書共有 70 頁，小恩已經看了 24 頁，還有幾頁沒看？', ' 頁', '70 先減 20 得 50，再減 4！'],
    [37, 29, '+', 0, '運動會藍隊得 37 分，紅隊得 29 分，兩隊一共得幾分？', ' 分', '加 29 可以先加 30 再減 1！'],
    [84, 38, '-', 0, '遊樂園停車場原有 84 輛車，開走了 38 輛，還剩幾輛車？', ' 輛', '84 先減 30 得 54，再減 8！'],
    [19, 26, '+', 0, '桌上原本有 19 顆積木，又倒出 26 顆，現在共有幾顆積木？', ' 顆', '19+1=20，再加 25！'],
    [50, 17, '-', 0, '老師準備了 50 張獎卡，發給表現好的同學 17 張，還剩幾張？', ' 張', '50 先減 10 得 40，再減 7！'],
    [48, 34, '+', 0, '校外教學男生有 48 人，女生有 34 人，參加的學生共有幾人？', ' 人', '48+30=78，再加 4！'],
    [75, 29, '-', 0, '麵包店烤了 75 個菠蘿麵包，賣出 29 個，還剩下幾個？', ' 個', '減 29 可以先減 30 再加 1！'],
    [33, 28, '+', 0, '小威上午走了 33 分鐘，下午走了 28 分鐘，今天共走幾分鐘？', ' 分鐘', '33+20=53，再加 8！'],
    [61, 35, '-', 0, '妹妹摺了 35 顆星星，姐姐摺了 61 顆，姐姐比妹妹多摺幾顆？', ' 顆', '比多比少用減法：61 減 35！'],
    [27, 46, '+', 0, '花店裡有 27 朵玫瑰花和 46 朵向日葵，一共有幾朵花？', ' 朵', '27+40=67，再加 6！'],
    [92, 47, '-', 0, '禮堂裡有 92 張椅子，搬走了 47 張，還剩下幾張椅子？', ' 張', '92 先減 40 得 52，再減 7！'],
    [58, 25, '+', 0, '小農夫採了 58 顆番茄，又採了 25 顆，一共採了幾顆番茄？', ' 顆', '58+2=60，再加 23！'],
    [80, 33, '-', 0, '一條緞帶長 80 公分，剪去 33 公分包禮物，還剩幾公分？', ' 公分', '80 先減 30 得 50，再減 3！']
  ];

  var wordQuestions = [];
  wordStdSpec.forEach(function (r, idx) {
    var s = r[0], step = r[1], op = r[2], max = r[3], pTxt = r[4], unit = r[5], hint = r[6];
    var ans = op === '+' ? s + step : s - step;
    var vis = max > 0 ? { type: 'numberline', min: 0, max: max, start: s, step: step, op: op, hideEnd: true } : null;
    var prompt = pTxt || ('小青蛙站在 ' + s + '，往' + (op === '+' ? '右' : '左') + '跳 ' + step + ' 步，會跳到哪一個數字？');
    var o = makeNumOpts(ans, 3, idx + 11, unit, 0);
    wordQuestions.push({
      id: 'mw-s' + (idx + 1),
      difficulty: 'standard',
      prompt: prompt,
      speakText: prompt,
      visual: vis,
      options: o.options,
      answer: o.answer,
      hint: hint
    });
  });

  wordAdvSpec.forEach(function (r, idx) {
    var s = r[0], step = r[1], op = r[2], max = r[3], pTxt = r[4], unit = r[5], hint = r[6];
    var ans = op === '+' ? s + step : s - step;
    var vis = max > 0 ? { type: 'numberline', min: 0, max: max, start: s, step: step, op: op, hideEnd: true } : null;
    var prompt = pTxt || ('數線大跳挑戰！從 ' + s + ' 往' + (op === '+' ? '右' : '左') + '跳 ' + step + ' 步，最後會停在哪裡？');
    var o = makeNumOpts(ans, 4, idx + 41, unit, 0);
    wordQuestions.push({
      id: 'mw-a' + (idx + 1),
      difficulty: 'advanced',
      prompt: prompt,
      speakText: prompt,
      visual: vis,
      options: o.options,
      answer: o.answer,
      hint: hint
    });
  });

  /* ═══════════════════════════════════════════════════════════════
     3. 時鐘與時間大師（clock：25 standard + 35 advanced = 60 題）
     ═══════════════════════════════════════════════════════════════ */
  var clockStdSpec = [
    [1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [6, 0],
    [7, 0], [8, 0], [9, 0], [10, 0], [11, 0], [12, 0],
    [1, 30], [2, 30], [3, 30], [4, 30], [5, 30], [6, 30],
    [7, 30], [8, 30], [9, 30], [10, 30], [11, 30], [12, 30],
    [8, 0]
  ];

  var clockStdPrompts = [
    '請問時鐘現在是幾點幾分？',
    '看一看時針和分針，現在是幾點幾分？',
    '小眼睛看時鐘，現在是幾點幾分？'
  ];

  /* [h, m, deltaMin(0表示直接讀鐘，>0表示經過deltaMin分鐘後是幾點)] */
  var clockAdvSpec = [
    /* 20 題 5 分鐘刻度讀鐘 */
    [1, 5, 0], [2, 10, 0], [3, 15, 0], [4, 20, 0], [5, 25, 0],
    [6, 35, 0], [7, 40, 0], [8, 45, 0], [9, 50, 0], [10, 55, 0],
    [11, 15, 0], [12, 20, 0], [1, 45, 0], [2, 35, 0], [3, 50, 0],
    [4, 10, 0], [5, 55, 0], [7, 15, 0], [9, 25, 0], [11, 40, 0],
    /* 15 題時間經過計算（visual 顯示起始鐘面） */
    [3, 0, 15], [4, 10, 20], [5, 20, 30], [6, 30, 15], [7, 45, 15],
    [8, 30, 30], [9, 15, 25], [10, 40, 20], [11, 50, 15], [12, 35, 25],
    [1, 45, 30], [2, 25, 35], [4, 50, 20], [6, 15, 45], [8, 40, 35]
  ];

  var clockQuestions = [];
  clockStdSpec.forEach(function (r, idx) {
    var h = r[0], m = r[1];
    var p = idx === 24 ? '上學鐘聲響起！請問鐘面上是幾點幾分？' : clockStdPrompts[idx % clockStdPrompts.length];
    var o = makeTimeOpts(h, m, 3, idx + 5, 30);
    var hint = m === 0
      ? '長針指著 12 表示「整點」，再看看短針指著哪個數字！'
      : '長針指著 6 表示「半（30 分）」，短針剛過哪個數字就是幾點半！';
    clockQuestions.push({
      id: 'mc-s' + (idx + 1),
      difficulty: 'standard',
      prompt: p,
      speakText: p,
      visual: { type: 'clock', h: h, m: m },
      options: o.options,
      answer: o.answer,
      hint: hint
    });
  });

  clockAdvSpec.forEach(function (r, idx) {
    var h = r[0], m = r[1], delta = r[2];
    var target = delta > 0 ? addMin(h, m, delta) : { h: h, m: m };
    var p = delta > 0
      ? '看鐘面上的起始時間，再經過 ' + delta + ' 分鐘後，會是幾點幾分？'
      : '仔細看分針指著哪個刻度，請問現在是幾點幾分？';
    var o = makeTimeOpts(target.h, target.m, 4, idx + 27, 5);
    var hint = delta > 0
      ? '先讀出鐘面現在是 ' + fmtTime(h, m) + '，再把分鐘加上 ' + delta + ' 分（滿 60 分進 1 小時）！'
      : '長針每走一大格是 5 分鐘，五個五個數數看，再看短針剛走過幾點！';
    clockQuestions.push({
      id: 'mc-a' + (idx + 1),
      difficulty: 'advanced',
      prompt: p,
      speakText: p,
      visual: { type: 'clock', h: h, m: m },
      options: o.options,
      answer: o.answer,
      hint: hint
    });
  });

  /* ═══════════════════════════════════════════════════════════════
     4. 錢幣與小小店長（coins：25 standard + 35 advanced = 60 題）
     ═══════════════════════════════════════════════════════════════ */
  var coinStdSpec = [
    [1, 1, 1], [5, 1, 1], [5, 1, 1, 1], [5, 5], [5, 5, 1],
    [10, 1], [10, 1, 1, 1], [10, 5], [10, 5, 1], [10, 5, 1, 1],
    [10, 10], [10, 10, 1], [10, 10, 5], [10, 10, 5, 1], [10, 10, 5, 1, 1],
    [10, 10, 10], [10, 10, 10, 5], [10, 10, 10, 1, 1], [10, 5, 5], [10, 5, 5, 1],
    [50], [50, 1], [50, 5], [50, 10], [50, 10, 5]
  ];

  /* [coinsArr, itemNameOrNull, itemPriceOr0] */
  var coinAdvSpec = [
    /* 15 題大額複合硬幣計數 */
    [[50, 10, 10, 5], null, 0],
    [[50, 10, 5, 1, 1], null, 0],
    [[50, 10, 10, 1, 1, 1], null, 0],
    [[50, 10, 10, 10, 5], null, 0],
    [[50, 10, 10, 10, 5, 1, 1], null, 0],
    [[50, 5, 5, 1, 1], null, 0],
    [[10, 10, 10, 10, 5, 1, 1], null, 0],
    [[50, 10, 10, 5, 1, 1, 1], null, 0],
    [[50, 50], null, 0],
    [[50, 10, 10, 10, 10], null, 0],
    [[50, 10, 5, 5, 1], null, 0],
    [[10, 10, 10, 5, 5, 1, 1, 1], null, 0],
    [[50, 10, 10, 10, 1, 1, 1, 1], null, 0],
    [[50, 5, 5, 5, 1], null, 0],
    [[50, 10, 10, 10, 5, 5], null, 0],
    /* 20 題小小店長付錢找零（visual 擺出客人付的硬幣） */
    [[10, 10], '蘋果', 12],
    [[10, 5], '鉛筆', 8],
    [[50], '牛奶', 25],
    [[10], '橡皮擦', 6],
    [[50], '飯糰', 35],
    [[10, 10], '貼紙', 15],
    [[50], '麵包', 28],
    [[10, 10, 5], '果汁', 18],
    [[10, 10], '氣球', 14],
    [[50], '蠟筆', 42],
    [[50], '餅乾', 23],
    [[50], '小書', 48],
    [[50, 10], '故事書', 45],
    [[50, 10], '便當', 55],
    [[50], '三明治', 32],
    [[50], '豆漿', 19],
    [[10, 10, 10], '奶茶', 24],
    [[50, 10], '積木盒', 46],
    [[50], '小蛋糕', 37],
    [[50, 10, 10], '彩色筆', 58]
  ];

  function sumCoins(arr) {
    var t = 0;
    for (var i = 0; i < arr.length; i++) t += arr[i];
    return t;
  }

  var coinsQuestions = [];
  coinStdSpec.forEach(function (arr, idx) {
    var total = sumCoins(arr);
    var p = idx % 2 === 0 ? '數數看，盤子裡一共有多少元？' : '把盤子裡的硬幣合起來，一共有幾元？';
    var o = makeNumOpts(total, 3, idx + 7, ' 元', 1);
    coinsQuestions.push({
      id: 'mm-s' + (idx + 1),
      difficulty: 'standard',
      prompt: p,
      speakText: p,
      visual: { type: 'coins', coins: arr },
      options: o.options,
      answer: o.answer,
      hint: '先從面額最大的硬幣開始數，再慢慢把小的加進來喔！'
    });
  });

  coinAdvSpec.forEach(function (r, idx) {
    var arr = r[0], item = r[1], price = r[2];
    var paid = sumCoins(arr);
    var isChange = !!item;
    var ans = isChange ? (paid - price) : paid;
    var p = isChange
      ? '小小店長找零！客人付了盤子裡的錢買 ' + price + ' 元的' + item + '，應該找回多少元？'
      : '大額硬幣挑戰！數一數盤子裡一共有多少元？';
    var o = makeNumOpts(ans, 4, idx + 19, ' 元', 1);
    var hint = isChange
      ? '先數出盤子裡付了 ' + paid + ' 元，再用 ' + paid + ' 減去 ' + price + ' 元就是找回的錢！'
      : '把 50 元、10 元、5 元、1 元分堆加起來就不會數漏喔！';
    coinsQuestions.push({
      id: 'mm-a' + (idx + 1),
      difficulty: 'advanced',
      prompt: p,
      speakText: p,
      visual: { type: 'coins', coins: arr },
      options: o.options,
      answer: o.answer,
      hint: hint
    });
  });

  window.TW_EL_MATH_QUIZZES = [
    {
      id: 'bonds',
      title: '合成分解與湊十',
      icon: '🧱',
      desc: '10 以內分合與 20 以內湊十法',
      badge: '數感基礎',
      questions: bondsQuestions
    },
    {
      id: 'word',
      title: '數線與加減應用',
      icon: '🐸',
      desc: '青蛙跳數線與生活加減應用題',
      badge: '運算達人',
      questions: wordQuestions
    },
    {
      id: 'clock',
      title: '時鐘與時間大師',
      icon: '⏰',
      desc: '整點、半點、5 分刻度與時間經過',
      badge: '生活時間',
      questions: clockQuestions
    },
    {
      id: 'coins',
      title: '錢幣與小小店長',
      icon: '🪙',
      desc: '台灣硬幣計數與買東西找零錢',
      badge: '理財入門',
      questions: coinsQuestions
    }
  ];
})();
