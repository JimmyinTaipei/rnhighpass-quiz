#!/usr/bin/env node
/**
 * 匯出指定科目的「網頁版 Gemini 第二審＋核源審查包」至 ../工作文件/審核包/
 * 用法：node scripts/export-gemini-review-pack.mjs 09_兒科 [report1.md report2.md ...]
 */
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const subjectId = process.argv[2];
if (!subjectId) {
  console.error("用法: node scripts/export-gemini-review-pack.mjs <subject_id> [report_paths...]");
  process.exit(1);
}

const folderMap = { "06_行政": "admin", "05_基護": "fundamentals" };
const folderName = folderMap[subjectId] || subjectId;
const crDir = path.join(root, "content/chapter-reading", folderName);
if (!fs.existsSync(crDir)) {
  console.error(`找不到章節稿資料夾: ${crDir}`);
  process.exit(1);
}

const outDir = path.resolve(root, "../工作文件/審核包");
const resDir = path.resolve(root, "../工作文件/審核結果");
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(resDir, { recursive: true });

const meta = JSON.parse(fs.readFileSync(path.join(root, "public/content-data/meta.json"), "utf8"));
const chapterMeta = new Map(meta.chapters.map(c => [String(c.id), c]));

const articleCache = new Map();
function getArticle(slug) {
  if (!articleCache.has(slug)) {
    const p = path.join(root, "public/knowledge-data/articles", `${slug}.json`);
    articleCache.set(slug, fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, "utf8")) : null);
  }
  return articleCache.get(slug);
}

function findSection(sections, anchor) {
  for (const s of sections || []) {
    if (s.id === anchor) return s;
    const hit = findSection(s.children, anchor);
    if (hit) return hit;
  }
  return null;
}

function hastToText(node) {
  if (!node) return "";
  if (typeof node === "string") return node;
  if (node.type === "text") return node.value || "";
  const children = (node.children || []).map(hastToText).join("");
  if (node.type === "element") {
    const tag = node.tagName;
    if (tag === "td" || tag === "th") return `${children.trim()} | `;
    if (tag === "tr") return `${children.trim()}\n`;
    if (tag === "li") return `- ${children.trim()}\n`;
    if (tag === "p") return `${children.trim()}\n`;
  }
  return children;
}

function flattenText(sec, includeChildren) {
  if (!sec) return "（找不到段落）";
  const parts = [];
  if (sec.content) {
    const txt = hastToText(sec.content).replace(/\n{3,}/g, "\n\n").trim();
    if (txt) parts.push(txt);
  }
  if (includeChildren && sec.children?.length) {
    for (const c of sec.children) {
      parts.push(`#### ${c.title}\n${flattenText(c, true)}`);
    }
  }
  return parts.filter(Boolean).join("\n\n");
}

const chapterFiles = fs.readdirSync(crDir).filter(f => f.endsWith(".json")).sort();
const badTerms = ["課本", "尿瀦留", "粘連", "綜合症", "激光", "默認"];

const alignChunks = [];
let currentChunk = [];
let currentLen = 0;
const MAX_CHARS = 180000;

function flushChunk() {
  if (!currentChunk.length) return;
  alignChunks.push(currentChunk.join("\n"));
  currentChunk = [];
  currentLen = 0;
}

const mechLines = [
  `# ${subjectId} 機械預檢摘要`,
  "",
  `| 章號 | 章名 | 版本/狀態 | intro | 節數 | 精選題 | pending | 同章重複題 |`,
  `|---:|---|---|---|---:|---:|---:|---:|`,
];

let totalQ = 0;
const termHits = new Set();

