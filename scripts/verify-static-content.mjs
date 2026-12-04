#!/usr/bin/env node
// S1 P1 驗收驗證腳本（docs/specs/s1-static-content.md 第五節 P1.5）
//
// 兩階段驗證：
//   1. 資料相等：逐一呼叫 supabase-source 與 static-source 的每個內容函式，
//      比對回傳值的鍵、型別、null、日期字串與順序是否完全相同。
//      完整範圍：全部題目（135 份考卷）、全部章節（162 章）、全部比較表（384 張）、
//      全部疾病標籤（1,155 個）、30 組隨機 getQuestionsForScope 條件。
//   2. 頁面相同：同一份程式依序啟動 CONTENT_SOURCE=supabase 與 CONTENT_SOURCE=static
//      兩個 dev server，抓齊規格列出的所有頁面，去掉動態 nonce／時間戳後逐字比對 HTML。
//
// 用法：
//   node scripts/verify-static-content.mjs --quick                  除錯用小範圍（省 Supabase 流量）
//   node scripts/verify-static-content.mjs --data-only [--quick]    只跑函式比對
//   node scripts/verify-static-content.mjs --pages-only [--quick]   只跑頁面 HTML 比對
//   node scripts/verify-static-content.mjs --out docs/specs/s1-baseline/verify-p1.txt  完整驗證並輸出檔案

import { spawn } from "node:child_process";
import fs from "node:fs";
import module from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createClient as createSupabaseJsClient } from "@supabase/supabase-js";
import ts from "typescript";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// ===== 1. 載入 .env.local（不覆寫外部已設定的環境變數） =====

function loadEnvLocal() {
  const envPath = path.join(ROOT, ".env.local");
  if (!fs.existsSync(envPath)) return;
  for (const rawLine of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = val;
  }
}

// ===== 2. 註冊輕量 TypeScript + @/ 別名載入器，直接匯入專案原始碼 =====

function installTsHooks() {
  const tryResolveFile = (basePath) => {
    const candidates = [
      basePath,
      `${basePath}.ts`,
      `${basePath}.tsx`,
      `${basePath}.js`,
      `${basePath}.mjs`,
      `${basePath}.json`,
      path.join(basePath, "index.ts"),
      path.join(basePath, "index.tsx"),
      path.join(basePath, "index.js"),
    ];
    for (const c of candidates) {
      if (fs.existsSync(c) && fs.statSync(c).isFile()) return c;
    }
    return null;
  };

  module.registerHooks({
    resolve(specifier, context, nextResolve) {
      // 獨立 Node 執行時略過 Next.js server-only 請求模組（supabase-source 由 factory 注入 client）
      if (specifier === "next/headers") {
        return { url: "data:text/javascript,export async function cookies(){throw new Error('no cookies');}", shortCircuit: true };
      }
      if (specifier.startsWith("@/")) {
        const resolved = tryResolveFile(path.join(ROOT, "src", specifier.slice(2)));
        if (resolved) return { url: pathToFileURL(resolved).href, shortCircuit: true };
      }
      if ((specifier.startsWith("./") || specifier.startsWith("../")) && context.parentURL?.startsWith("file:")) {
        const parentDir = path.dirname(fileURLToPath(context.parentURL));
        const resolved = tryResolveFile(path.resolve(parentDir, specifier));
        if (resolved) return { url: pathToFileURL(resolved).href, shortCircuit: true };
      }
      return nextResolve(specifier, context);
    },
    load(url, context, nextLoad) {
      if (url.startsWith("file:")) {
        const filePath = fileURLToPath(url);
        if (filePath.endsWith(".ts") || filePath.endsWith(".tsx")) {
          const raw = fs.readFileSync(filePath, "utf8");
          const out = ts.transpileModule(raw, {
            fileName: filePath,
            compilerOptions: {
              module: ts.ModuleKind.ESNext,
              target: ts.ScriptTarget.ES2022,
              jsx: ts.JsxEmit.ReactJSX,
              verbatimModuleSyntax: false,
            },
          });
          return { format: "module", source: out.outputText, shortCircuit: true };
        }
        if (filePath.endsWith(".json")) {
          const raw = fs.readFileSync(filePath, "utf8");
          return { format: "module", source: `export default ${raw};`, shortCircuit: true };
        }
      }
      return nextLoad(url, context);
    },
  });
}

// ===== 3. 嚴格深層比對（型別、null、鍵集合、日期字串、陣列順序） =====

function deepDiff(a, b, loc = "$") {
  if (Object.is(a, b)) return null;
  if (a === null || b === null || typeof a !== typeof b) {
    return `${loc}: supabase=${JSON.stringify(a)} vs static=${JSON.stringify(b)}`;
  }
  if (a instanceof Map && b instanceof Map) {
    if (a.size !== b.size) {
      const aKeys = [...a.keys()].filter((k) => !b.has(k)).slice(0, 5);
      const bKeys = [...b.keys()].filter((k) => !a.has(k)).slice(0, 5);
      return `${loc}: Map size supabase=${a.size} vs static=${b.size} (onlySupa=${JSON.stringify(aKeys)}, onlyStatic=${JSON.stringify(bKeys)})`;
    }
    for (const [k, v] of a.entries()) {
      if (!b.has(k)) return `${loc}: Map missing key ${JSON.stringify(k)} in static`;
      const d = deepDiff(v, b.get(k), `${loc}.get(${JSON.stringify(k)})`);
      if (d) return d;
    }
    return null;
  }
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b)) {
      return `${loc}: array vs non-array`;
    }
    if (a.length !== b.length) {
      return `${loc}: length supabase=${a.length} vs static=${b.length}`;
    }
    for (let i = 0; i < a.length; i++) {
      const d = deepDiff(a[i], b[i], `${loc}[${i}]`);
      if (d) return d;
    }
    return null;
  }
  if (typeof a === "object") {
    const aKeys = Object.keys(a).sort();
    const bKeys = Object.keys(b).sort();
    if (aKeys.length !== bKeys.length || aKeys.some((k, i) => k !== bKeys[i])) {
      const onlyA = aKeys.filter((k) => !(k in b));
      const onlyB = bKeys.filter((k) => !(k in a));
      return `${loc}: keys mismatch (onlySupa=${JSON.stringify(onlyA)}, onlyStatic=${JSON.stringify(onlyB)})`;
    }
    for (const k of aKeys) {
      const d = deepDiff(a[k], b[k], `${loc}.${k}`);
      if (d) return d;
    }
    return null;
  }
  return `${loc}: supabase=${JSON.stringify(a)} vs static=${JSON.stringify(b)}`;
}

// 可重現的偽亂數（供 30 組隨機 getQuestionsForScope 條件）
function mulberry32(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

async function runPool(items, concurrency, worker) {
  let idx = 0;
  const results = new Array(items.length);
  const runners = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (true) {
      const cur = idx++;
      if (cur >= items.length) break;
      results[cur] = await worker(items[cur], cur);
    }
  });
  await Promise.all(runners);
  return results;
}

// ===== 4. 階段一：函式資料相等驗證 =====

