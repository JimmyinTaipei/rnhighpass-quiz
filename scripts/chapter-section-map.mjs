#!/usr/bin/env node
// 章節小節（chapter-outline.json 的 H2／獨立 H3）→ 知識頁段落（slug#anchor）對照。
//
// 資料來源（全離線，不連 Supabase）：
//   - src/data/knowledge/chapter-outline.json     章節大綱與獨立 H3 門檻
//   - public/content-data/meta.json               章節 full_title → chapter id
//   - public/content-data/chapters/<id>.json      每章主章題目與小節 natural_key
//   - src/data/cross-placement.json               各章小節收錄的跨章題號
//   - src/data/knowledge/question-slots.json      知識頁各段落的考題欄位（含明寫 ids）
//   - src/data/knowledge/question-map.json        考題欄位的 auto / pinned / excluded
//   - src/data/knowledge/index.json               知識頁與段落標題、路徑（排除綜合考題區）
//   - content/knowledge/chapter-section-overrides.json  人工判斷覆寫（選填）
//
// 輸出：
//   - src/data/knowledge/chapter-section-map.json
//     格式：{ "<章節全名 > H2(> H3)>": [{ slug, anchor, title, count }] }
//
// 用法：
//   node scripts/chapter-section-map.mjs              產生 chapter-section-map.json 並印統計
//   node scripts/chapter-section-map.mjs --dump-unmapped  輸出原始 0 題／1 題小節清單（供人工判斷）

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const KNOWLEDGE_DATA_DIR = path.join(ROOT, "src/data/knowledge");
const CONTENT_DATA_DIR = path.join(ROOT, "public/content-data");
const OVERRIDES_FILE = path.join(ROOT, "content/knowledge/chapter-section-overrides.json");
const OUT_FILE = path.join(KNOWLEDGE_DATA_DIR, "chapter-section-map.json");

const SKIP_TOPICS = new Set(["綜合題型"]);

function readJson(p) {
  return JSON.parse(fs.readFileSync(p, "utf8"));
}

/** 建置題號 → Set<"slug#anchor">（排除頁尾綜合考題 #questions 與其子段） */
export function buildQuestionToSections(slots, qmap, index) {
  const qToSections = new Map();
  for (const slot of slots) {
    const hashIdx = slot.qkey.indexOf("#");
    if (hashIdx === -1) continue;
    const slug = slot.qkey.slice(0, hashIdx);
    let anchor = slot.qkey.slice(hashIdx + 1).split("~")[0];
    if (anchor === "questions") continue;

    let sectionKey = `${slug}#${anchor}`;
    let secMeta = index.sections[sectionKey];
    if (!secMeta) continue;
    if (Array.isArray(secMeta.path) && secMeta.path.includes("綜合考題")) continue;
    // 畫面上「重點摘要 > 國考常考點(#exam-points)」直接併進 #summary、沒有獨立標題與 DOM id，
    // 合併回 #summary 才能正確展開並捲動定位（見 src/components/learn/toc.ts）。
    if (anchor === "exam-points" && Array.isArray(secMeta.path) && secMeta.path.includes("重點摘要") && index.sections[`${slug}#summary`]) {
      anchor = "summary";
      sectionKey = `${slug}#summary`;
      secMeta = index.sections[sectionKey];
    }

    const entry = qmap[slot.qkey] ?? {};
    const excluded = new Set(entry.excluded ?? []);
    const ids = new Set([
      ...(slot.ids ?? []),
      ...(entry.pinned ?? []),
      ...(entry.auto ?? []),
    ]);
    for (const id of ids) {
      if (excluded.has(id)) continue;
      let set = qToSections.get(id);
      if (!set) {
        set = new Set();
        qToSections.set(id, set);
      }
      set.add(sectionKey);
    }
  }
  return qToSections;
}