for (const f of chapterFiles) {
  const j = JSON.parse(fs.readFileSync(path.join(crDir, f), "utf8"));
  const id = String(j.chapterId);
  const cm = chapterMeta.get(id);
  const title = cm?.title || cm?.name || id;
  const introPath = j.intro ? path.join(crDir, j.intro) : null;
  const introLines = introPath && fs.existsSync(introPath)
    ? fs.readFileSync(introPath, "utf8").trim().split("\n").filter(Boolean).length
    : 0;

  const bankPath = path.join(root, "public/content-data/chapters", `${id}.json`);
  const bank = JSON.parse(fs.readFileSync(bankPath, "utf8"));
  const qMap = new Map();
  for (const q of [...(bank.questions || []), ...(bank.cross_questions || [])]) {
    qMap.set(q.id, q);
  }

  const itemById = new Map();
  for (const s of j.sections) {
    for (const it of s.items || []) itemById.set(it.readingItemId, it);
  }

  const seenQ = new Set();
  let dupQ = 0;
  let pendingCount = 0;
  let chQ = 0;
  const chBlocks = [`## Ch ${id} ${title}（${j.revision}）\n`];

  for (const s of j.sections) {
    if (s.coverage === "pending") pendingCount++;
    const pIds = s.practiceIds || [];
    if (!pIds.length) continue;

    const secLines = [`### 節 \`${s.key}\`：${s.title}（${s.coverage}）`];
    secLines.push("**本節引用知識段：**");
    for (const it of s.items || []) {
      const target = it.sharedAt ? itemById.get(it.sharedAt) || it : it;
      const [slug, anchor] = target.source.split("#");
      const art = getArticle(slug);
      const sec = art ? findSection(art.sections, anchor) : null;
      const body = flattenText(sec, Boolean(target.includeChildren));
      for (const term of badTerms) {
        if (body.includes(term)) termHits.add(`${slug}#${anchor} 含「${term}」`);
      }
      const tag = it.sharedAt ? `（共讀 ${it.sharedAt}）` : "";
      secLines.push(`- \`${target.source}\`${tag} — ${sec?.title || ""}\n${body}\n`);
    }

    secLines.push("**本節精選題：**");
    for (const qid of pIds) {
      if (seenQ.has(qid)) dupQ++;
      seenQ.add(qid);
      chQ++;
      totalQ++;
      const q = qMap.get(qid);
      if (!q) {
        secLines.push(`- \`${qid}\`：**找不到題目**`);
        continue;
      }
      const hasImg = (q.images && q.images.length) ? "【有附圖】" : "";
      const exp = (q.explanation_text || q.correct_reason || q.key_point || "").replace(/\s+/g, " ").trim();
      secLines.push(
        `- **\`${qid}\`**${hasImg}（答：${q.answer}）${q.stem}\n` +
        `  - (A) ${q.option_a} (B) ${q.option_b} (C) ${q.option_c} (D) ${q.option_d}\n` +
        `  - 詳解：${exp}`
      );
    }
    secLines.push("");
    chBlocks.push(secLines.join("\n"));
  }

  mechLines.push(`| ${id} | ${title} | v${j.version}/${j.status} | ${j.intro ? `${introLines}行` : "❌缺欄"} | ${j.sections.length} | ${chQ} | ${pendingCount} | ${dupQ} |`);

  const chText = chBlocks.join("\n");
  if (currentLen + chText.length > MAX_CHARS && currentChunk.length) flushChunk();
  currentChunk.push(chText);
  currentLen += chText.length;
}
flushChunk();

mechLines.push("", `- 全科合計精選題：**${totalQ} 題**`);
if (termHits.size) {
  mechLines.push(`- 引用段敏感詞／課本字眼掃描（供參考）：`, ...[...termHits].map(x => `  - ${x}`));
} else {
  mechLines.push(`- 引用段敏感詞／課本字眼掃描：0 筆`);
}

const alignHeader = [
  `# ${subjectId} 精選題對齊與題解檢查包`,
  "",
  "請逐節核對下列每一題「精選題」：",
  "1. **解題依據檢查**：本節列出的知識段正文，是否足以直接選出正解？（若缺關鍵依據、需補連其他段落或換題，請標記「退 Helium」）",
  "2. **題解品質檢查**：詳解本身有無自相矛盾、明顯過時法規／指引、附圖題或承前題誤入？（若有，標記「退 Neon／題庫」）",
  "3. **輸出格式**：只列出「有問題的題目」（沒問題的章節寫一行「通過」即可），每筆列：`章號｜節 key｜題號｜問題類型（缺依據／越界／詳解矛盾／附圖承前）｜具體原因｜建議處理`。",
  "",
  mechLines.join("\n"),
  "\n---\n",
].join("\n");

