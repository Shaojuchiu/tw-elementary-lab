---
name: tw-el-interactive-v1
description: >-
  台灣國小互動學習網與注音冒險島（1–6 年級＋小一注音先修・開源非商業專案）之標準開發、
  蜂群協作與跨模型驗收技能。適用於建置 bopomofo/ 注音模組、國小低中高年級互動單元、
  撰寫雙難度（一般／進階）題庫與象形 SVG、實作描紅 Canvas 與執行自動化瀏覽器稽核。
---

# 台灣國小互動學習網 × 注音冒險島（標準開發與驗收技能）

本專案實踐 **UN SDG 4（優質教育）** 與 **UN SDG 10（減少不平等）**，打造免費、純前端、100% 離線（`file://`）、無廣告的國小 1–6 年級與小一先修注音互動平台，並於六年級透過 `juniorBridge` 銜接姊妹專案 `tw-highschool-lab`（7–12 年級）。所有新增內容須同時滿足「兒童友善無挫敗」、「雙難度簡潔設計」、「離線零依賴」與「跨模型 `@verifier` 零錯誤驗收」四大底線。

## 1. 授權與版權紅線（必守）
- **雙軌非商業授權**：
  - 程式碼（HTML / CSS / JS）：`PolyForm Noncommercial 1.0.0`
  - 教學內容、象形 SVG、語音素材：`CC BY-NC-SA 4.0`
  - 任何形式之商業使用均須事先取得原作者書面同意；每個正式 HTML 頁面頁尾須含雙軌非商業授權聲明。
- **原創與安全紅線**：
  - 嚴禁搬運坊間正音教材、教科書掃描圖、出版社插圖或受版權保護之音檔。
  - 嚴禁寫入本機絕對路徑（`C:\...`、`G:\...`）、個人資料、API Key 或外部 CDN。

## 2. 標準模組目錄與檔案隔離契約（全站 13 館架構）
```text
小學互動/
├── index.html                    # 僅由 @integrator 建立與維護（總覽入口＋家長 JSON 備份）
├── home.js                       # 僅由 @integrator 維護（首頁難度同步與家長備份）
├── shared/                       # 僅由 @integrator 維護（共用設計系統、語音與儲存工具）
│   ├── design-system.css
│   ├── speech-audio.js           # 三層人聲引擎（真人音檔優先＋自然人聲篩選／中英獨立選擇器＋Web Audio 音效）
│   └── storage.js                # tw_el_* 白名單儲存＋256 KB 備份防線＋防 iframe 橫幅
├── bopomofo/                     # ✅ 小一先修：注音冒險島
├── chinese/                      # 🔧 1–2 年級國語（待補標點符號與多音／形近字）
├── chinese-mid/                  # 📋 3–4 年級國語（成語、修辭、易錯字、5W1H 閱讀）
├── chinese-upper/                # 📋 5–6 年級國語（進階成語、作文結構、唐詩小古文 juniorBridge）
├── math/                         # ✅ 1–2 年級數學（分合、數線、時鐘、錢幣）
├── math-mid/                     # 📋 3–4 年級數學（乘除直式、四則步驟、分數小數、量角面積）
├── math-upper/                   # 🔧 5–6 年級數學（升級：短除法、面積剪拼、排水法展開圖、速率、juniorBridge）
├── english/                      # 📋 1–4 年級英語（字母名 vs Phonics、CVC、生活單字）
├── english-upper/                # 📋 5–6 年級英語（300 核心字、基礎句型、對話閱讀 juniorBridge）
├── science-mid/                  # 📋 3–4 年級自然（植物、昆蟲、電路磁鐵、光聲、天氣）
├── science-upper/                # 📋 5–6 年級自然（月相、簡單機械、酸鹼熱傳導、生態 juniorBridge）
├── social-mid/                   # 📋 3–4 年級社會（家鄉、台灣縣市地圖、地形氣候）
├── social-upper/                 # 📋 5–6 年級社會（台灣史時間軸、民主法治、世界五大洲 juniorBridge）
├── scripts/
│   └── verify.mjs                # 零依賴 Node 靜態＋node:vm 沙箱＋SVG XSS＋無頭瀏覽器 CDP 驗收腳本
└── .github/workflows/
    ├── pages.yml
    └── verify.yml                # 最小權限 contents: read + persist-credentials: false
```
- **檔案隔離**：各模組 `Builder` 僅可修改自己被指派的模組目錄，禁止直接改動根目錄 `index.html`、`home.js` 或其他模組檔案。

