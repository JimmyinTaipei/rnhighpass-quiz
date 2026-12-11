// C2 表格合併的核心函式(docs/archive/specs-2026-12/table-merge.md)。純函式＋檔案讀取，CLI 在 scripts/table-merge.mjs。
//
// 兩種表格：
//   PDF 表：多保命護理分章/tables/<科目>/*.json(table_id、title、headers、rows、apply_to_ids)
//   網頁表：content/knowledge/**/*.md 的 :::table{#kb-… title="…"} 容器
// 合併後一對表格「正規化後逐格相同」；主檔(primary)之後只改那一邊，另一邊由 apply 產生。

import fs from "node:fs";
import path from "node:path";

export const QUIZ_ROOT = path.resolve(import.meta.dirname, "../..");
export const KNOWLEDGE_DIR = path.join(QUIZ_ROOT, "content/knowledge");
export const CHAPTER_ROOT = path.resolve(QUIZ_ROOT, process.env.CHAPTER_REPO ?? "../../多保命護理分章");
export const TABLES_DIR = path.join(CHAPTER_ROOT, "tables");
export const LEDGER_PATH = path.join(TABLES_DIR, "merge-ledger.json");
export const PAIRS_PATH = path.join(QUIZ_ROOT, "src/data/table-pairs.json");
// 快照與報告不能放在 tables/ 底下(同步腳本會把子資料夾裡的 .json 當表格讀)
export const WORK_DIR = path.join(CHAPTER_ROOT, "analysis/table-merge");
export const SNAPSHOT_DIR = path.join(WORK_DIR, "snapshots");

// ===== 儲存格文字 =====

/**
 * 依 | 切儲存格。略過 \| 、[[…]] 連結裡的 |、`code` 裡的 |。
 * 回傳去掉頭尾空白的儲存格原文(保留粗體與連結語法)。
 */
export function splitRow(line) {
  let s = line.trim();
  if (s.startsWith("|")) s = s.slice(1);
  if (s.endsWith("|") && !s.endsWith("\\|")) s = s.slice(0, -1);
  const cells = [];
  let cur = "";
  let link = 0;
  let code = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === "\\" && s[i + 1] === "|") {
      cur += "\\|";
      i++;
      continue;
    }
    if (!code && s.startsWith("[[", i)) {
      link++;
      cur += "[[";
      i++;
      continue;
    }
    if (!code && link > 0 && s.startsWith("]]", i)) {
      link--;
      cur += "]]";
      i++;
      continue;
    }
    if (ch === "`") code = !code;
    if (ch === "|" && link === 0 && !code) {
      cells.push(cur.trim());
      cur = "";
      continue;
    }
    cur += ch;
  }
  cells.push(cur.trim());
  return cells;
}

/** 連結 → 顯示文字。titles 用來查 [[slug]]、[[slug#id]] 沒寫文字時的頁面／段落標題 */
export function linkText(cell, titles) {
  return cell
    .replace(/!?\[\[([^\]|]+?)(?:\\?\|([^\]]+))?\]\]/g, (_, target, label) => {
      if (label) return label;
      const t = titles?.get(target.trim());
      return t ?? target.trim();
    })
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
}

/** 儲存格換行統一成 <br>(PDF 端兩種都吃，網頁端只能用 <br>) */
const BR_RE = /<br\s*\/?>|\n/g;

/** 相同判定用：去粗體、連結留文字、換行統一、去掉全半形空白、\| 還原 */
export function normalizeCell(cell, titles) {
  return linkText(String(cell ?? ""), titles)
    .replace(/\\\|/g, "|")
    .replace(/\*\*/g, "")
    .replace(BR_RE, "⏎")
    .replace(/[\s　]+/g, "");
}

/** 網頁儲存格 → PDF 儲存格：連結留文字、保留粗體、換行用 <br>、\| 還原 */
export function kbCellToPdf(cell, titles) {
  return linkText(cell, titles).replace(/\\\|/g, "|").replace(BR_RE, "<br>").trim();
}

/** PDF 儲存格 → 網頁儲存格：換行用 <br>、| 跳脫 */
export function pdfCellToKb(cell) {
  return String(cell ?? "")
    .replace(BR_RE, "<br>")
    .replace(/(?<!\\)\|/g, "\\|")
    .trim();
}

// ===== 讀取 =====