const writtenFiles = [];
alignChunks.forEach((chunk, idx) => {
  const suffix = alignChunks.length === 1 ? "01-精選題對齊" : `01${String.fromCharCode(97 + idx)}-精選題對齊`;
  const fp = path.join(outDir, `${subjectId}-${suffix}.md`);
  const content = (idx === 0 ? alignHeader : `# ${subjectId} 精選題對齊包（續 ${idx + 1}/${alignChunks.length}）\n\n`) + chunk;
  fs.writeFileSync(fp, content, "utf8");
  writtenFiles.push(`${path.basename(fp)} (${Math.round(content.length / 1024)} KB)`);
});

// 產出 02-內容與核源.md（若使用者提供報告路徑，自動擷取報告中的補寫摘要與逐行核源單，並附上新寫錨點全文）
const reportPaths = process.argv.slice(3);
if (reportPaths.length) {
  const srcParts = [
    `# ${subjectId} 新補寫知識段審查與逐行核源包`,
    "",
    "請開連網搜尋，逐項完成兩件事：",
    "1. **新補寫知識段審查**：檢查以下所有新補寫段落的醫學正確度、台灣護理國考慣用詞（勿用中國用語如尿瀦留、粘連、質量）、有無課本字眼、有無把國考答案降成待核對。",
    "2. **逐行核源單**：逐行核對數字、劑量、切點、法規條文與施行日期，補上官方（衛福部／國健署／疾管署／全國法規資料庫／WHO／ACOG／AHA／AAP／PubMed）直連網址；對就補網址、錯就寫出正確值與來源、查無權威來源就標「維持待核對（主文保留國考答案）」。",
    "3. **輸出格式**：分「一、新補寫段問題清單（無問題註明全過）」「二、逐行核源結果表（頁｜錨點｜原句｜結論：對/錯/待核對｜修正建議｜權威直連網址）」。",
    "",
  ];

  const anchorMatches = new Set();
  for (const rp of reportPaths) {
    const abs = path.resolve(root, rp);
    if (!fs.existsSync(abs)) continue;
    const md = fs.readFileSync(abs, "utf8");
    srcParts.push(`## 來源報告：${path.basename(abs)}\n`);
    const lines = md.split("\n");
    let capture = false;
    for (const line of lines) {
      if (/^##\s+.*(補寫|修改之知識頁|逐行核源單|知識頁)/.test(line)) capture = true;
      else if (/^##\s+/.test(line)) capture = false;
      if (capture) {
        srcParts.push(line);
        for (const m of line.matchAll(/`?([a-z0-9-]+)(?:\.md)?#([a-z0-9-]+)`?/g)) {
          anchorMatches.add(`${m[1]}#${m[2]}`);
        }
        // 支援同行先寫 file.md 再寫多個 `#anchor`（例：`| foo.md | #a、#b |` 或 `foo.md：#a、#b`）
        const fileMatch = line.match(/([a-z0-9-]+)\.md/);
        if (fileMatch) {
          const slug = fileMatch[1];
          for (const am of line.matchAll(/#([a-z0-9-]+)/g)) {
            anchorMatches.add(`${slug}#${am[1]}`);
          }
        }
      }
    }
    srcParts.push("\n");
  }

  if (anchorMatches.size) {
    srcParts.push("## 附錄：報告提及之知識段全文（供醫學正確度與用語全量審查）\n");
    for (const ref of anchorMatches) {
      const [slug, anchor] = ref.split("#");
      const art = getArticle(slug);
      const sec = art ? findSection(art.sections, anchor) : null;
      if (sec) {
        srcParts.push(`### \`${slug}#${anchor}\` — ${sec.title}\n${flattenText(sec, true)}\n`);
      }
    }
  }

  const fp2 = path.join(outDir, `${subjectId}-02-內容與核源.md`);
  const content2 = srcParts.join("\n");
  fs.writeFileSync(fp2, content2, "utf8");
  writtenFiles.push(`${path.basename(fp2)} (${Math.round(content2.length / 1024)} KB)`);
}

console.log(`已匯出至 ${outDir}：`);
for (const w of writtenFiles) console.log(`  - ${w}`);
