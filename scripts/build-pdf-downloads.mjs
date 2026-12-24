#!/usr/bin/env node
/**
 * 從多保命網站的檔案清單產生「章節 → 多保命 PDF」對照檔（章節頁「匯出 PDF」的直接下載）。
 *
 *   node scripts/build-pdf-downloads.mjs [--site <多保命 repo>] [--check]
 *
 * 以科目號＋章號對到 162 章；任何一章缺檔、章名不同就中止，不寫半套。
 * --check 只比對現有對照檔和網站清單是否一致，不寫檔。
 * 多保命網站每次重新上傳 PDF 後都要重跑，否則連結會指到舊檔。
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "src/lib/pdf-downloads/generated.json");
const { values: args } = parseArgs({ options: { site: { type: "string" }, check: { type: "boolean" } } });
const site = path.resolve(args.site ?? path.join(ROOT, "../../多保命"));
const read = (file) => JSON.parse(fs.readFileSync(file, "utf8"));

const manifest = read(path.join(site, "assets/data/manifest.json"));
const { entries } = read(path.join(site, "assets/data/changelog.json"));
const { chapters } = read(path.join(ROOT, "public/content-data/meta.json"));
const errors = [];

if (!manifest.editions?.["5y"]) throw new Error("網站清單還沒有年份版（editions）");
const years = manifest.pastExams.map((e) => Number(e.term.slice(0, 3)));
// 完整版的清單沒有逐份日期，用網站「目前版本」同一個算法：最新一筆影響完整版的更新紀錄
const fullDate = entries.find((e) => !e.other_edition && ["新增", "勘誤", "範圍"].includes(e.type)).date;
const recentDates = [...new Set(manifest.chapters5y.map((c) => c.date))].sort();

const index = (items) => new Map(items.map((i) => [`${i.subjectNo}|${i.ch}|${i.type}`, i]));
const sets = { full: index(manifest.chapters), recent: index(manifest.chapters5y) };
const out = {
  editions: {
    full: { label: `${Math.min(...years)}–${Math.max(...years)} 年`, date: fullDate },
    recent: { label: manifest.editions["5y"].label, date: recentDates.at(-1) },
  },
  chapters: {},
};
for (const chapter of chapters) {
  const no = `${chapter.subject_id.slice(0, 2)}|${chapter.chapter_no.replace("Ch", "")}`;
  const row = {};
  for (const [edition, items] of Object.entries(sets)) {
    row[edition] = ["題本", "詳解"].map((type) => {
      const item = items.get(`${no}|${type}`);
      if (!item) errors.push(`${chapter.full_title} 沒有${out.editions[edition].label}${type}`);
      else if (item.chapterTitle !== chapter.title.replaceAll("/", "_")) // 檔名不能有斜線
        errors.push(`${chapter.full_title} 章名不同：${item.chapterTitle}`);
      return item && [item.key, item.size];
    });
  }
  out.chapters[chapter.id] = row;
}
if (chapters.length !== 162) errors.push(`測驗站有 ${chapters.length} 章，應為 162 章`);
for (const [edition, items] of Object.entries(sets)) if (items.size !== 324) errors.push(`${edition} 有 ${items.size} 份，應為 324 份`);
if (errors.length) {
  console.error(`✗ ${errors.length} 項對不起來：\n  - ${errors.slice(0, 20).join("\n  - ")}`);
  process.exit(1);
}

const text = JSON.stringify(out).replace(/("\d+":\{)/g, "\n$1") + "\n";
if (args.check) {
  if (!fs.existsSync(OUT) || fs.readFileSync(OUT, "utf8") !== text) {
    console.error("✗ 對照檔和網站清單不同，請重跑 node scripts/build-pdf-downloads.mjs");
    process.exit(1);
  }
  console.log("✓ 162 章 × 4 份都在多保命的清單裡，對照檔是最新的");
} else {
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, text);
  console.log(`✓ 162 章 × 4 份 → ${path.relative(ROOT, OUT)}（${(text.length / 1024).toFixed(0)} KB，只在伺服器端讀）`);
}