/** 網頁表格標題(頁面／段落)查表：index.json 的 articles 與 sections */
export function loadLinkTitles() {
  const idx = JSON.parse(fs.readFileSync(path.join(QUIZ_ROOT, "src/data/knowledge/index.json"), "utf8"));
  const titles = new Map();
  for (const [slug, a] of Object.entries(idx.articles)) titles.set(slug, a.title);
  for (const [key, s] of Object.entries(idx.sections)) titles.set(key, s.title);
  return titles;
}

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (e.name.endsWith(".md") && e.name !== "README.md") out.push(p);
  }
  return out;
}

const CONTAINER_RE = /^(\s*):::table\{#(kb-[a-z0-9-]+)([^}]*)\}\s*$/;

/**
 * 解析單一 Markdown 檔裡的表格容器。
 * 回傳 { id, title, source, file, slug, indent, tableStart, tableEnd(不含), headers, rows }
 * tableStart／tableEnd 是表格本體(表頭到最後一列)在檔案中的行號(0 起)
 */
export function parseKbTablesInText(text, file = "") {
  const lines = text.split("\n");
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(CONTAINER_RE);
    if (!m) continue;
    const [, indent, id, attrs] = m;
    const title = attrs.match(/title="([^"]*)"/)?.[1] ?? "";
    const source = attrs.match(/source="([^"]*)"/)?.[1] ?? null;
    let j = i + 1;
    while (j < lines.length && !lines[j].trim()) j++;
    const start = j;
    while (j < lines.length && lines[j].trim().startsWith("|")) j++;
    const body = lines.slice(start, j);
    if (body.length < 2) continue;
    const headers = splitRow(body[0]);
    const rows = body.slice(2).map(splitRow);
    out.push({
      id,
      title,
      source,
      file,
      slug: path.basename(file, ".md"),
      indent,
      align: body[1],
      tableStart: start,
      tableEnd: j,
      headers,
      rows,
    });
  }
  return out;
}

export function loadKbTables() {
  const map = new Map();
  for (const file of walk(KNOWLEDGE_DIR)) {
    for (const t of parseKbTablesInText(fs.readFileSync(file, "utf8"), file)) map.set(t.id, t);
  }
  return map;
}

/** PDF 表：table_id → { file, subject, data } */
export function loadPdfTables() {
  const map = new Map();
  for (const subject of fs.readdirSync(TABLES_DIR, { withFileTypes: true })) {
    if (!subject.isDirectory() || !/^\d\d_/.test(subject.name)) continue;
    const dir = path.join(TABLES_DIR, subject.name);
    for (const f of fs.readdirSync(dir).filter((n) => n.endsWith(".json")).sort()) {
      const file = path.join(dir, f);
      const data = JSON.parse(fs.readFileSync(file, "utf8"));
      if (data.table_id) map.set(data.table_id, { file, subject: subject.name, data });
    }
  }
  return map;
}

export function loadLedger() {
  if (!fs.existsSync(LEDGER_PATH)) return { pairs: [] };
  return JSON.parse(fs.readFileSync(LEDGER_PATH, "utf8"));
}

export function saveLedger(ledger) {
  ledger.pairs.sort((a, b) => a.pdf.localeCompare(b.pdf));
  fs.writeFileSync(LEDGER_PATH, `${JSON.stringify(ledger, null, 2)}\n`);
}

// ===== 比對 =====

/**
 * 先找完全相同，再依字詞重疊找最像的(貪婪)，回傳 a 的 index → b 的 index。
 * keyA／keyB 是用來判斷「相同」的字串，textA／textB 是用來算相似度的文字
 */
function align(keyA, keyB, textA, textB, minSim, byOrder = false) {
  const map = new Map();
  const usedB = new Set();
  keyA.forEach((k, i) => {
    const j = keyB.findIndex((kb, jj) => kb === k && !usedB.has(jj));
    if (j >= 0) {
      map.set(i, j);
      usedB.add(j);
    }
  });
  const ga = textA.map(grams);
  const gb = textB.map(grams);
  const ka = keyA.map(grams);
  const kb = keyB.map(grams);
  const pairs = [];
  keyA.forEach((_, i) => {
    if (map.has(i)) return;
    keyB.forEach((_, j) => {
      if (usedB.has(j)) return;
      // 名稱(列的第一欄／欄名)像就算，其次看整列文字
      const sim = Math.max(overlap(ka[i], kb[j]), 0.9 * overlap(ga[i], gb[j]));
      if (sim >= minSim) pairs.push([sim, i, j]);
    });
  });
  pairs.sort((x, y) => y[0] - x[0]);
  for (const [, i, j] of pairs) {
    if (map.has(i) || usedB.has(j)) continue;
    map.set(i, j);
    usedB.add(j);
  }
  // 剩下沒對上的數量相同(例如網頁表第一欄是編號)：照順序配對
  const restA = keyA.map((_, i) => i).filter((i) => !map.has(i));
  const restB = keyB.map((_, j) => j).filter((j) => !usedB.has(j));
  if (byOrder && restA.length > 0 && restA.length === restB.length) restA.forEach((i, k) => map.set(i, restB[k]));
  return map;
}