async function verifyData({ quick, scopeOnly = false, log }) {
  installTsHooks();
  const { staticSource } = await import(pathToFileURL(path.join(ROOT, "src/lib/content/static-source.ts")).href);
  const { createSupabaseSource } = await import(pathToFileURL(path.join(ROOT, "src/lib/content/supabase-source.ts")).href);
  const { buildTreeNodesFromRefs } = await import(pathToFileURL(path.join(ROOT, "src/lib/reading-nav.ts")).href);
  const { crossIdsByTopic } = await import(pathToFileURL(path.join(ROOT, "src/lib/cross-placement.ts")).href);

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error("缺少 NEXT_PUBLIC_SUPABASE_URL 或 NEXT_PUBLIC_SUPABASE_ANON_KEY（請確認 .env.local）");
  }
  const sbClient = createSupabaseJsClient(url, key, { auth: { persistSession: false } });
  const supabaseSource = createSupabaseSource(() => sbClient);

  const CONCURRENCY = 6;
  const summary = [];
  let totalFailures = 0;

  async function testFn(name, cases, runCase, { concurrency = CONCURRENCY } = {}) {
    let passed = 0;
    const failures = [];
    let orderDiffNotes = 0;
    const formatErr = (err) => {
      if (err instanceof Error) return err.message;
      if (err && typeof err === "object") return JSON.stringify(err);
      return String(err);
    };
    const isTransient = (err) => {
      const msg = formatErr(err);
      return msg.includes("57014") || msg.includes("statement timeout") || msg.includes("fetch failed");
    };
    await runPool(cases, concurrency, async (c, idx) => {
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          const res = await runCase(c, idx);
          if (res.ok) {
            passed++;
            if (res.orderOnlyNote) orderDiffNotes++;
          } else {
            failures.push(`  [${res.label ?? idx}] ${res.diff}`);
          }
          return;
        } catch (err) {
          if (attempt < 3 && isTransient(err)) {
            await new Promise((r) => setTimeout(r, attempt * 1500));
            continue;
          }
          failures.push(`  [${idx}] 例外：${formatErr(err)}`);
          return;
        }
      }
    });
    summary.push({ name, total: cases.length, passed, failures, orderDiffNotes });
    totalFailures += failures.length;
    const note = orderDiffNotes > 0 ? `（含 ${orderDiffNotes} 組無 ORDER BY 查詢已依主鍵正規化順序）` : "";
    const status = failures.length === 0 ? "PASS" : "FAIL";
    log(`  [${status}] ${name.padEnd(32)} ${passed}/${cases.length} 相同${note}`);
    for (const f of failures.slice(0, 5)) log(`    ${f}`);
    if (failures.length > 5) log(`    ... 其餘 ${failures.length - 5} 筆省略`);
  }

  // 先從靜態檔取得清單作為測試母體（實際值一律與 Supabase 現查結果比對）
  const meta = JSON.parse(fs.readFileSync(path.join(ROOT, "public/content-data/meta.json"), "utf8"));
  const tablesFile = JSON.parse(fs.readFileSync(path.join(ROOT, "public/content-data/tables.json"), "utf8"));
  const tagsFile = JSON.parse(fs.readFileSync(path.join(ROOT, "public/content-data/tags.json"), "utf8"));
  const paperFiles = fs.readdirSync(path.join(ROOT, "public/content-data/papers"))
    .filter((f) => f.endsWith(".json"))
    .sort();

  const subjects = meta.subjects;
  const chapters = meta.chapters;
  const topicsByChapter = new Map();
  for (const t of meta.topics) {
    const arr = topicsByChapter.get(t.chapter_id) ?? [];
    arr.push(t);
    topicsByChapter.set(t.chapter_id, arr);
  }
  const chaptersBySubject = new Map();
  for (const c of chapters) {
    const arr = chaptersBySubject.get(c.subject_id) ?? [];
    arr.push(c);
    chaptersBySubject.set(c.subject_id, arr);
  }

  const pickSlice = (arr, n) => (quick ? arr.slice(0, Math.min(n, arr.length)) : arr);

  log(`## 一、資料層函式逐項比對（mode=${scopeOnly ? "scope-only" : quick ? "quick" : "full"}）`);
  log("");

  const topChapterIds = [...meta.chapter_question_counts]
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => id);

  if (!scopeOnly) {
  // 1. subjects / chapters / counts / sittings / table_chapter_counts / exam_papers
  await testFn("getSubjects", [null], async () => {
    const [a, b] = await Promise.all([supabaseSource.getSubjects(), staticSource.getSubjects()]);
    const diff = deepDiff(a, b);
    return { ok: !diff, diff, label: "all" };
  });

  const subjectCases = [...pickSlice(subjects.map((s) => s.id), 3), "99_不存在"];
  await testFn("getSubject", subjectCases, async (sid) => {
    const [a, b] = await Promise.all([supabaseSource.getSubject(sid), staticSource.getSubject(sid)]);
    const diff = deepDiff(a, b);
    return { ok: !diff, diff, label: sid };
  });

  await testFn("getChapters", pickSlice(subjects.map((s) => s.id), 3), async (sid) => {
    const [a, b] = await Promise.all([supabaseSource.getChapters(sid), staticSource.getChapters(sid)]);
    const diff = deepDiff(a, b);
    return { ok: !diff, diff, label: sid };
  });

  await testFn("getAllChapters", [null], async () => {
    const [a, b] = await Promise.all([supabaseSource.getAllChapters(), staticSource.getAllChapters()]);
    const diff = deepDiff(a, b);
    return { ok: !diff, diff, label: "all" };
  });

  const countBatchCases = [
    [],
    ...pickSlice(subjects.map((s) => (chaptersBySubject.get(s.id) ?? []).map((c) => c.id)), 3),
  ];
  await testFn("getQuestionCountsByChapter", countBatchCases, async (cids) => {
    const [a, b] = await Promise.all([
      supabaseSource.getQuestionCountsByChapter(cids),
      staticSource.getQuestionCountsByChapter(cids),
    ]);
    const diff = deepDiff(a, b);
    return { ok: !diff, diff, label: `n=${cids.length}` };
  });

  await testFn("getCardCountsByChapter", countBatchCases, async (cids) => {
    const [a, b] = await Promise.all([
      supabaseSource.getCardCountsByChapter(cids),
      staticSource.getCardCountsByChapter(cids),
    ]);
    const diff = deepDiff(a, b);
    return { ok: !diff, diff, label: `n=${cids.length}` };
  });

  await testFn("getAllChapterQuestionCounts", [null], async () => {
    const [a, b] = await Promise.all([
      supabaseSource.getAllChapterQuestionCounts(),
      staticSource.getAllChapterQuestionCounts(),
    ]);
    const diff = deepDiff(a, b);
    return { ok: !diff, diff, label: "all" };
  });

  await testFn("getAllChapterCardCounts", [null], async () => {
    const [a, b] = await Promise.all([
      supabaseSource.getAllChapterCardCounts(),
      staticSource.getAllChapterCardCounts(),
    ]);
    const diff = deepDiff(a, b);
    return { ok: !diff, diff, label: "all" };
  });

  await testFn("getExamSittings", [null], async () => {
    const [a, b] = await Promise.all([supabaseSource.getExamSittings(), staticSource.getExamSittings()]);
    const diff = deepDiff(a, b);
    return { ok: !diff, diff, label: "all" };
  });

  await testFn("getTableChapterCounts", [null], async () => {
    const [a, b] = await Promise.all([
      supabaseSource.getTableChapterCounts(),
      staticSource.getTableChapterCounts(),
    ]);
    const diff = deepDiff(a, b);
    return { ok: !diff, diff, label: "all" };
  });

  await testFn("getExamPapers", [null], async () => {
    const [a, b] = await Promise.all([supabaseSource.getExamPapers(), staticSource.getExamPapers()]);
    const rawDiff = deepDiff(a, b);
    if (!rawDiff) return { ok: true, label: "all" };
    // exam_papers view 無 ORDER BY，原程式只排 sitting DESC / isMakeup ASC，同梯次 5 科順序不固定
    const norm = (arr) =>
      [...arr].sort(
        (x, y) =>
          y.sitting.localeCompare(x.sitting) ||
          Number(x.isMakeup) - Number(y.isMakeup) ||
          x.groupId.localeCompare(y.groupId),
      );
    const canonDiff = deepDiff(norm(a), norm(b));
    return { ok: !canonDiff, diff: canonDiff, label: "all", orderOnlyNote: !canonDiff };
  });

  // 2. 章節相關（全部 162 章；quick 模式取 5 章含前 3 大章）
  const testChapters = quick
    ? topChapterIds.slice(0, 5).map((id) => chapters.find((c) => c.id === id))
    : chapters;

  await testFn("getChapter", [...testChapters.map((c) => c.id), 999999], async (cid) => {
    const [a, b] = await Promise.all([supabaseSource.getChapter(cid), staticSource.getChapter(cid)]);
    const diff = deepDiff(a, b);
    return { ok: !diff, diff, label: `ch=${cid}` };
  });

  await testFn("getTopics", testChapters.map((c) => c.id), async (cid) => {
    const [a, b] = await Promise.all([supabaseSource.getTopics(cid), staticSource.getTopics(cid)]);
    const diff = deepDiff(a, b);
    return { ok: !diff, diff, label: `ch=${cid}` };
  });

  // getTopicLinks：從真實章節／主題組合（含存在與不存在的路徑）
  const topicLinkBatches = pickSlice(testChapters, quick ? 3 : 20).map((ch) => {
    const ts = topicsByChapter.get(ch.id) ?? [];
    const keys = ts.slice(0, 8).map((t) => `${ch.full_title} > ${t.natural_key.split(">").join(" > ")}`);
    keys.push(`${ch.full_title} > 不存在的段落`);
    keys.push("不存在的章節 > 段落");
    return { cid: ch.id, keys };
  });
  await testFn("getTopicLinks", topicLinkBatches, async ({ cid, keys }) => {
    const [a, b] = await Promise.all([supabaseSource.getTopicLinks(keys), staticSource.getTopicLinks(keys)]);
    const diff = deepDiff(a, b);
    return { ok: !diff, diff, label: `ch=${cid}` };
  });

  const topicMapCases = quick
    ? [meta.topics.slice(0, 100).map((t) => t.id)]
    : subjects.map((s) => {
        const cids = new Set((chaptersBySubject.get(s.id) ?? []).map((c) => c.id));
        return meta.topics.filter((t) => cids.has(t.chapter_id)).map((t) => t.id);
      });
  await testFn("getTopicChapterMap", topicMapCases, async (tids) => {
    const [a, b] = await Promise.all([
      supabaseSource.getTopicChapterMap(tids),
      staticSource.getTopicChapterMap(tids),
    ]);
    const diff = deepDiff(a, b);
    return { ok: !diff, diff, label: `n=${tids.length}` };
  });

  await testFn("getQuestionsByTopicIds", testChapters, async (ch) => {
    const tids = (topicsByChapter.get(ch.id) ?? []).map((t) => t.id);
    const [a, b] = await Promise.all([
      supabaseSource.getQuestionsByTopicIds(tids),
      staticSource.getQuestionsByTopicIds(tids),
    ]);
    const diff = deepDiff(a, b);
    return { ok: !diff, diff, label: `ch=${ch.id}` };
  });

  await testFn("getQuestionRefsByTopicIds", testChapters, async (ch) => {
    const tids = (topicsByChapter.get(ch.id) ?? []).map((t) => t.id);
    const [a, b] = await Promise.all([
      supabaseSource.getQuestionRefsByTopicIds(tids),
      staticSource.getQuestionRefsByTopicIds(tids),
    ]);
    const diff = deepDiff(a, b);
    return { ok: !diff, diff, label: `ch=${ch.id}` };
  });

  await testFn("getCardsByChapter", testChapters, async (ch) => {
    const [a, b] = await Promise.all([
      supabaseSource.getCardsByChapter(ch.id),
      staticSource.getCardsByChapter(ch.id),
    ]);
    const diff = deepDiff(a, b);
    return { ok: !diff, diff, label: `ch=${ch.id}` };
  });

  // getChapterTreeNodes（比對用兩邊 source 各自組出的 TreeNode[]）
  const buildTreeWith = async (src, cid) => {
    const ch = await src.getChapter(cid);
    if (!ch) return null;
    const [topics, cards] = await Promise.all([src.getTopics(cid), src.getCardsByChapter(cid)]);
    const refs = await src.getQuestionRefsByTopicIds(topics.map((t) => t.id));
    const cross = new Map([...crossIdsByTopic(ch.full_title, topics)].map(([id, ids]) => [id, ids.length]));
    return buildTreeNodesFromRefs(ch, topics, refs, cards, cross);
  };
  await testFn("getChapterTreeNodes", testChapters, async (ch) => {
    const [a, b] = await Promise.all([
      buildTreeWith(supabaseSource, ch.id),
      buildTreeWith(staticSource, ch.id),
    ]);
    const diff = deepDiff(a, b);
    return { ok: !diff, diff, label: `ch=${ch.id}` };
  });

  // 依章節測試每題的 tags / diseaseTags / otherChapters / tables（涵蓋全部 9,210 題）
  const chapterQIds = testChapters.map((ch) => {
    const f = JSON.parse(fs.readFileSync(path.join(ROOT, `public/content-data/chapters/${ch.id}.json`), "utf8"));
    return { cid: ch.id, qids: f.questions.map((q) => q.id) };
  });

  const sortTags = (arr) =>
    [...arr].sort(
      (x, y) =>
        x.question_id.localeCompare(y.question_id) ||
        x.tag_type.localeCompare(y.tag_type) ||
        x.tag_value.localeCompare(y.tag_value) ||
        (x.id ?? 0) - (y.id ?? 0),
    );
  await testFn("getTagsForQuestions", chapterQIds, async ({ cid, qids }) => {
    const [a, b] = await Promise.all([
      supabaseSource.getTagsForQuestions(qids),
      staticSource.getTagsForQuestions(qids),
    ]);
    const rawDiff = deepDiff(a, b);
    if (!rawDiff) return { ok: true, label: `ch=${cid}` };
    const canonDiff = deepDiff(sortTags(a), sortTags(b));
    return { ok: !canonDiff, diff: canonDiff, label: `ch=${cid}`, orderOnlyNote: !canonDiff };
  });

  await testFn("getDiseaseTagsForQuestions", chapterQIds, async ({ cid, qids }) => {
    const [a, b] = await Promise.all([
      supabaseSource.getDiseaseTagsForQuestions(qids),
      staticSource.getDiseaseTagsForQuestions(qids),
    ]);
    const rawDiff = deepDiff(a, b);
    if (!rawDiff) return { ok: true, label: `ch=${cid}` };
    const normMap = (m) => new Map([...m.entries()].map(([k, v]) => [k, [...v].sort()]));
    const canonDiff = deepDiff(normMap(a), normMap(b));
    return { ok: !canonDiff, diff: canonDiff, label: `ch=${cid}`, orderOnlyNote: !canonDiff };
  });

  await testFn("getOtherChaptersForQuestions", chapterQIds, async ({ cid, qids }) => {
    const [a1, b1, a2, b2] = await Promise.all([
      supabaseSource.getOtherChaptersForQuestions(qids, cid),
      staticSource.getOtherChaptersForQuestions(qids, cid),
      supabaseSource.getOtherChaptersForQuestions(qids, null),
      staticSource.getOtherChaptersForQuestions(qids, null),
    ]);
    const d1 = deepDiff(a1, b1, "exclude=cid");
    const d2 = d1 ?? deepDiff(a2, b2, "exclude=null");
    return { ok: !d2, diff: d2, label: `ch=${cid}` };
  });

  await testFn("getTablesForQuestions", chapterQIds, async ({ cid, qids }) => {
    const [a, b] = await Promise.all([
      supabaseSource.getTablesForQuestions(qids),
      staticSource.getTablesForQuestions(qids),
    ]);
    const rawDiff = deepDiff(a, b);
    if (!rawDiff) return { ok: true, label: `ch=${cid}` };
    const normMap = (m) =>
      new Map([...m.entries()].map(([k, v]) => [k, [...v].sort((x, y) => x.id.localeCompare(y.id))]));
    const canonDiff = deepDiff(normMap(a), normMap(b));
    return { ok: !canonDiff, diff: canonDiff, label: `ch=${cid}`, orderOnlyNote: !canonDiff };
  });

  // 3. 全部題目（依 135 份考卷）：getQuestionsByIds、getQuestionMetaByIds、getMockExamPaper
  const testPaperFiles = quick
    ? [paperFiles[0], paperFiles.find((f) => f.includes("makeup")) ?? paperFiles[1], paperFiles[paperFiles.length - 1]]
    : paperFiles;
  const paperSpecs = testPaperFiles.map((fname) => {
    const data = JSON.parse(fs.readFileSync(path.join(ROOT, "public/content-data/papers", fname), "utf8"));
    const sample = data.questions[0];
    return {
      paper: data.paper,
      ids: data.questions.map((q) => q.id),
      sitting: sample.exam_sitting,
      isMakeup: sample.is_makeup,
      groupId: sample.exam_group_id,
    };
  });

  const sortById = (arr) => [...arr].sort((x, y) => x.id.localeCompare(y.id, "en-US"));

  await testFn("getQuestionsByIds (by paper)", paperSpecs, async (p) => {
    const [a, b] = await Promise.all([
      supabaseSource.getQuestionsByIds(p.ids),
      staticSource.getQuestionsByIds(p.ids),
    ]);
    const rawDiff = deepDiff(a, b);
    if (!rawDiff) return { ok: true, label: p.paper };
    const canonDiff = deepDiff(sortById(a), sortById(b));
    return { ok: !canonDiff, diff: canonDiff, label: p.paper, orderOnlyNote: !canonDiff };
  });

  await testFn("getQuestionMetaByIds (by paper)", paperSpecs, async (p) => {
    const [a, b] = await Promise.all([
      supabaseSource.getQuestionMetaByIds(p.ids),
      staticSource.getQuestionMetaByIds(p.ids),
    ]);
    const rawDiff = deepDiff(a, b);
    if (!rawDiff) return { ok: true, label: p.paper };
    const canonDiff = deepDiff(sortById(a), sortById(b));
    return { ok: !canonDiff, diff: canonDiff, label: p.paper, orderOnlyNote: !canonDiff };
  });

  await testFn("getMockExamPaper (all papers)", paperSpecs, async (p) => {
    const [a, b] = await Promise.all([
      supabaseSource.getMockExamPaper({ sitting: p.sitting, isMakeup: p.isMakeup }, p.groupId),
      staticSource.getMockExamPaper({ sitting: p.sitting, isMakeup: p.isMakeup }, p.groupId),
    ]);
    const diff = deepDiff(a, b);
    return { ok: !diff, diff, label: p.paper };
  });

  // 4. 全部比較表（384 張）
  await testFn("getAllTables", [null], async () => {
    const [a, b] = await Promise.all([supabaseSource.getAllTables(), staticSource.getAllTables()]);
    const diff = deepDiff(a, b);
    return { ok: !diff, diff, label: "all" };
  });

  const testTables = pickSlice(tablesFile.tables, 8);
  await testFn("getTable", [...testTables.map((t) => t.id), "tbl_nonexistent"], async (tid) => {
    const [a, b] = await Promise.all([supabaseSource.getTable(tid), staticSource.getTable(tid)]);
    const diff = deepDiff(a, b);
    return { ok: !diff, diff, label: tid };
  });

  await testFn("getQuestionsForTable", testTables.map((t) => t.id), async (tid) => {
    const [a, b] = await Promise.all([
      supabaseSource.getQuestionsForTable(tid),
      staticSource.getQuestionsForTable(tid),
    ]);
    const rawDiff = deepDiff(a, b);
    if (!rawDiff) return { ok: true, label: tid };
    const canonDiff = deepDiff(sortById(a), sortById(b));
    return { ok: !canonDiff, diff: canonDiff, label: tid, orderOnlyNote: !canonDiff };
  });

  // 5. 全部疾病標籤（1,155 個；quick 模式必含 >60 題的大標籤）
  await testFn("getDiseaseTagSample", [1, 30, 100], async (lim) => {
    const [a, b] = await Promise.all([
      supabaseSource.getDiseaseTagSample(lim),
      staticSource.getDiseaseTagSample(lim),
    ]);
    const diff = deepDiff(a, b);
    return { ok: !diff, diff, label: `limit=${lim}` };
  });

  const allDzTags = Object.keys(tagsFile.by_tag).sort();
  const bigDzTags = allDzTags.filter((t) => tagsFile.by_tag[t].length > 60);
  const testDzTags = quick
    ? [...new Set([...bigDzTags.slice(0, 5), ...allDzTags.slice(0, 5)])]
    : allDzTags;
  await testFn("getQuestionsByDiseaseTag", testDzTags, async (tag) => {
    const [a, b] = await Promise.all([
      supabaseSource.getQuestionsByDiseaseTag(tag),
      staticSource.getQuestionsByDiseaseTag(tag),
    ]);
    const rawDiff = deepDiff(a, b);
    if (!rawDiff) return { ok: true, label: tag };
    const canonDiff = deepDiff(sortById(a), sortById(b));
    return { ok: !canonDiff, diff: canonDiff, label: tag, orderOnlyNote: !canonDiff };
  });
  } // end if (!scopeOnly)

  // 6. 30 組隨機 getQuestionsForScope 條件（含單章、跨章、整科 >1000 題、梯次、補考、include、limit、random）
  const rng = mulberry32(20261204);
  const allSittings = meta.sittings;
  const scopeCount = quick ? 5 : 30;
  const scopeCases = [];

  // 第 1 組固定測整科內外（>1,000 題，驗證分頁與排序）
  const msChapters = (chaptersBySubject.get("07_內外") ?? []).map((c) => c.id);
  scopeCases.push({
    label: "full-MS-original (>1000)",
    scope: { chapterIds: msChapters, order: "original" },
  });
  // 第 2 組固定測含補考 106-2m 的 sittingKeys
  scopeCases.push({
    label: "makeup-106-2m",
    scope: {
      chapterIds: topChapterIds.slice(0, 12),
      sittingKeys: { from: "106-2", to: "106-2m" },
      order: "original",
    },
  });

  while (scopeCases.length < scopeCount) {
    const i = scopeCases.length;
    const nCh = 1 + Math.floor(rng() * 6);
    const chIds = [];
    for (let k = 0; k < nCh; k++) {
      chIds.push(chapters[Math.floor(rng() * chapters.length)].id);
    }
    const uniqueChIds = [...new Set(chIds)];
    const mode = i % 5;
    const scope = { chapterIds: uniqueChIds, order: mode === 4 ? "random" : "original" };
    if (mode === 1 || mode === 3) {
      const a = Math.floor(rng() * allSittings.length);
      const b = Math.floor(rng() * allSittings.length);
      const [lo, hi] = a <= b ? [a, b] : [b, a];
      scope.sittingKeys = { from: allSittings[lo], to: allSittings[hi] };
    }
    if (mode === 2) {
      const y1 = 105 + Math.floor(rng() * 8);
      const y2 = y1 + Math.floor(rng() * 4);
      scope.sittingFrom = `${y1}-1`;
      scope.sittingTo = `${Math.min(115, y2)}-9`;
    }
    if (i % 3 === 0) {
      scope.include = (id) => (Number(id.slice(-3)) || 0) % 2 === 0;
    }
    if (mode === 3 || mode === 4) {
      scope.limit = 10 + Math.floor(rng() * 35);
    }
    scopeCases.push({ label: `rand#${i + 1}(ch=${uniqueChIds.length},${scope.order})`, scope });
  }

  // PostgREST 的 .select("*, topics!inner(chapter_id)") 會多帶一個合成欄位 topics:{chapter_id}，
  // 頁面與 Question 型別皆不使用；這裡先驗證其 chapter_id 合法後再剝除比對 22 個 Question 欄位。
  const stripJoinTopics = (rows, allowedChapters) => {
    const allowed = new Set(allowedChapters);
    return rows.map((r) => {
      const { topics, ...rest } = r;
      if (topics && typeof topics === "object" && "chapter_id" in topics && !allowed.has(topics.chapter_id)) {
        throw new Error(`PostgREST topics.chapter_id=${topics.chapter_id} 不在 scope.chapterIds 內`);
      }
      return rest;
    });
  };

  await testFn(
    "getQuestionsForScope",
    scopeCases,
    async ({ label, scope }) => {
      if (scope.order === "original") {
        const [aRaw, b] = await Promise.all([
          supabaseSource.getQuestionsForScope(scope),
          staticSource.getQuestionsForScope(scope),
        ]);
        const a = stripJoinTopics(aRaw, scope.chapterIds);
        const diff = deepDiff(a, b);
        return { ok: !diff, diff, label };
      }
      // random 模式：抓完整母體，驗證 staticSource 回傳的長度、無重複、每題皆在母體中且欄位逐字相等
      const fullScope = { ...scope, order: "original", limit: undefined };
      const [poolRaw, picked] = await Promise.all([
        supabaseSource.getQuestionsForScope(fullScope),
        staticSource.getQuestionsForScope(scope),
      ]);
      const pool = stripJoinTopics(poolRaw, scope.chapterIds);
      const expectedLen = scope.limit && scope.limit > 0 ? Math.min(scope.limit, pool.length) : pool.length;
      if (picked.length !== expectedLen) {
        return { ok: false, diff: `random length got=${picked.length} expected=${expectedLen}`, label };
      }
      const poolById = new Map(pool.map((q) => [q.id, q]));
      const seen = new Set();
      for (const q of picked) {
        if (seen.has(q.id)) return { ok: false, diff: `random duplicate id ${q.id}`, label };
        seen.add(q.id);
        const ref = poolById.get(q.id);
        if (!ref) return { ok: false, diff: `random id ${q.id} not in Supabase pool`, label };
        const diff = deepDiff(ref, q, `random(${q.id})`);
        if (diff) return { ok: false, diff, label };
      }
      return { ok: true, label };
    },
    // getQuestionsForScope 會 join topics 並分頁撈取大量題目，逐筆執行以免觸發免費版 Supabase 8 秒 statement_timeout
    { concurrency: 1 },
  );

  log("");
  const totalCases = summary.reduce((s, x) => s + x.total, 0);
  const totalPassed = summary.reduce((s, x) => s + x.passed, 0);
  log(`資料層總計：${summary.length} 個函式、${totalPassed}/${totalCases} 組通過、${totalFailures} 組失敗`);
  return { totalFailures, totalCases, totalPassed };
}