/** 載入並驗證人工覆寫檔 */
function loadOverrides(validBlockKeys, index) {
  if (!fs.existsSync(OVERRIDES_FILE)) return {};
  const raw = readJson(OVERRIDES_FILE);
  const errors = [];
  const overrides = {};

  for (const [key, spec] of Object.entries(raw)) {
    if (key.startsWith("_")) continue;
    if (!validBlockKeys.has(key)) {
      errors.push(`不存在的章節小節鍵：「${key}」`);
      continue;
    }

    const validateList = (list, label) => {
      if (!Array.isArray(list)) {
        errors.push(`${key} 的 ${label} 必須是陣列`);
        return [];
      }
      const out = [];
      const seen = new Set();
      for (const item of list) {
        if (!item || typeof item.slug !== "string" || typeof item.anchor !== "string") {
          errors.push(`${key} 的 ${label} 每一項都必須有 slug 與 anchor`);
          continue;
        }
        const secKey = `${item.slug}#${item.anchor}`;
        const secMeta = index.sections[secKey];
        if (!secMeta) {
          errors.push(`${key} 指向不存在的段落：${secKey}`);
          continue;
        }
        if (item.anchor === "questions" || secMeta.path?.includes("綜合考題")) {
          errors.push(`${key} 不可指向綜合考題段落：${secKey}`);
          continue;
        }
        if (seen.has(secKey)) continue;
        seen.add(secKey);
        out.push({ slug: item.slug, anchor: item.anchor });
      }
      return out;
    };

    if (Array.isArray(spec)) {
      overrides[key] = { mode: "replace", items: validateList(spec, "覆寫清單") };
    } else if (spec && typeof spec === "object" && Array.isArray(spec.add)) {
      overrides[key] = { mode: "add", items: validateList(spec.add, "add 清單") };
    } else {
      errors.push(`${key} 的覆寫格式必須是陣列或 { add: [...] }`);
    }
  }

  if (errors.length > 0) {
    console.error(`\n✗ ${path.relative(ROOT, OVERRIDES_FILE)} 驗證失敗（${errors.length} 筆）：`);
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }
  return overrides;
}

/** 讀單一章節的「小節 natural_key → 題號 Set」（含跨章收錄題） */
function loadChapterQuestionsByNaturalKey(chapterId, fullTitle, crossPlacement) {
  const chFile = path.join(CONTENT_DATA_DIR, "chapters", `${chapterId}.json`);
  const chData = readJson(chFile);
  const topicById = new Map(chData.topics.map((t) => [t.id, t]));
  const qByNatKey = new Map();

  const addQ = (nk, qid) => {
    let set = qByNatKey.get(nk);
    if (!set) {
      set = new Set();
      qByNatKey.set(nk, set);
    }
    set.add(qid);
  };

  for (const q of chData.questions ?? []) {
    const t = topicById.get(q.topic_id);
    if (!t) continue;
    addQ(t.natural_key, q.id);
    if (t.parent_topic_id) {
      const parent = topicById.get(t.parent_topic_id);
      if (parent) addQ(parent.natural_key, q.id);
    }
  }

  const chCross = crossPlacement[fullTitle] ?? {};
  for (const [nk, qids] of Object.entries(chCross)) {
    const h2 = nk.includes(">") ? nk.split(">")[0] : nk;
    for (const qid of qids) {
      addQ(nk, qid);
      addQ(h2, qid);
    }
  }

  return qByNatKey;
}

