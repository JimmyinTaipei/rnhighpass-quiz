#!/usr/bin/env node
// C2 表格合併工具(docs/archive/specs-2026-12/table-merge.md 3.2)
//
//   node scripts/table-merge.mjs candidates [--subject 06_行政]   產生候選配對清單(不改任何表格)
//   node scripts/table-merge.mjs diff <pdf_id>                    並排列出一對表格的差異
//   node scripts/table-merge.mjs apply <pdf_id> [--write]         依 merge-ledger 的 primary 產生副本(預設 dry-run)
//   node scripts/table-merge.mjs check                            所有 merged 的配對必須逐格相同
//   node scripts/table-merge.mjs pairs                            輸出 src/data/table-pairs.json(網站去重用)
//   node scripts/table-merge.mjs report --subject 06_行政           對照報告 HTML(合併前兩邊＋合併後，差異標色)
//   node scripts/table-merge.mjs md <pdf_id>                      PDF 表 → 知識頁 :::table 語法(只有 PDF 有、要放進知識頁時)
//   node scripts/table-merge.mjs json <kb_id>                     網頁表 → PDF 表 JSON 草稿(只有網頁有、要做成 PDF 表時)
//
// 分章專案預設在 ../../多保命護理分章(相對於 rnhighpass-quiz)；不在那裡時設 CHAPTER_REPO。

import fs from "node:fs";
import path from "node:path";
import {
  CHAPTER_ROOT,
  LEDGER_PATH,
  PAIRS_PATH,
  QUIZ_ROOT,
  SNAPSHOT_DIR,
  TABLES_DIR,
  WORK_DIR,
  diffTables,
  firstColOverlap,
  grams,
  kbToPdf,
  loadKbTables,
  loadLedger,
  loadLinkTitles,
  loadPdfTables,
  saveLedger,
  normalizeCell,
  overlap,
  pdfCellToKb,
  pdfToKbLines,
} from "./lib/table-merge.mjs";

const [cmd, ...args] = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? (args[i + 1] ?? true) : null;
};

function die(msg) {
  console.error(msg);
  process.exit(1);
}

// candidate 候選、approved 同意待執行、merged 已合併、rejected 不合併；
// 只有 PDF 有的表：keep 只留在 PDF、to-kb 待放進知識頁(放好後改成一對 approved／merged)
const STATUSES = ["candidate", "approved", "merged", "rejected", "keep", "to-kb"];

function pairFor(ledger, pdfId) {
  return ledger.pairs.find((p) => p.pdf === pdfId);
}

// ===== candidates =====