## 3. 雙難度系統與全站狀態契約（小學生專用簡化版）
- **雙難度鍵（嚴格二選一）**：
  - `standard`（**一般**，預設）：基礎認識、直觀題型、完整語音與圖像／嘴型提示，確保無痛上手。
  - `advanced`（**進階**）：複合拼音、易混淆魔王題（二三聲／捲平舌／鼻音／結合韻）、減少視覺提示；六年級另提供 `juniorBridge: { title, desc, href }` 導向國中部對應科目基礎頁。
  - 禁止引入國高中的四級（`basic` / `random`）增加兒童操作複雜度。
- **本機儲存鍵（統一 `tw_el_*` 命名空間）**：
  - `tw_el_difficulty`：`standard`｜`advanced`（優先讀 `?level=`，無效值一律回退 `standard`）。
  - `tw_el_voice_prefs`：`{ zhVoiceURI, enVoiceURI, zhRate, enRate, preferRecordedAudio }`（記憶家長／學生挑選的中文與英文自然人聲與語速，預設 `zhRate: 0.9`、`enRate: 0.85`）。
  - `tw_el_stars`：累積星星、小動物徽章與已過關數（供每 3 關護眼提醒計算）。
  - `tw_el_<module>_progress`：各模組單元／音節精熟紀錄（如 `tw_el_bopomofo_progress`，供家長端 37 音弱項熱力圖讀取）。
  - `tw_el_dictation`：家長自訂聽寫清單。

## 4. 兒童體驗、SVG、語音與 Canvas 防呆清單
- **觸控與排版**：
  - 所有兒童操作按鈕最小觸控區 **`>= 56×56 px`**；手機（390px）與平板（768px）全分頁 `overflowEls = 0`；`[hidden] { display: none !important; }`。
  - 國字標注一律採 HTML5 `<ruby>國<rt>ㄍㄨㄛˊ</rt></ruby>` 搭配台灣標準注音呈現。
- **零文字牆與零紅叉羞辱**：
  - 題幹與按鈕皆附語音朗讀鍵與圖示，低年級不依賴閱讀長文操作。
  - 嚴禁出現紅叉（`❌`）、「答錯了」、「0 分」、「不及格」等負面文案；答錯採溫柔晃動＋提示動畫＋再聽一次。
- **三層人聲發音引擎防呆（`shared/speech-audio.js`，避免機械音）**：
  - **Tier 1 真人短音優先**：支援 `assets/audio/zh/<key>.mp3` 與 `assets/audio/en-phonics/<key>.mp3` 離線真人錄音檔優先播放（含可選家長／老師 `MediaRecorder` 本機錄音覆寫）；無對應音檔時平滑回退 Tier 2。
  - **Tier 2 自然人聲自動排名＋手動切換**：
    - 必監聽 `speechSynthesis.onvoiceschanged` 並延遲重抓，避免剛開頁 `getVoices()` 為空而掉回預設機械音；每次發音前必先 `speechSynthesis.cancel()` 防疊音卡死。
    - **中文（`zh-TW`）優先權**：嚴格過濾 `zh-TW`（排除 `zh-CN`），依序優先 `Natural` / `Neural` / `Online` / `HsiaoChen` / `HsiaoYu` / `YunJhe` / `Meijia` / `Google 國語`。
    - **英文（`en-US` / `en-GB`）優先權**：嚴格限定 `en-US` 與 `en-GB`，**絕對禁止 fallback 至 `zh-*` 語音唸英文**；依序優先 `Natural` / `Neural` / `Aria` / `Jenny` / `Guy` / `Samantha` / `Karen` / `Google US English`。
    - UI 與家長設定面板須提供**「中文人聲」與「英文人聲」各自獨立的下拉選擇器＋試聽按鈕＋慢速切換（0.75x / 0.85x / 1.0x）**。
  - **國小英文科 Phonics 專規**：每個字母與發音組須獨立提供 **Letter Name（字母名）** 與 **Letter Sound（Phonics 短音，如 `/æ/`、`/b/`）** 兩顆語音鍵，防止 TTS 將自然發音誤唸為字母名。