function main() {
  const dumpUnmapped = process.argv.includes("--dump-unmapped");

  const outline = readJson(path.join(KNOWLEDGE_DATA_DIR, "chapter-outline.json"));
  const meta = readJson(path.join(CONTENT_DATA_DIR, "meta.json"));
  const crossPlacement = readJson(path.join(ROOT, "src/data/cross-placement.json"));
  const slots = readJson(path.join(KNOWLEDGE_DATA_DIR, "question-slots.json"));
  const qmap = readJson(path.join(KNOWLEDGE_DATA_DIR, "question-map.json"));
  const index = readJson(path.join(KNOWLEDGE_DATA_DIR, "index.json"));

  const qToSections = buildQuestionToSections(slots, qmap, index);
  const chapterIdByFull = new Map(meta.chapters.map((c) => [c.full_title, c.id]));
  const sep = outline.separator;

  // 先收集所有合法的 H2／獨立 H3 鍵
  const blocks = [];
  const validBlockKeys = new Set();
  for (const ch of outline.chapters) {
    const cid = chapterIdByFull.get(ch.fullTitle);
    if (!cid) {
      console.error(`✗ meta.json 找不到章節：${ch.fullTitle}`);
      process.exit(1);
    }
    const qByNatKey = loadChapterQuestionsByNaturalKey(cid, ch.fullTitle, crossPlacement);
    for (const h2 of ch.topics) {
      if (SKIP_TOPICS.has(h2.title) || h2.count === 0) continue;
      const h2Key = [ch.fullTitle, h2.title].join(sep);
      validBlockKeys.add(h2Key);
      blocks.push({
        key: h2Key,
        chapterId: cid,
        fullTitle: ch.fullTitle,
        naturalKey: h2.title,
        qids: qByNatKey.get(h2.title) ?? new Set(),
      });
      for (const h3 of h2.children) {
        if (!h3.block) continue;
        const h3Key = [h2Key, h3.title].join(sep);
        validBlockKeys.add(h3Key);
        blocks.push({
          key: h3Key,
          chapterId: cid,
          fullTitle: ch.fullTitle,
          naturalKey: `${h2.title}>${h3.title}`,
          qids: qByNatKey.get(`${h2.title}>${h3.title}`) ?? new Set(),
        });
      }
    }
  }

  const overrides = loadOverrides(validBlockKeys, index);

  const output = {};
  let autoZero = 0;
  let autoOne = 0;
  let finalZero = 0;
  let overriddenCount = 0;
  const unmappedRows = [];

  const toEntry = (slug, anchor, count) => {
    const sec = index.sections[`${slug}#${anchor}`];
    return { slug, anchor, title: sec.title, count };
  };

  for (const b of blocks) {
    const secCounts = new Map();
    let matchedQ = 0;
    for (const qid of b.qids) {
      const secs = qToSections.get(qid);
      if (!secs) continue;
      matchedQ++;
      for (const sk of secs) secCounts.set(sk, (secCounts.get(sk) ?? 0) + 1);
    }

    if (matchedQ === 0) autoZero++;
    else if (matchedQ === 1) autoOne++;

    const autoEntries = [...secCounts.entries()]
      .map(([sk, count]) => {
        const [slug, anchor] = sk.split("#");
        return toEntry(slug, anchor, count);
      })
      .sort((a, z) => {
        if (z.count !== a.count) return z.count - a.count;
        const artA = index.articles[a.slug]?.title ?? a.slug;
        const artZ = index.articles[z.slug]?.title ?? z.slug;
        const cmpArt = artA.localeCompare(artZ, "zh-Hant");
        if (cmpArt !== 0) return cmpArt;
        const cmpTitle = a.title.localeCompare(z.title, "zh-Hant");
        if (cmpTitle !== 0) return cmpTitle;
        return `${a.slug}#${a.anchor}`.localeCompare(`${z.slug}#${z.anchor}`);
      });

    if (matchedQ <= 1) {
      unmappedRows.push({
        key: b.key,
        chapterId: b.chapterId,
        naturalKey: b.naturalKey,
        totalQ: b.qids.size,
        matchedQ,
        autoEntries,
      });
    }

    let finalEntries = autoEntries;
    const ov = overrides[b.key];
    if (ov) {
      overriddenCount++;
      if (ov.mode === "replace") {
        finalEntries = ov.items.map(({ slug, anchor }) =>
          toEntry(slug, anchor, secCounts.get(`${slug}#${anchor}`) ?? 0),
        );
      } else if (ov.mode === "add") {
        const addedKeys = new Set(ov.items.map((x) => `${x.slug}#${x.anchor}`));
        const added = ov.items.map(({ slug, anchor }) =>
          toEntry(slug, anchor, secCounts.get(`${slug}#${anchor}`) ?? 0),
        );
        finalEntries = [
          ...added,
          ...autoEntries.filter((e) => !addedKeys.has(`${e.slug}#${e.anchor}`)),
        ];
      }
    }

    if (finalEntries.length === 0) finalZero++;
    output[b.key] = finalEntries;
  }

  if (dumpUnmapped) {
    console.log(JSON.stringify(unmappedRows, null, 2));
    return;
  }

  fs.writeFileSync(OUT_FILE, JSON.stringify(output) + "\n");
  const sizeKB = (fs.statSync(OUT_FILE).size / 1024).toFixed(1);
  console.log(
    `章節段落對照：${blocks.length} 個小節 → ${path.relative(ROOT, OUT_FILE)}（${sizeKB} KB）\n` +
      `  機械結果：0 題 ${autoZero} 節、1 題 ${autoOne} 節（共 ${autoZero + autoOne} 節待檢視）\n` +
      `  人工覆寫：${overriddenCount} 節；合併後仍無段落（退回整篇）：${finalZero} 節`,
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
