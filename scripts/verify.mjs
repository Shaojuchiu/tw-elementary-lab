#!/usr/bin/env node
/**
 * 台灣國小互動學習網與注音冒險島（1–6 年級＋小一注音先修）統一自動化驗證腳本
 *
 * 用法：
 *   node scripts/verify.mjs                     # 靜態結構、資料檔 Schema、雙難度鍵、SVG <defs>、離線安全、零羞辱文案與授權檢核（CI 預設）
 *   node scripts/verify.mjs --browser           # 額外啟動本機無頭 Edge/Chrome（原生 CDP）檢查 file://、390px/768px RWD、>=56px 觸控區與 SVG getBBox()
 *   node scripts/verify.mjs --browser=bopomofo  # 僅對指定模組／頁面執行瀏覽器稽核
 */

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ALLOWED_DIFFICULTIES = new Set(['standard', 'advanced']);

const errors = [];
const warnings = [];

function fail(msg) {
  errors.push(msg);
}

function warn(msg) {
  warnings.push(msg);
}

function readText(relPath) {
  const full = path.join(ROOT, relPath);
  if (!fs.existsSync(full)) {
    fail(`[MISSING] 找不到檔案：${relPath}`);
    return null;
  }
  return fs.readFileSync(full, 'utf8');
}

function walkFiles(dir, exts, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (
      entry.name.startsWith('.') ||
      entry.name === 'node_modules' ||
      entry.name === 'scripts' ||
      entry.name === 'scratch'
    ) {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, exts, out);
    } else if (exts.includes(path.extname(entry.name).toLowerCase())) {
      out.push(full);
    }
  }
  return out;
}

function discoverHtmlPages() {
  return walkFiles(ROOT, ['.html'])
    .map((f) => path.relative(ROOT, f).replace(/\\/g, '/'))
    .sort();
}

function discoverDataScripts() {
  return walkFiles(ROOT, ['.js'])
    .map((f) => path.relative(ROOT, f).replace(/\\/g, '/'))
    .filter((rel) => /(?:^|\/)data\/[^/]+\.js$/i.test(rel))
    .sort();
}

