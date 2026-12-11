import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { basename } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const contentDir = "content/knowledge/";
const imagesDir = "public/knowledge-images/";
const generatedDir = "src/data/knowledge/";
const outputFile = "docs/知識庫/總覽.md";
const start = "<!-- status:start -->";
const end = "<!-- status:end -->";

const read = (file) => readFileSync(root + file, "utf8");
const json = (file) => JSON.parse(read(file));
const entries = (dir) => readdirSync(root + dir, { withFileTypes: true });

function filesUnder(dir, skip = () => false) {
  return entries(dir).flatMap((entry) => {
    if (skip(entry.name)) return [];
    const path = dir + entry.name;
    if (entry.isDirectory()) return filesUnder(path + "/", skip);
    return entry.isFile() ? [path] : [];
  });
}

function table(title, entries) {
  return [
    "### " + title, "", "| 項目 | 數量 |", "| --- | ---: |",
    ...entries.map(([label, count]) => "| " + label + " | " + count + " |"),
  ].join("\n");
}

function tally(values) {
  const counts = new Map();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts].sort(([a], [b]) => a.localeCompare(b, "zh-TW"));
}

function statusBlock() {
  const sources = filesUnder(contentDir, (name) => name.startsWith("_") || name === "README.md")
    .filter((path) => path.endsWith(".md"));
  const slugs = new Set(sources.map((path) => basename(path, ".md")));
  const index = json(generatedDir + "index.json").articles;
  const taxonomy = new Map(json(generatedDir + "taxonomy.json").domains.map((domain) => [domain.id, domain.label ?? domain.name ?? domain.id]));
  const categories = tally(sources.map((path) => path.slice(contentDir.length).split("/")[0]));
  const domains = tally(sources.map((path) => {
    const frontMatter = read(path).match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)?.[1] ?? "";
    const key = frontMatter.match(/^system:[ \t]*["']?([a-z0-9-]+)/m)?.[1];
    return key ?? index[basename(path, ".md")]?.system ?? "未登記";
  })).map(([key, count]) => [taxonomy.get(key) ?? key, count]);

  const chapterMap = json(generatedDir + "chapter-map.json").map;
  const withChapter = new Set(Object.values(chapterMap).flat().filter((slug) => slugs.has(slug)));

  const credits = json(imagesDir + "credits.json");
  const images = filesUnder(imagesDir).filter((path) => /\.(?:avif|gif|jpe?g|png|svg|webp)$/i.test(path));
  const labels = entries(imagesDir + "labels/")
    .filter((entry) => entry.isFile() && entry.name.endsWith(".json"))
    .map((entry) => json(imagesDir + "labels/" + entry.name).image);
  const imageNames = new Set(images.map((path) => path.slice(imagesDir.length)));
  const licenses = tally(Object.values(credits).map((credit) => credit.license?.trim() || "未登記"));
  const shareAlike = Object.values(credits).filter((credit) => /^CC BY-SA\b/i.test(credit.license?.trim() ?? ""));
  const replace = shareAlike.filter((credit) => (credit.replaceStatus ?? "待替換") === "待替換");

  const tables = Object.values(json("public/knowledge-data/table-index.json"))
    .filter((table) => slugs.has(table.articleSlug));
  const articleQuestions = json(generatedDir + "article-questions.json");
  const questionMap = json(generatedDir + "question-map.json");
  const slots = json(generatedDir + "question-slots.json")
    .filter((slot) => slugs.has(slot.qkey.split(/[#~]/)[0]));
  const populated = slots.filter((slot) => {
    const entry = questionMap[slot.qkey] ?? {};
    const excluded = new Set(entry.excluded ?? []);
    return [...slot.ids, ...(entry.pinned ?? []), ...(entry.auto ?? [])].some((id) => !excluded.has(id));
  });
  const withArticleQuestions = [...slugs].filter((slug) => articleQuestions[slug]?.ids?.length > 0);
  const withSlotQuestions = new Set(populated.map((slot) => slot.qkey.split(/[#~]/)[0]));

  return [
    table("文章及章節", [
      ["來源文章", sources.length],
      ["有章節對照", withChapter.size],
      ["未見章節對照", sources.length - withChapter.size],
      ["來源尚無已產生文章索引", [...slugs].filter((slug) => !index[slug]).length],
    ]),
    table("依分類", categories),
    table("依主領域", domains),
    table("圖片及授權", [
      ["圖片檔案", images.length],
      ["授權清單登記", Object.keys(credits).length],
      ["有標籤疊加資料的圖片", new Set(labels.filter((name) => imageNames.has(name))).size],
      ["CC BY-SA 登記", shareAlike.length],
      ["CC BY-SA 待替換", replace.length],
    ]),
    table("授權分布（依登記）", licenses),
    "- 待審核與待製作圖片目前以文字追蹤，清單見[需確認總表](../review-checklist.md)及[知識庫進度](../knowledge-progress.md)",
    "- 替換狀態見[圖片授權盤點](../image-license-review.md)",
    table("表格與題目對照", [
      ["已索引的知識表格", tables.length],
      ["有表格索引的篇數", new Set(tables.map((table) => table.articleSlug)).size],
      ["有整篇相關考題", withArticleQuestions.length + "／" + sources.length + " 篇"],
      ["有段落或頁尾等題位實際含題", withSlotQuestions.size + "／" + sources.length + " 篇"],
      ["有效題位", populated.length + "／" + slots.length + " 處"],
    ]),
  ].join("\n\n").replace("\n\n- 替換狀態", "\n- 替換狀態");
}

try {
  const args = process.argv.slice(2);
  if (args.length && (args.length !== 1 || args[0] !== "--check")) {
    throw new Error("用法：node scripts/knowledge-status.mjs [--check]");
  }
  const original = read(outputFile);
  const startAt = original.indexOf(start);
  const endAt = original.indexOf(end);
  if (startAt < 0 || endAt < startAt || startAt !== original.lastIndexOf(start) || endAt !== original.lastIndexOf(end)) {
    throw new Error(outputFile + " 必須有唯一且依序出現的起訖標記");
  }
  const updated = original.slice(0, startAt + start.length) + "\n\n" + statusBlock() + "\n\n" + original.slice(endAt);
  if (updated === original) {
    console.log(outputFile + "：製作狀況已是最新");
  } else if (args[0] === "--check") {
    console.log(outputFile + "：製作狀況已過期，請執行 node scripts/knowledge-status.mjs");
    process.exitCode = 1;
  } else {
    writeFileSync(root + outputFile, updated, "utf8");
    console.log(outputFile + "：已更新製作狀況");
  }
} catch (error) {
  console.error("無法產生知識庫製作狀況：" + error.message);
  process.exitCode = 1;
}