function candidates() {
  const subjectFilter = flag("--subject");
  const pdfTables = loadPdfTables();
  const kbTables = loadKbTables();
  const ledger = loadLedger();
  const articleQ = JSON.parse(fs.readFileSync(path.join(QUIZ_ROOT, "src/data/knowledge/article-questions.json"), "utf8"));
  const index = JSON.parse(fs.readFileSync(path.join(QUIZ_ROOT, "src/data/knowledge/index.json"), "utf8"));
  const articleTitle = (slug) => index.articles[slug]?.title ?? slug;

  const slugsByQ = new Map();
  for (const [slug, v] of Object.entries(articleQ)) {
    for (const id of v.ids ?? []) {
      if (!slugsByQ.has(id)) slugsByQ.set(id, []);
      slugsByQ.get(id).push(slug);
    }
  }
  const kbBySlug = new Map();
  const kbGrams = new Map();
  for (const t of kbTables.values()) {
    // 「常見錯誤選項」表是考點整理，不會和比較表合併
    if (/-pitfalls-/.test(t.id) || /常見錯誤選項/.test(t.title)) continue;
    if (!kbBySlug.has(t.slug)) kbBySlug.set(t.slug, []);
    kbBySlug.get(t.slug).push(t);
    kbGrams.set(t.id, grams(`${t.title} ${t.headers.join(" ")}`));
  }

  const bySubject = new Map();
  for (const [id, p] of pdfTables) {
    if (subjectFilter && p.subject !== subjectFilter) continue;
    const data = p.data;
    const qids = data.apply_to_ids ?? [];
    const hits = new Map();
    for (const q of qids) for (const s of slugsByQ.get(q) ?? []) hits.set(s, (hits.get(s) ?? 0) + 1);
    const pg = grams(`${data.title} ${(data.headers ?? []).join(" ")}`);

    const scored = [];
    const consider = new Set();
    for (const s of hits.keys()) for (const t of kbBySlug.get(s) ?? []) consider.add(t.id);
    // 題目對照沒涵蓋到的：全站標題相似度前 5 名也列入
    const global = [...kbTables.values()]
      .filter((t) => kbGrams.has(t.id))
      .map((t) => [t.id, overlap(pg, kbGrams.get(t.id))])
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
    for (const [tid] of global) consider.add(tid);

    for (const tid of consider) {
      const t = kbTables.get(tid);
      const q = qids.length ? (hits.get(t.slug) ?? 0) / qids.length : 0;
      const ti = overlap(pg, kbGrams.get(tid));
      const f = firstColOverlap(data.rows ?? [], t.rows);
      const score = 0.3 * q + 0.35 * ti + 0.35 * f;
      scored.push({ t, q, ti, f, score });
    }
    scored.sort((a, b) => b.score - a.score);
    const top = scored.filter((x) => x.score >= 0.3).slice(0, 3);
    if (!bySubject.has(p.subject)) bySubject.set(p.subject, []);
    bySubject.get(p.subject).push({ id, data, top, ledger: pairFor(ledger, id) });
  }

  const outDir = path.join(TABLES_DIR, "merge-candidates");
  fs.mkdirSync(outDir, { recursive: true });
  const summary = [];
  for (const [subject, list] of [...bySubject].sort()) {
    const lines = [
      `# ${subject} 表格合併候選`,
      "",
      `> 產生：node scripts/table-merge.mjs candidates --subject ${subject}（${new Date().toISOString().slice(0, 10)}）`,
      "> 分數 = 0.3×題目落在該文章的比例 ＋ 0.35×標題表頭字詞重疊 ＋ 0.35×第一欄重疊；只列 ≥ 0.30 的前 3 名",
      "> 「建議」欄由執行的模型填（合併 A／合併 B／先融合再 A／先融合再 B／不合併），使用者在「決定」欄勾選或改寫",
      "",
    ];
    const withCand = list.filter((x) => x.top.length > 0);
    const without = list.filter((x) => x.top.length === 0);
    for (const x of withCand) {
      lines.push(`## ${x.id}`, "", `- PDF：${x.data.title}（${(x.data.apply_to_ids ?? []).length} 題、${(x.data.rows ?? []).length} 列 × ${(x.data.headers ?? []).length} 欄）`);
      if (x.ledger) lines.push(`- 對照表：${x.ledger.status} → ${x.ledger.kb}（${x.ledger.primary}）`);
      lines.push("", "| # | 網頁表 | 文章 | 分數 | 題目／標題／第一欄 | 列×欄 |", "|---|---|---|---|---|---|");
      x.top.forEach((c, i) => {
        lines.push(
          `| ${i + 1} | \`${c.t.id}\`<br>${c.t.title} | ${articleTitle(c.t.slug)} | ${c.score.toFixed(2)} | ${c.q.toFixed(2)}／${c.ti.toFixed(2)}／${c.f.toFixed(2)} | ${c.t.rows.length}×${c.t.headers.length} |`,
        );
      });
      lines.push("", "- 建議：", "- 理由：", "- 差異摘要：", "- 風險：", "- 決定：", "");
    }
    lines.push(`## 沒有候選（${without.length} 張，照舊各自存在）`, "");
    for (const x of without) lines.push(`- \`${x.id}\` ${x.data.title}`);
    lines.push("");
    fs.writeFileSync(path.join(outDir, `${subject}.md`), lines.join("\n"));
    summary.push(`${subject}：${list.length} 張，有候選 ${withCand.length}、沒有 ${without.length}`);
  }
  console.log(summary.join("\n"));
  console.log(`→ ${path.relative(CHAPTER_ROOT, outDir)}/`);
}