// ===== 5. 階段二：頁面 HTML 比對 =====

function buildPageList({ quick }) {
  const meta = JSON.parse(fs.readFileSync(path.join(ROOT, "public/content-data/meta.json"), "utf8"));
  const tables = JSON.parse(fs.readFileSync(path.join(ROOT, "public/content-data/tables.json"), "utf8")).tables;

  const top3 = [...meta.chapter_question_counts]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([id]) => id);

  // 另挑 7 個不同科目的章節（合計 10 章，含前 3 大章）
  const extraChapters = [];
  const usedSubjects = new Set();
  for (const ch of meta.chapters) {
    if (top3.includes(ch.id)) continue;
    if (usedSubjects.has(ch.subject_id)) continue;
    usedSubjects.add(ch.subject_id);
    extraChapters.push(ch.id);
    if (extraChapters.length === 7) break;
  }

  const pickTables = [0, 50, 150, 250, 350]
    .filter((i) => i < tables.length)
    .map((i) => tables[i].id);

  const pages = [
    // 首頁
    "/",
    // 科目頁 ×3
    "/subjects/07_%E5%85%A7%E5%A4%96",
    "/subjects/08_%E7%94%A2%E7%A7%91",
    "/subjects/01_%E7%94%9F%E8%A7%A3",
    // 章節頁 ×10（含題數最多的 3 章；前 3 章再加測 view=quiz 展開全部題目）
    ...top3.map((id) => `/chapters/${id}`),
    ...top3.map((id) => `/chapters/${id}?view=quiz`),
    ...extraChapters.map((id) => `/chapters/${id}`),
    // 章節做題頁 ×3（未登入狀態）
    ...top3.map((id) => `/chapters/${id}/quiz`),
    // /tables 與比較表頁 ×5
    "/tables",
    ...pickTables.map((id) => `/tables/${encodeURIComponent(id)}`),
    // 疾病標籤頁 ×3（含 >60 題的糖尿病與樣本第一名的便秘）
    `/diseases/${encodeURIComponent("糖尿病")}`,
    `/diseases/${encodeURIComponent("便秘")}`,
    `/diseases/${encodeURIComponent("乳癌")}`,
    // 知識頁 ×5（皆含大量相關考題）
    "/learn/schizophrenia",
    "/learn/diabetes",
    "/learn/non-parenteral-medication",
    "/learn/labor-process",
    "/learn/medication-administration-principles",
    // 列印頁 ×2
    `/print/questions?source=chapter&chapter=${top3[0]}&xchap=1&tables=1`,
    "/print/tables?subject=07_%E5%85%A7%E5%A4%96",
    // /quiz 設定頁（未登入狀態）
    "/quiz",
    // API 端點（按需載入比較表）
    `/api/tables/${encodeURIComponent(pickTables[0])}`,
  ];

  if (!quick) return pages;
  return [
    "/",
    "/subjects/07_%E5%85%A7%E5%A4%96",
    `/chapters/${top3[0]}?view=quiz`,
    `/chapters/${top3[0]}/quiz`,
    "/tables",
    `/tables/${encodeURIComponent(pickTables[0])}`,
    `/diseases/${encodeURIComponent("糖尿病")}`,
    "/learn/diabetes",
    `/print/questions?source=chapter&chapter=${top3[0]}`,
    "/quiz",
  ];
}