- **護眼與家長鎖（Parent Gate）**：
  - 每回合 5–8 題（2–3 分鐘），累計完成 3 關自動彈出 30 秒護眼看遠方休息提示。
  - 家長專區（弱項熱力圖、自訂聽寫、JSON 匯出／匯入）須長按 2 秒（`pointerdown` 計時防幼童誤觸）才可進入，並標註 `data-parent-only="true"` 供驗證腳本辨識；匯入檔案前須先攔截超過 `262144` bytes（256 KB）之備份檔。
- **教育公平無障礙與資安紅線（詳見 `SECURITY.md`）**：
  - **色覺友善**：分數色塊、展開圖對面、幾何面積與統計圖禁止僅靠紅／綠顏色區分，必搭配數字、文字、符號或紋理標籤。
  - **斷網無 TTS 可讀備援與低階效能**：除聽力專題外皆須有可讀文字／圖示備援；Canvas 禁止待機無操作時空轉 `requestAnimationFrame`。
  - **嚴格 CSP 與零行內腳本**：所有正式 HTML 頁面強制宣告 `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none';">`，禁止行內 `<script>` 與 `on*=`；SVG 嚴禁 `<script>`、`<foreignObject>` 與外部 `xlink:href`。
- **SVG 與筆順 Canvas 品質底線**：
  - 每個 `<svg>` 須設明確 `viewBox`，座標最多小數 1 位，所有 `<defs>` `id` 必加模組／單元前綴全域唯一（如 `bpm-bo-grad1`）。
  - 真實無頭瀏覽器 `getBBox()` 檢測全部 `<text>` 零重疊、零裁切。
  - **三用零門檻筆順描紅 Canvas（手機手指／電腦滑鼠／觸控筆）**：
    - 一律使用統一 **Pointer Events**（`pointerdown` / `pointermove` / `pointerup` / `pointercancel` 搭配 `setPointerCapture`），禁止只綁 `mousedown` 或強制依賴觸控筆 API。
    - 畫布必設 CSS `touch-action: none; user-select: none; -webkit-user-select: none;`，避免手機手指描紅時觸發整頁上下捲動或文字選取。
    - 針對 `e.pointerType === 'touch'`（手指）提供較寬筆觸與起筆動態方向箭頭（防手指遮擋視線）；`mouse` 支援左鍵即畫與清楚游標提示；`pen` 若有壓感則自然平滑呈現（純加分、不限硬體）。
    - 具起筆綠點與筆順示範動畫，兒童寬容覆蓋率 **≥ 75%** 即給予撒花鼓勵過關。

## 5. 蜂群協作與跨模型 `@verifier` 驗收流程
0. **開工前 108 課綱分年級盤點（Spec Gate，必守）**：任何新學科或新學段開工前，禁止直接照摘要寫扣；必須先產出對標台灣 108 課綱（南一／康軒／翰林共通主軸）之分年級單元盤點表、互動實驗室規格與目標題量，經使用者確認無核心遺漏後再派蜂群建置。
1. **Builder 自檢**：每次完成單一檔案或模組後，先執行 `node scripts/verify.mjs` 確保靜態語法、Schema、離線安全與授權頁尾 0 錯。
2. **統一收官跨模型驗證**：全模組落盤後，交由與 `Builder` **不同模型且唯讀**的 `@verifier` 執行：
   - `node scripts/verify.mjs --browser`（或指定 `--browser=bopomofo,index`）
   - 確認 `consoleErrors = 0`、`externalRequests = 0`、390px／768px `overflowCount = 0`、兒童按鈕 `< 56px` 違規 `0`、SVG `getBBox()` `overlaps = 0` & `clips = 0`、DOM 重詞稽核 `0`。
   - 人工抽查注音音準邏輯、合法拼音白名單、雙難度切換與家長鎖。
3. **分級回報與重試上限**：
   - 中間檢查過只回 `PASS`；未過僅列 `[檔案:行號] 問題 -> 修正` 退回原 `Builder`（同一問題連修上限 2 次，超過即回報阻塞點）。
   - 收官通過回 `PASS`＋已抽查清單＋潛在盲點備忘，再單模組乾淨 commit & push。