const UNSAFE_DATA_PATTERNS = [
  { re: /\b__proto__\b/, label: '__proto__ 原型存取' },
  { re: /(?:\.|\[['"`])constructor\b/, label: '.constructor 原型鏈逃逸' },
  { re: /\b(?:eval|Function)\s*\(/, label: '動態 eval/Function 執行' },
  { re: /\brequire\s*\(/, label: 'require() 呼叫' },
  { re: /\bchild_process\b/, label: 'child_process 呼叫' },
  { re: /\bprocess\s*\.\s*(?:mainModule|env|exit|binding|dlopen)\b/, label: 'Node process 存取' },
];

function loadDataScript(relPath) {
  const code = readText(relPath);
  if (code == null) return null;
  for (const pat of UNSAFE_DATA_PATTERNS) {
    if (pat.re.test(code)) {
      fail(`[SEC-DATA] ${relPath} 偵測到高危程式碼模式（${pat.label}），已拒絕執行`);
      return null;
    }
  }
  const win = Object.create(null);
  const sandbox = Object.create(null);
  Object.assign(sandbox, {
    window: win,
    globalThis: win,
    Math,
    JSON,
    Number,
    String,
    Array,
    Object,
    Boolean,
    RegExp,
    Set,
    Map,
    parseInt,
    parseFloat,
    isNaN,
    isFinite,
  });
  const ctx = vm.createContext(sandbox, {
    codeGeneration: { strings: false, wasm: false },
  });
  try {
    vm.runInContext(code, ctx, { filename: relPath, timeout: 5000 });
  } catch (err) {
    fail(`[SYNTAX] ${relPath} 載入失敗：${err.message}`);
    return null;
  }
  const elGlobals = Object.keys(win).filter((k) => k.startsWith('TW_EL_'));
  if (elGlobals.length === 0) {
    fail(`[GLOBAL] ${relPath} 未掛載任何 window.TW_EL_* 全域變數`);
    return null;
  }
  return { globals: elGlobals, window: win };
}

function collectObjectsDeep(node, visit, seen = new Set()) {
  if (!node || typeof node !== 'object' || seen.has(node)) return;
  seen.add(node);
  visit(node);
  if (Array.isArray(node)) {
    for (const item of node) collectObjectsDeep(item, visit, seen);
  } else {
    for (const val of Object.values(node)) collectObjectsDeep(val, visit, seen);
  }
}

function extractSvgStrings(node, out = [], seen = new Set()) {
  if (typeof node === 'string') {
    if (/<svg[\s>]/i.test(node)) out.push(node);
    return out;
  }
  if (!node || typeof node !== 'object' || seen.has(node)) return out;
  seen.add(node);
  const values = Array.isArray(node) ? node : Object.values(node);
  for (const v of values) extractSvgStrings(v, out, seen);
  return out;
}

function checkSvgSecurity(svgText, sourceLabel) {
  if (/<script\b|<foreignObject\b/i.test(svgText)) {
    fail(`[SEC-SVG] ${sourceLabel} 含禁止標籤（<script> 或 <foreignObject>）`);
  }
  if (/\bon[a-z]+\s*=/i.test(svgText)) {
    fail(`[SEC-SVG] ${sourceLabel} 含行內事件處理器（on*=）`);
  }
  if (/javascript:|xlink:href\s*=\s*["']\s*https?:/i.test(svgText)) {
    fail(`[SEC-SVG] ${sourceLabel} 含禁止協定或外部 xlink:href`);
  }
}

function checkSvgDefsUniqueness(svgText, sourceLabel, globalDefsMap) {
  checkSvgSecurity(svgText, sourceLabel);
  const defsMatches = svgText.matchAll(/<defs\b[^>]*>([\s\S]*?)<\/defs>/gi);
  for (const dm of defsMatches) {
    const inner = dm[1];
    const idMatches = inner.matchAll(/\bid\s*=\s*["']([^"']+)["']/gi);
    for (const im of idMatches) {
      const id = im[1];
      if (/^(?:arrow|grad|gradient|clip|mask|shadow)\d*$/i.test(id)) {
        fail(`[SVG-DEFS] ${sourceLabel} 使用未加前綴的通用 <defs> id="${id}"`);
      }
      if (globalDefsMap.has(id) && globalDefsMap.get(id) !== sourceLabel) {
        fail(`[SVG-DEFS] <defs> id="${id}" 重複出現於 ${globalDefsMap.get(id)} 與 ${sourceLabel}`);
      } else {
        globalDefsMap.set(id, sourceLabel);
      }
    }
  }
}

function validateQuestionItem(q, label) {
  if (!q || typeof q !== 'object') return;
  if (typeof q.difficulty === 'string' && !ALLOWED_DIFFICULTIES.has(q.difficulty)) {
    fail(`[DIFFICULTY] ${label} 使用非國小雙難度鍵 "${q.difficulty}"（僅允許 standard | advanced）`);
  }
  const serialized = JSON.stringify(q);
  if (/\bNaN\b|"NaN"|undefined/.test(serialized)) {
    fail(`[DATA-NAN] ${label} 含 NaN 或 undefined`);
  }
  if (Array.isArray(q.options) && q.options.length >= 2) {
    const texts = q.options.map((o) => (typeof o === 'string' ? o.trim() : String(o?.text ?? o?.label ?? '').trim()));
    if (new Set(texts).size !== texts.length) {
      fail(`[OPTIONS-DUP] ${label} 出現重複選項：${texts.join(' | ')}`);
    }
  }
}

function verifyStaticAndData() {
  console.log('=== 1. 開源與專案骨架檢核 ===');
  for (const reqFile of ['README.md', 'LICENSE', 'LICENSE-CONTENT.md', 'AGENTS.md', 'SKILL.md', '.gitignore']) {
    if (!fs.existsSync(path.join(ROOT, reqFile))) {
      fail(`[OSS] 缺少必要檔案：${reqFile}`);
    }
  }
  console.log('  [OK] 核心專案與雙軌非商業授權文件齊備');

  console.log('\n=== 2. 模組資料檔（data/*.js）語法、雙難度與 SVG <defs> 檢核 ===');
  const dataScripts = discoverDataScripts();
  const globalDefsMap = new Map();
  let totalQuestions = 0;
  let totalSvgs = 0;

  if (dataScripts.length === 0) {
    console.log('  [INFO] 目前尚無模組 data/*.js（Phase 1 建置後將自動納入全量驗收）');
  } else {
    for (const rel of dataScripts) {
      const loaded = loadDataScript(rel);
      if (!loaded) continue;
      let fileQuestions = 0;
      let fileSvgs = 0;

      for (const gName of loaded.globals) {
        const val = loaded.window[gName];
        collectObjectsDeep(val, (obj) => {
          if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
            if ('options' in obj || 'answer' in obj || 'difficulty' in obj) {
              fileQuestions++;
              validateQuestionItem(obj, `${rel}:${gName}#${obj.id || fileQuestions}`);
            }
          }
        });
        const svgs = extractSvgStrings(val);
        fileSvgs += svgs.length;
        svgs.forEach((svg, idx) => checkSvgDefsUniqueness(svg, `${rel}:${gName}#svg${idx + 1}`, globalDefsMap));

        if (gName === 'TW_EL_AUDIO_MANIFEST' && val && typeof val === 'object') {
          const modRoot = path.dirname(path.dirname(path.join(ROOT, rel)));
          const entries = Object.entries(val);
          if (entries.length === 0) {
            fail(`[AUDIO-MANIFEST] ${rel} 掛載空的 TW_EL_AUDIO_MANIFEST`);
          }
          for (const [k, audioRel] of entries) {
            if (typeof audioRel !== 'string' || !audioRel.trim()) {
              fail(`[AUDIO-MANIFEST] ${rel} 鍵 "${k}" 路徑無效`);
              continue;
            }
            const candidateMod = path.resolve(modRoot, audioRel);
            const candidateRoot = path.resolve(ROOT, audioRel);
            const target = fs.existsSync(candidateMod) ? candidateMod : candidateRoot;
            if (!fs.existsSync(target)) {
              fail(`[AUDIO-MISSING] ${rel} 找不到音檔 ${audioRel}（key=${k}）`);
            } else if (fs.statSync(target).size <= 0) {
              fail(`[AUDIO-EMPTY] ${rel} 音檔為空（0 bytes）：${audioRel}（key=${k}）`);
            }
          }
        }

        if (gName === 'TW_EL_BOPOMOFO_MOE_GLYPHS' && val && typeof val === 'object') {
          const glyphKeys = Object.keys(val);
          if (glyphKeys.length !== 37) {
            fail(`[MOE-GLYPHS] ${rel} 應包含 37 個注音字形，實際為 ${glyphKeys.length}`);
          }
          for (const gk of glyphKeys) {
            const g = val[gk];
            if (!g || !Array.isArray(g.strokes) || g.strokes.length === 0) {
              fail(`[MOE-GLYPHS] ${rel} 字形 "${gk}" 缺少非空 strokes 陣列`);
              continue;
            }
            g.strokes.forEach((st, idx) => {
              if (!st || typeof st.outline !== 'string' || !st.outline.trim()) {
                fail(`[MOE-GLYPHS] ${rel} 字形 "${gk}" 第 ${idx + 1} 筆缺少非空 outline`);
              }
              if (!st || !Array.isArray(st.track) || st.track.length < 2) {
                fail(`[MOE-GLYPHS] ${rel} 字形 "${gk}" 第 ${idx + 1} 筆缺少有效 track（至少 2 點）`);
              }
            });
          }
        }
      }

      totalQuestions += fileQuestions;
      totalSvgs += fileSvgs;
      console.log(`  [OK] ${rel.padEnd(32)} globals=[${loaded.globals.join(', ')}] items=${fileQuestions} svgs=${fileSvgs}`);
    }
    console.log(`  合計：dataFiles=${dataScripts.length}, itemsChecked=${totalQuestions}, svgs=${totalSvgs}`);
  }

  console.log('\n=== 3. 離線安全、零紅叉羞辱、斷鏈與雙軌授權頁尾檢核 ===');
  const allCodeFiles = walkFiles(ROOT, ['.html', '.js', '.css']);
  const externalCdnRe = /(?:<script[^>]+src|<link[^>]+href)\s*=\s*["']https?:\/\//i;
  const cdnHostRe = /fonts\.googleapis\.com|cdn\.jsdelivr\.net|unpkg\.com|cdnjs\.cloudflare\.com/i;
  const localPathRe = /(?:[A-Za-z]:\\(?:Users|我的雲端硬碟|Windows|Program Files)|file:\/\/\/[A-Za-z]:)/i;
  const shamePatterns = [
    { re: /❌/, label: '紅叉符號 ❌' },
    { re: /答錯了|你錯了|不及格|(?<!\d)0\s*分/, label: '負面羞辱字眼' },
  ];

  for (const full of allCodeFiles) {
    const rel = path.relative(ROOT, full).replace(/\\/g, '/');
    const txt = fs.readFileSync(full, 'utf8');
    if (externalCdnRe.test(txt) || cdnHostRe.test(txt)) {
      fail(`[OFFLINE] ${rel} 含外部 CDN 或網路資源參照`);
    }
    if (localPathRe.test(txt)) {
      fail(`[PATH-LEAK] ${rel} 含本機絕對路徑`);
    }
    if (!txt.includes('verify-allow-shame')) {
      for (const pat of shamePatterns) {
        if (pat.re.test(txt)) {
          fail(`[CHILD-UX] ${rel} 偵測到「${pat.label}」，違反零紅叉防挫敗紅線`);
        }
      }
    }
    if (/new\s+SpeechSynthesisUtterance\b/.test(txt) && !/\.lang\s*=/.test(txt)) {
      fail(`[AUDIO-LANG] ${rel} 建立 SpeechSynthesisUtterance 但未明確設定 .lang（易誤用系統預設或機械音引擎）`);
    }
    if (rel.endsWith('.html')) {
      const svgBlocks = txt.match(/<svg[\s\S]*?<\/svg>/gi) || [];
      svgBlocks.forEach((svg, idx) => checkSvgDefsUniqueness(svg, `${rel}#svg${idx + 1}`, globalDefsMap));
    }
  }

  const htmlPages = discoverHtmlPages();
  for (const page of htmlPages) {
    const html = readText(page);
    if (!html) continue;
    if (!html.includes('PolyForm Noncommercial 1.0.0') || !html.includes('CC BY-NC-SA 4.0')) {
      fail(`[LICENSE-FOOTER] ${page} 缺少雙軌非商業授權聲明（PolyForm Noncommercial 1.0.0 + CC BY-NC-SA 4.0）`);
    }
    if (!/http-equiv\s*=\s*["']Content-Security-Policy["']/i.test(html)) {
      fail(`[SEC-CSP] ${page} 缺少 Content-Security-Policy <meta> 防線`);
    }
    if (/<script(?![^>]*\bsrc\s*=)[^>]*>[\s\S]*?<\/script>/i.test(html)) {
      fail(`[SEC-CSP] ${page} 含行內 <script>，違反嚴格 script-src 'self' 政策`);
    }
    const baseDir = path.dirname(path.join(ROOT, page));
    const assetMatches = html.matchAll(/(?:href|src)\s*=\s*["']((?:\.\.?\/|[^"'#:]+?)[^"'?#]*)["']/gi);
    for (const m of assetMatches) {
      const ref = m[1];
      if (/^(?:https?:|mailto:|tel:|data:|javascript:|#)/i.test(ref)) continue;
      const target = path.resolve(baseDir, ref.split(/[?#]/)[0]);
      if (!fs.existsSync(target)) {
        fail(`[BROKEN-LINK] ${page} 相對資源或連結不存在：${ref}`);
      }
    }
  }

  console.log(`  已掃描 ${allCodeFiles.length} 個程式碼檔案、${htmlPages.length} 個 HTML 頁面。`);
}

function findBrowserExecutable() {
  const candidates = process.platform === 'win32'
    ? [
        'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
        'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
        'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
      ]
    : ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge'];
  return candidates.find((p) => fs.existsSync(p)) || null;
}

function fetchJson(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let body = '';
      res.on('data', (c) => (body += c));
      res.on('end', () => {
        try {
          resolve(JSON.parse(body));
        } catch (e) {
          reject(e);
        }
      });
    }).on('error', reject);
  });
}

async function waitForCdp(port, timeoutMs = 10000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const list = await fetchJson(`http://127.0.0.1:${port}/json/list`);
      const page = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
      if (page) return page;
    } catch (_) {}
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('CDP 連線逾時');
}

async function verifyInBrowser(targetList) {
  console.log('\n=== 4. 無頭瀏覽器 E2E 稽核（file://、390px/768px RWD、>=56px 觸控區、SVG getBBox()） ===');
  const pages = targetList.length
    ? targetList.map((t) => {
        const clean = t.replace(/\/+$/, '');
        if (clean === 'index' || clean === 'index.html') return 'index.html';
        if (clean.endsWith('.html')) return clean;
        return `${clean}/index.html`;
      })
    : discoverHtmlPages();

  if (pages.length === 0) {
    console.log('  [INFO] 目前尚無 HTML 頁面可執行瀏覽器稽核（Phase 1 落盤後自動啟用）');
    return;
  }

  const exe = findBrowserExecutable();
  if (!exe) {
    warn('[BROWSER] 找不到本機 Edge/Chrome，略過瀏覽器檢查');
    return;
  }
  if (typeof WebSocket === 'undefined') {
    warn('[BROWSER] 當前 Node 版本不支援內建 WebSocket（需 Node 22+），略過瀏覽器檢查');
    return;
  }

  const port = 9433 + Math.floor(Math.random() * 400);
  const userDataDir = path.join(process.env.TEMP || '/tmp', `tw_el_verify_${Date.now()}`);
  const proc = spawn(exe, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${userDataDir}`,
    'about:blank',
  ], { stdio: 'ignore' });

  let ws;
  try {
    const pageTarget = await waitForCdp(port);
    ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.addEventListener('open', resolve, { once: true });
      ws.addEventListener('error', reject, { once: true });
    });

    let seq = 1;
    const pending = new Map();
    const consoleErrors = [];
    const externalReqs = [];

    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(String(ev.data));
      if (msg.id && pending.has(msg.id)) {
        const { resolve, reject } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      } else if (msg.method === 'Runtime.exceptionThrown') {
        consoleErrors.push(msg.params?.exceptionDetails?.text || 'Runtime exception');
      } else if (msg.method === 'Log.entryAdded' && msg.params?.entry?.level === 'error') {
        consoleErrors.push(msg.params.entry.text);
      } else if (msg.method === 'Network.requestWillBeSent') {
        const u = msg.params?.request?.url || '';
        if (/^https?:\/\//i.test(u)) externalReqs.push(u);
      }
    });

    const send = (method, params = {}) =>
      new Promise((resolve, reject) => {
        const id = seq++;
        pending.set(id, { resolve, reject });
        ws.send(JSON.stringify({ id, method, params }));
      });

    await send('Page.enable');
    await send('Runtime.enable');
    await send('Log.enable');
    await send('Network.enable');

    const viewports = [
      { label: '390px', width: 390, height: 844, mobile: true },
      { label: '768px', width: 768, height: 1024, mobile: true },
    ];

    for (const relPage of pages) {
      const fullPath = path.join(ROOT, relPage);
      if (!fs.existsSync(fullPath)) {
        fail(`[BROWSER-MISSING] 找不到目標頁面：${relPage}`);
        continue;
      }

      for (const vp of viewports) {
        consoleErrors.length = 0;
        externalReqs.length = 0;

        await send('Emulation.setDeviceMetricsOverride', {
          width: vp.width,
          height: vp.height,
          deviceScaleFactor: 2,
          mobile: vp.mobile,
        });

        await send('Page.navigate', { url: pathToFileURL(fullPath).href });
        await new Promise((r) => setTimeout(r, 850));

        const evalRes = await send('Runtime.evaluate', {
          returnByValue: true,
          expression: `(() => {
            const docW = document.documentElement.clientWidth;
            const scrollW = document.documentElement.scrollWidth;
            const overflowEls = [];
            let hiddenVisible = 0;
            const smallTouchTargets = [];

            for (const el of document.querySelectorAll('body *')) {
              const st = getComputedStyle(el);
              if (el.hasAttribute('hidden') && st.display !== 'none') hiddenVisible++;
              if (st.display === 'none' || st.visibility === 'hidden') continue;
              const r = el.getBoundingClientRect();
              if (r.width <= 0 || r.height <= 0) continue;

              if (r.right > docW + 2) {
                let p = el.parentElement;
                let insideScroll = false;
                while (p && p !== document.body) {
                  const pst = getComputedStyle(p);
                  if (/(auto|scroll)/.test(pst.overflowX) && p.getBoundingClientRect().right <= docW + 2) {
                    insideScroll = true;
                    break;
                  }
                  p = p.parentElement;
                }
                if (!insideScroll) {
                  overflowEls.push(el.tagName.toLowerCase() + '(' + Math.round(r.right) + ')');
                }
              }

              const isInteractive = el.matches('button, [role="button"], [data-child-touch]');
              const isParentOnly = el.closest('[data-parent-only="true"], .parent-gate-panel, footer');
              if (isInteractive && !isParentOnly && (r.width < 55.5 || r.height < 55.5)) {
                smallTouchTargets.push((el.textContent || el.getAttribute('aria-label') || el.tagName).trim().slice(0, 12) + '(' + Math.round(r.width) + 'x' + Math.round(r.height) + ')');
              }
            }

            // SVG getBBox() 零重疊與零裁切檢測
            let svgOverlaps = 0;
            let svgClips = 0;
            for (const svg of document.querySelectorAll('svg')) {
              const st = getComputedStyle(svg);
              if (st.display === 'none' || st.visibility === 'hidden') continue;
              const vb = svg.viewBox && svg.viewBox.baseVal;
              if (!vb || vb.width <= 0 || vb.height <= 0) continue;
              const boxes = [];
              for (const t of svg.querySelectorAll('text')) {
                const tst = getComputedStyle(t);
                if (tst.display === 'none' || tst.visibility === 'hidden' || tst.opacity === '0') continue;
                try {
                  const b = t.getBBox();
                  if (b.width <= 0 || b.height <= 0) continue;
                  if (b.x < vb.x - 2 || b.y < vb.y - 2 || b.x + b.width > vb.x + vb.width + 2 || b.y + b.height > vb.y + vb.height + 2) {
                    svgClips++;
                  }
                  for (const prev of boxes) {
                    const ox = Math.min(b.x + b.width, prev.x + prev.width) - Math.max(b.x, prev.x);
                    const oy = Math.min(b.y + b.height, prev.y + prev.height) - Math.max(b.y, prev.y);
                    if (ox > 2 && oy > 2) svgOverlaps++;
                  }
                  boxes.push(b);
                } catch (_) {}
              }
            }

            // 檢查互動描紅 Canvas 是否鎖定 touch-action: none（確保手機手指／滑鼠／觸控筆皆不誤捲）
            const badTouchCanvases = [];
            for (const cv of document.querySelectorAll('canvas[data-drawable="true"], canvas.trace-canvas, canvas.writing-canvas')) {
              const cst = getComputedStyle(cv);
              if (cst.display === 'none' || cst.visibility === 'hidden') continue;
              if (cst.touchAction !== 'none') {
                badTouchCanvases.push(cv.id || cv.className || 'canvas');
              }
            }

            const bodyText = document.body ? document.body.innerText : '';
            const dupMatch = bodyText.match(/([\\u4e00-\\u9fffA-Za-z0-9]{2,6})\\s+\\1/);

            return {
              docW,
              scrollW,
              overflowCount: overflowEls.length,
              overflowSample: overflowEls.slice(0, 5),
              hiddenVisible,
              smallTouchCount: smallTouchTargets.length,
              smallTouchSample: smallTouchTargets.slice(0, 5),
              svgOverlaps,
              svgClips,
              badTouchCanvases,
              dupWord: dupMatch ? dupMatch[0] : null,
            };
          })()`,
        });

        const info = evalRes?.result?.value || {};
        if (consoleErrors.length > 0) fail(`[BROWSER-ERR] ${relPage} (${vp.label}) Console 錯誤：${consoleErrors.join(' | ')}`);
        if (externalReqs.length > 0) fail(`[BROWSER-NET] ${relPage} (${vp.label}) 發出外部請求：${externalReqs.join(', ')}`);
        if (info.hiddenVisible > 0) fail(`[BROWSER-HIDDEN] ${relPage} (${vp.label}) 有 ${info.hiddenVisible} 個 [hidden] 元件仍佔位`);
        if (info.scrollW > info.docW + 2 || info.overflowCount > 0) {
          fail(`[BROWSER-RWD] ${relPage} (${vp.label}) 水平溢位：scrollW=${info.scrollW}/${info.docW} (${(info.overflowSample || []).join(', ')})`);
        }
        if (info.smallTouchCount > 0) {
          fail(`[BROWSER-TOUCH] ${relPage} (${vp.label}) 兒童按鈕小於 56×56px：${(info.smallTouchSample || []).join(', ')}`);
        }
        if (info.svgOverlaps > 0 || info.svgClips > 0) {
          fail(`[BROWSER-SVG] ${relPage} (${vp.label}) SVG getBBox 違規：overlaps=${info.svgOverlaps}, clips=${info.svgClips}`);
        }
        if (Array.isArray(info.badTouchCanvases) && info.badTouchCanvases.length > 0) {
          fail(`[BROWSER-CANVAS] ${relPage} (${vp.label}) 描紅 Canvas 缺少 touch-action: none（手機手指會誤捲）：${info.badTouchCanvases.join(', ')}`);
        }
        if (info.dupWord) {
          warn(`[BROWSER-DUPWORD] ${relPage} (${vp.label}) 疑似拼接重詞：「${info.dupWord}」`);
        }

        if (
          consoleErrors.length === 0 &&
          externalReqs.length === 0 &&
          info.hiddenVisible === 0 &&
          info.scrollW <= info.docW + 2 &&
          info.overflowCount === 0 &&
          info.smallTouchCount === 0 &&
          info.svgOverlaps === 0 &&
          info.svgClips === 0 &&
          (!info.badTouchCanvases || info.badTouchCanvases.length === 0)
        ) {
          console.log(`  [PASS] ${relPage.padEnd(22)} ${vp.label} scrollW=${info.scrollW}/${info.docW}, touch>=56px, svg=0/0, err=0`);
        }
      }
    }
  } finally {
    try { ws?.close(); } catch (_) {}
    try { proc.kill(); } catch (_) {}
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch (_) {}
  }
}

async function main() {
  verifyStaticAndData();

  const browserArg = process.argv.find((a) => a === '--browser' || a.startsWith('--browser='));
  if (browserArg) {
    const list = browserArg.includes('=')
      ? browserArg.split('=')[1].split(',').map((s) => s.trim()).filter(Boolean)
      : [];
    await verifyInBrowser(list);
  }

  console.log('\n=== 驗證總結 ===');
  if (warnings.length) {
    console.log(`警告（${warnings.length}）：`);
    warnings.forEach((w) => console.log('  !', w));
  }
  if (errors.length) {
    console.error(`失敗（${errors.length}）：`);
    errors.forEach((e) => console.error('  ✗', e));
    process.exit(1);
  }
  console.log('ALL CHECKS PASSED (0 FAIL)');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