const NEXT_F_RE = /<script>self\.__next_f\.push\((\[[\s\S]*?\])\)<\/script>/g;

/**
 * 找出 `<div hidden id="S:k">...</div>` 的完整成對 </div> 區間並取出內部 HTML，
 * 再依頁面上的 `$RC("B:k","S:k")` 還原成瀏覽器套用 Suspense streaming 後的最終 DOM，
 * 消除平行 Suspense slot（例如 @tree 與章節主體）因讀取速度不同造成的串流先後順序差異。
 */
function applyStreamingSwaps(html) {
  const slots = new Map();
  const hiddenRe = /<div hidden id="(S:[^"]+)">/g;
  const spansToRemove = [];

  for (const m of html.matchAll(hiddenRe)) {
    const id = m[1];
    const start = m.index;
    const innerStart = start + m[0].length;
    let depth = 1;
    let i = innerStart;
    while (i < html.length && depth > 0) {
      const nextOpen = html.indexOf("<div", i);
      const nextClose = html.indexOf("</div>", i);
      if (nextClose < 0) break;
      if (nextOpen >= 0 && nextOpen < nextClose && /[\s>]/.test(html[nextOpen + 4] ?? "")) {
        depth++;
        i = nextOpen + 4;
      } else {
        depth--;
        if (depth === 0) {
          slots.set(id, html.slice(innerStart, nextClose));
          spansToRemove.push([start, nextClose + 6]);
          break;
        }
        i = nextClose + 6;
      }
    }
  }

  // 先從後往前移除已抽出的 <div hidden id="S:...">...</div>
  let out = html;
  for (let k = spansToRemove.length - 1; k >= 0; k--) {
    const [s, e] = spansToRemove[k];
    out = out.slice(0, s) + out.slice(e);
  }

  // 收集 $RC("B:x","S:y") 與 $RS("S:y","P:x") 對應，把 template 替換成真實 slot 內容
  const rcRe = /\$RC\("(B:[^"]+)","(S:[^"]+)"\)/g;
  const rsRe = /\$RS\("(S:[^"]+)","(P:[^"]+)"\)/g;
  const rcSwaps = [];
  const rsSwaps = [];
  for (const m of out.matchAll(rcRe)) rcSwaps.push([m[1], m[2]]);
  for (const m of out.matchAll(rsRe)) rsSwaps.push([m[1], m[2]]);

  // 可能有巢狀 Suspense（B/P 裡面還有 B/P），重複套用直到收斂
  let changed = true;
  let guard = 0;
  while (changed && guard++ < 15) {
    changed = false;
    for (const [sId, pId] of rsSwaps) {
      const content = slots.get(sId);
      if (content === undefined) continue;
      const tpl = `<template id="${pId}"></template>`;
      const idx = out.indexOf(tpl);
      if (idx < 0) continue;
      out = out.slice(0, idx) + content + out.slice(idx + tpl.length);
      changed = true;
    }
    for (const [bId, sId] of rcSwaps) {
      const content = slots.get(sId);
      if (content === undefined) continue;
      const marker = `<!--$?--><template id="${bId}"></template>`;
      const idx = out.indexOf(marker);
      if (idx < 0) continue;
      // 找對應這層 <!--$?--> 的結尾 <!--/$-->
      let depth = 1;
      let cursor = idx + marker.length;
      while (cursor < out.length && depth > 0) {
        const nextO = out.indexOf("<!--$", cursor);
        const nextC = out.indexOf("<!--/$-->", cursor);
        if (nextC < 0) break;
        if (nextO >= 0 && nextO < nextC && (out.startsWith("<!--$-->", nextO) || out.startsWith("<!--$?-->", nextO) || out.startsWith("<!--$!-->", nextO))) {
          depth++;
          cursor = nextO + 5;
        } else {
          depth--;
          if (depth === 0) {
            out = out.slice(0, idx) + `<!--$-->${content}<!--/$-->` + out.slice(nextC + 9);
            changed = true;
            break;
          }
          cursor = nextC + 9;
        }
      }
    }
  }

  // 清除殘留的 $RC / $RS streaming 啟動 script（slot 內容已經還原到 DOM 裡）
  out = out.replace(/<script>[^<]*\$(?:RC|RS)\([^<]*<\/script>/g, "");
  return out;
}

function normalizeDomHtml(html) {
  const withoutFlight = html.replace(NEXT_F_RE, "");
  return applyStreamingSwaps(withoutFlight)
    // 移除可能的 CSP nonce 屬性
    .replace(/\snonce="[^"]*"/g, "")
    // 移除 Next.js 16 每次請求產生的隨機 request id（self.__next_r="..."）
    .replace(/self\.__next_r="[^"]+"/g, 'self.__next_r="<NEXT_R>"')
    // 移除 React 19 streaming 動態編號 id="P:..."（例如 <template id="P:3">）
    .replace(/\sid="[PB]:\d+"/g, ' id="<STREAM_ID>"')
    // 移除開發模式 HMR / React 偶發的 ISO 時間戳（若有）
    .replace(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z/g, "<TIMESTAMP>");
}

/**
 * 解析 React 19 dev mode 的 RSC Flight stream（self.__next_f.push([1, ...])），
 * 從根節點展開所有 chunk 參照（$<hex>、$L<hex>、$@<hex>、$<hex>:path），
 * 濾掉 dev-only 的 :D（stack/timing）與 :N（timestamp）以及 7-tuple JSX 尾端 debug 欄，
 * 並將所有物件鍵排序，消除平行 Suspense 串流先後順序與物件鍵序造成的假差異，
 * 同時完整比對所有 Client Component 的序列化 props（題幹、詳解、表格、標籤、跨章等）。
 */
function normalizeFlightData(html) {
  let stream = "";
  for (const m of html.matchAll(NEXT_F_RE)) {
    try {
      const tuple = JSON.parse(m[1]);
      if (Array.isArray(tuple) && tuple[0] === 1 && typeof tuple[1] === "string") {
        stream += tuple[1];
      }
    } catch {
      // 忽略無法解析的非資料 chunk
    }
  }
  if (!stream) return "";

  const rawById = new Map();
  let pos = 0;
  const len = stream.length;
  while (pos < len) {
    const colon = stream.indexOf(":", pos);
    if (colon < 0) break;
    const id = stream.slice(pos, colon);
    const tag = stream[colon + 1];
    if (tag === "T") {
      const comma = stream.indexOf(",", colon + 2);
      if (comma < 0) break;
      const byteLen = Number.parseInt(stream.slice(colon + 2, comma), 16);
      const restBuf = Buffer.from(stream.slice(comma + 1), "utf8");
      const text = restBuf.subarray(0, byteLen).toString("utf8");
      rawById.set(id, { tag: "T", value: text });
      pos = comma + 1 + text.length;
      continue;
    }
    const nl = stream.indexOf("\n", colon + 1);
    const end = nl < 0 ? len : nl;
    const rawBody = stream.slice(colon + 1, end);
    const knownTag = /^[A-Z]/.test(rawBody) ? rawBody[0] : "";
    const payload = knownTag ? rawBody.slice(1) : rawBody;
    if (knownTag === "D" || knownTag === "N" || knownTag === "H") {
      rawById.set(id, { tag: knownTag, value: null });
    } else if (knownTag === "I") {
      try {
        const parsed = JSON.parse(payload);
        // Client reference: [moduleId, chunks, exportName]，只保留模組名與 exportName
        rawById.set(id, { tag: "I", value: { $ref: parsed[0], export: parsed[2] ?? "default" } });
      } catch {
        rawById.set(id, { tag: "I", value: payload });
      }
    } else {
      try {
        rawById.set(id, { tag: knownTag, value: JSON.parse(payload) });
      } catch {
        rawById.set(id, { tag: knownTag, value: payload });
      }
    }
    pos = nl < 0 ? len : nl + 1;
  }

  const resolvedMemo = new Map();
  const subpathMemo = new Map();
  const resolving = new Set();

  function resolveChunk(hexId) {
    const entry = rawById.get(hexId);
    if (!entry) return `$MISSING_${hexId}`;
    if (entry.tag === "D" || entry.tag === "N") return "<DEBUG>";
    if (entry.tag === "T" || entry.tag === "I") return entry.value;
    if (resolvedMemo.has(hexId)) return resolvedMemo.get(hexId);
    if (resolving.has(hexId)) return "<CYCLE>";
    resolving.add(hexId);
    const val = cleanNode(entry.value);
    resolving.delete(hexId);
    resolvedMemo.set(hexId, val);
    return val;
  }

  function followPath(val, pathParts) {
    let cur = val;
    for (const part of pathParts) {
      if (cur == null || typeof cur !== "object") return `<PATH:${pathParts.join(":")}>`;
      // React Flight JSX element tuple: ["$", type, key, props]
      if (Array.isArray(cur) && cur[0] === "$") {
        if (part === "type") { cur = cur[1]; continue; }
        if (part === "key") { cur = cur[2]; continue; }
        if (part === "props") { cur = cur[3]; continue; }
      }
      cur = cur[part];
    }
    return cur;
  }

  function cleanNode(v) {
    if (typeof v === "string") {
      // 展開 Flight chunk 參照：$L<hex>、$@<hex>、$<hex>、$<hex>:a:b
      const m = /^\$([L@]?)([0-9a-f]+)(?::(.+))?$/.exec(v);
      if (m) {
        const [, , hex, subpath] = m;
        if (rawById.has(hex)) {
          if (subpath) {
            const subKey = `${hex}:${subpath}`;
            if (subpathMemo.has(subKey)) return subpathMemo.get(subKey);
            // 同一個 chunk 內後面的元件會以 $<self>:props:... 指向前面已出現的共享物件，
            // 直接走 rawById 的原始樹取值再 cleanNode，避免被 resolving 誤判成循環。
            const entry = rawById.get(hex);
            if (entry.tag === "D" || entry.tag === "N") return "<DEBUG>";
            const resolved = cleanNode(followPath(entry.value, subpath.split(":")));
            subpathMemo.set(subKey, resolved);
            return resolved;
          }
          return resolveChunk(hex);
        }
      }
      return v;
    }
    if (Array.isArray(v)) {
      // React 19 dev JSX tuple: ["$", type, key, props, owner, stack, debugInfo]
      if (v.length === 7 && v[0] === "$") {
        return ["$", cleanNode(v[1]), cleanNode(v[2]), cleanNode(v[3])];
      }
      return v.map(cleanNode);
    }
    if (v && typeof v === "object") {
      const out = {};
      for (const k of Object.keys(v).sort()) {
        const cleaned = cleanNode(v[k]);
        // chapters/layout.tsx 傳給 ReadingSidebar 的 questionCounts 是 Map entries 陣列，
        // Supabase view 無 ORDER BY 故走訪順序不定，Client 端馬上轉回 Map；這裡依 chapter_id 排序比對
        if (
          (k === "questionCounts" || k === "cardCounts") &&
          Array.isArray(cleaned) &&
          cleaned.every((item) => Array.isArray(item) && item.length === 2 && typeof item[0] === "number")
        ) {
          out[k] = [...cleaned].sort((a, b) => a[0] - b[0]);
        } else {
          out[k] = cleaned;
        }
      }
      return out;
    }
    return v;
  }

  // 從根 chunk "0" 展開完整 RSC 樹（Next.js App Router 一定以 chunk 0 為根）
  if (rawById.has("0")) {
    return JSON.stringify(resolveChunk("0"));
  }
  return JSON.stringify([...rawById.keys()].filter((k) => !["D", "N", "H"].includes(rawById.get(k).tag)).map((k) => resolveChunk(k)));
}

function normalizeHtml(html) {
  return {
    dom: normalizeDomHtml(html),
    flight: normalizeFlightData(html),
  };
}

function formatFirstDiff(a, b) {
  const aLines = a.split("\n");
  const bLines = b.split("\n");
  const max = Math.max(aLines.length, bLines.length);
  for (let i = 0; i < max; i++) {
    const la = aLines[i] ?? "<EOF>";
    const lb = bLines[i] ?? "<EOF>";
    if (la !== lb) {
      // 單行很長（Next.js SSR HTML 經常壓在同一行）時擷取第一個不同字元前後各 120 字
      let pos = 0;
      const minLen = Math.min(la.length, lb.length);
      while (pos < minLen && la[pos] === lb[pos]) pos++;
      const start = Math.max(0, pos - 120);
      const end = pos + 120;
      return [
        `line ${i + 1}, col ${pos + 1} (len supabase=${la.length} vs static=${lb.length}):`,
        `  - supabase: ${la.slice(start, end)}`,
        `  + static  : ${lb.slice(start, end)}`,
      ].join("\n");
    }
  }
  return "length diff only";
}

async function waitForServer(baseUrl, proc, timeoutMs = 60_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (proc.exitCode !== null) {
      throw new Error(`dev server 提前結束（exit=${proc.exitCode}）`);
    }
    try {
      const res = await fetch(`${baseUrl}/`, { redirect: "manual" });
      if (res.status > 0) return;
    } catch {
      // 尚未開始監聽
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`等待 dev server (${baseUrl}) 啟動逾時`);
}

async function stopServer(proc) {
  if (proc.exitCode !== null) return;
  proc.kill("SIGTERM");
  const deadline = Date.now() + 8000;
  while (proc.exitCode === null && Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 200));
  }
  if (proc.exitCode === null) proc.kill("SIGKILL");
  // 等 .next/dev/lock 完全釋放
  await new Promise((r) => setTimeout(r, 600));
}

