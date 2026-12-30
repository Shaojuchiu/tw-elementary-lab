# Security Policy（安全性與隱私保護政策）

## 官方正版網址
- **小學互動（Grades 1–6＋小一注音先修）**：https://shaojuchiu.github.io/tw-elementary-lab/
- **姊妹專案・國高中互動（Grades 7–12）**：https://shaojuchiu.github.io/tw-highschool-lab/
- 本站為 **100% 純前端離線專案**，免費、無廣告、免註冊、零追蹤器；若看到要求付費、登入帳號或夾帶廣告的站點，皆非官方版本。

## 內建資安與兒童隱私防線
1. **瀏覽器級嚴格 CSP（零外部連線）**：所有正式 HTML 頁面強制宣告 `<meta http-equiv="Content-Security-Policy">`（`default-src 'none'; script-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'`），禁止行內 `<script>` 與任何網路外傳請求，確保兒童學習紀錄與家長自訂聽寫清單 100% 留存於本機裝置。
2. **本機儲存與 JSON 備份加固**：`shared/storage.js` 對 `importBackupJson()` 實施鍵名白名單（僅限 `tw_el_*` 合法鍵）、容量上限（256 KB／40 鍵／單鍵 64 KB）與 `JSON.parse` 原型污染過濾（剔除 `__proto__`、`constructor`、`prototype`），前端選檔前亦先攔截超過 256 KB 之檔案，防範惡意備份檔造成同源 `localStorage` 配額耗盡（DoS）。
3. **防第三方 iframe 盜框與語音隱私透明**：`shared/storage.js` 內建 `window.top !== window.self` 偵測橫幅，防止第三方網站以 `<iframe>` 盜嵌本站並夾帶外部廣告；家長自訂聽寫區亦明確提醒勿輸入姓名／電話等個資（線上自然人聲由瀏覽器系統語音服務合成，純離線請選本機人聲）。
4. **供應鏈與 PR 自動化防線**：
   - `scripts/verify.mjs` 載入資料檔前先攔截高危逃逸語法（`__proto__`、`.constructor`、`eval`/`Function`、`require`/`child_process`/`process.*`），並以 `Object.create(null)`＋V8 `codeGeneration: { strings: false, wasm: false }`＋5 秒逾時隔離 `node:vm` 執行環境。
   - 全站所有內嵌 `<svg>` 皆經自動化掃描禁止 `<script>`、`<foreignObject>`、`on*=` 事件與 `javascript:`／外部 `xlink:href`。
   - GitHub Actions CI（`.github/workflows/verify.yml`）採最小權限 `permissions: contents: read` 與 `persist-credentials: false`。
5. **家長共學鎖定位**：長按 2 秒「家長專區」屬於防幼童誤觸之 UX 護欄，並非加密存取控制；請勿將機密資訊存於自訂聽寫清單或公開分享匯出的 JSON 備份檔。

## 漏洞通報方式
若發現任何 XSS、CSP 繞過、SVG 注入、資料檔逃逸或隱私疑慮，**請勿直接公開張貼於公開 Issue**：
- 請透過 GitHub 倉庫的 **Security → Advisories → Report a vulnerability**（Private Vulnerability Reporting）私密通報；若該功能尚未開啟，請先開一個不含攻擊細節的 Issue 聯繫維護者（`Shaojuchiu`）索取私密聯繫方式。
- 收到通報後將優先於 7 日內確認並修補。
