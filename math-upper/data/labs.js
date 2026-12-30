/* 國小中高年級數學館（3–6 年級）：互動實驗室資料（程式碼 PolyForm Noncommercial 1.0.0；教材 CC BY-NC-SA 4.0） */
(function () {
  'use strict';

  var multChallenges = {
    standard: [
      { id: 'mu-s1', a: 3, b: 4, hide: 'product', tip: '3 排、每排 4 格，數數看 3 × 4 是多少！' },
      { id: 'mu-s2', a: 4, b: 6, hide: 'product', tip: '4 × 6 可以想成兩個 4 × 3 合起來！' },
      { id: 'mu-s3', a: 6, b: 7, hide: 'product', tip: '六七多少？想想 6 × 5 = 30，再加 6 × 2 = 12！' },
      { id: 'mu-s4', a: 7, b: 8, hide: 'product', tip: '七八多少？56 是九九乘法超常考的好朋友！' },
      { id: 'mu-s5', a: 8, b: 9, hide: 'product', tip: '8 × 9 可以想成 8 × 10 = 80，再減掉 1 個 8！' },
      { id: 'mu-s6', a: 5, b: 7, hide: 'b', tip: '5 乘以多少會等於 35？五個五個數數看！' },
      { id: 'mu-s7', a: 6, b: 8, hide: 'b', tip: '面積是 48 格，有 6 排，每排有幾格？' },
      { id: 'mu-s8', a: 9, b: 6, hide: 'a', tip: '多少乘以 6 會等於 54？' },
      { id: 'mu-s9', a: 7, b: 9, hide: 'product', tip: '七九多少？想想 7 × 10 = 70，再減 7！' },
      { id: 'mu-s10', a: 4, b: 9, hide: 'b', tip: '4 乘以多少等於 36？' },
      { id: 'mu-s11', a: 8, b: 8, hide: 'product', tip: '八八多少？正方形矩陣 8 排 × 8 格！' },
      { id: 'mu-s12', a: 9, b: 9, hide: 'a', tip: '正方形面積 81 格，一邊是 9，另一邊是多少？' }
    ],
    advanced: [
      { id: 'mu-a1', a: 6, b: 12, hide: 'product', tip: '分配律拆解：6 × 12 = (6 × 10) + (6 × 2) = 60 + 12！' },
      { id: 'mu-a2', a: 7, b: 11, hide: 'product', tip: '分配律拆解：7 × 11 = (7 × 10) + (7 × 1) = 70 + 7！' },
      { id: 'mu-a3', a: 8, b: 12, hide: 'product', tip: '分配律拆解：8 × 12 = (8 × 10) + (8 × 2) = 80 + 16！' },
      { id: 'mu-a4', a: 9, b: 11, hide: 'product', tip: '分配律拆解：9 × 11 = (9 × 10) + (9 × 1)！' },
      { id: 'mu-a5', a: 11, b: 11, hide: 'product', tip: '拆成 11 × 10 + 11 × 1 = 110 + 11！' },
      { id: 'mu-a6', a: 12, b: 12, hide: 'product', tip: '拆成 12 × 10 + 12 × 2 = 120 + 24！' },
      { id: 'mu-a7', a: 10, b: 12, hide: 'b', tip: '10 乘以多少等於 120？' },
      { id: 'mu-a8', a: 9, b: 12, hide: 'b', tip: '面積 108 格，有 9 排，想想 9 × 10 = 90 還差 18！' },
      { id: 'mu-a9', a: 11, b: 8, hide: 'a', tip: '多少乘以 8 等於 88？' },
      { id: 'mu-a10', a: 12, b: 7, hide: 'a', tip: '多少乘以 7 等於 84？想想 10 × 7 = 70，再多 2 × 7！' },
      { id: 'mu-a11', a: 11, b: 12, hide: 'product', tip: '拆成 11 × 10 + 11 × 2 = 110 + 22！' },
      { id: 'mu-a12', a: 12, b: 5, hide: 'a', tip: '面積 60 格，每排 5 格，共有幾排？' }
    ]
  };

  var fractionChallenges = {
    standard: [
      { id: 'fc-s1', level: 'standard', mode: 'shade', prompt: '請塗出圖形的 1/2（二分之一）', num: 1, den: 2, targetNum: 1, targetDen: 2, tip: '把圖形分成 2 等份，塗滿其中 1 份！' },
      { id: 'fc-s2', level: 'standard', mode: 'shade', prompt: '請塗出圖形的 1/4（四分之一）', num: 1, den: 4, targetNum: 1, targetDen: 4, tip: '分成 4 等份，塗滿其中 1 份！' },
      { id: 'fc-s3', level: 'standard', mode: 'shade', prompt: '請塗出圖形的 3/4（四分之三）', num: 3, den: 4, targetNum: 3, targetDen: 4, tip: '分成 4 等份，塗滿其中 3 份！' },
      { id: 'fc-s4', level: 'standard', mode: 'shade', prompt: '請塗出圖形的 2/3（三分之二）', num: 2, den: 3, targetNum: 2, targetDen: 3, tip: '分成 3 等份，塗滿其中 2 份！' },
      { id: 'fc-s5', level: 'standard', mode: 'shade', prompt: '請塗出圖形的 2/5（五分之二）', num: 2, den: 5, targetNum: 2, targetDen: 5, tip: '分成 5 等份，塗滿其中 2 份！' },
      { id: 'fc-s6', level: 'standard', mode: 'shade', prompt: '請塗出圖形的 4/5（五分之四）', num: 4, den: 5, targetNum: 4, targetDen: 5, tip: '分成 5 等份，只留 1 份不塗喔！' },
      { id: 'fc-s7', level: 'standard', mode: 'shade', prompt: '請塗出圖形的 5/6（六分之五）', num: 5, den: 6, targetNum: 5, targetDen: 6, tip: '分成 6 等份，塗滿其中 5 份！' },
      { id: 'fc-s8', level: 'standard', mode: 'shade', prompt: '請塗出圖形的 3/8（八分之三）', num: 3, den: 8, targetNum: 3, targetDen: 8, tip: '分成 8 等份，塗滿其中 3 份！' },
      { id: 'fc-s9', level: 'standard', mode: 'shade', prompt: '請塗出圖形的 5/8（八分之五）', num: 5, den: 8, targetNum: 5, targetDen: 8, tip: '分成 8 等份，塗滿其中 5 份！' },
      { id: 'fc-s10', level: 'standard', mode: 'shade', prompt: '請塗出圖形的 7/10（十分之七）', num: 7, den: 10, targetNum: 7, targetDen: 10, tip: '分成 10 等份，塗滿其中 7 份！' }
    ],
    advanced: [
      { id: 'fc-a1', level: 'advanced', mode: 'equiv', prompt: '擴分挑戰！把左邊 1/2 變成右邊分母 4 的等值分數，要塗幾份？', num: 1, den: 2, targetNum: 2, targetDen: 4, tip: '分母 2 → 4 乘以 2，分子 1 也要乘以 2！' },
      { id: 'fc-a2', level: 'advanced', mode: 'equiv', prompt: '擴分挑戰！把左邊 1/2 變成右邊分母 6 的等值分數，要塗幾份？', num: 1, den: 2, targetNum: 3, targetDen: 6, tip: '一半就是 6 份裡面的 3 份喔！' },
      { id: 'fc-a3', level: 'advanced', mode: 'equiv', prompt: '擴分挑戰！把左邊 1/2 變成右邊分母 8 的等值分數，要塗幾份？', num: 1, den: 2, targetNum: 4, targetDen: 8, tip: '分母 2 × 4 = 8，分子 1 × 4 = 4！' },
      { id: 'fc-a4', level: 'advanced', mode: 'equiv', prompt: '擴分挑戰！把左邊 2/3 變成右邊分母 6 的等值分數，要塗幾份？', num: 2, den: 3, targetNum: 4, targetDen: 6, tip: '分母 3 → 6 乘以 2，分子 2 × 2 = 4！' },
      { id: 'fc-a5', level: 'advanced', mode: 'equiv', prompt: '擴分挑戰！把左邊 3/4 變成右邊分母 8 的等值分數，要塗幾份？', num: 3, den: 4, targetNum: 6, targetDen: 8, tip: '分母 4 → 8 乘以 2，分子 3 × 2 = 6！' },
      { id: 'fc-a6', level: 'advanced', mode: 'equiv', prompt: '擴分挑戰！把左邊 2/5 變成右邊分母 10 的等值分數，要塗幾份？', num: 2, den: 5, targetNum: 4, targetDen: 10, tip: '分母 5 → 10 乘以 2，分子 2 × 2 = 4！' },
      { id: 'fc-a7', level: 'advanced', mode: 'equiv', prompt: '擴分挑戰！把左邊 3/5 變成右邊分母 10 的等值分數，要塗幾份？', num: 3, den: 5, targetNum: 6, targetDen: 10, tip: '分母 5 → 10 乘以 2，分子 3 × 2 = 6！' },
      { id: 'fc-a8', level: 'advanced', mode: 'equiv', prompt: '約分挑戰！左邊是 6/8，換成右邊分母 4 的等值分數要塗幾份？', num: 6, den: 8, targetNum: 3, targetDen: 4, tip: '分子分母同除以 2：6 ÷ 2 = 3，8 ÷ 2 = 4！' },
      { id: 'fc-a9', level: 'advanced', mode: 'equiv', prompt: '約分挑戰！左邊是 4/6，換成右邊分母 3 的等值分數要塗幾份？', num: 4, den: 6, targetNum: 2, targetDen: 3, tip: '分子分母同除以 2：4 ÷ 2 = 2，6 ÷ 2 = 3！' },
      { id: 'fc-a10', level: 'advanced', mode: 'equiv', prompt: '擴分挑戰！把左邊 1/3 變成右邊分母 9 的等值分數，要塗幾份？', num: 1, den: 3, targetNum: 3, targetDen: 9, tip: '分母 3 → 9 乘以 3，分子 1 × 3 = 3！' }
    ]
  };

  var angleChallenges = {
    standard: [
      { id: 'ac-s1', level: 'standard', prompt: '請在量角器上撥出 30°（銳角）', targetDeg: 30, kind: '銳角', tip: '小於 90° 的角是銳角，找到外圈刻度 30°！' },
      { id: 'ac-s2', level: 'standard', prompt: '請在量角器上撥出 45°（銳角）', targetDeg: 45, kind: '銳角', tip: '45° 剛好是直角 90° 的一半喔！' },
      { id: 'ac-s3', level: 'standard', prompt: '請在量角器上撥出 60°（銳角）', targetDeg: 60, kind: '銳角', tip: '60° 是正三角形的內角，比 45° 大一些！' },
      { id: 'ac-s4', level: 'standard', prompt: '請在量角器上撥出 90°（直角）', targetDeg: 90, kind: '直角', tip: '直直往上指的 L 形就是 90° 直角！' },
      { id: 'ac-s5', level: 'standard', prompt: '請在量角器上撥出 120°（鈍角）', targetDeg: 120, kind: '鈍角', tip: '比 90° 再往左多張開 30° 就是 120°！' },
      { id: 'ac-s6', level: 'standard', prompt: '請在量角器上撥出 135°（鈍角）', targetDeg: 135, kind: '鈍角', tip: '90° 再加上 45° 就是 135° 喔！' },
      { id: 'ac-s7', level: 'standard', prompt: '請在量角器上撥出 150°（鈍角）', targetDeg: 150, kind: '鈍角', tip: '150° 離平角 180° 只差 30°！' },
      { id: 'ac-s8', level: 'standard', prompt: '請在量角器上撥出 180°（平角）', targetDeg: 180, kind: '平角', tip: '兩條邊拉成一條直線就是 180° 平角！' },
      { id: 'ac-s9', level: 'standard', prompt: '請撥出 75°（比直角小 15° 的銳角）', targetDeg: 75, kind: '銳角', tip: '從 90° 往右退 15° 就是 75°！' },
      { id: 'ac-s10', level: 'standard', prompt: '請撥出 105°（比直角大 15° 的鈍角）', targetDeg: 105, kind: '鈍角', tip: '從 90° 往左多張開 15° 就是 105°！' }
    ],
    advanced: [
      { id: 'ac-a1', level: 'advanced', prompt: '精準量角！請撥出 35° 的角', targetDeg: 35, kind: '銳角', tip: '比 30° 再多 5°，善用 ±5° 按鈕微調！' },
      { id: 'ac-a2', level: 'advanced', prompt: '精準量角！請撥出 65° 的角', targetDeg: 65, kind: '銳角', tip: '60° 再加 5° 就是 65°！' },
      { id: 'ac-a3', level: 'advanced', prompt: '精準量角！請撥出 115° 的角', targetDeg: 115, kind: '鈍角', tip: '120° 往回減 5° 就是 115°！' },
      { id: 'ac-a4', level: 'advanced', prompt: '精準量角！請撥出 145° 的角', targetDeg: 145, kind: '鈍角', tip: '150° 往回減 5° 就是 145°！' },
      { id: 'ac-a5', level: 'advanced', prompt: '互餘計算！一個角和 30° 合起來是直角 90°，請撥出這個角', targetDeg: 60, kind: '銳角', tip: '90° − 30° = 60°！' },
      { id: 'ac-a6', level: 'advanced', prompt: '互餘計算！一個角和 55° 合起來是直角 90°，請撥出這個角', targetDeg: 35, kind: '銳角', tip: '90° − 55° = 35°！' },
      { id: 'ac-a7', level: 'advanced', prompt: '互補計算！一個角和 50° 合起來是平角 180°，請撥出這個角', targetDeg: 130, kind: '鈍角', tip: '180° − 50° = 130°！' },
      { id: 'ac-a8', level: 'advanced', prompt: '互補計算！一個角和 110° 合起來是平角 180°，請撥出這個角', targetDeg: 70, kind: '銳角', tip: '180° − 110° = 70°！' },
      { id: 'ac-a9', level: 'advanced', prompt: '互補計算！一個角和 35° 合起來是平角 180°，請撥出這個角', targetDeg: 145, kind: '鈍角', tip: '180° − 35° = 145°！' },
      { id: 'ac-a10', level: 'advanced', prompt: '三角形內角和 180°：已知兩角 50° 和 60°，請撥出第三個角', targetDeg: 70, kind: '銳角', tip: '180° − 50° − 60° = 70°！' }
    ]
  };

  /* 16 組正方體展開圖（全部 11 種合法展開圖 + 5 種常見非法干擾圖，座標 4列×5行 r:0..3, c:0..4） */
  var cubeNets = [
    /* 1–6：1-4-1 型（6 種） */
    { id: 'net-01', valid: true, name: '1-4-1 對稱型', cells: [[0, 0], [1, 0], [1, 1], [1, 2], [1, 3], [2, 0]], oppositePairs: [[0, 5], [1, 3], [2, 4]], reason: '中間 4 格圍成一圈，上下各 1 格正好當蓋子與底面！' },
    { id: 'net-02', valid: true, name: '1-4-1 十字型', cells: [[0, 1], [1, 0], [1, 1], [1, 2], [1, 3], [2, 1]], oppositePairs: [[0, 5], [1, 3], [2, 4]], reason: '經典十字展開圖，上下兩面相對，中排隔一格相對！' },
    { id: 'net-03', valid: true, name: '1-4-1 錯步型', cells: [[0, 0], [1, 0], [1, 1], [1, 2], [1, 3], [2, 1]], oppositePairs: [[0, 5], [1, 3], [2, 4]], reason: '中排 4 格圍四側，上下 1 格不管放哪個位置都能蓋好！' },
    { id: 'net-04', valid: true, name: '1-4-1 遠錯型', cells: [[0, 0], [1, 0], [1, 1], [1, 2], [1, 3], [2, 2]], oppositePairs: [[0, 5], [1, 3], [2, 4]], reason: '上下兩蓋分居兩側，摺起來完全不重疊！' },
    { id: 'net-05', valid: true, name: '1-4-1 大 Z 型', cells: [[0, 0], [1, 0], [1, 1], [1, 2], [1, 3], [2, 3]], oppositePairs: [[0, 5], [1, 3], [2, 4]], reason: '大 Z 字展開圖，中排四面成筒，頭尾兩格當頂與底！' },
    { id: 'net-06', valid: true, name: '1-4-1 雙中錯位型', cells: [[0, 1], [1, 0], [1, 1], [1, 2], [1, 3], [2, 2]], oppositePairs: [[0, 5], [1, 3], [2, 4]], reason: '上下兩面隔開一格錯位，摺起來正好成對面！' },
    /* 7–9：2-3-1 型（3 種） */
    { id: 'net-07', valid: true, name: '2-3-1 左靠型', cells: [[0, 0], [0, 1], [1, 1], [1, 2], [1, 3], [2, 1]], oppositePairs: [[2, 4], [1, 5], [0, 3]], reason: '上 2、中 3、下 1 完美接續，摺起來剛剛好 6 面不重疊！' },
    { id: 'net-08', valid: true, name: '2-3-1 居中型', cells: [[0, 0], [0, 1], [1, 1], [1, 2], [1, 3], [2, 2]], oppositePairs: [[2, 4], [1, 5], [0, 3]], reason: '上 2、中 3、下 1 居中，6 個面各就各位！' },
    { id: 'net-09', valid: true, name: '2-3-1 右靠型', cells: [[0, 0], [0, 1], [1, 1], [1, 2], [1, 3], [2, 3]], oppositePairs: [[2, 4], [1, 5], [0, 3]], reason: '上 2、中 3、下 1 靠右，同樣能完美摺出正方體！' },
    /* 10：2-2-2 階梯型 */
    { id: 'net-10', valid: true, name: '2-2-2 樓梯型', cells: [[0, 0], [0, 1], [1, 1], [1, 2], [2, 2], [2, 3]], oppositePairs: [[0, 3], [1, 4], [2, 5]], reason: '像三階樓梯一樣斜著排，每面都精準摺到位！' },
    /* 11：3-3 雙排錯位型 */
    { id: 'net-11', valid: true, name: '3-3 雙排型', cells: [[0, 0], [0, 1], [0, 2], [1, 2], [1, 3], [1, 4]], oppositePairs: [[0, 2], [1, 4], [3, 5]], reason: '兩排各 3 格在中間交接 1 格，能順利摺成正方體！' },
    /* 12–16：5 種常見非法干擾展開圖 */
    { id: 'net-12', valid: false, name: '田字重疊型', cells: [[0, 1], [0, 2], [1, 1], [1, 2], [1, 3], [2, 2]], oppositePairs: [], reason: '出現 2×2「田字」方塊時，摺起來一定會有兩個面撞在一起重疊！' },
    { id: 'net-13', valid: false, name: '同側雙蓋型', cells: [[0, 0], [0, 2], [1, 0], [1, 1], [1, 2], [1, 3]], oppositePairs: [], reason: '兩個蓋子都留在中排同一側，上面重疊、底下會空出一個洞！' },
    { id: 'net-14', valid: false, name: '五格一條龍', cells: [[0, 2], [1, 0], [1, 1], [1, 2], [1, 3], [1, 4]], oppositePairs: [], reason: '同一排連著 5 格繞一圈只需要 4 格，第 5 格會重疊且少一面！' },
    { id: 'net-15', valid: false, name: '凹字 U 型', cells: [[0, 0], [0, 2], [1, 0], [1, 1], [1, 2], [2, 2]], oppositePairs: [], reason: '上方左右兩格同時往內折時會蓋在同一個位置重疊！' },
    { id: 'net-16', valid: false, name: '回折田字型', cells: [[0, 1], [0, 2], [1, 1], [1, 2], [2, 0], [2, 1]], oppositePairs: [], reason: '中間含 2×2 田字方塊，無法圍出封閉的六面正方體！' }
  ];

  var bridgeEquations = [
    /* standard 6 題：x + a = b / x - a = b */
    { id: 'eq-s1', level: 'standard', eqText: 'x + 4 = 11', leftCoeff: 1, leftConst: 4, rightVal: 11, ans: 7, tip: '天平兩邊同時減去 4，左邊只剩 x，右邊 11 − 4 = 7！' },
    { id: 'eq-s2', level: 'standard', eqText: 'x + 7 = 15', leftCoeff: 1, leftConst: 7, rightVal: 15, ans: 8, tip: '兩邊同時減去 7，右邊 15 − 7 = 8！' },
    { id: 'eq-s3', level: 'standard', eqText: 'x + 9 = 23', leftCoeff: 1, leftConst: 9, rightVal: 23, ans: 14, tip: '兩邊同時減去 9，右邊 23 − 9 = 14！' },
    { id: 'eq-s4', level: 'standard', eqText: 'x − 5 = 8', leftCoeff: 1, leftConst: -5, rightVal: 8, ans: 13, tip: '左邊少了 5，天平兩邊同時加上 5：8 + 5 = 13！' },
    { id: 'eq-s5', level: 'standard', eqText: 'x − 6 = 12', leftCoeff: 1, leftConst: -6, rightVal: 12, ans: 18, tip: '天平兩邊同時加上 6：12 + 6 = 18！' },
    { id: 'eq-s6', level: 'standard', eqText: 'x + 12 = 30', leftCoeff: 1, leftConst: 12, rightVal: 30, ans: 18, tip: '天平兩邊同時減去 12：30 − 12 = 18！' },
    /* advanced 6 題：ax = b / ax + b = c */
    { id: 'eq-a1', level: 'advanced', eqText: '3x = 18', leftCoeff: 3, leftConst: 0, rightVal: 18, ans: 6, tip: '3 個 x 等於 18，兩邊同時除以 3，1 個 x = 6！' },
    { id: 'eq-a2', level: 'advanced', eqText: '4x = 28', leftCoeff: 4, leftConst: 0, rightVal: 28, ans: 7, tip: '兩邊同時除以 4：28 ÷ 4 = 7！' },
    { id: 'eq-a3', level: 'advanced', eqText: '2x + 3 = 13', leftCoeff: 2, leftConst: 3, rightVal: 13, ans: 5, tip: '先兩邊同減 3 得 2x = 10，再兩邊同除以 2 得 x = 5！' },
    { id: 'eq-a4', level: 'advanced', eqText: '3x + 5 = 20', leftCoeff: 3, leftConst: 5, rightVal: 20, ans: 5, tip: '先兩邊同減 5 得 3x = 15，再同除以 3 得 x = 5！' },
    { id: 'eq-a5', level: 'advanced', eqText: '2x − 4 = 12', leftCoeff: 2, leftConst: -4, rightVal: 12, ans: 8, tip: '先兩邊同加 4 得 2x = 16，再同除以 2 得 x = 8！' },
    { id: 'eq-a6', level: 'advanced', eqText: '5x + 4 = 34', leftCoeff: 5, leftConst: 4, rightVal: 34, ans: 6, tip: '先兩邊同減 4 得 5x = 30，再同除以 5 得 x = 6！' }
  ];

  window.TW_EL_MATH_UPPER_LABS = {
    multChallenges: multChallenges,
    fractionChallenges: fractionChallenges,
    angleChallenges: angleChallenges,
    cubeNets: cubeNets,
    bridgeEquations: bridgeEquations
  };
})();