async function capturePages(contentSource, port, pages) {
  const baseUrl = `http://127.0.0.1:${port}`;
  const stderrChunks = [];
  const nextBin = path.join(ROOT, "node_modules", ".bin", "next");
  const proc = spawn(nextBin, ["dev", "-p", String(port), "-H", "127.0.0.1"], {
    cwd: ROOT,
    env: { ...process.env, CONTENT_SOURCE: contentSource },
    stdio: ["ignore", "ignore", "pipe"],
  });
  proc.stderr.on("data", (d) => stderrChunks.push(d.toString()));

  try {
    await waitForServer(baseUrl, proc);
    const out = new Map();
    for (const urlPath of pages) {
      let captured = null;
      for (let attempt = 1; attempt <= 3; attempt++) {
        const res = await fetch(`${baseUrl}${urlPath}`, { redirect: "manual" });
        const status = res.status;
        const location = res.headers.get("location") ?? null;
        const contentType = res.headers.get("content-type") ?? "";
        const body = await res.text();
        // Supabase 偶發 57014 statement timeout 會回 500，重試一次
        if (status >= 500 && attempt < 3) {
          await new Promise((r) => setTimeout(r, 1500));
          continue;
        }
        let finalStatus = status;
        let finalBody = body;
        if (status >= 300 && status < 400 && location) {
          const followUrl = location.startsWith("http") ? location : `${baseUrl}${location}`;
          const r2 = await fetch(followUrl, { redirect: "follow" });
          finalStatus = r2.status;
          finalBody = await r2.text();
        }
        const isJson = contentType.includes("application/json");
        captured = {
          status,
          location,
          isJson,
          body: isJson ? { dom: JSON.stringify(JSON.parse(body), Object.keys(JSON.parse(body)).sort()), flight: "" } : normalizeHtml(body),
          finalStatus,
          finalBody: isJson ? { dom: "", flight: "" } : normalizeHtml(finalBody),
        };
        break;
      }
      out.set(urlPath, captured);
    }
    return out;
  } catch (err) {
    const tail = stderrChunks.join("").slice(-1000);
    throw new Error(`[CONTENT_SOURCE=${contentSource}] ${err.message}\n${tail}`);
  } finally {
    await stopServer(proc);
  }
}

