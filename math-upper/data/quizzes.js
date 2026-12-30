/* 國小中高年級數學館（3–6 年級）：四大主題 240 題綜合挑戰題庫（程式碼 PolyForm Noncommercial 1.0.0；教材 CC BY-NC-SA 4.0） */
(function () {
  'use strict';

  function gcd(a, b) {
    a = Math.abs(a); b = Math.abs(b);
    while (b) { var t = a % b; a = b; b = t; }
    return a || 1;
  }
  function lcm(a, b) { return (a * b) / gcd(a, b); }

  function fmtFrac(n, d) {
    if (n === 0) return '0';
    var g = gcd(n, d);
    n = n / g; d = d / g;
    return d === 1 ? String(n) : (n + '/' + d);
  }

  function makeNumOpts(correct, count, seed, unit, minVal, customOffsets) {
    var u = unit || '';
    var lo = minVal == null ? 1 : minVal;
    var offsets = customOffsets || [-6, -4, -3, -2, -1, 1, 2, 3, 4, 6, 8, -8, 10, -10, 12];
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

  function makeStrOpts(correct, distractors, count, seed) {
    var pool = [correct];
    for (var i = 0; i < distractors.length && pool.length < count; i++) {
      if (pool.indexOf(distractors[i]) < 0) pool.push(distractors[i]);
    }
    var pos = (seed * 3 + 2) % count;
    var arr = pool.slice(1);
    arr.splice(pos, 0, correct);
    return { options: arr, answer: pos };
  }

  /* ═══════════════════════════════════════════════════════════════
     1. 乘除法與因倍數（mult：25 standard + 35 advanced = 60 題）
     ═══════════════════════════════════════════════════════════════ */
  var multItems = [];

  /* standard 1–15：九九乘法面積矩陣視覺題（hideProduct: true） */
  var multStdGrid = [
    [3, 4], [4, 5], [3, 7], [4, 6], [5, 6],
    [6, 7], [6, 8], [7, 8], [7, 9], [8, 9],
    [4, 8], [5, 9], [6, 9], [8, 8], [9, 9]
  ];
  multStdGrid.forEach(function (r, idx) {
    var a = r[0], b = r[1], prod = a * b;
    var o = makeNumOpts(prod, 3, idx + 1, '', 1, [a, -a, b, -b, 2, -2, 4, -4]);
    var p = '長方形方格共有 ' + a + ' 排、每排 ' + b + ' 格，一共有幾格？';
    multItems.push({
      id: 'um-s' + (idx + 1),
      difficulty: 'standard',
      prompt: p,
      speakText: p,
      visual: { type: 'mult', a: a, b: b, hideProduct: true },
      options: o.options,
      answer: o.answer,
      hint: '用乘法算面積：' + a + ' × ' + b + '，試著數數看！'
    });
  });

  /* standard 16–25：基礎除法與生活倍數題 */
  var multStdDiv = [
    [24, 4, '把 24 顆糖果平分給 4 位小朋友，每人分到幾顆？', ' 顆'],
    [36, 6, '36 朵花每 6 朵綁成一束，可以綁成幾束？', ' 束'],
    [42, 7, '42 顆蘋果平裝進 7 個袋子，每袋有幾顆？', ' 顆'],
    [48, 8, '48 位同學每 8 人排成一列，可以排成幾列？', ' 列'],
    [54, 9, '54 張貼紙平分給 9 人，每人拿到幾張？', ' 張'],
    [35, 5, '一星期讀 5 本繪本，讀完 35 本需要幾星期？', ' 星期'],
    [63, 7, '63 塊餅乾平分給 7 組，每組有幾塊？', ' 塊'],
    [72, 8, '72 枝鉛筆每 8 枝裝一盒，可以裝幾盒？', ' 盒'],
    [56, 7, '56 元買每顆 7 元的茶葉蛋，可以買幾顆？', ' 顆'],
    [81, 9, '81 顆彈珠平分進 9 個罐子，每罐有幾顆？', ' 顆']
  ];
  multStdDiv.forEach(function (r, idx) {
    var ans = r[0] / r[1];
    var o = makeNumOpts(ans, 3, idx + 17, r[3], 1, [-2, -1, 1, 2, 3]);
    multItems.push({
      id: 'um-s' + (idx + 16),
      difficulty: 'standard',
      prompt: r[2],
      speakText: r[2],
      visual: null,
      options: o.options,
      answer: o.answer,
      hint: '平分用除法：' + r[0] + ' ÷ ' + r[1] + '，想想 ' + r[1] + ' 乘以多少等於 ' + r[0] + '！'
    });
  });

  /* advanced 1–10：10–12 分配律面積矩陣 */
  var multAdvGrid = [
    [6, 12], [7, 11], [8, 12], [9, 11], [9, 12],
    [11, 11], [11, 12], [12, 12], [7, 12], [8, 11]
  ];
  multAdvGrid.forEach(function (r, idx) {
    var a = r[0], b = r[1], prod = a * b;
    var o = makeNumOpts(prod, 4, idx + 31, '', 10, [a, -a, b, -b, 10, -10, 2, -2]);
    var p = '分配律面積挑戰！' + a + ' × ' + b + ' 的積是多少？';
    multItems.push({
      id: 'um-a' + (idx + 1),
      difficulty: 'advanced',
      prompt: p,
      speakText: p,
      visual: { type: 'mult', a: a, b: b, hideProduct: true },
      options: o.options,
      answer: o.answer,
      hint: '把 ' + b + ' 拆成 10 和 ' + (b - 10) + '，先算 ' + a + ' × 10 再加 ' + a + ' × ' + (b - 10) + '！'
    });
  });

  /* advanced 11–20：二位數乘除與餘數應用 */
  var multAdvCalc = [
    [15, 6, '*', '每盒有 15 顆草莓，買 6 盒一共有幾顆草莓？', ' 顆', '把 15 拆成 10 和 5，分別乘以 6 再相加！'],
    [24, 5, '*', '每排坐 24 位觀眾，5 排一共可以坐幾位？', ' 位', '20 × 5 = 100，4 × 5 = 20，合起來！'],
    [18, 4, '*', '一本漫畫 18 元，買 4 本一共需要多少元？', ' 元', '10 × 4 = 40，8 × 4 = 32，合起來！'],
    [32, 3, '*', '每輛遊覽車坐 32 人，3 輛車共坐多少人？', ' 人', '30 × 3 = 90，2 × 3 = 6！'],
    [25, 4, '*', '好朋友數字！25 × 4 等於多少？', '', '4 個 25 合起來剛好是整百喔！'],
    [96, 4, '/', '96 顆蘋果平裝成 4 箱，每箱有幾顆？', ' 顆', '先分 80 ÷ 4 = 20，再分 16 ÷ 4 = 4！'],
    [84, 6, '/', '84 張卡片平分給 6 組，每組分到幾張？', ' 張', '60 ÷ 6 = 10，24 ÷ 6 = 4！'],
    [108, 9, '/', '108 顆積木每 9 顆裝一袋，可裝滿幾袋？', ' 袋', '90 ÷ 9 = 10，18 ÷ 9 = 2！'],
    [125, 5, '/', '125 元買每枝 5 元的鉛筆，可以買幾枝？', ' 枝', '100 ÷ 5 = 20，25 ÷ 5 = 5！'],
    [144, 12, '/', '144 顆糖果每 12 顆裝一盒，可以裝幾盒？', ' 盒', '想想 12 乘以多少會等於 144！']
  ];
  multAdvCalc.forEach(function (r, idx) {
    var ans = r[2] === '*' ? (r[0] * r[1]) : (r[0] / r[1]);
    var o = makeNumOpts(ans, 4, idx + 43, r[4], 1, [-4, -2, 2, 4, 6, -6, 10, -10]);
    multItems.push({
      id: 'um-a' + (idx + 11),
      difficulty: 'advanced',
      prompt: r[3],
      speakText: r[3],
      visual: null,
      options: o.options,
      answer: o.answer,
      hint: r[5]
    });
  });

  /* advanced 21–35：因數、倍數、GCD、LCM 與質數 */
  var multAdvNumTheory = [
    ['gcd', 12, 18], ['gcd', 16, 24], ['gcd', 18, 27], ['gcd', 20, 30], ['gcd', 24, 36],
    ['lcm', 4, 6], ['lcm', 6, 8], ['lcm', 6, 9], ['lcm', 8, 12], ['lcm', 9, 12]
  ];
  multAdvNumTheory.forEach(function (r, idx) {
    var isG = r[0] === 'gcd';
    var ans = isG ? gcd(r[1], r[2]) : lcm(r[1], r[2]);
    var p = isG
      ? r[1] + ' 和 ' + r[2] + ' 的「最大公因數」是多少？'
      : r[1] + ' 和 ' + r[2] + ' 的「最小公倍數」是多少？';
    var o = makeNumOpts(ans, 4, idx + 55, '', 1, isG ? [-3, -2, -1, 1, 2, 3, 4] : [-6, -4, 4, 6, 8, 12, -12]);
    multItems.push({
      id: 'um-a' + (idx + 21),
      difficulty: 'advanced',
      prompt: p,
      speakText: p,
      visual: null,
      options: o.options,
      answer: o.answer,
      hint: isG
        ? '找出能同時整除 ' + r[1] + ' 和 ' + r[2] + ' 的最大數字！'
        : '列出 ' + r[2] + ' 的倍數，找第一個也能被 ' + r[1] + ' 整除的數！'
    });
  });

  var primeQs = [
    ['下面哪一個數是「質數」（只有 1 和自己兩個因數）？', '13', ['9', '15', '21'], '質數不能再拆成兩個比 1 大的數相乘，9=3×3、15=3×5、21=3×7！'],
    ['下面哪一個數是「質數」？', '17', ['12', '18', '25'], '12、18 都是偶數，25 是 5 的倍數，只有 17 是質數！'],
    ['下面哪一個數「不是」36 的因數？', '8', ['4', '6', '9'], '用 36 除以每個選項看看，哪一個除不盡？'],
    ['下面哪一個數同時是 2 和 5 的倍數？', '40', ['25', '32', '45'], '同時是 2 和 5 的倍數，個位數字一定是 0！'],
    ['下面哪一個數是 3 的倍數？', '42', ['31', '41', '52'], '把十位和個位數字加起來，能被 3 整除就是 3 的倍數（4+2=6）！']
  ];
  primeQs.forEach(function (r, idx) {
    var o = makeStrOpts(r[1], r[2], 4, idx + 71);
    multItems.push({
      id: 'um-a' + (idx + 31),
      difficulty: 'advanced',
      prompt: r[0],
      speakText: r[0],
      visual: null,
      options: o.options,
      answer: o.answer,
      hint: r[3]
    });
  });

  /* ═══════════════════════════════════════════════════════════════
     2. 分數與小數運算（fraction：25 standard + 35 advanced = 60 題）
     ═══════════════════════════════════════════════════════════════ */
  var fracItems = [];

  /* standard 1–12：分數圓餅圖看圖辨識（hideLabel: true，不洩漏分數） */
  var fracStdVis = [
    [1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [2, 5],
    [3, 5], [4, 5], [5, 6], [3, 8], [5, 8], [7, 10]
  ];
  fracStdVis.forEach(function (r, idx) {
    var n = r[0], d = r[1];
    var correct = n + '/' + d;
    var dists = [
      (d - n === n ? (n + 1 <= d ? (n + 1) + '/' + d : '1/' + (d + 1)) : (d - n) + '/' + d),
      n + '/' + (d + 1),
      (n > 1 ? (n - 1) + '/' + d : (n + 1) + '/' + (d + 2))
    ];
    var o = makeStrOpts(correct, dists, 3, idx + 3);
    var p = '看圖數一數，著色部分佔整個圖形的幾分之幾？';
    fracItems.push({
      id: 'uf-s' + (idx + 1),
      difficulty: 'standard',
      prompt: p,
      speakText: p,
      visual: { type: 'fraction', num: n, den: d, hideLabel: true },
      options: o.options,
      answer: o.answer,
      hint: '先數全部切成幾等份當「分母」，再數有塗色的幾份當「分子」！'
    });
  });

  /* standard 13–20：同分母分數加減 */
  var fracStdAdd = [
    [1, 5, 2, 5, '+'], [2, 7, 3, 7, '+'], [3, 8, 2, 8, '+'], [4, 9, 3, 9, '+'],
    [5, 6, 4, 6, '-'], [7, 8, 4, 8, '-'], [8, 9, 3, 9, '-'], [9, 10, 6, 10, '-']
  ];
  fracStdAdd.forEach(function (r, idx) {
    var n1 = r[0], d = r[1], n2 = r[2], op = r[4];
    var rn = op === '+' ? (n1 + n2) : (n1 - n2);
    var correct = rn + '/' + d;
    var dists = [
      (rn + 1 <= d ? (rn + 1) + '/' + d : (rn - 2) + '/' + d),
      (rn - 1 > 0 ? (rn - 1) + '/' + d : (rn + 2) + '/' + d),
      rn + '/' + (d * 2)
    ];
    var o = makeStrOpts(correct, dists, 3, idx + 15);
    var p = '同分母計算：' + n1 + '/' + d + ' ' + (op === '+' ? '+' : '−') + ' ' + n2 + '/' + d + ' 等於多少？';
    fracItems.push({
      id: 'uf-s' + (idx + 13),
      difficulty: 'standard',
      prompt: p,
      speakText: p,
      visual: null,
      options: o.options,
      answer: o.answer,
      hint: '分母相同時，分母保持 ' + d + ' 不變，只要把分子 ' + n1 + (op === '+' ? ' 加 ' : ' 減 ') + n2 + '！'
    });
  });

  /* standard 21–25：一位小數加減（以整數十分位精準運算避免浮點誤差） */
  var decStd = [
    [12, 5, '+'], [24, 13, '+'], [36, 14, '+'], [48, 15, '-'], [65, 22, '-']
  ];
  decStd.forEach(function (r, idx) {
    var a10 = r[0], b10 = r[1], op = r[2];
    var res10 = op === '+' ? (a10 + b10) : (a10 - b10);
    var f10 = function (v) { return (v / 10).toFixed(1); };
    var correct = f10(res10);
    var dists = [f10(res10 + 1), f10(Math.max(1, res10 - 1)), f10(res10 + 10)];
    var o = makeStrOpts(correct, dists, 3, idx + 23);
    var p = '小數加減：' + f10(a10) + ' ' + (op === '+' ? '+' : '−') + ' ' + f10(b10) + ' 等於多少？';
    fracItems.push({
      id: 'uf-s' + (idx + 21),
      difficulty: 'standard',
      prompt: p,
      speakText: p,
      visual: null,
      options: o.options,
      answer: o.answer,
      hint: '小數點要對齊，十分位和十分位先算，再算整數部分！'
    });
  });

  /* advanced 1–10：擴分與約分等值分數 */
  var fracAdvEquiv = [
    [1, 2, 4], [1, 2, 6], [2, 3, 6], [3, 4, 8], [2, 5, 10],
    [3, 5, 10], [1, 3, 9], [3, 4, 12], [5, 6, 12], [2, 3, 9]
  ];
  fracAdvEquiv.forEach(function (r, idx) {
    var n = r[0], d = r[1], nd = r[2];
    var nn = (n * nd) / d;
    var correct = nn + '/' + nd;
    var dists = [
      (nn + 1) + '/' + nd,
      (nn > 1 ? (nn - 1) : (nn + 3)) + '/' + nd,
      (nn + 2) + '/' + nd,
      n + '/' + nd,
      (nn + 1) + '/' + (nd + 2)
    ];
    var o = makeStrOpts(correct, dists, 4, idx + 31);
    var p = '擴分挑戰！下面哪一個分數和 ' + n + '/' + d + ' 一樣大？';
    fracItems.push({
      id: 'uf-a' + (idx + 1),
      difficulty: 'advanced',
      prompt: p,
      speakText: p,
      visual: { type: 'fraction', num: n, den: d, hideLabel: true },
      options: o.options,
      answer: o.answer,
      hint: '分母從 ' + d + ' 變成 ' + nd + ' 乘以 ' + (nd / d) + '，分子 ' + n + ' 也要乘以 ' + (nd / d) + '！'
    });
  });

  /* advanced 11–20：最簡分數約分 */
  var fracAdvRed = [
    [2, 4], [3, 6], [4, 8], [4, 6], [6, 8],
    [6, 9], [6, 10], [8, 12], [9, 12], [10, 15]
  ];
  fracAdvRed.forEach(function (r, idx) {
    var n = r[0], d = r[1];
    var g = gcd(n, d);
    var sn = n / g, sd = d / g;
    var correct = sn + '/' + sd;
    var dists = [
      (sn + 1) + '/' + (sd + 1),
      sn + '/' + (sd + 1),
      (sn + 1) + '/' + (sd + 2),
      (sn > 1 ? (sn - 1) : (sn + 2)) + '/' + (sd + 3),
      (sn + 2) + '/' + (sd + 1)
    ];
    var o = makeStrOpts(correct, dists, 4, idx + 43);
    var p = '約分挑戰！把 ' + n + '/' + d + ' 約成最簡分數是多少？';
    fracItems.push({
      id: 'uf-a' + (idx + 11),
      difficulty: 'advanced',
      prompt: p,
      speakText: p,
      visual: null,
      options: o.options,
      answer: o.answer,
      hint: '分子 ' + n + ' 和分母 ' + d + ' 同時除以它們的最大公因數 ' + g + '！'
    });
  });

  /* advanced 21–30：異分母加減（化最簡分數） */
  var fracAdvDiff = [
    [1, 2, 1, 4, '+'], [1, 2, 1, 6, '+'], [1, 3, 1, 6, '+'], [1, 4, 1, 8, '+'], [2, 3, 1, 6, '+'],
    [1, 2, 1, 4, '-'], [3, 4, 1, 2, '-'], [5, 6, 1, 3, '-'], [7, 8, 1, 4, '-'], [4, 5, 3, 10, '-']
  ];
  fracAdvDiff.forEach(function (r, idx) {
    var n1 = r[0], d1 = r[1], n2 = r[2], d2 = r[3], op = r[4];
    var cd = lcm(d1, d2);
    var rn = op === '+' ? (n1 * (cd / d1) + n2 * (cd / d2)) : (n1 * (cd / d1) - n2 * (cd / d2));
    var correct = fmtFrac(rn, cd);
    var dists = [
      fmtFrac(rn + 1, cd),
      fmtFrac(rn + 2, cd),
      (rn > 1 ? fmtFrac(rn - 1, cd) : fmtFrac(rn + 3, cd)),
      (n1 + (op === '+' ? n2 : 0)) + '/' + (d1 + d2),
      fmtFrac(rn + 1, cd + 2)
    ];
    var o = makeStrOpts(correct, dists, 4, idx + 57);
    var p = '異分母計算：' + n1 + '/' + d1 + ' ' + (op === '+' ? '+' : '−') + ' ' + n2 + '/' + d2 + ' 等於多少？（請選最簡分數）';
    fracItems.push({
      id: 'uf-a' + (idx + 21),
      difficulty: 'advanced',
      prompt: p,
      speakText: p,
      visual: null,
      options: o.options,
      answer: o.answer,
      hint: '先把分母通分成 ' + cd + '，再把分子相' + (op === '+' ? '加' : '減') + '並約分！'
    });
  });

  /* advanced 31–35：二位小數運算與分數轉小數 */
  var decAdv = [
    ['1/2 換成小數是多少？', '0.5', ['0.2', '0.25', '0.8'], '1 ÷ 2 = 0.5，也就是一半！'],
    ['1/4 換成小數是多少？', '0.25', ['0.4', '0.5', '0.75'], '4 個 0.25 合起來剛好是 1！'],
    ['3/4 換成小數是多少？', '0.75', ['0.34', '0.5', '0.85'], '3 個 0.25 合起來是 0.75！'],
    ['2.45 + 1.35 等於多少？', '3.8', ['3.7', '3.9', '4.8'], '0.45 + 0.35 = 0.80，再加上 2 + 1 = 3！'],
    ['5.00 − 2.35 等於多少？', '2.65', ['2.75', '3.65', '2.35'], '先減 2 得 3.00，再減 0.35 得 2.65！']
  ];
  decAdv.forEach(function (r, idx) {
    var o = makeStrOpts(r[1], r[2], 4, idx + 73);
    fracItems.push({
      id: 'uf-a' + (idx + 31),
      difficulty: 'advanced',
      prompt: r[0],
      speakText: r[0],
      visual: null,
      options: o.options,
      answer: o.answer,
      hint: r[3]
    });
  });

  /* ═══════════════════════════════════════════════════════════════
     3. 角度、面積與立體展開圖（geometry：25 standard + 35 advanced = 60 題）
     ═══════════════════════════════════════════════════════════════ */
  var geoItems = [];

  /* standard 1–12：看角度圖辨識銳角／直角／鈍角／平角與常見角度（hideDeg: true） */
  var geoStdAngles = [
    [30, 'kind'], [45, 'kind'], [60, 'kind'], [90, 'kind'], [120, 'kind'], [150, 'kind'],
    [30, 'deg'], [45, 'deg'], [60, 'deg'], [90, 'deg'], [120, 'deg'], [180, 'deg']
  ];
  geoStdAngles.forEach(function (r, idx) {
    var deg = r[0], mode = r[1];
    var kind = deg < 90 ? '銳角' : deg === 90 ? '直角' : deg < 180 ? '鈍角' : '平角';
    var o, p, hint;
    if (mode === 'kind') {
      var allKinds = ['銳角', '直角', '鈍角', '平角'].filter(function (k) { return k !== kind; });
      o = makeStrOpts(kind, allKinds, 3, idx + 1);
      p = '看這個角的張開大小，請問它是哪一種角？';
      hint = '小於 90° 是銳角，剛好 90° 是直角，大於 90° 小於 180° 是鈍角！';
    } else {
      var degPool = [30, 45, 60, 90, 120, 150, 180].filter(function (d) { return d !== deg; }).map(function (d) { return d + '°'; });
      o = makeStrOpts(deg + '°', degPool, 3, idx + 5);
      p = '估估看，這個角大約是多少度？';
      hint = '先和 90° 直角比比看，是比直角小、一樣大，還是比直角大！';
    }
    geoItems.push({
      id: 'ug-s' + (idx + 1),
      difficulty: 'standard',
      prompt: p,
      speakText: p,
      visual: { type: 'angle', deg: deg, hideDeg: true },
      options: o.options,
      answer: o.answer,
      hint: hint
    });
  });

  /* standard 13–25：長方形與正方形周長／面積 */
  var geoStdArea = [
    ['sqA', 4], ['sqA', 6], ['sqA', 8], ['sqA', 9],
    ['sqP', 5], ['sqP', 7], ['sqP', 9],
    ['rectA', 5, 3], ['rectA', 6, 4], ['rectA', 8, 5], ['rectA', 9, 4],
    ['rectP', 6, 3], ['rectP', 8, 4]
  ];
  geoStdArea.forEach(function (r, idx) {
    var t = r[0], a = r[1], b = r[2] || a;
    var ans, p, unit, hint;
    if (t === 'sqA') {
      ans = a * a; unit = ' 平方公分';
      p = '一個邊長 ' + a + ' 公分的正方形，面積是多少平方公分？';
      hint = '正方形面積 = 邊長 × 邊長 = ' + a + ' × ' + a + '！';
    } else if (t === 'sqP') {
      ans = a * 4; unit = ' 公分';
      p = '一個邊長 ' + a + ' 公分的正方形，周長是多少公分？';
      hint = '正方形有 4 條一樣長的邊，周長 = 邊長 × 4！';
    } else if (t === 'rectA') {
      ans = a * b; unit = ' 平方公分';
      p = '一個長 ' + a + ' 公分、寬 ' + b + ' 公分的長方形，面積是多少平方公分？';
      hint = '長方形面積 = 長 × 寬 = ' + a + ' × ' + b + '！';
    } else {
      ans = (a + b) * 2; unit = ' 公分';
      p = '一個長 ' + a + ' 公分、寬 ' + b + ' 公分的長方形，周長是多少公分？';
      hint = '長方形周長 = (長 + 寬) × 2！';
    }
    var o = makeNumOpts(ans, 3, idx + 19, unit, 1, [-4, -2, 2, 4, 6, -6, 8]);
    geoItems.push({
      id: 'ug-s' + (idx + 13),
      difficulty: 'standard',
      prompt: p,
      speakText: p,
      visual: null,
      options: o.options,
      answer: o.answer,
      hint: hint
    });
  });

  /* advanced 1–10：互餘、互補與三角形內角和 */
  var geoAdvAngles = [
    ['comp', 25], ['comp', 35], ['comp', 52],
    ['supp', 40], ['supp', 65], ['supp', 125],
    ['tri', 50, 60], ['tri', 45, 45], ['tri', 35, 85], ['tri', 40, 100]
  ];
  geoAdvAngles.forEach(function (r, idx) {
    var t = r[0], ans, p, hint, vis = null;
    if (t === 'comp') {
      ans = 90 - r[1];
      p = '兩個角合起來是一個直角（90°），已知其中一角是 ' + r[1] + '°，另一角是幾度？';
      hint = '用直角 90° 減去 ' + r[1] + '°！';
      vis = { type: 'angle', deg: r[1], hideDeg: false };
    } else if (t === 'supp') {
      ans = 180 - r[1];
      p = '兩個角合起來是一個平角（180°），已知其中一角是 ' + r[1] + '°，另一角是幾度？';
      hint = '用平角 180° 減去 ' + r[1] + '°！';
      vis = { type: 'angle', deg: r[1], hideDeg: false };
    } else {
      ans = 180 - r[1] - r[2];
      p = '三角形三個內角和是 180°，已知兩個角分別是 ' + r[1] + '° 和 ' + r[2] + '°，第三個角是幾度？';
      hint = '用 180° 依序減去 ' + r[1] + '° 和 ' + r[2] + '°！';
    }
    var o = makeNumOpts(ans, 4, idx + 31, '°', 5, [-15, -10, -5, 5, 10, 15, 20]);
    geoItems.push({
      id: 'ug-a' + (idx + 1),
      difficulty: 'advanced',
      prompt: p,
      speakText: p,
      visual: vis,
      options: o.options,
      answer: o.answer,
      hint: hint
    });
  });

  /* advanced 11–25：平行四邊形、三角形、梯形面積與正／長方體體積 */
  var geoAdvShapes = [
    ['para', 8, 5], ['para', 12, 6], ['para', 9, 7],
    ['triA', 10, 6], ['triA', 8, 5], ['triA', 12, 7], ['triA', 14, 6],
    ['trap', 4, 8, 5], ['trap', 6, 10, 4], ['trap', 5, 9, 6],
    ['cubeV', 3], ['cubeV', 4], ['cubeV', 5],
    ['boxV', 5, 4, 3], ['boxV', 6, 3, 4]
  ];
  geoAdvShapes.forEach(function (r, idx) {
    var t = r[0], ans, p, unit, hint;
    if (t === 'para') {
      ans = r[1] * r[2]; unit = ' 平方公分';
      p = '平行四邊形的底是 ' + r[1] + ' 公分、高是 ' + r[2] + ' 公分，面積是多少？';
      hint = '平行四邊形面積 = 底 × 高！';
    } else if (t === 'triA') {
      ans = (r[1] * r[2]) / 2; unit = ' 平方公分';
      p = '三角形的底是 ' + r[1] + ' 公分、高是 ' + r[2] + ' 公分，面積是多少？';
      hint = '三角形面積 = 底 × 高 ÷ 2！';
    } else if (t === 'trap') {
      ans = ((r[1] + r[2]) * r[3]) / 2; unit = ' 平方公分';
      p = '梯形上底 ' + r[1] + ' 公分、下底 ' + r[2] + ' 公分、高 ' + r[3] + ' 公分，面積是多少？';
      hint = '梯形面積 = (上底 + 下底) × 高 ÷ 2！';
    } else if (t === 'cubeV') {
      ans = r[1] * r[1] * r[1]; unit = ' 立方公分';
      p = '邊長 ' + r[1] + ' 公分的正方體，體積是多少立方公分？';
      hint = '正方體體積 = 邊長 × 邊長 × 邊長！';
    } else {
      ans = r[1] * r[2] * r[3]; unit = ' 立方公分';
      p = '長 ' + r[1] + ' 公分、寬 ' + r[2] + ' 公分、高 ' + r[3] + ' 公分的長方體，體積是多少？';
      hint = '長方體體積 = 長 × 寬 × 高！';
    }
    var o = makeNumOpts(ans, 4, idx + 45, unit, 1, [-12, -8, -4, 4, 8, 12, 16]);
    geoItems.push({
      id: 'ug-a' + (idx + 11),
      difficulty: 'advanced',
      prompt: p,
      speakText: p,
      visual: null,
      options: o.options,
      answer: o.answer,
      hint: hint
    });
  });

  /* advanced 26–35：正方體展開圖與立體圖形性質 */
  var geoAdvSolid = [
    ['一個正方體一共有幾種不同的合法展開圖？', '11 種', ['6 種', '8 種', '12 種'], '正方體共有 11 種展開圖（1-4-1 有 6 種、2-3-1 有 3 種、2-2-2 與 3-3 各 1 種）！'],
    ['正方體一共有幾個面、幾條邊、幾個頂點？', '6 面、12 邊、8 頂點', ['6 面、8 邊、12 頂點', '4 面、12 邊、8 頂點', '8 面、12 邊、6 頂點'], '想像一顆骰子：6 個面、12 條邊、8 個尖尖頂點！'],
    ['如果展開圖中出現 2×2 的「田」字方塊，能不能摺成正方體？', '不能，會有面重疊', ['可以，而且最穩固', '看擺放方向決定', '只要有 6 格就可以'], '展開圖若含田字方塊，摺起時必有兩面撞在一起重疊！'],
    ['一個邊長 4 公分的正方體，表面積（6 個面總面積）是多少？', '96 平方公分', ['64 平方公分', '48 平方公分', '24 平方公分'], '單面面積 4 × 4 = 16，乘以 6 個面 = 96 平方公分！'],
    ['一個邊長 5 公分的正方體，表面積是多少？', '150 平方公分', ['125 平方公分', '100 平方公分', '75 平方公分'], '單面面積 5 × 5 = 25，乘以 6 個面 = 150 平方公分！'],
    ['圓的半徑是 6 公分，它的直徑是多少公分？', '12 公分', ['3 公分', '6 公分', '18 公分'], '直徑是半徑的 2 倍：6 × 2 = 12 公分！'],
    ['正三角形的三個內角都一樣大，每個角是幾度？', '60°', ['45°', '90°', '120°'], '180° 平分給 3 個相等的角：180° ÷ 3 = 60°！'],
    ['等腰直角三角形除了 90° 直角外，另外兩個相等的銳角各是幾度？', '45°', ['30°', '60°', '50°'], '(180° − 90°) ÷ 2 = 45°！'],
    ['四邊形的四個內角加起來一共是幾度？', '360°', ['180°', '270°', '540°'], '四邊形可以切成兩個三角形，180° × 2 = 360°！'],
    ['長方體中，互相平行的面最多有幾組（每組 2 面）？', '3 組', ['2 組', '4 組', '6 組'], '上下、左右、前後一共 3 組互相平行的對面！']
  ];
  geoAdvSolid.forEach(function (r, idx) {
    var o = makeStrOpts(r[1], r[2], 4, idx + 61);
    geoItems.push({
      id: 'ug-a' + (idx + 26),
      difficulty: 'advanced',
      prompt: r[0],
      speakText: r[0],
      visual: null,
      options: o.options,
      answer: o.answer,
      hint: r[3]
    });
  });

  /* ═══════════════════════════════════════════════════════════════
     4. 速率、比與未知數先修（ratio：25 standard + 35 advanced = 60 題）
     ═══════════════════════════════════════════════════════════════ */
  var ratioItems = [];

  /* standard 1–12：天平方程式（一步驟 x + a = b / x - a = b / ax = b） */
  var eqStdSpec = [
    ['+', 5, 12], ['+', 8, 19], ['+', 9, 25], ['+', 14, 30],
    ['-', 4, 9], ['-', 7, 15], ['-', 11, 20], ['-', 8, 24],
    ['*', 3, 18], ['*', 4, 28], ['*', 5, 45], ['*', 6, 42]
  ];
  eqStdSpec.forEach(function (r, idx) {
    var op = r[0], k = r[1], rhs = r[2];
    var ans = op === '+' ? (rhs - k) : op === '-' ? (rhs + k) : (rhs / k);
    var leftTxt = op === '+' ? ('x + ' + k) : op === '-' ? ('x − ' + k) : (k + 'x');
    var p = '天平保持平衡！已知 ' + leftTxt + ' = ' + rhs + '，請問未知數 x 是多少？';
    var hint = op === '+'
      ? '天平兩邊同時減去 ' + k + '：' + rhs + ' − ' + k + '！'
      : op === '-'
        ? '天平兩邊同時加上 ' + k + '：' + rhs + ' + ' + k + '！'
        : '天平兩邊同時除以 ' + k + '：' + rhs + ' ÷ ' + k + '！';
    var o = makeNumOpts(ans, 3, idx + 7, '', 1, [-3, -2, -1, 1, 2, 3, 4]);
    ratioItems.push({
      id: 'ur-s' + (idx + 1),
      difficulty: 'standard',
      prompt: p,
      speakText: p,
      visual: { type: 'balance', leftText: leftTxt, rightText: String(rhs) },
      options: o.options,
      answer: o.answer,
      hint: hint
    });
  });

  /* standard 13–20：基礎速率（距離 = 速率 × 時間） */
  var speedStd = [
    [60, 2, '小汽車每小時開 60 公里，開了 2 小時一共走多遠？', ' 公里'],
    [50, 3, '公車每小時開 50 公里，開了 3 小時一共走多遠？', ' 公里'],
    [80, 4, '小敏每分鐘走 80 公尺，走了 4 分鐘一共走多遠？', ' 公尺'],
    [70, 5, '阿哲每分鐘走 70 公尺，走了 5 分鐘一共走多遠？', ' 公尺'],
    [120, 3, '腳踏車每分鐘騎 120 公尺，騎了 3 分鐘共騎多遠？', ' 公尺'],
    [90, 2, '火車每小時開 90 公里，開了 2 小時共開了幾公里？', ' 公里'],
    [15, 4, '蝸牛每小時爬 15 公尺，爬了 4 小時共爬多遠？', ' 公尺'],
    [200, 3, '小晴每分鐘跑 200 公尺，跑了 3 分鐘共跑幾公尺？', ' 公尺']
  ];
  speedStd.forEach(function (r, idx) {
    var ans = r[0] * r[1];
    var o = makeNumOpts(ans, 3, idx + 21, r[3], 10, [-20, -10, 10, 20, 30, -30]);
    ratioItems.push({
      id: 'ur-s' + (idx + 13),
      difficulty: 'standard',
      prompt: r[2],
      speakText: r[2],
      visual: null,
      options: o.options,
      answer: o.answer,
      hint: '距離 = 速率 × 時間 = ' + r[0] + ' × ' + r[1] + '！'
    });
  });

  /* standard 21–25：簡單比與百分率概念 */
  var ratioStdMisc = [
    ['一盒果汁原價 100 元，打 8 折（80%）賣多少元？', '80 元', ['20 元', '90 元'], '100 元的 80% 就是 80 元喔！'],
    ['全班 20 人，有 10 人戴眼鏡，戴眼鏡的人佔全班的百分之多少？', '50%', ['20%', '25%'], '10 人剛好是 20 人的一半，也就是 50%！'],
    ['3 個橘子和 6 個蘋果，橘子對蘋果的最簡整數比是多少？', '1 : 2', ['2 : 1', '1 : 3'], '3 和 6 同時除以 3，就變成 1 : 2！'],
    ['調檸檬汁用 1 杯檸檬原汁配 4 杯開水，若用 2 杯原汁要配幾杯開水？', '8 杯', ['5 杯', '6 杯'], '原汁變 2 倍，開水也要變 2 倍：4 × 2 = 8 杯！'],
    ['5 顆糖果賣 20 元，平均 1 顆糖果多少元？', '4 元', ['3 元', '5 元'], '總價除以數量：20 ÷ 5 = 4 元！']
  ];
  ratioStdMisc.forEach(function (r, idx) {
    var o = makeStrOpts(r[1], r[2], 3, idx + 31);
    ratioItems.push({
      id: 'ur-s' + (idx + 21),
      difficulty: 'standard',
      prompt: r[0],
      speakText: r[0],
      visual: null,
      options: o.options,
      answer: o.answer,
      hint: r[3]
    });
  });

  /* advanced 1–12：兩步驟天平方程式（ax + b = c / ax - b = c） */
  var eqAdvSpec = [
    [2, 3, 13], [2, 5, 19], [3, 4, 19], [3, 7, 25],
    [4, 5, 29], [5, 3, 38], [2, -4, 14], [3, -6, 15],
    [4, -8, 20], [5, -5, 35], [6, 4, 40], [7, -3, 39]
  ];
  eqAdvSpec.forEach(function (r, idx) {
    var a = r[0], b = r[1], rhs = r[2];
    var ans = (rhs - b) / a;
    var leftTxt = a + 'x ' + (b >= 0 ? '+ ' + b : '− ' + (-b));
    var p = '小六先修天平！已知 ' + leftTxt + ' = ' + rhs + '，請問 x 等於多少？';
    var hint = b >= 0
      ? '先兩邊同減 ' + b + ' 得 ' + a + 'x = ' + (rhs - b) + '，再同除以 ' + a + '！'
      : '先兩邊同加 ' + (-b) + ' 得 ' + a + 'x = ' + (rhs - b) + '，再同除以 ' + a + '！';
    var o = makeNumOpts(ans, 4, idx + 39, '', 1, [-3, -2, -1, 1, 2, 3, 4]);
    ratioItems.push({
      id: 'ur-a' + (idx + 1),
      difficulty: 'advanced',
      prompt: p,
      speakText: p,
      visual: { type: 'balance', leftText: leftTxt, rightText: String(rhs) },
      options: o.options,
      answer: o.answer,
      hint: hint
    });
  });

  /* advanced 13–22：速率、時間與距離反推 */
  var speedAdv = [
    [180, 3, 'rate', '火車 3 小時行駛了 180 公里，平均時速是多少公里？', ' 公里/時'],
    [240, 4, 'rate', '汽車 4 小時開了 240 公里，平均時速是多少公里？', ' 公里/時'],
    [450, 5, 'rate', '小宇 5 分鐘走了 450 公尺，平均每分鐘走幾公尺？', ' 公尺/分'],
    [300, 60, 'time', '距離外婆家 300 公里，車子時速 60 公里，需要開幾小時？', ' 小時'],
    [420, 70, 'time', '高速公路長 420 公里，車子時速 70 公里，需要開幾小時？', ' 小時'],
    [600, 75, 'time', '操場總長 600 公尺，每分鐘跑 75 公尺，跑完需要幾分鐘？', ' 分鐘'],
    [12, 60, 'dist', '獵豹每秒跑 12 公尺，1 分鐘（60 秒）可以跑幾公尺？', ' 公尺'],
    [360, 6, 'rate', '飛機 6 分鐘飛了 360 公里，平均每分鐘飛幾公里？', ' 公里/分'],
    [80, 4, 'rate', '單車隊 4 小時騎了 80 公里，平均時速是多少公里？', ' 公里/時'],
    [1000, 200, 'time', '跑 1000 公尺，每分鐘跑 200 公尺，需要幾分鐘？', ' 分鐘']
  ];
  speedAdv.forEach(function (r, idx) {
    var ans = r[2] === 'dist' ? (r[0] * r[1]) : (r[0] / r[1]);
    var o = makeNumOpts(ans, 4, idx + 53, r[4], 1, [-10, -5, -2, 2, 5, 10, 15]);
    ratioItems.push({
      id: 'ur-a' + (idx + 13),
      difficulty: 'advanced',
      prompt: r[3],
      speakText: r[3],
      visual: null,
      options: o.options,
      answer: o.answer,
      hint: r[2] === 'dist' ? '距離 = 速率 × 時間！' : r[2] === 'rate' ? '速率 = 距離 ÷ 時間！' : '時間 = 距離 ÷ 速率！'
    });
  });

  /* advanced 23–35：比例、折扣百分率、平均數與經典應用 */
  var ratioAdvMisc = [
    ['把比 12 : 18 化成最簡整數比是多少？', '2 : 3', ['3 : 2', '4 : 6', '1 : 2'], '12 和 18 的最大公因數是 6，同除以 6 得 2 : 3！'],
    ['把比 15 : 25 化成最簡整數比是多少？', '3 : 5', ['5 : 3', '2 : 5', '3 : 4'], '15 和 25 同除以 5 得 3 : 5！'],
    ['若 2 : 5 = 6 : □，請問 □ 應該填多少？', '15', ['10', '12', '18'], '前項 2 → 6 乘以 3，後項 5 也要乘以 3！'],
    ['若 3 : 4 = □ : 20，請問 □ 應該填多少？', '15', ['12', '16', '18'], '後項 4 → 20 乘以 5，前項 3 也要乘以 5！'],
    ['一件外套原價 500 元，打 8 折賣多少元？', '400 元', ['420 元', '350 元', '450 元'], '500 × 0.8 = 400 元！'],
    ['一個書包原價 400 元，打 75 折（75%）賣多少元？', '300 元', ['325 元', '280 元', '350 元'], '75% 就是 3/4，400 × 3 ÷ 4 = 300 元！'],
    ['測驗三次分數分別是 80、90、100，平均是幾分？', '90 分', ['85 分', '95 分', '88 分'], '總分 (80 + 90 + 100) ÷ 3 = 270 ÷ 3 = 90！'],
    ['四位同學身高分別是 130、134、138、142 公分，平均身高是多少？', '136 公分', ['134 公分', '138 公分', '135 公分'], '總和 544 ÷ 4 = 136 公分！'],
    ['一條長 40 公尺的路，從頭到尾每隔 10 公尺種 1 棵樹（兩端都種），共種幾棵？', '5 棵', ['4 棵', '3 棵', '6 棵'], '間隔數 = 40 ÷ 10 = 4，兩端都種要「間隔數 + 1 = 5 棵」！'],
    ['一條長 50 公尺的走廊，從頭到尾每隔 10 公尺掛 1 盞燈（兩端都掛），共幾盞？', '6 盞', ['5 盞', '4 盞', '7 盞'], '間隔數 = 50 ÷ 10 = 5，兩端都掛要 5 + 1 = 6 盞！'],
    ['地圖比例尺 1 : 1000，圖上 3 公分代表實際幾公尺？', '30 公尺', ['3 公尺', '300 公尺', '3000 公尺'], '3 × 1000 = 3000 公分 = 30 公尺！'],
    ['哥哥和弟弟共有 30 元，哥哥比弟弟多 6 元，請問哥哥有多少元？', '18 元', ['12 元', '15 元', '24 元'], '和差問題：(30 + 6) ÷ 2 = 18 元，弟弟 12 元！'],
    ['雞和兔共有 5 隻、一共 14 隻腳，請問有幾隻兔子？', '2 隻', ['1 隻', '3 隻', '4 隻'], '假設全是雞有 10 隻腳，多出 4 隻腳 ÷ 2 = 2 隻兔子！']
  ];
  ratioAdvMisc.forEach(function (r, idx) {
    var o = makeStrOpts(r[1], r[2], 4, idx + 67);
    ratioItems.push({
      id: 'ur-a' + (idx + 23),
      difficulty: 'advanced',
      prompt: r[0],
      speakText: r[0],
      visual: null,
      options: o.options,
      answer: o.answer,
      hint: r[3]
    });
  });

  window.TW_EL_MATH_UPPER_QUIZZES = {
    themes: [
      {
        id: 'mult',
        title: '乘除法與因倍數',
        icon: '✖️',
        desc: '九九乘法面積、分配律、GCD 與 LCM',
        color: '#ff922b',
        items: multItems
      },
      {
        id: 'fraction',
        title: '分數與小數運算',
        icon: '🍕',
        desc: '分數切割、等值擴約分、異分母與小數',
        color: '#fa5252',
        items: fracItems
      },
      {
        id: 'geometry',
        title: '角度、面積與展開圖',
        icon: '📐',
        desc: '量角、互餘互補、多邊形面積與正方體',
        color: '#40c057',
        items: geoItems
      },
      {
        id: 'ratio',
        title: '速率、比與未知數先修',
        icon: '⚖️',
        desc: '天平方程式、速率換算、比例與百分率',
        color: '#339af0',
        items: ratioItems
      }
    ]
  };
})();