/**
 * 一對表格正規化後的差異。same 是嚴格判定(check 用)：表頭與每一格依位置逐格相同。
 * 其餘欄位給人看：欄依表頭、列依第一欄(不同時改用整列文字相似度)對齊，
 * 回傳 { same, headerDiff, renamedCols, onlyPdfCols, onlyKbCols, renamedRows, onlyPdfRows, onlyKbRows, cellDiffs, orderDiff }
 */
export function diffTables(pdf, kb, titles) {
  const n = (c) => normalizeCell(c, titles);
  const ph = pdf.headers.map(n);
  const kh = kb.headers.map(n);
  const pr = pdf.rows.map((r) => r.map(n));
  const kr = kb.rows.map((r) => r.map(n));

  const same =
    ph.length === kh.length &&
    ph.every((h, i) => h === kh[i]) &&
    pr.length === kr.length &&
    pr.every((r, i) => r.length === kr[i].length && r.every((c, j) => c === kr[i][j]));

  const colMap = align(ph, kh, ph, kh, 0.4);
  const rowMap = align(
    pr.map((r) => r[0]),
    kr.map((r) => r[0]),
    pr.map((r) => r.join(" ")),
    kr.map((r) => r.join(" ")),
    0.35,
    true,
  );
  const mappedKbCols = new Set(colMap.values());
  const mappedKbRows = new Set(rowMap.values());
  const plain = (c) => linkText(String(c ?? ""), titles).replace(/\*\*/g, "").replace(BR_RE, " ");

  const renamedCols = [...colMap].filter(([i, j]) => ph[i] !== kh[j]).map(([i, j]) => ({ pdf: plain(pdf.headers[i]), kb: plain(kb.headers[j]) }));
  const onlyPdfCols = pdf.headers.filter((_, i) => !colMap.has(i)).map(plain);
  const onlyKbCols = kb.headers.filter((_, j) => !mappedKbCols.has(j)).map(plain);
  const renamedRows = [...rowMap].filter(([i, j]) => pr[i][0] !== kr[j][0]).map(([i, j]) => ({ pdf: plain(pdf.rows[i][0]), kb: plain(kb.rows[j][0]) }));
  const onlyPdfRows = pdf.rows.filter((_, i) => !rowMap.has(i)).map((r) => plain(r[0]));
  const onlyKbRows = kb.rows.filter((_, j) => !mappedKbRows.has(j)).map((r) => plain(r[0]));

  const cellDiffs = [];
  for (const [pi, ki] of rowMap) {
    for (const [pc, kc] of colMap) {
      if ((pr[pi][pc] ?? "") !== (kr[ki][kc] ?? "")) {
        cellDiffs.push({
          row: plain(pdf.rows[pi][0]),
          col: plain(pdf.headers[pc]),
          pdf: plain(pdf.rows[pi][pc]),
          kb: plain(kb.rows[ki][kc]),
        });
      }
    }
  }
  const headerDiff = !(ph.length === kh.length && ph.every((h, i) => h === kh[i]));
  const orderDiff =
    !same &&
    onlyPdfCols.length + onlyKbCols.length + onlyPdfRows.length + onlyKbRows.length + cellDiffs.length === 0 &&
    renamedCols.length + renamedRows.length === 0;
  // 報告標色用的位置
  const idx = {
    pdfCols: new Set(pdf.headers.map((_, i) => i).filter((i) => !colMap.has(i))),
    kbCols: new Set(kb.headers.map((_, j) => j).filter((j) => !mappedKbCols.has(j))),
    pdfRows: new Set(pdf.rows.map((_, i) => i).filter((i) => !rowMap.has(i))),
    kbRows: new Set(kb.rows.map((_, j) => j).filter((j) => !mappedKbRows.has(j))),
  };
  return { same, headerDiff, renamedCols, onlyPdfCols, onlyKbCols, renamedRows, onlyPdfRows, onlyKbRows, cellDiffs, orderDiff, idx };
}

// ===== 轉換 =====

/** 方向 A：網頁表 → PDF JSON 的 headers／rows */
export function kbToPdf(kb, titles) {
  return {
    headers: kb.headers.map((c) => kbCellToPdf(c, titles)),
    rows: kb.rows.map((r) => r.map((c) => kbCellToPdf(c, titles))),
  };
}