async function verifyPages({ quick, port, log }) {
  const pages = buildPageList({ quick });
  log("");
  log(`## 二、頁面 HTML 逐頁比對（${pages.length} 頁，port ${port}，依序啟動 CONTENT_SOURCE=supabase 與 static）`);
  log("");

  // 整輪頁面比對前清一次 .next/dev（兩次 server 共用同一份編譯快取，client chunk 檔名雜湊才會相同）
  fs.rmSync(path.join(ROOT, ".next", "dev"), { recursive: true, force: true });
  const supaPages = await capturePages("supabase", port, pages);
  const staticPages = await capturePages("static", port, pages);

  let passed = 0;
  let failed = 0;
  for (const urlPath of pages) {
    const a = supaPages.get(urlPath);
    const b = staticPages.get(urlPath);
    const problems = [];
    if (a.status !== b.status) {
      problems.push(`status supabase=${a.status} vs static=${b.status}`);
    }
    if (a.location !== b.location) {
      problems.push(`location supabase=${a.location} vs static=${b.location}`);
    }
    if (a.status >= 300 && a.status < 400) {
      if (a.finalStatus !== b.finalStatus) {
        problems.push(`finalStatus supabase=${a.finalStatus} vs static=${b.finalStatus}`);
      }
      if (a.finalBody.dom !== b.finalBody.dom) {
        problems.push(`redirect target DOM HTML 不同：\n${formatFirstDiff(a.finalBody.dom, b.finalBody.dom)}`);
      }
      if (a.finalBody.flight !== b.finalBody.flight) {
        problems.push(`redirect target RSC Flight props 不同：\n${formatFirstDiff(a.finalBody.flight, b.finalBody.flight)}`);
      }
    } else {
      if (a.body.dom !== b.body.dom) {
        problems.push(`DOM HTML 不同：\n${formatFirstDiff(a.body.dom, b.body.dom)}`);
      }
      if (a.body.flight !== b.body.flight) {
        problems.push(`RSC Flight props 不同：\n${formatFirstDiff(a.body.flight, b.body.flight)}`);
      }
    }

    if (problems.length === 0) {
      passed++;
      const tag = a.location
        ? `${a.status} → ${a.location} (final ${a.finalStatus}, DOM ${a.finalBody.dom.length}B + Flight ${a.finalBody.flight.length}B)`
        : `${a.status} (DOM ${a.body.dom.length}B + Flight ${a.body.flight.length}B)`;
      log(`  [PASS] ${urlPath}  — ${tag}`);
    } else {
      failed++;
      log(`  [FAIL] ${urlPath}`);
      for (const p of problems) log(`    ${p.split("\n").join("\n    ")}`);
    }
  }

  log("");
  log(`頁面比對總計：${passed}/${pages.length} 頁完全相同、${failed} 頁不同`);
  return { failed, total: pages.length, passed };
}