// ===== diff =====

function loadPair(pdfId, kbIdArg) {
  const pdfTables = loadPdfTables();
  const kbTables = loadKbTables();
  const p = pdfTables.get(pdfId) ?? die(`找不到 PDF 表 ${pdfId}`);
  const pair = pairFor(loadLedger(), pdfId);
  const kbId = kbIdArg ?? pair?.kb ?? die(`對照表沒有 ${pdfId}，請指定網頁表 ID：diff ${pdfId} <kb-id>`);
  const k = kbTables.get(kbId) ?? die(`找不到網頁表 ${kbId}`);
  return { p, k, pair };
}

function diff() {
  const [pdfId, kbId] = args.filter((a) => !a.startsWith("--"));
  if (!pdfId) die("用法：diff <pdf_id> [kb_id]");
  const { p, k } = loadPair(pdfId, kbId);
  const titles = loadLinkTitles();
  const d = diffTables({ headers: p.data.headers, rows: p.data.rows }, k, titles);
  console.log(`PDF  ${pdfId}：${p.data.title}（${p.data.rows.length} 列 × ${p.data.headers.length} 欄、${p.data.apply_to_ids.length} 題）`);
  console.log(`網頁 ${k.id}：${k.title}（${k.rows.length} 列 × ${k.headers.length} 欄）  ${path.relative(QUIZ_ROOT, k.file)}:${k.tableStart + 1}`);
  if (d.same) return console.log("\n✓ 正規化後逐格相同");
  console.log(`\n表頭  PDF：${p.data.headers.join("｜")}\n      網頁：${k.headers.join("｜")}`);
  for (const c of d.renamedCols) console.log(`欄名不同：PDF「${c.pdf}」≈ 網頁「${c.kb}」`);
  if (d.onlyPdfCols.length) console.log(`只在 PDF 的欄：${d.onlyPdfCols.join("、")}`);
  if (d.onlyKbCols.length) console.log(`只在網頁的欄：${d.onlyKbCols.join("、")}`);
  for (const r of d.renamedRows) console.log(`列名不同：PDF「${r.pdf}」≈ 網頁「${r.kb}」`);
  if (d.onlyPdfRows.length) console.log(`只在 PDF 的列：${d.onlyPdfRows.join("、")}`);
  if (d.onlyKbRows.length) console.log(`只在網頁的列：${d.onlyKbRows.join("、")}`);
  if (d.orderDiff) console.log("內容相同，只有列的順序不同");
  for (const c of d.cellDiffs) console.log(`\n[${c.row}｜${c.col}]\n  PDF：${c.pdf}\n  網頁：${c.kb}`);
  console.log(
    `\n摘要：欄 PDF 獨有 ${d.onlyPdfCols.length}／網頁獨有 ${d.onlyKbCols.length}／改名 ${d.renamedCols.length}、列 PDF 獨有 ${d.onlyPdfRows.length}／網頁獨有 ${d.onlyKbRows.length}／改名 ${d.renamedRows.length}、對齊後不同字 ${d.cellDiffs.length} 格`,
  );
}

// ===== apply =====

