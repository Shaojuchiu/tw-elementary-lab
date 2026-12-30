/* 國小低年級數學館：互動實驗室資料（程式碼 PolyForm Noncommercial 1.0.0；教材與插圖 CC BY-NC-SA 4.0） */
(function () {
  'use strict';

  /* 純幾何同心圓＋左上高光（刻意不用 <defs> ID，避免同頁渲染多顆同面額硬幣時產生重複 ID） */
  function coinSvg(val, c0, c1, rim, txtCol) {
    return '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + val + '元硬幣">' +
      '<circle cx="32" cy="32" r="29" fill="' + c1 + '" stroke="' + rim + '" stroke-width="3"/>' +
      '<circle cx="32" cy="32" r="24" fill="' + c0 + '" opacity="0.55"/>' +
      '<ellipse cx="23" cy="20" rx="11" ry="6" fill="#ffffff" opacity="0.45" transform="rotate(-28 23 20)"/>' +
      '<circle cx="32" cy="32" r="23" fill="none" stroke="' + rim + '" stroke-width="1.5" stroke-dasharray="3 2"/>' +
      '<text x="32" y="39" text-anchor="middle" font-size="20" font-weight="800" fill="' + txtCol + '">' + val + '</text></svg>';
  }

  function itemSvg(id, c0, c1, label, body) {
    return '<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + label + '">' +
      '<defs><linearGradient id="math-shop-' + id + '-bg" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="' + c0 + '"/><stop offset="1" stop-color="' + c1 + '"/></linearGradient></defs>' +
      '<rect width="80" height="80" rx="18" fill="url(#math-shop-' + id + '-bg)"/>' + body + '</svg>';
  }

  var coins = [
    { value: 1, label: '1 元', color: '#d98a54', diameterPx: 56, svg: coinSvg(1, '#f3c19d', '#c9783f', '#8d4f24', '#4e270c') },
    { value: 5, label: '5 元', color: '#c4ccd4', diameterPx: 60, svg: coinSvg(5, '#f1f3f5', '#adb5bd', '#6c757d', '#2b3035') },
    { value: 10, label: '10 元', color: '#d0d7de', diameterPx: 66, svg: coinSvg(10, '#f8f9fa', '#b8c2cc', '#495057', '#212529') },
    { value: 50, label: '50 元', color: '#f2c14e', diameterPx: 72, svg: coinSvg(50, '#fff3bf', '#e6a817', '#9c6b00', '#5c3d00') }
  ];

  var shopItems = [
    {
      id: 'apple', name: '蘋果', price: 12,
      svg: itemSvg('apple', '#fff5f5', '#ffe3e3', '蘋果',
        '<circle cx="40" cy="46" r="20" fill="#fa5252"/>' +
        '<path d="M40 26 V16" stroke="#8d5a3b" stroke-width="4" stroke-linecap="round"/>' +
        '<ellipse cx="50" cy="20" rx="8" ry="4" fill="#40c057" transform="rotate(-20 50 20)"/>' +
        '<ellipse cx="32" cy="40" rx="4" ry="7" fill="#ffa8a8" transform="rotate(-20 32 40)"/>')
    },
    {
      id: 'pencil', name: '鉛筆', price: 8,
      svg: itemSvg('pencil', '#fff9db', '#fff3bf', '鉛筆',
        '<g transform="rotate(-35 40 40)"><rect x="34" y="16" width="12" height="40" rx="2" fill="#fcc419"/>' +
        '<rect x="34" y="12" width="12" height="8" rx="2" fill="#ff8787"/>' +
        '<polygon points="34,56 46,56 40,68" fill="#ffd8a8"/><polygon points="38,63 42,63 40,68" fill="#343a40"/></g>')
    },
    {
      id: 'milk', name: '牛奶', price: 25,
      svg: itemSvg('milk', '#e7f5ff', '#d0ebff', '牛奶',
        '<rect x="24" y="30" width="32" height="36" rx="4" fill="#fff" stroke="#4dabf7" stroke-width="3"/>' +
        '<polygon points="24,30 32,16 48,16 56,30" fill="#74c0fc"/>' +
        '<rect x="30" y="42" width="20" height="12" rx="3" fill="#a5d8ff"/>')
    },
    {
      id: 'eraser', name: '橡皮擦', price: 6,
      svg: itemSvg('eraser', '#f3f0ff', '#e5dbff', '橡皮擦',
        '<rect x="18" y="30" width="44" height="24" rx="6" fill="#fff" stroke="#7950f2" stroke-width="3"/>' +
        '<rect x="18" y="30" width="22" height="24" rx="5" fill="#74c0fc"/>')
    },
    {
      id: 'onigiri', name: '飯糰', price: 35,
      svg: itemSvg('onigiri', '#ebfbee', '#d3f9d8', '飯糰',
        '<path d="M40 16 L64 60 Q64 66 56 66 H24 Q16 66 16 60 Z" fill="#fff" stroke="#ced4da" stroke-width="2.5"/>' +
        '<rect x="30" y="48" width="20" height="18" rx="3" fill="#2b2b2b"/>')
    },
    {
      id: 'sticker', name: '貼紙', price: 15,
      svg: itemSvg('sticker', '#fff0f6', '#ffdeeb', '貼紙',
        '<polygon points="40,14 47,30 65,32 51,44 55,62 40,53 25,62 29,44 15,32 33,30" fill="#ffd43b" stroke="#f08c00" stroke-width="3" stroke-linejoin="round"/>')
    },
    {
      id: 'bread', name: '麵包', price: 28,
      svg: itemSvg('bread', '#fff4e6', '#ffe8cc', '麵包',
        '<ellipse cx="40" cy="44" rx="24" ry="16" fill="#e89b48"/>' +
        '<path d="M28 36 L34 48 M40 34 L46 48 M52 36 L56 46" stroke="#c87524" stroke-width="3.5" stroke-linecap="round"/>')
    },
    {
      id: 'juice', name: '果汁', price: 18,
      svg: itemSvg('juice', '#fff4e6', '#ffd8a8', '果汁',
        '<polygon points="26,28 54,28 50,66 30,66" fill="#ff922b"/>' +
        '<path d="M44 28 L52 12" stroke="#fa5252" stroke-width="4" stroke-linecap="round"/>' +
        '<circle cx="40" cy="46" r="8" fill="#ffd43b"/>')
    },
    {
      id: 'balloon', name: '氣球', price: 14,
      svg: itemSvg('balloon', '#e3fafc', '#c5f6fa', '氣球',
        '<ellipse cx="40" cy="34" rx="18" ry="22" fill="#ff6b6b"/>' +
        '<polygon points="36,56 44,56 40,61" fill="#fa5252"/>' +
        '<path d="M40 61 Q36 68 42 74" fill="none" stroke="#868e96" stroke-width="2.5" stroke-linecap="round"/>' +
        '<ellipse cx="33" cy="26" rx="4" ry="7" fill="#ffa8a8" transform="rotate(-15 33 26)"/>')
    },
    {
      id: 'crayon', name: '蠟筆', price: 42,
      svg: itemSvg('crayon', '#edf2ff', '#dbe4ff', '蠟筆',
        '<rect x="18" y="26" width="12" height="38" rx="3" fill="#fa5252"/>' +
        '<rect x="34" y="20" width="12" height="44" rx="3" fill="#40c057"/>' +
        '<rect x="50" y="28" width="12" height="36" rx="3" fill="#339af0"/>' +
        '<rect x="16" y="42" width="48" height="10" rx="2" fill="#fff" opacity="0.7"/>')
    },
    {
      id: 'cookie', name: '餅乾', price: 23,
      svg: itemSvg('cookie', '#fff9db', '#ffe8cc', '餅乾',
        '<circle cx="40" cy="40" r="22" fill="#d99b52" stroke="#b0722c" stroke-width="3"/>' +
        '<circle cx="32" cy="32" r="3.5" fill="#5c3a18"/><circle cx="48" cy="34" r="3.5" fill="#5c3a18"/>' +
        '<circle cx="36" cy="48" r="3.5" fill="#5c3a18"/><circle cx="49" cy="47" r="3" fill="#5c3a18"/>')
    },
    {
      id: 'book', name: '小書', price: 48,
      svg: itemSvg('book', '#e7f5ff', '#d0bfff', '小書',
        '<rect x="20" y="16" width="40" height="48" rx="6" fill="#5c7cfa"/>' +
        '<rect x="26" y="22" width="28" height="36" rx="3" fill="#fff"/>' +
        '<path d="M31 32 H49 M31 40 H49 M31 48 H44" stroke="#748ffc" stroke-width="3.5" stroke-linecap="round"/>')
    }
  ];

  var bondChallenges = {
    standard: [
      { id: 'bc-s1', total: 5, left: 2, right: 3, hide: 'right', tip: '2 再往上數 3 個就是 5 喔！' },
      { id: 'bc-s2', total: 6, left: 4, right: 2, hide: 'right', tip: '6 可以分成 4 和多少呢？' },
      { id: 'bc-s3', total: 7, left: 3, right: 4, hide: 'total', tip: '把 3 顆和 4 顆合起來數數看！' },
      { id: 'bc-s4', total: 8, left: 5, right: 3, hide: 'right', tip: '5 顆積木再加幾顆變成 8 顆？' },
      { id: 'bc-s5', total: 9, left: 6, right: 3, hide: 'left', tip: '3 顆積木再補幾顆變成 9 顆？' },
      { id: 'bc-s6', total: 10, left: 7, right: 3, hide: 'right', tip: '湊成 10！7 的好朋友是誰？' },
      { id: 'bc-s7', total: 10, left: 4, right: 6, hide: 'right', tip: '湊成 10！4 的好朋友是誰？' },
      { id: 'bc-s8', total: 10, left: 8, right: 2, hide: 'left', tip: '2 和多少合起來是 10？' },
      { id: 'bc-s9', total: 10, left: 5, right: 5, hide: 'total', tip: '兩隻手各 5 根手指，合起來是幾根？' },
      { id: 'bc-s10', total: 8, left: 2, right: 6, hide: 'left', tip: '8 分成 6 和多少？' },
      { id: 'bc-s11', total: 9, left: 4, right: 5, hide: 'total', tip: '4 和 5 合起來是多少？' },
      { id: 'bc-s12', total: 10, left: 1, right: 9, hide: 'right', tip: '1 和多少合起來剛好滿十格？' }
    ],
    advanced: [
      { id: 'bc-a1', total: 12, left: 9, right: 3, hide: 'total', tip: '湊十法：9 需要 1 變成 10，剩下 2，合起來是 12！' },
      { id: 'bc-a2', total: 13, left: 8, right: 5, hide: 'total', tip: '湊十法：8 需要 2 變成 10，5 分出 2 剩 3，共 13！' },
      { id: 'bc-a3', total: 14, left: 9, right: 5, hide: 'right', tip: '9 加 1 是 10，再加 4 是 14，所以總共加 5！' },
      { id: 'bc-a4', total: 15, left: 7, right: 8, hide: 'total', tip: '湊十法：7 拿 3 湊成 10，剩 5，合起來是 15！' },
      { id: 'bc-a5', total: 16, left: 9, right: 7, hide: 'right', tip: '9 先湊 1 變 10，還要再 6 才到 16，1+6=7！' },
      { id: 'bc-a6', total: 11, left: 6, right: 5, hide: 'left', tip: '5 再加 5 是 10，再加 1 是 11，所以是 6！' },
      { id: 'bc-a7', total: 17, left: 8, right: 9, hide: 'total', tip: '湊十法：9 拿 1 變 10，8 剩 7，合起來 17！' },
      { id: 'bc-a8', total: 13, left: 6, right: 7, hide: 'right', tip: '6 加上 4 是 10，再加 3 是 13，4+3=7！' },
      { id: 'bc-a9', total: 14, left: 6, right: 8, hide: 'left', tip: '8 加上 2 是 10，再加 4 是 14，2+4=6！' },
      { id: 'bc-a10', total: 18, left: 9, right: 9, hide: 'total', tip: '兩個 9：借 1 湊成 10 和 8，合起來 18！' },
      { id: 'bc-a11', total: 15, left: 9, right: 6, hide: 'left', tip: '6 加 4 是 10，再加 5 是 15，4+5=9！' },
      { id: 'bc-a12', total: 20, left: 12, right: 8, hide: 'right', tip: '12 的個位 2 和 8 湊成 10，10+10=20！' }
    ]
  };

  var clockChallenges = {
    standard: [
      { id: 'cc-s1', h: 3, m: 0, text: '請把時鐘撥到 3 點整' },
      { id: 'cc-s2', h: 7, m: 0, text: '早上起床囉！請撥到 7 點整' },
      { id: 'cc-s3', h: 9, m: 0, text: '請把時鐘撥到 9 點整' },
      { id: 'cc-s4', h: 12, m: 0, text: '中午吃飯囉！請撥到 12 點整' },
      { id: 'cc-s5', h: 4, m: 0, text: '放學時間！請撥到 4 點整' },
      { id: 'cc-s6', h: 8, m: 0, text: '開始上課！請撥到 8 點整' },
      { id: 'cc-s7', h: 1, m: 30, text: '午休結束！請撥到 1 點半（1 點 30 分）' },
      { id: 'cc-s8', h: 6, m: 30, text: '吃晚餐囉！請撥到 6 點半（6 點 30 分）' },
      { id: 'cc-s9', h: 10, m: 30, text: '下課休息！請撥到 10 點半（10 點 30 分）' },
      { id: 'cc-s10', h: 2, m: 30, text: '點心時間！請撥到 2 點半（2 點 30 分）' },
      { id: 'cc-s11', h: 5, m: 30, text: '回家散步！請撥到 5 點半（5 點 30 分）' },
      { id: 'cc-s12', h: 11, m: 30, text: '準備午餐！請撥到 11 點半（11 點 30 分）' }
    ],
    advanced: [
      { id: 'cc-a1', h: 3, m: 15, text: '請把時鐘撥到 3 點 15 分' },
      { id: 'cc-a2', h: 7, m: 25, text: '請把時鐘撥到 7 點 25 分' },
      { id: 'cc-a3', h: 9, m: 45, text: '請把時鐘撥到 9 點 45 分' },
      { id: 'cc-a4', h: 11, m: 10, text: '請把時鐘撥到 11 點 10 分' },
      { id: 'cc-a5', h: 2, m: 50, text: '請把時鐘撥到 2 點 50 分' },
      { id: 'cc-a6', h: 6, m: 55, text: '請把時鐘撥到 6 點 55 分' },
      { id: 'cc-a7', h: 4, m: 20, startH: 4, startM: 0, deltaMin: 20, text: '從 4 點整開始，經過 20 分鐘後是幾點幾分？請撥出來！' },
      { id: 'cc-a8', h: 8, m: 40, startH: 8, startM: 10, deltaMin: 30, text: '從 8 點 10 分開始，經過 30 分鐘後是幾點幾分？請撥出來！' },
      { id: 'cc-a9', h: 10, m: 15, startH: 9, startM: 45, deltaMin: 30, text: '從 9 點 45 分開始，經過 30 分鐘後是幾點幾分？請撥出來！' },
      { id: 'cc-a10', h: 1, m: 5, startH: 12, startM: 50, deltaMin: 15, text: '從 12 點 50 分開始，經過 15 分鐘後是幾點幾分？請撥出來！' },
      { id: 'cc-a11', h: 5, m: 0, startH: 4, startM: 35, deltaMin: 25, text: '從 4 點 35 分開始，經過 25 分鐘後是幾點幾分？請撥出來！' },
      { id: 'cc-a12', h: 3, m: 30, startH: 2, startM: 45, deltaMin: 45, text: '從 2 點 45 分開始，經過 45 分鐘後是幾點幾分？請撥出來！' }
    ]
  };

  window.TW_EL_MATH_LABS = {
    coins: coins,
    shopItems: shopItems,
    bondChallenges: bondChallenges,
    clockChallenges: clockChallenges
  };
})();