// ===== 主程式 =====

async function main() {
  loadEnvLocal();
  const argv = process.argv.slice(2);
  const quick = argv.includes("--quick");
  const dataOnly = argv.includes("--data-only");
  const pagesOnly = argv.includes("--pages-only");
  const scopeOnly = argv.includes("--scope-only");
  const outIdx = argv.indexOf("--out");
  const outPath = outIdx >= 0 ? argv[outIdx + 1] : null;
  const portIdx = argv.indexOf("--port");
  const port = portIdx >= 0 ? Number(argv[portIdx + 1]) : 3100;

  const lines = [];
  const log = (line = "") => {
    lines.push(line);
    console.log(line);
  };

  log("S1 P1 靜態內容驗證報告");
  log("======================");
  log(`模式：${scopeOnly ? "scope-only" : quick ? "quick（除錯小範圍）" : "full（完整驗證）"}｜執行範圍：${dataOnly ? "data-only" : pagesOnly ? "pages-only" : "data + pages"}`);
  log("");

  let failures = 0;
  if (!pagesOnly) {
    const r1 = await verifyData({ quick, scopeOnly, log });
    failures += r1.totalFailures;
  }
  if (!dataOnly) {
    const r2 = await verifyPages({ quick, port, log });
    failures += r2.failed;
  }

  log("");
  log(failures === 0 ? "✓ 全部驗證通過（0 差異）" : `✗ 驗證失敗：共 ${failures} 項差異`);

  if (outPath) {
    const absOut = path.isAbsolute(outPath) ? outPath : path.join(ROOT, outPath);
    fs.mkdirSync(path.dirname(absOut), { recursive: true });
    fs.writeFileSync(absOut, lines.join("\n") + "\n", "utf8");
    console.log(`\n已寫入 ${path.relative(ROOT, absOut)}`);
  }

  if (failures > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
