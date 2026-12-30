# 專案規則：台灣國小互動學習網與注音冒險島（1–6 年級＋小一注音先修）

## 1. 專案願景與公益定位（UN SDG 4 & SDG 10）
- 免費、純前端、100% 離線可用（`file://`）、無廣告、免註冊的台灣國小 1–6 年級與 **小一先修「注音符號（ㄅㄆㄇ）無痛銜接」** 互動學習平台。
- 協助未上正音班的新生與偏鄉／雙薪家庭，無痛跨過小一前 10 週注音銜接期，並於高年級提供 `juniorBridge` 銜接姊妹專案 [`tw-highschool-lab`](https://github.com/Shaojuchiu/tw-highschool-lab)（7–12 年級），共同組成 **K–12 十二年一貫免費公益教育生態系**。
- **非商業雙軌授權**：程式碼採 **PolyForm Noncommercial 1.0.0**，教材／插圖 SVG／語音素材採 **CC BY-NC-SA 4.0**；任何商業使用均須事先取得原作者書面同意。

## 2. 兒童介面與教學設計紅線（與國高中完全不同）
1. **簡化雙難度切換（不切多級，避免小學生認知負擔）**：
   - 全站統一僅切分 **一般（`standard`，預設）** 與 **進階（`advanced`）** 兩檔：
     - `standard`（一般）：核心認識、基礎拼讀／運算、完整語音與圖像提示，主打無痛上手與建立信心。
     - `advanced`（進階）：複合應用、易混淆魔王題（如二三聲／捲平舌／鼻音）、減少提示；六年級另於進階模式附掛 `juniorBridge` 銜接國中部先修。
   - 難度偏好鍵統一為 `tw_el_difficulty`（僅接受 `standard`｜`advanced`，支援 `?level=` 覆寫，無效值一律回退 `standard`）。
2. **聽覺優先、自然人聲選擇與零機械音防呆（國語＋英文科必守）**：
   - 低年級與注音專區假設使用者「尚不識字」，所有指令與題目須配語音按鈕與直觀圖示。
   - **三層人聲發音策略（避免奇怪機械音）**：
     - **Tier 1 離線真人音檔優先**：37 個單音注音、核心結合韻與國小英文 Phonics 短音（如 `/æ/`、`/b/`，TTS 極易唸成字母名或唸歪）預留離線真人短音插槽（`assets/audio/`，並可選支援家長／老師本機錄音覆寫），有真人音檔即優先播放。**體積邊界**：僅針對上述 TTS 易唸歪之短音打包輕量離線音檔，不為長篇課文或大量題庫塞入數十 MB 音檔，以維持偏鄉弱網秒開與輕量可攜初衷。
     - **Tier 2 自然人聲智慧篩選＋手動人聲選擇器**：詞句與單字朗讀採 `speechSynthesis`，須監聽 `voiceschanged` 並對舊版 Windows SAPI 機械音（`Hanhan`／`Yating`／`Zhiwei`／`Desktop`）降權，優先挑選高品質自然人聲（如 `Natural`／`Neural`／`Online`／`HsiaoChen`／`HsiaoYu`／`Meijia`／`Google`；Windows 推薦使用 **Microsoft Edge** 享有免費自然人聲；英文優先 `en-US`／`en-GB` 之 `Natural`／`Aria`／`Jenny`／`Samantha`／`Google US English`），**並於介面提供「中文人聲／英文人聲」獨立下拉選擇器、即時試聽鍵與慢速跟讀切換**，偏好存於 `tw_el_voice_prefs`。
     - **國小英文科特別紅線**：英文單字、例句與 Phonics 須嚴格鎖定 `en-US`／`en-GB` 自然人聲，**嚴禁退回中文語音引擎硬唸英文**；字母學習須清楚區分「字母名（Letter Name）」與「自然發音（Letter Sound / Phonics）」，並預設提供慢速跟讀模式（如 `0.8x`）。
     - **Tier 3 Web Audio 僅作音效**：Web Audio API 僅用於過關撒花、按鈕回饋與聲調高低視覺輔助音，不用於模擬人聲。
3. **大觸控、零硬體門檻與防挫敗體驗**：
   - 所有兒童操作按鈕最小觸控區 **≥ 56×56 px**，手機（390px）、平板（768px）與桌機滑鼠皆零水平溢位、零誤觸。
   - **全輸入裝置一等公民（不假設擁有觸控筆）**：筆順描紅與互動操作一律採統一 **Pointer Events**，原生同時支援 **手機／平板手指直接操作**（鎖定 `touch-action: none` 防捲動誤觸、手指容錯粗筆觸）、**電腦滑鼠拖曳**（免額外硬體）、以及 **觸控筆**（原生平滑跟手，屬加分非必需）。
   - 支援 HTML5 `<ruby>` 國字注音排版（台灣標準注音呈現）。
   - **零紅叉羞辱**：嚴禁出現紅叉（`❌`）、「答錯了」、「0 分」等羞辱性回饋；答錯改採「溫柔晃動＋再聽一次／提示動畫」，以星星、小動物徽章與成長地圖取代冰冷分數。
4. **護眼短回合與家長共學鎖（Parent Gate）**：
   - 每關控制在 **5–8 題（約 2–3 分鐘）**，每完成 3 關彈出「小眼睛看遠方休息 30 秒」提醒。
   - 設定、弱項熱力圖、自訂聽寫清單與 JSON 備份藏於「長按 2 秒」家長入口，避免幼童誤觸跳出。

## 3. 核心技術、檔案隔離與架構規範（承襲 `tw-highschool-lab v2.0.0` 實戰經驗）
- **純前端零建置（Zero-Build）**：HTML5 / CSS3 / Vanilla JS，資料檔以 `<script src="data/...">` 掛載全域變數（`window.TW_EL_*`），確保 `file://` 雙擊離線 100% 無 CORS 問題。
- **零外部 CDN**：所有圖示、可愛插圖與象形注音圖皆採內嵌 `<svg>`，禁止外部字型／圖示／音效 CDN。
- **本機儲存鍵隔離**：統一命名空間 **`tw_el_*`**（如 `tw_el_difficulty`、`tw_el_voice_prefs`、`tw_el_bopomofo_progress`、`tw_el_stars`、`tw_el_dictation`），提供家長端一鍵匯出／匯入 JSON 備份。
- **資料與介面分離**：題庫、37 音資料與 SVG 插圖不得寫死於單一 `index.html`，須拆放 `<module>/data/`，由介面動態渲染；大型 JS 資料檔採分批切塊寫入防過濾誤判。
- **SVG 與筆順 Canvas 品質底線**：所有 `<defs>` ID 須以模組／單元前綴全域唯一（禁止共用 `id="arrow"`），經真實無頭瀏覽器 `getBBox()` 檢查 **0 重疊、0 裁切**；手寫描紅 Canvas 必採統一 Pointer Events 同時支援 **手機手指／滑鼠／觸控筆**（`touch-action: none` 防誤捲），並採兒童寬容覆蓋率演算法（≥ 75% 即給鼓勵過關）。
- **檔案隔離（蜂群邊界）**：各模組工作者（`Builder`）僅能建立與修改專屬模組資料夾內檔案（如 `bopomofo/`、`g12-math/`），嚴禁跨模組修改；根目錄 `index.html` 與共用 `shared/` 僅由 `@integrator` 建立與更新。

## 4. 分期開發路線圖
- **Phase 1（優先打造）**：`bopomofo/` 小一注音冒險島（37 音聲韻牆＋手指／滑鼠／觸控筆三用筆順描紅 Canvas＋三拼樂高積木機＋四大魔王特訓：二三聲滑梯／捲平舌／鼻音ㄣㄥ／結合韻＋家長弱項熱力圖）。
- **Phase 2（低年級 G1–2）**：國小低年級國語（生字筆順／造詞）與數學（10 以內合成分解／數線加減／互動時鐘與錢幣實驗室）。
- **Phase 3（中高年級 G3–6）**：九九乘法與分數面積視覺實驗室、國小自然實驗、基礎 Phonics 英文（區分字母名／自然發音＋獨立英文自然人聲選擇器與慢速跟讀），以及六年級進階模式 `juniorBridge` 直通 `tw-highschool-lab/junior/`。

## 5. 單模組推進與跨模型對抗驗證（`@verifier`）
- **推進節奏**：單模組深耕、逐模組通關；一次聚焦單一模組，經自動化腳本＋跨模型驗證通過並由使用者確認後，再單模組乾淨 commit & push，接著推進下一模組。
- **跨模型對抗驗證（`@verifier`）**：須使用與 `Builder` **不同**的模型進行對抗驗證，且 **`@verifier` 嚴格唯讀（禁止直接改扣）**：
  1. **教學與兒童紅線核對**：檢查 37 音與結合韻是否符合台灣標準國語、三拼僅容許合法音節、雙難度（`standard`／`advanced`）區分是否清晰、`<ruby>` 排版正確、零文字牆與零紅叉羞辱；核對人聲語音模組具備 `voiceschanged` 初始化、自然人聲排序、中／英獨立語音選擇與試聽，且英文科不誤用中文引擎。
  2. **SVG 與 Canvas 核對**：核對 `<defs>` ID 全域唯一，並於真實無頭瀏覽器透過 `getBBox()` 檢查全部 `<text>` 零重疊／零裁切；檢查描紅 Canvas 起筆提示、≥ 75% 寬容覆蓋率判定與過關回饋。
  3. **真實瀏覽器互動實測（`node scripts/verify.mjs --browser`）**：確認 `file://` Console 0 錯誤、0 外部請求、390px／768px 零水平溢位、所有兒童操作按鈕 ≥ 56×56 px、`[hidden]` 無空白佔位、護眼 3 關提醒與家長長按 2 秒鎖運作正常，並執行 **DOM 渲染文字重詞稽核**。
  4. **退回閉環**：發現任何違反紅線或測試失敗即輸出 `BLOCK` 退回原 `Builder` 修正，重跑驗證直到通過。

## 6. Hybrid Mode 蜂群編制與 Token 節流協議（守住品質底線）
- **Hybrid Mode 模型分級指派**：
  - `Builder`（各模組 UI、互動 Canvas、教材資料與象形 SVG 生成）：使用 Medium／高階主力模型並行或分批建置（多工時以獨立工作副本或明確檔案所有權鎖定避免衝突）。
  - `@integrator`（收口整合）：唯一可修改根目錄 `index.html` 與 `shared/` 共用引擎的角色，負責跨模組入口與 JSON 備份串接。
  - `@verifier`（跨模型對抗驗證）：須選用與 `Builder` **不同家族／層級的高階模型**，僅在單檔關鍵審查或整模組落盤收官時觸發，不參與背景輪詢。
  - `Monitor`（停滯監控）：一律指派當前環境可用的最低消耗層級（`Low` 或最輕量型號），僅負責防停滯不兼做語法輪詢（語法／結構初檢由各 `Builder` 自跑 `node scripts/verify.mjs` 完成），減少額度池消耗。
- **聚焦單一目標**：每次指派鎖定單一資料檔或單一子互動元件，避免無關檔案全量讀寫。
- **分級回報格式**：
  - 單檔／中間驗證通過：只回傳 `PASS`。
  - 驗證未通過：僅列 `[檔案:行號] 問題 -> 修正`（每條一句話），不重貼已通過程式碼或客套話。
  - 最終整模組驗收通過：回傳 `PASS` 並附精簡版「已抽查音節／題組／互動紀錄」及「建議人工複查之潛在盲點清單」。
- **合理重試上限**：同一問題連續修正最多 2 次仍未過即停下回報阻塞點，避免無效迴圈耗盡額度。
- **統一收官驗收節流**：同一模組各子檔（`data/*.js` + UI + Canvas + SVG）採 `Builder` 分批／並行建置，待全模組落盤後觸發單次整合型跨模型 High `@verifier` 進行全量 `node scripts/verify.mjs --browser` 驗收，避免重複喚醒耗盡額度。

## 7. 開源發布、版權清潔與 CI 收官規範
- **雙軌非商業授權聲明（必守）**：程式碼採 `PolyForm Noncommercial 1.0.0`，教材／插圖 SVG／語音素材採 `CC BY-NC-SA 4.0`；每個正式 HTML 頁面頁尾須明確標示雙軌非商授權聲明，任何商業使用須事前取得原作者書面同意。
- **100% 原創版權紅線**：所有象形插圖 SVG、例詞圖卡、故事題幹與語音腳本一律原創，嚴禁直接搬運坊間正音班教材、出版社繪本插圖或受著作權保護之影音；嚴禁於程式碼內硬編碼本機絕對路徑（如 `G:\...`、`C:\Users\...`）、個人隱私或 API Key。
- **可移植性與 CI 自動化**：全站連結與資源一律採相對路徑，確保零修改直上 GitHub Pages 子路徑及本機 `file://` 雙環境；由 `scripts/verify.mjs` 與 `.github/workflows/verify.yml` 自動攔截語法錯誤、非法難度鍵、CDN 殘留、絕對路徑洩漏、SVG `<defs>` 重複與 390px／56px 違規。
- **資安與供應鏈紅線（詳見 `SECURITY.md`）**：
  - **嚴格 CSP 與零行內腳本**：所有正式 HTML 頁面須宣告 `<meta http-equiv="Content-Security-Policy">`（強制 `default-src 'none'; script-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'`），禁止行內 `<script>`，從瀏覽器層保證零外傳與防 XSS。
  - **本機儲存匯入防線**：`shared/storage.js` 的 `importBackupJson()` 必採鍵名白名單（僅限 `tw_el_*` 合法鍵）、容量／鍵數上限（256 KB／40 鍵／單鍵 64 KB）及 `JSON.parse` 過濾 `__proto__`／`constructor`／`prototype`，防止同源（`shaojuchiu.github.io`）`localStorage` 遭灌爆或原型污染。
  - **PR 驗證沙箱與 SVG 安全掃描**：`scripts/verify.mjs` 執行資料檔前必靜態攔截 `__proto__`、`.constructor`、`eval`/`Function`、`require`/`child_process`/`process.*`，並以 `Object.create(null)`＋`vm.createContext(..., { codeGeneration: { strings: false, wasm: false } })`＋5 秒逾時隔離；全站 SVG 嚴禁 `<script>`、`<foreignObject>`、`on*=` 與 `javascript:`／外部 `xlink:href`。
  - **CI 最小權限**：`.github/workflows/verify.yml` 須設定 `permissions: contents: read` 與 `persist-credentials: false`；長按 2 秒家長專區定位為防幼童誤觸護欄而非加密驗證。
- **國際化開源文件待辦（`README.en.md`）**：後續補齊 `README.en.md` 時須特設 **「Adapt This Blueprint to Your Language」** 專節，說明如何替換 `assets/audio/` 短音包、向量筆順 JSON 與合法音節白名單，讓各國偏鄉教師可直接移植成日文假名、韓文拼字、泰語或本土母語離線學習站。