function apply() {
  const pdfId = args.find((a) => !a.startsWith("--"));
  const write = args.includes("--write");
  if (!pdfId) die("用法：apply <pdf_id> [--write]");
  const { p, k, pair } = loadPair(pdfId);
  if (!pair || !["approved", "merged"].includes(pair.status)) die(`${pdfId} 在對照表的狀態不是 approved／merged`);
  const titles = loadLinkTitles();
  // 第一次寫入前存合併前兩邊的內容，report 用來對照「做了什麼調整」
  const snap = path.join(SNAPSHOT_DIR, `${pdfId}.json`);
  if (write && !fs.existsSync(snap)) {
    fs.mkdirSync(SNAPSHOT_DIR, { recursive: true });
    const before = { pdf: p.data, kb: { id: k.id, title: k.title, headers: k.headers, rows: k.rows, file: path.relative(QUIZ_ROOT, k.file) }, saved: new Date().toISOString() };
    fs.writeFileSync(snap, `${JSON.stringify(before, null, 2)}\n`);
  }

  if (pair.primary === "kb") {
    // 方向 A：網頁 → PDF JSON。不動 table_id、apply_to_ids、reason
    const { headers, rows } = kbToPdf(k, titles);
    const next = { ...p.data, headers, rows, merged_from: k.id };
    if (pair.title) next.title = pair.title;
    console.log(`方向 A：${k.id} → ${path.relative(CHAPTER_ROOT, p.file)}（${rows.length} 列 × ${headers.length} 欄）`);
    if (write) fs.writeFileSync(p.file, `${JSON.stringify(next, null, 2)}\n`);
  } else if (pair.primary === "pdf") {
    // 方向 B：PDF JSON → 網頁容器內的表格本體。容器 ID 不變，加 source 屬性
    const { lines, changed } = pdfToKbLines(p.data, k, titles);
    const text = fs.readFileSync(k.file, "utf8").split("\n");
    const containerLine = text.findIndex((l) => l.includes(`:::table{#${k.id}`));
    if (containerLine < 0) die(`在 ${k.file} 找不到容器 ${k.id}`);
    if (!/source="/.test(text[containerLine])) text[containerLine] = text[containerLine].replace(/\}\s*$/, ` source="${pdfId}"}`);
    text.splice(k.tableStart, k.tableEnd - k.tableStart, ...lines);
    console.log(`方向 B：${pdfId} → ${path.relative(QUIZ_ROOT, k.file)}:${k.tableStart + 1}（${lines.length - 2} 列）`);
    if (changed.length) {
      console.log(`下列 ${changed.length} 格文字已變，原本的連結與粗體需要人工補回：`);
      for (const c of changed) console.log(`  ${c.where}：${c.text}`);
    }
    if (write) fs.writeFileSync(k.file, text.join("\n"));
  } else die(`primary 必須是 kb 或 pdf：${pair.primary}`);
  if (write && pair.status !== "merged") {
    // 寫入後把對照表狀態改成 merged（check 會逐格驗兩邊一致）
    const ledger = loadLedger();
    const entry = pairFor(ledger, pdfId);
    entry.status = "merged";
    entry.merged = new Date().toISOString().slice(0, 10);
    saveLedger(ledger);
  }
  if (!write) console.log("（dry-run，加 --write 才寫入）");
}

// ===== check =====

function check() {
  const ledger = loadLedger();
  const pdfTables = loadPdfTables();
  const kbTables = loadKbTables();
  const titles = loadLinkTitles();
  const errors = [];
  const seenPdf = new Set();
  const seenKb = new Set();
  for (const pair of ledger.pairs) {
    if (seenPdf.has(pair.pdf)) errors.push(`${pair.pdf} 在對照表出現兩次`);
    if (pair.kb && seenKb.has(pair.kb)) errors.push(`${pair.kb} 在對照表出現兩次`);
    seenPdf.add(pair.pdf);
    if (pair.kb) seenKb.add(pair.kb);
    if (!STATUSES.includes(pair.status)) errors.push(`${pair.pdf} 狀態不明：${pair.status}`);
    const p = pdfTables.get(pair.pdf);
    if (!p) {
      errors.push(`${pair.pdf} 不存在`);
      continue;
    }
    if (["rejected", "keep", "to-kb"].includes(pair.status) || !pair.kb) continue;
    const k = kbTables.get(pair.kb);
    if (!k) {
      errors.push(`${pair.pdf} 對到的網頁表 ${pair.kb} 不存在`);
      continue;
    }
    if (pair.status !== "merged") continue;
    if (pair.primary === "kb" && p.data.merged_from !== k.id) errors.push(`${pair.pdf} 缺 merged_from: "${k.id}"`);
    if (pair.primary === "pdf" && k.source !== pair.pdf) errors.push(`${k.id} 容器缺 source="${pair.pdf}"`);
    const d = diffTables({ headers: p.data.headers, rows: p.data.rows }, k, titles);
    if (!d.same) {
      const where = [
        ...d.onlyPdfCols.map((c) => `只在 PDF 的欄「${c}」`),
        ...d.onlyKbCols.map((c) => `只在網頁的欄「${c}」`),
        ...d.onlyPdfRows.map((r) => `只在 PDF 的列「${r}」`),
        ...d.onlyKbRows.map((r) => `只在網頁的列「${r}」`),
        ...d.cellDiffs.map((c) => `[${c.row}｜${c.col}]`),
        ...(d.headerDiff && !d.onlyPdfCols.length && !d.onlyKbCols.length ? ["表頭順序"] : []),
        ...(d.orderDiff ? ["列的順序"] : []),
      ];
      const fix = pair.primary === "kb" ? "PDF 端被改過：重跑 apply 或把修改搬到知識頁" : "網頁端被改過：重跑 apply 或把修改搬到 PDF JSON";
      errors.push(`${pair.pdf} ↔ ${pair.kb} 不一致（主檔 ${pair.primary}；${fix}）：${where.slice(0, 6).join("、")}${where.length > 6 ? ` 等 ${where.length} 處` : ""}`);
    }
  }
  // 副本標記不能出現在沒合併的表上
  for (const [id, p] of pdfTables) {
    if (p.data.merged_from && pairFor(ledger, id)?.status !== "merged") errors.push(`${id} 有 merged_from 但對照表不是 merged`);
  }
  for (const k of kbTables.values()) {
    if (k.source && pairFor(ledger, k.source)?.kb !== k.id) errors.push(`${k.id} 有 source="${k.source}" 但對照表沒有這一對`);
  }
  const merged = ledger.pairs.filter((p) => p.status === "merged").length;
  if (errors.length) {
    console.error(`✗ table-merge check：${errors.length} 個問題`);
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }
  console.log(`✓ table-merge check：${merged} 對已合併，全部逐格相同（對照表共 ${ledger.pairs.length} 筆）`);
}

// ===== pairs =====

function pairs() {
  const ledger = loadLedger();
  const pdfTables = loadPdfTables();
  const out = {};
  for (const p of ledger.pairs) {
    if (p.status !== "merged") continue;
    const data = pdfTables.get(p.pdf)?.data;
    out[p.pdf] = { kb: p.kb, primary: p.primary, questions: data?.apply_to_ids?.length ?? 0 };
  }
  fs.writeFileSync(PAIRS_PATH, `${JSON.stringify(out, null, 2)}\n`);
  console.log(`→ ${path.relative(QUIZ_ROOT, PAIRS_PATH)}（${Object.keys(out).length} 對）`);
}


// ===== md／json：只有一邊有的表 =====

function md() {
  const pdfId = args.find((a) => !a.startsWith("--"));
  const p = loadPdfTables().get(pdfId) ?? die(`找不到 PDF 表 ${pdfId}`);
  const slug = pdfId.replace(/^tbl_/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const line = (cells) => `| ${cells.map(pdfCellToKb).join(" | ")} |`;
  console.log(`:::table{#kb-${slug} title="${p.data.title.replace(/"/g, "”")}"}\n`);
  console.log(line(p.data.headers));
  console.log(`|${p.data.headers.map(() => "---").join("|")}|`);
  for (const r of p.data.rows) console.log(line(r));
  console.log(":::");
}

function json() {
  const kbId = args.find((a) => !a.startsWith("--"));
  const k = loadKbTables().get(kbId) ?? die(`找不到網頁表 ${kbId}`);
  const { headers, rows } = kbToPdf(k, loadLinkTitles());
  const id = `tbl_${kbId.replace(/^kb-/, "").replace(/-[0-9a-f]{8}$/, "").replace(/-/g, "_")}`;
  console.log(JSON.stringify({ table_id: id, title: k.title.split("｜").pop(), apply_to_ids: [], reason: "", headers, rows, merged_from: k.id }, null, 2));
}

// ===== report =====

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
function cellHtml(cell, titles) {
  return esc(String(cell ?? "").replace(/!?\[\[([^\]|]+?)(?:\\?\|([^\]]+))?\]\]/g, (_, t, l) => l ?? titles.get(t.trim()) ?? t))
    .replace(/&lt;br\s*\/?&gt;|\n/g, "<br>")
    .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
    .replace(/\\\|/g, "|");
}
function tableHtml(t, titles, mark = {}) {
  const head = t.headers.map((h, i) => `<th${mark.cols?.has(i) ? ' class="only"' : ""}>${cellHtml(h, titles)}</th>`).join("");
  const body = t.rows
    .map((r, ri) => `<tr${mark.rows?.has(ri) ? ' class="only"' : ""}>${r.map((c, ci) => `<td${mark.cols?.has(ci) ? ' class="only"' : ""}>${cellHtml(c, titles)}</td>`).join("")}</tr>`)
    .join("");
  return `<div class="tw"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
}

function report() {
  const subject = flag("--subject") ?? die("用法：report --subject 06_行政");
  const pdfTables = loadPdfTables();
  const kbTables = loadKbTables();
  const ledger = loadLedger();
  const titles = loadLinkTitles();
  const label = { candidate: "待確認", approved: "已同意，待執行", merged: "已合併", rejected: "不合併", keep: "只留在 PDF", "to-kb": "待放進知識頁" };
  const dirLabel = { kb: "A 併進 B：PDF 表改成網頁表的內容", pdf: "B 併進 A：網頁表改成 PDF 表的內容" };
  const sections = [];
  const pdfOnly = [];
  let no = 0;
  for (const [id, p] of [...pdfTables].filter(([, x]) => x.subject === subject).sort()) {
    const pair = pairFor(ledger, id);
    if (!pair || !pair.kb) {
      pdfOnly.push({ id, p, pair });
      continue;
    }
    no++;
    const k = kbTables.get(pair.kb);
    const snapFile = path.join(SNAPSHOT_DIR, `${id}.json`);
    const snap = fs.existsSync(snapFile) ? JSON.parse(fs.readFileSync(snapFile, "utf8")) : null;
    const beforePdf = snap ? snap.pdf : p.data;
    const beforeKb = snap ? snap.kb : k;
    const d = beforeKb ? diffTables({ headers: beforePdf.headers, rows: beforePdf.rows }, beforeKb, titles) : null;
    const markPdf = d && { cols: d.idx.pdfCols, rows: d.idx.pdfRows };
    const markKb = d && { cols: d.idx.kbCols, rows: d.idx.kbRows };
    const after = pair.status === "merged" ? (pair.primary === "kb" ? k : { headers: p.data.headers, rows: p.data.rows }) : null;
    sections.push(`
<section id="${esc(id)}">
  <h2><span class="no">${no}</span>${esc(beforePdf.title)}</h2>
  <p class="meta"><span class="st st-${pair.status}">${label[pair.status] ?? pair.status}</span>
    ${pair.primary ? `<b>${dirLabel[pair.primary]}</b>` : ""}　PDF <code>${esc(id)}</code>（${(p.data.apply_to_ids ?? []).length} 題）⇄ 網頁 <code>${esc(pair.kb)}</code>${k ? `，出自〈${esc(titles.get(k.slug) ?? k.slug)}〉` : ""}</p>
  ${pair.suggestion ? `<p><b>建議：</b>${esc(pair.suggestion)}</p>` : ""}
  ${pair.reason ? `<p><b>理由：</b>${esc(pair.reason)}</p>` : ""}
  ${pair.note ? `<p><b>做了什麼：</b>${esc(pair.note)}</p>` : ""}
  ${d ? `<p class="meta">差異：欄 PDF 獨有 ${d.onlyPdfCols.length}／網頁獨有 ${d.onlyKbCols.length}、列 PDF 獨有 ${d.onlyPdfRows.length}／網頁獨有 ${d.onlyKbRows.length}、對齊後不同字 ${d.cellDiffs.length} 格（底色：只有這一邊有）</p>` : ""}
  <div class="cols">
    <div><h3>A　PDF 表${snap ? "（合併前）" : ""}</h3>${tableHtml(beforePdf, titles, markPdf)}</div>
    <div><h3>B　網頁表${snap ? "（合併前）" : ""}</h3>${beforeKb ? tableHtml(beforeKb, titles, markKb) : "<p>找不到</p>"}</div>
  </div>
  ${after ? `<h3>合併後（兩邊相同）</h3>${tableHtml(after, titles)}` : ""}
</section>`);
  }
  const html = `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>表格合併對照 ${esc(subject)}</title>
<style>
:root{--ink:#1d2433;--muted:#5d6676;--line:#d9dee7;--bg:#f6f7f9;--card:#fff;--only:#fff3c4;--chg:#ffe1e1;--blue:#1f5fbf}
@media (prefers-color-scheme:dark){:root{--ink:#e6e9ef;--muted:#a3abb9;--line:#3a4252;--bg:#14171d;--card:#1c2028;--only:#4a3f12;--chg:#4d2323;--blue:#7fb0ff}}
body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.6 system-ui,-apple-system,"PingFang TC","Noto Sans TC",sans-serif}
main{max-width:1400px;margin:0 auto;padding:24px 16px}
section{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:16px;margin:0 0 20px}
h1{font-size:22px;margin:0 0 4px} h2{font-size:18px;margin:0 0 6px} h3{font-size:14px;color:var(--muted);margin:12px 0 6px}
.no{display:inline-block;min-width:28px;margin-right:8px;color:var(--blue)}
.meta{color:var(--muted);font-size:13px;margin:4px 0}
.cols{display:grid;grid-template-columns:1fr 1fr;gap:16px} @media (max-width:900px){.cols{grid-template-columns:1fr}}
.tw{overflow-x:auto} table{border-collapse:collapse;width:100%;font-size:13px}
th,td{border:1px solid var(--line);padding:6px 8px;vertical-align:top;text-align:left} th{background:var(--bg)}
.only,tr.only td{background:var(--only)} .chg{background:var(--chg)}
.st{display:inline-block;padding:1px 8px;border-radius:99px;border:1px solid var(--line);margin-right:6px}
.st-merged{border-color:#2e8b57;color:#2e8b57}.st-rejected{color:var(--muted)}
code{font-size:12px} ul{margin:6px 0}
</style></head><body><main>
<h1>表格合併對照：${esc(subject)}</h1>
<p class="meta">產生：node scripts/table-merge.mjs report --subject ${esc(subject)}（${new Date().toISOString().slice(0, 10)}）。A＝PDF 比較表（分章題本），B＝網頁表（知識庫）。</p>
${sections.join("\n")}
<section><h2>只有 A（PDF）有：${pdfOnly.length} 張</h2><ul>${pdfOnly.map((x) => `<li><code>${esc(x.id)}</code> ${esc(x.p.data.title)}${x.pair?.status ? `　— ${esc(label[x.pair.status] ?? x.pair.status)}` : ""}${x.pair?.suggestion ? `<br><b>建議：</b>${esc(x.pair.suggestion)}　${esc(x.pair.reason ?? "")}` : ""}</li>`).join("")}</ul></section>
</main></body></html>`;
  fs.mkdirSync(WORK_DIR, { recursive: true });
  const out = path.join(WORK_DIR, `report-${subject}.html`);
  fs.writeFileSync(out, html);
  console.log(`→ ${out}（${sections.length} 對、只有 A ${pdfOnly.length} 張）`);
}

const commands = { candidates, diff, apply, check, pairs, report, md, json };
if (!commands[cmd]) {
  console.log(fs.readFileSync(new URL(import.meta.url), "utf8").split("\n").slice(1, 11).join("\n"));
  process.exit(cmd ? 1 : 0);
}
if (!fs.existsSync(TABLES_DIR)) die(`找不到分章專案的 tables：${TABLES_DIR}（設 CHAPTER_REPO）`);
void LEDGER_PATH;
commands[cmd]();