/**
 * 方向 B：PDF JSON → 網頁表格本體的行。
 * 文字沒變的格保留原網頁格(連結、粗體)；變了的格用 PDF 文字並列入 changed，請人補回連結與粗體。
 */
export function pdfToKbLines(pdf, kb, titles) {
  const n = (c) => normalizeCell(c, titles);
  const kbCells = new Map();
  kb.headers.forEach((c) => kbCells.set(`h:${n(c)}`, c));
  kb.rows.forEach((r) => r.forEach((c) => kbCells.set(`c:${n(c)}`, c)));
  const changed = [];
  const pick = (cell, prefix, where) => {
    const keep = kbCells.get(`${prefix}:${n(cell)}`);
    if (keep != null) return keep;
    changed.push({ where, text: cell });
    return pdfCellToKb(cell);
  };
  const header = pdf.headers.map((c, i) => pick(c, "h", `表頭第 ${i + 1} 欄`));
  const rows = pdf.rows.map((r, ri) => r.map((c, ci) => pick(c, "c", `第 ${ri + 1} 列第 ${ci + 1} 欄`)));
  const line = (cells) => `${kb.indent}| ${cells.join(" | ")} |`;
  const align =
    kb.headers.length === pdf.headers.length ? kb.align : `${kb.indent}|${pdf.headers.map(() => "---").join("|")}|`;
  return { lines: [line(header), align, ...rows.map(line)], changed };
}

// ===== 候選配對 =====

/** 中文用字元 bigram；英文以單字 */
export function grams(text) {
  const s = String(text ?? "")
    .toLowerCase()
    .replace(/\*\*|\[\[[^\]|]*\|?|\]\]/g, "")
    .replace(/[（）()【】「」『』、，。：；:;,./／|\-–—\s]+/g, " ");
  const out = new Set();
  for (const w of s.match(/[a-z0-9]{2,}/g) ?? []) out.add(w);
  for (const run of s.match(/[㐀-鿿]+/g) ?? []) {
    if (run.length === 1) out.add(run);
    for (let i = 0; i < run.length - 1; i++) out.add(run.slice(i, i + 2));
  }
  return out;
}

export function overlap(a, b) {
  if (a.size === 0 || b.size === 0) return 0;
  let n = 0;
  for (const x of a) if (b.has(x)) n++;
  return n / Math.min(a.size, b.size);
}

/** 第一欄(列名)的重疊：PDF 每一列找網頁表最像的一列，平均 */
export function firstColOverlap(pdfRows, kbRows) {
  if (pdfRows.length === 0 || kbRows.length === 0) return 0;
  const kg = kbRows.map((r) => grams(r[0]));
  let sum = 0;
  for (const r of pdfRows) {
    const g = grams(r[0]);
    sum += Math.max(...kg.map((k) => overlap(g, k)));
  }
  return sum / pdfRows.length;
}

// ===== 知識庫寫作規則(驗收用，只看表格儲存格) =====

const CJK = "\\u3400-\\u9fff";
export function lintCell(cell) {
  const problems = [];
  // 程式碼、連結目標、{#id} 不檢查
  const t = cell.replace(/`[^`]*`/g, "").replace(/\[\[[^\]]*\]\]/g, "連結").replace(/\]\([^)]*\)/g, "]").replace(/\{#[^}]*\}/g, "");
  if (/。\s*$/.test(t)) problems.push("句尾有「。」");
  if (new RegExp(`\\([^()]*[${CJK}][^()]*\\)`).test(t)) problems.push("括號內有中文卻用半形()");
  if (/（[\x20-\x7e]*）/.test(t)) problems.push("括號內只有英數卻用全形（）");
  if (new RegExp(`[${CJK}] +[（(]`).test(t)) problems.push("中文和括號之間有空白");
  if (new RegExp(`[${CJK}][,;:]|[,;:][${CJK}]`).test(t)) problems.push("中文旁用半形 , ; :");
  if (new RegExp(`[${CJK}] ?/ ?[${CJK}]`).test(t)) problems.push("中文之間用半形 /（改「／」）");
  if (/[Ѐ-ӿ԰-֏]/.test(t)) problems.push("有西里爾或亞美尼亞字元（貼上痕跡）");
  if (/\\n/.test(t)) problems.push("有字面的 \\n（知識頁換行用 <br>）");
  if (/➔/.test(t)) problems.push("有 ➔（知識庫用 →）");
  return problems;
}
