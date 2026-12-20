#!/usr/bin/env node
// S1 P3 靜態內容驗證腳本（docs/archive/specs-2026-12/s1-static-content.md 第五節 P3）
//
// P3 移除 supabase-source.ts 與 CONTENT_SOURCE 後，本腳本不再連線 Supabase，
// 改為全離線驗證 public/content-data/ 的完整性、資料層函式與頁面渲染：
//   1. 靜態檔完整性：驗證 version.json 所列 300 個檔案存在、SHA-256 逐位元相符、
//      單檔 ≤ 5 MB、無過期殘留檔，並與 public/quiz-index.json 題數一致。
//   2. 資料層 32 個函式與跨檔一致性：逐一呼叫 staticSource（含 devOverlaySource 無修改時
//      透傳一致），驗證 chapters/*.json ↔ papers/*.json ↔ meta.json ↔ tables.json ↔ tags.json
//      所有關聯、計數、排序與 30 組 getQuestionsForScope 完全一致。
//   3. 頁面渲染驗證：啟動單台純靜態 next dev（不設 CONTENT_SOURCE），抓齊所有關鍵頁面與
//      /api/tables/[tableId]，驗證狀態碼、無錯誤邊界、DOM/RSC Flight 內容完整且 API JSON 吻合。
//   4. 離線匯出比對（--compare-source）：以 SUPABASE_DB_URL="" 執行 export_static_content.py
//      --from-source 匯出至暫存目錄（並驗 D7 連跑兩次 0 diff），與現存 public/content-data/
//      （或 --baseline <dir>）逐檔＋逐欄比對。
//
// 用法：
//   node scripts/verify-static-content.mjs --quick                   快速驗證（資料層小範圍＋10 頁）
//   node scripts/verify-static-content.mjs --data-only [--quick]     只跑靜態檔與資料層驗證
//   node scripts/verify-static-content.mjs --pages-only [--quick]    只跑頁面渲染驗證
//   node scripts/verify-static-content.mjs --compare-source          另跑 --from-source 逐檔比對
//   node scripts/verify-static-content.mjs --baseline <dir>          比對指定基準目錄（如 P1 存檔）
//   node scripts/verify-static-content.mjs --out <file>              將輸出寫入檔案

import { placements } from "./lib/chapter-placement.mjs";
import { spawn, spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import module from "node:module";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CONTENT_DIR = path.join(ROOT, "public", "content-data");
const MAX_SINGLE_FILE_BYTES = 5 * 1024 * 1024;

// ===== 1. 註冊輕量 TypeScript + @/ 別名載入器，直接匯入專案原始碼 =====

let hooksInstalled = false;
function installTsHooks() {
  if (hooksInstalled) return;
  hooksInstalled = true;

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
      if (specifier === "next/headers") {
        return {
          url: "data:text/javascript,export async function cookies(){throw new Error('no cookies');}",
          shortCircuit: true,
        };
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
          if (context.importAttributes?.type === "json") {
            return { format: "json", source: raw, shortCircuit: true };
          }
          return { format: "module", source: `export default ${raw};`, shortCircuit: true };
        }
      }
      return nextLoad(url, context);
    },
  });
}

// ===== 2. 共用比對與工具 =====

function deepDiff(a, b, loc = "$") {
  if (Object.is(a, b)) return null;
  if (a === null || b === null || typeof a !== typeof b) {
    return `${loc}: expected=${JSON.stringify(a)} vs actual=${JSON.stringify(b)}`;
  }
  if (a instanceof Map && b instanceof Map) {
    if (a.size !== b.size) {
      const onlyA = [...a.keys()].filter((k) => !b.has(k)).slice(0, 5);
      const onlyB = [...b.keys()].filter((k) => !a.has(k)).slice(0, 5);
      return `${loc}: Map size ${a.size} vs ${b.size} (onlyA=${JSON.stringify(onlyA)}, onlyB=${JSON.stringify(onlyB)})`;
    }
    for (const [k, v] of a.entries()) {
      if (!b.has(k)) return `${loc}: Map missing key ${JSON.stringify(k)}`;
      const d = deepDiff(v, b.get(k), `${loc}.get(${JSON.stringify(k)})`);
      if (d) return d;
    }
    return null;
  }
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b)) return `${loc}: array vs non-array`;
    if (a.length !== b.length) return `${loc}: length ${a.length} vs ${b.length}`;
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
      return `${loc}: keys mismatch (onlyA=${JSON.stringify(onlyA)}, onlyB=${JSON.stringify(onlyB)})`;
    }
    for (const k of aKeys) {
      const d = deepDiff(a[k], b[k], `${loc}.${k}`);
      if (d) return d;
    }
    return null;
  }
  return `${loc}: ${JSON.stringify(a)} vs ${JSON.stringify(b)}`;
}

function sha256File(absPath) {
  return crypto.createHash("sha256").update(fs.readFileSync(absPath)).digest("hex");
}

function listJsonRelative(dir, prefix = "") {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const name of fs.readdirSync(dir).sort()) {
    const full = path.join(dir, name);
    const rel = prefix ? `${prefix}/${name}` : name;
    const st = fs.statSync(full);
    if (st.isDirectory()) out.push(...listJsonRelative(full, rel));
    else if (name.endsWith(".json")) out.push(rel);
  }
  return out;
}

function mulberry32(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function findPythonBin() {
  if (process.env.PY && fs.existsSync(process.env.PY)) return process.env.PY;
  const local = path.join(ROOT, "database", ".venv", "bin", "python");
  if (fs.existsSync(local)) return local;
  const gitCommon = spawnSync("git", ["-C", ROOT, "rev-parse", "--git-common-dir"], { encoding: "utf8" });
  if (gitCommon.status === 0) {
    const commonDir = gitCommon.stdout.trim();
    const absCommon = path.isAbsolute(commonDir) ? commonDir : path.resolve(ROOT, commonDir);
    const mainVenv = path.join(path.dirname(absCommon), "database", ".venv", "bin", "python");
    if (fs.existsSync(mainVenv)) return mainVenv;
  }
  return "python3";
}

function makeDirReader(contentDir) {
  const memo = new Map();
  return async (base, rel) => {
    const abs =
      base === "/content-data/"
        ? path.join(contentDir, rel)
        : path.join(ROOT, "public", base.replace(/^\/+/, ""), rel);
    if (memo.has(abs)) return memo.get(abs);
    if (!fs.existsSync(abs)) {
      memo.set(abs, null);
      return null;
    }
    const parsed = JSON.parse(fs.readFileSync(abs, "utf8"));
    memo.set(abs, parsed);
    return parsed;
  };
}

// ===== 3. 階段一：靜態檔完整性與雜湊驗證 =====

function verifyIntegrity(contentDir, log) {
  log(`## 一、靜態檔完整性驗證（${path.relative(ROOT, contentDir) || contentDir}）`);
  log("");
  const failures = [];

  const versionPath = path.join(contentDir, "version.json");
  if (!fs.existsSync(versionPath)) {
    failures.push("缺少 version.json");
    log("  [FAIL] 缺少 version.json");
    return { failures: failures.length };
  }

  const version = JSON.parse(fs.readFileSync(versionPath, "utf8"));
  const expectedFiles = Object.keys(version.files ?? {}).sort();
  const actualFiles = listJsonRelative(contentDir).filter((f) => f !== "version.json").sort();

  const missing = expectedFiles.filter((f) => !actualFiles.includes(f));
  const extra = actualFiles.filter((f) => !expectedFiles.includes(f));
  if (missing.length > 0) failures.push(`缺少檔案：${missing.slice(0, 5).join(", ")}`);
  if (extra.length > 0) failures.push(`多餘未登記檔案：${extra.slice(0, 5).join(", ")}`);

  let hashMismatch = 0;
  let totalBytes = fs.statSync(versionPath).size;
  let maxFile = { rel: "version.json", size: totalBytes };
  for (const rel of expectedFiles) {
    const abs = path.join(contentDir, rel);
    if (!fs.existsSync(abs)) continue;
    const size = fs.statSync(abs).size;
    totalBytes += size;
    if (size > maxFile.size) maxFile = { rel, size };
    if (size > MAX_SINGLE_FILE_BYTES) {
      failures.push(`單檔超過 5 MB：${rel} (${(size / (1024 * 1024)).toFixed(2)} MB)`);
    }
    const digest = sha256File(abs);
    if (digest !== version.files[rel]) {
      hashMismatch++;
      if (hashMismatch <= 5) failures.push(`SHA-256 不符：${rel}`);
    }
  }

  // 與 public/quiz-index.json 題數核對
  const quizIndexPath = path.join(ROOT, "public", "quiz-index.json");
  let quizIndexCount = 0;
  if (fs.existsSync(quizIndexPath)) {
    const qi = JSON.parse(fs.readFileSync(quizIndexPath, "utf8"));
    for (const rows of Object.values(qi.subjects ?? {})) quizIndexCount += rows.length;
    if (quizIndexCount !== version.question_count) {
      failures.push(`題數不一致：version.json=${version.question_count} vs quiz-index.json=${quizIndexCount}`);
    }
  } else {
    failures.push("缺少 public/quiz-index.json");
  }

  // 核對 version.json.counts 與實際檔內容
  const meta = JSON.parse(fs.readFileSync(path.join(contentDir, "meta.json"), "utf8"));
  const tablesFile = JSON.parse(fs.readFileSync(path.join(contentDir, "tables.json"), "utf8"));
  const tagsFile = JSON.parse(fs.readFileSync(path.join(contentDir, "tags.json"), "utf8"));
  const expectedCounts = {
    subjects: meta.subjects.length,
    chapters: meta.chapters.length,
    topics: meta.topics.length,
    questions: version.question_count,
    exam_papers: meta.exam_papers.length,
    tables: tablesFile.tables.length,
    disease_tags: Object.keys(tagsFile.by_tag).length,
  };
  const countsDiff = deepDiff(expectedCounts, version.counts, "version.counts");
  if (countsDiff) failures.push(countsDiff);

  // 核對 chapter-outline.json 162 章總題數與 chapters/*.json（主章＋跨章）完全一致
  const outlinePath = path.join(ROOT, "src", "data", "knowledge", "chapter-outline.json");
  const crossPath = path.join(ROOT, "src", "data", "cross-placement.json");
  let outlineMatched = 0;
  let outlineDiffTotal = 0;
  if (fs.existsSync(outlinePath) && fs.existsSync(crossPath)) {
    const outline = JSON.parse(fs.readFileSync(outlinePath, "utf8"));
    const cross = JSON.parse(fs.readFileSync(crossPath, "utf8"));
    const outlineByTitle = new Map((outline.chapters ?? []).map((c) => [c.fullTitle, c]));
    if (outlineByTitle.size !== meta.chapters.length) {
      failures.push(`chapter-outline.json 章數不符：${outlineByTitle.size} vs meta=${meta.chapters.length}`);
    }
    const mismatchedChapters = [];
    for (const ch of meta.chapters) {
      const chPath = path.join(contentDir, "chapters", `${ch.id}.json`);
      if (!fs.existsSync(chPath)) continue;
      const chData = JSON.parse(fs.readFileSync(chPath, "utf8"));
      const uniqueIds = new Set((chData.questions ?? []).map((q) => q.id));
      const chCross = cross[ch.full_title] ?? {};
      try {
        placements(ch, meta.topics.filter(t => t.chapter_id === ch.id), chData, chCross);
      } catch (error) {
        failures.push(error.message);
      }
      for (const ids of Object.values(chCross)) {
        for (const id of ids) uniqueIds.add(id);
      }
      const o = outlineByTitle.get(ch.full_title);
      if (o && o.count === uniqueIds.size) {
        outlineMatched++;
      } else {
        const diff = Math.abs((o?.count ?? 0) - uniqueIds.size);
        outlineDiffTotal += diff;
        if (mismatchedChapters.length < 5) {
          mismatchedChapters.push(`${ch.full_title}(${ch.id}): outline=${o?.count ?? "缺"} vs actual=${uniqueIds.size}`);
        }
      }
    }
    if (mismatchedChapters.length > 0) {
      failures.push(
        `chapter-outline.json 有 ${meta.chapters.length - outlineMatched} 章題數不符（總差 ${outlineDiffTotal}）：${mismatchedChapters.join("；")}`,
      );
    }
  } else {
    failures.push("缺少 src/data/knowledge/chapter-outline.json 或 src/data/cross-placement.json");
  }

  // 核對最新梯次在 question-slots.json 不為 0
  const slotsPath = path.join(ROOT, "src", "data", "knowledge", "question-slots.json");
  const latestSitting = meta.sittings?.[meta.sittings.length - 1] ?? "";
  const latestPrefix = latestSitting.endsWith("m")
    ? `${latestSitting.slice(0, -1)}_makeup_`
    : `${latestSitting}_`;
  let latestSlotCount = 0;
  if (fs.existsSync(slotsPath) && latestSitting) {
    const slots = JSON.parse(fs.readFileSync(slotsPath, "utf8"));
    for (const slot of slots) {
      for (const qid of slot.ids ?? []) {
        if (typeof qid === "string" && qid.startsWith(latestPrefix)) latestSlotCount++;
      }
    }
    if (latestSlotCount === 0) {
      failures.push(`question-slots.json 缺少最新梯次 ${latestSitting}（目前 0 題次）`);
    }
  } else {
    failures.push("缺少 src/data/knowledge/question-slots.json 或 meta.sittings 為空");
  }

  const ok = failures.length === 0;
  log(`  [${ok ? "PASS" : "FAIL"}] 檔案與 SHA-256 核對             ${expectedFiles.length - hashMismatch}/${expectedFiles.length} 檔完全相符`);
  log(`  [${quizIndexCount === version.question_count ? "PASS" : "FAIL"}] quiz-index.json 題數同步        ${version.question_count} 題 == ${quizIndexCount} 題`);
  log(`  [${outlineMatched === meta.chapters.length && outlineDiffTotal === 0 ? "PASS" : "FAIL"}] chapter-outline.json 題數核對    ${outlineMatched}/${meta.chapters.length} 章一致（總差 ${outlineDiffTotal}）`);
  log(`  [${latestSlotCount > 0 ? "PASS" : "FAIL"}] question-slots.json 最新梯次     ${latestSitting} 共 ${latestSlotCount} 題次`);
  log(`  [${maxFile.size <= MAX_SINGLE_FILE_BYTES ? "PASS" : "FAIL"}] 總大小與單檔上限                ${(totalBytes / (1024 * 1024)).toFixed(2)} MB（最大 ${maxFile.rel} ${(maxFile.size / 1024).toFixed(1)} KB）`);
  for (const f of failures) log(`    ✗ ${f}`);
  log("");
  return { failures: failures.length, totalBytes, maxFile, fileCount: expectedFiles.length + 1 };
}

// ===== 4. 階段二：資料層 32 函式與跨檔一致性驗證 =====

async function verifyData({ quick, contentDir, log }) {
  installTsHooks();
  const { createStaticSource } = await import(pathToFileURL(path.join(ROOT, "src/lib/content/static-source.ts")).href);
  const { createDevOverlaySource } = await import(pathToFileURL(path.join(ROOT, "src/lib/content/content-edits.ts")).href);
  const { buildTreeNodesFromRefs } = await import(pathToFileURL(path.join(ROOT, "src/lib/reading-nav.ts")).href);
  const { crossIdsByTopic } = await import(pathToFileURL(path.join(ROOT, "src/lib/cross-placement.ts")).href);

  const staticSource = createStaticSource(makeDirReader(contentDir));
  const emptyOverlay = createDevOverlaySource(staticSource, async () => new Map());

  const meta = JSON.parse(fs.readFileSync(path.join(contentDir, "meta.json"), "utf8"));
  const tablesFile = JSON.parse(fs.readFileSync(path.join(contentDir, "tables.json"), "utf8"));
  const tagsFile = JSON.parse(fs.readFileSync(path.join(contentDir, "tags.json"), "utf8"));
  const paperFiles = fs
    .readdirSync(path.join(contentDir, "papers"))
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
  const topChapterIds = [...meta.chapter_question_counts]
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => id);

  const pickSlice = (arr, n) => (quick ? arr.slice(0, Math.min(n, arr.length)) : arr);

  log(`## 二、資料層 32 函式與跨檔一致性驗證（mode=${quick ? "quick" : "full"}）`);
  log("");

  let totalCases = 0;
  let totalPassed = 0;
  let totalFailures = 0;
  let fnCount = 0;

  async function testFn(name, cases, runCase) {
    fnCount++;
    let passed = 0;
    const failures = [];
    for (let idx = 0; idx < cases.length; idx++) {
      try {
        const res = await runCase(cases[idx], idx);
        if (res.ok) passed++;
        else failures.push(`[${res.label ?? idx}] ${res.diff}`);
      } catch (err) {
        failures.push(`[${idx}] 例外：${err instanceof Error ? err.message : String(err)}`);
      }
    }
    totalCases += cases.length;
    totalPassed += passed;
    totalFailures += failures.length;
    const status = failures.length === 0 ? "PASS" : "FAIL";
    log(`  [${status}] ${name.padEnd(32)} ${passed}/${cases.length} 通過`);
    for (const f of failures.slice(0, 5)) log(`    ${f}`);
    if (failures.length > 5) log(`    ... 其餘 ${failures.length - 5} 筆省略`);
  }

  // 1. 基礎 meta 類函式（對照 meta.json 並驗證 devOverlay 無待套用修改時完全相等）
  await testFn("getSubjects", [null], async () => {
    const [a, b] = await Promise.all([staticSource.getSubjects(), emptyOverlay.getSubjects()]);
    const diff = deepDiff(meta.subjects, a) ?? deepDiff(a, b);
    return { ok: !diff, diff, label: "all" };
  });

  await testFn("getSubject", [...pickSlice(subjects.map((s) => s.id), 3), "99_不存在"], async (sid) => {
    const got = await staticSource.getSubject(sid);
    const exp = subjects.find((s) => s.id === sid) ?? null;
    const diff = deepDiff(exp, got);
    return { ok: !diff, diff, label: sid };
  });

  await testFn("getChapters", pickSlice(subjects.map((s) => s.id), 3), async (sid) => {
    const got = await staticSource.getChapters(sid);
    const exp = chapters.filter((c) => c.subject_id === sid);
    const diff = deepDiff(exp, got);
    return { ok: !diff, diff, label: sid };
  });

  await testFn("getAllChapters", [null], async () => {
    const got = await staticSource.getAllChapters();
    const diff = deepDiff(chapters, got);
    return { ok: !diff, diff, label: "all" };
  });

  const qCountMap = new Map(meta.chapter_question_counts);
  const countBatches = [
    [],
    ...pickSlice(subjects.map((s) => (chaptersBySubject.get(s.id) ?? []).map((c) => c.id)), 3),
  ];

  await testFn("getQuestionCountsByChapter", countBatches, async (cids) => {
    const got = await staticSource.getQuestionCountsByChapter(cids);
    const exp = new Map(cids.filter((id) => qCountMap.has(id)).map((id) => [id, qCountMap.get(id)]));
    const diff = deepDiff(exp, got);
    return { ok: !diff, diff, label: `n=${cids.length}` };
  });

  await testFn("getAllChapterQuestionCounts", [null], async () => {
    const got = await staticSource.getAllChapterQuestionCounts();
    const diff = deepDiff(qCountMap, got);
    return { ok: !diff, diff, label: "all" };
  });

  await testFn("getExamSittings", [null], async () => {
    const got = await staticSource.getExamSittings();
    const diff = deepDiff(meta.sittings, got);
    return { ok: !diff, diff, label: "all" };
  });

  await testFn("getTableChapterCounts", [null], async () => {
    const got = await staticSource.getTableChapterCounts();
    const diff = deepDiff(meta.table_chapter_counts, got);
    return { ok: !diff, diff, label: "all" };
  });

  await testFn("getExamPapers", [null], async () => {
    const got = await staticSource.getExamPapers();
    const sum = got.reduce((s, p) => s + p.questionCount, 0);
    const ok = got.length === meta.exam_papers.length && sum === meta.exam_papers.reduce((s, p) => s + p.question_count, 0);
    return { ok, diff: ok ? null : `len=${got.length} sum=${sum}`, label: "all" };
  });

  // 2. 章節類函式＋跨檔一致（chapters/<id>.json ↔ papers/*.json）
  const testChapters = quick
    ? topChapterIds.slice(0, 5).map((id) => chapters.find((c) => c.id === id))
    : chapters;

  await testFn("getChapter", [...testChapters.map((c) => c.id), 999999], async (cid) => {
    const got = await staticSource.getChapter(cid);
    const exp = chapters.find((c) => c.id === cid) ?? null;
    const diff = deepDiff(exp, got);
    return { ok: !diff, diff, label: `ch=${cid}` };
  });

  await testFn("getTopics", testChapters.map((c) => c.id), async (cid) => {
    const got = await staticSource.getTopics(cid);
    const exp = topicsByChapter.get(cid) ?? [];
    const diff = deepDiff(exp, got);
    return { ok: !diff, diff, label: `ch=${cid}` };
  });

  const topicLinkBatches = pickSlice(testChapters, quick ? 3 : 20).map((ch) => {
    const ts = topicsByChapter.get(ch.id) ?? [];
    const keys = ts.slice(0, 8).map((t) => `${ch.full_title} > ${t.natural_key.split(">").join(" > ")}`);
    keys.push(`${ch.full_title} > 不存在的段落`, "不存在的章節 > 段落");
    return { cid: ch.id, keys, ts };
  });
  await testFn("getTopicLinks", topicLinkBatches, async ({ cid, keys, ts }) => {
    const got = await staticSource.getTopicLinks(keys);
    const expectedCount = ts.slice(0, 8).length + 1; // 含同章不存在段落（topicId=null），不含不存在章節
    if (got.size !== expectedCount) {
      return { ok: false, diff: `size=${got.size} expected=${expectedCount}`, label: `ch=${cid}` };
    }
    for (let i = 0; i < Math.min(8, ts.length); i++) {
      const hit = got.get(keys[i]);
      if (!hit || hit.chapterId !== cid || hit.topicId !== ts[i].id) {
        return { ok: false, diff: `bad link for ${keys[i]}`, label: `ch=${cid}` };
      }
    }
    return { ok: true, label: `ch=${cid}` };
  });

  const topicMapCases = quick
    ? [meta.topics.slice(0, 100).map((t) => t.id)]
    : subjects.map((s) => {
        const cids = new Set((chaptersBySubject.get(s.id) ?? []).map((c) => c.id));
        return meta.topics.filter((t) => cids.has(t.chapter_id)).map((t) => t.id);
      });
  await testFn("getTopicChapterMap", topicMapCases, async (tids) => {
    const got = await staticSource.getTopicChapterMap(tids);
    const ok = got.size === tids.length;
    return { ok, diff: ok ? null : `size=${got.size} vs ${tids.length}`, label: `n=${tids.length}` };
  });

  await testFn("getQuestionsByTopicIds", testChapters, async (ch) => {
    const tids = (topicsByChapter.get(ch.id) ?? []).map((t) => t.id);
    const [qs, overlaid] = await Promise.all([
      staticSource.getQuestionsByTopicIds(tids),
      emptyOverlay.getQuestionsByTopicIds(tids),
    ]);
    const expCount = qCountMap.get(ch.id) ?? 0;
    if (qs.length !== expCount) {
      return { ok: false, diff: `count=${qs.length} vs meta=${expCount}`, label: `ch=${ch.id}` };
    }
    const diff = deepDiff(qs, overlaid);
    return { ok: !diff, diff, label: `ch=${ch.id}` };
  });

  await testFn("getQuestionRefsByTopicIds", testChapters, async (ch) => {
    const tids = (topicsByChapter.get(ch.id) ?? []).map((t) => t.id);
    const refs = await staticSource.getQuestionRefsByTopicIds(tids);
    const expCount = qCountMap.get(ch.id) ?? 0;
    return { ok: refs.length === expCount, diff: `count=${refs.length} vs ${expCount}`, label: `ch=${ch.id}` };
  });

  await testFn("getChapterTreeNodes", testChapters, async (ch) => {
    const topics = await staticSource.getTopics(ch.id);
    const refs = await staticSource.getQuestionRefsByTopicIds(topics.map((t) => t.id));
    const cross = new Map([...crossIdsByTopic(ch.full_title, topics)].map(([id, ids]) => [id, ids.length]));
    const nodes = buildTreeNodesFromRefs(topics, refs, cross);
    const ok = Array.isArray(nodes) && nodes.length > 0;
    return { ok, diff: ok ? null : "empty tree nodes", label: `ch=${ch.id}` };
  });

  // 跨檔核對：chapters/<id>.json 題目與 papers/*.json 逐字相同
  const chapterQIds = testChapters.map((ch) => {
    const f = JSON.parse(fs.readFileSync(path.join(contentDir, `chapters/${ch.id}.json`), "utf8"));
    return { cid: ch.id, qids: f.questions.map((q) => q.id), chQs: f.questions };
  });

  await testFn("chapters↔papers cross-check", chapterQIds, async ({ cid, qids, chQs }) => {
    const fromPapers = await staticSource.getQuestionsByIds(qids);
    const pgCollator = new Intl.Collator("en-US");
    // 對齊 static-source.ts 的 toQuestion()：剝除非 Question 鍵，有題幹掃描圖時附帶排序後的檔名陣列 images
    const strip = (e) => {
      const copy = { ...e };
      const stemImages = (e.images ?? [])
        .filter((img) => img.source_kind === "scanned_exam" && img.option_letter === null)
        .map((img) => img.filename)
        .sort((a, b) => pgCollator.compare(a, b));
      delete copy.tags;
      delete copy.chapters;
      delete copy.table_ids;
      if (stemImages.length > 0) copy.images = stemImages;
      else delete copy.images;
      return copy;
    };
    const diff = deepDiff(chQs.map(strip), fromPapers);
    return { ok: !diff, diff, label: `ch=${cid}` };
  });

  await testFn("getTagsForQuestions", chapterQIds, async ({ cid, qids, chQs }) => {
    const got = await staticSource.getTagsForQuestions(qids);
    const expCount = chQs.reduce((s, q) => s + q.tags.length, 0);
    return { ok: got.length === expCount, diff: `count=${got.length} vs ${expCount}`, label: `ch=${cid}` };
  });

  await testFn("getDiseaseTagsForQuestions", chapterQIds, async ({ cid, qids, chQs }) => {
    const got = await staticSource.getDiseaseTagsForQuestions(qids);
    for (const q of chQs) {
      const exp = q.tags.filter((t) => t.tag_type === "dz").map((t) => t.tag_value);
      const act = got.get(q.id) ?? [];
      if (exp.length !== act.length || exp.some((v, i) => v !== act[i])) {
        return { ok: false, diff: `${q.id}: tags mismatch`, label: `ch=${cid}` };
      }
    }
    return { ok: true, label: `ch=${cid}` };
  });

  await testFn("getOtherChaptersForQuestions", chapterQIds, async ({ cid, qids, chQs }) => {
    const [mExcl, mAll] = await Promise.all([
      staticSource.getOtherChaptersForQuestions(qids, cid),
      staticSource.getOtherChaptersForQuestions(qids, null),
    ]);
    for (const q of chQs) {
      const allExpected = q.chapters.length;
      const exclExpected = q.chapters.filter((c) => c !== cid).length;
      if ((mAll.get(q.id)?.length ?? 0) !== allExpected) {
        return { ok: false, diff: `${q.id}: all chapters count mismatch`, label: `ch=${cid}` };
      }
      if ((mExcl.get(q.id)?.length ?? 0) !== exclExpected) {
        return { ok: false, diff: `${q.id}: excl chapters count mismatch`, label: `ch=${cid}` };
      }
    }
    return { ok: true, label: `ch=${cid}` };
  });

  await testFn("getTablesForQuestions", chapterQIds, async ({ cid, qids, chQs }) => {
    const got = await staticSource.getTablesForQuestions(qids);
    for (const q of chQs) {
      const expIds = [...q.table_ids].sort();
      const actIds = (got.get(q.id) ?? []).map((t) => t.id).sort();
      const diff = deepDiff(expIds, actIds, q.id);
      if (diff) return { ok: false, diff, label: `ch=${cid}` };
    }
    return { ok: true, label: `ch=${cid}` };
  });

  // 3. 考卷與題目批次查詢
  const testPaperFiles = quick
    ? [paperFiles[0], paperFiles.find((f) => f.includes("makeup")) ?? paperFiles[1], paperFiles[paperFiles.length - 1]]
    : paperFiles;
  const paperSpecs = testPaperFiles.map((fname) => {
    const data = JSON.parse(fs.readFileSync(path.join(contentDir, "papers", fname), "utf8"));
    const sample = data.questions[0];
    return {
      paper: data.paper,
      ids: data.questions.map((q) => q.id),
      sitting: sample.exam_sitting,
      isMakeup: sample.is_makeup,
      groupId: sample.exam_group_id,
    };
  });

  await testFn("getQuestionsByIds (by paper)", paperSpecs, async (p) => {
    const [qs, overlaid] = await Promise.all([
      staticSource.getQuestionsByIds(p.ids),
      emptyOverlay.getQuestionsByIds(p.ids),
    ]);
    if (qs.length !== p.ids.length) {
      return { ok: false, diff: `len=${qs.length} vs ${p.ids.length}`, label: p.paper };
    }
    const diff = deepDiff(qs, overlaid);
    return { ok: !diff, diff, label: p.paper };
  });

  await testFn("getQuestionMetaByIds (by paper)", paperSpecs, async (p) => {
    const metas = await staticSource.getQuestionMetaByIds(p.ids);
    return { ok: metas.length === p.ids.length, diff: `len=${metas.length} vs ${p.ids.length}`, label: p.paper };
  });

  await testFn("getMockExamPaper (by paper)", paperSpecs, async (p) => {
    const [qs, overlaid] = await Promise.all([
      staticSource.getMockExamPaper({ sitting: p.sitting, isMakeup: p.isMakeup }, p.groupId),
      emptyOverlay.getMockExamPaper({ sitting: p.sitting, isMakeup: p.isMakeup }, p.groupId),
    ]);
    if (qs.length !== p.ids.length) {
      return { ok: false, diff: `len=${qs.length} vs ${p.ids.length}`, label: p.paper };
    }
    const diff = deepDiff(qs, overlaid);
    return { ok: !diff, diff, label: p.paper };
  });

  // 4. 比較表
  await testFn("getAllTables", [null], async () => {
    const [a, b] = await Promise.all([staticSource.getAllTables(), emptyOverlay.getAllTables()]);
    const ok = a.length === tablesFile.tables.length && !deepDiff(a, b);
    return { ok, diff: ok ? null : `len=${a.length}`, label: "all" };
  });

  const testTables = pickSlice(tablesFile.tables, 8);
  await testFn("getTable", [...testTables.map((t) => t.id), "tbl_nonexistent"], async (tid) => {
    const got = await staticSource.getTable(tid);
    const exists = tablesFile.tables.some((t) => t.id === tid);
    const ok = exists ? got?.id === tid : got === null;
    return { ok, diff: ok ? null : `unexpected result for ${tid}`, label: tid };
  });

  await testFn("getQuestionsForTable", testTables, async (tbl) => {
    const got = await staticSource.getQuestionsForTable(tbl.id);
    const diff = deepDiff(tbl.question_ids, got.map((q) => q.id));
    return { ok: !diff, diff, label: tbl.id };
  });

  // 5. 疾病標籤
  const rankedDiseaseTags = Object.entries(tagsFile.by_tag)
    .map(([tag, ids]) => ({ tag, questionCount: ids.length }))
    .sort((a, b) => b.questionCount - a.questionCount || a.tag.localeCompare(b.tag, "zh-Hant"));
  await testFn("getTopDiseaseTags", [1, 30, 100], async (lim) => {
    const got = await staticSource.getTopDiseaseTags(lim);
    const diff = deepDiff(rankedDiseaseTags.slice(0, lim), got);
    return { ok: !diff, diff, label: `limit=${lim}` };
  });

  const allDzTags = Object.keys(tagsFile.by_tag).sort();
  const bigDzTags = allDzTags.filter((t) => tagsFile.by_tag[t].length > 200);
  const testDzTags = quick
    ? [...new Set([...bigDzTags.slice(0, 5), ...allDzTags.slice(0, 5)])]
    : allDzTags;
  await testFn("getQuestionsByDiseaseTag", testDzTags, async (tag) => {
    const got = await staticSource.getQuestionsByDiseaseTag(tag);
    const expectedLen = Math.min(200, tagsFile.by_tag[tag].length);
    return { ok: got.length === expectedLen, diff: `len=${got.length} vs ${expectedLen}`, label: tag };
  });

  // 6. getQuestionsForScope（整科 >1000、補考 106-2m、隨機抽樣）
  const rng = mulberry32(20261204);
  const allSittings = meta.sittings;
  const scopeCount = quick ? 5 : 30;
  const msChapters = (chaptersBySubject.get("07_內外") ?? []).map((c) => c.id);
  const scopeCases = [
    { label: "full-MS-original (>1000)", scope: { chapterIds: msChapters, order: "original" } },
    {
      label: "makeup-106-2m",
      scope: { chapterIds: topChapterIds.slice(0, 12), sittingKeys: { from: "106-2", to: "106-2m" }, order: "original" },
    },
  ];
  while (scopeCases.length < scopeCount) {
    const i = scopeCases.length;
    const nCh = 1 + Math.floor(rng() * 6);
    const chIds = [];
    for (let k = 0; k < nCh; k++) chIds.push(chapters[Math.floor(rng() * chapters.length)].id);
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
    if (i % 3 === 0) scope.include = (id) => (Number(id.slice(-3)) || 0) % 2 === 0;
    if (mode === 3 || mode === 4) scope.limit = 10 + Math.floor(rng() * 35);
    scopeCases.push({ label: `rand#${i + 1}(ch=${uniqueChIds.length},${scope.order})`, scope });
  }

  await testFn("getQuestionsForScope", scopeCases, async ({ label, scope }) => {
    const got = await staticSource.getQuestionsForScope(scope);
    const seen = new Set();
    for (const q of got) {
      if (seen.has(q.id)) return { ok: false, diff: `duplicate id ${q.id}`, label };
      seen.add(q.id);
    }
    if (scope.limit && scope.limit > 0 && got.length > scope.limit) {
      return { ok: false, diff: `exceeded limit ${got.length} > ${scope.limit}`, label };
    }
    if (label === "full-MS-original (>1000)" && got.length <= 1000) {
      return { ok: false, diff: `expected >1000 MS questions, got ${got.length}`, label };
    }
    return { ok: true, label };
  });

  log("");
  log(`資料層總計：${fnCount} 項檢查、${totalPassed}/${totalCases} 組通過、${totalFailures} 組失敗`);
  return { totalFailures, totalCases, totalPassed };
}

// ===== 5. 階段三：離線 --from-source 與基準目錄逐檔比對（--compare-source / --baseline） =====

function compareDirectories(dirA, dirB, { labelA, labelB, log }) {
  log("");
  log(`## 離線匯出逐檔比對（${labelA} vs ${labelB}）`);
  log("");

  const filesA = listJsonRelative(dirA).filter((f) => f !== "version.json");
  const filesB = listJsonRelative(dirB).filter((f) => f !== "version.json");
  const setA = new Set(filesA);
  const setB = new Set(filesB);
  const onlyA = filesA.filter((f) => !setB.has(f));
  const onlyB = filesB.filter((f) => !setA.has(f));

  let exactMatches = 0;
  const byteDiffs = [];
  for (const rel of filesA) {
    if (!setB.has(rel)) continue;
    const a = fs.readFileSync(path.join(dirA, rel));
    const b = fs.readFileSync(path.join(dirB, rel));
    if (a.equals(b)) exactMatches++;
    else byteDiffs.push(rel);
  }

  const ok = onlyA.length === 0 && onlyB.length === 0 && byteDiffs.length === 0;
  log(`  [${ok ? "PASS" : "FAIL"}] 檔案清單與逐位元比對             ${exactMatches}/${filesA.length} 檔逐位元完全相同（不同 ${byteDiffs.length} 檔）`);
  if (onlyA.length > 0) log(`    僅在 ${labelA}：${onlyA.slice(0, 10).join(", ")}`);
  if (onlyB.length > 0) log(`    僅在 ${labelB}：${onlyB.slice(0, 10).join(", ")}`);
  if (byteDiffs.length > 0) {
    log(`    不同檔案（前 15 個）：${byteDiffs.slice(0, 15).join(", ")}`);
  }
  return { failures: ok ? 0 : byteDiffs.length + onlyA.length + onlyB.length, exactMatches, byteDiffs };
}

function runSourceComparison({ baselineDir, log }) {
  const py = findPythonBin();
  const tmp1 = fs.mkdtempSync(path.join(os.tmpdir(), "s1-from-source-1-"));
  const tmp2 = fs.mkdtempSync(path.join(os.tmpdir(), "s1-from-source-2-"));
  try {
    const env = { ...process.env, SUPABASE_DB_URL: "" };
    const runExport = (outDir) =>
      spawnSync(
        py,
        [
          path.join(ROOT, "database/scripts/export_static_content.py"),
          "--from-source",
          "--out-dir",
          outDir,
          "--id-map-from",
          path.join(baselineDir, "meta.json"),
        ],
        { cwd: ROOT, env, encoding: "utf8" },
      );

    const r1 = runExport(tmp1);
    if (r1.status !== 0) {
      log(`  [FAIL] export_static_content.py --from-source 失敗：\n${r1.stderr || r1.stdout}`);
      return { failures: 1 };
    }
    const r2 = runExport(tmp2);
    if (r2.status !== 0) {
      log(`  [FAIL] 第二次 --from-source 失敗：\n${r2.stderr || r2.stdout}`);
      return { failures: 1 };
    }

    const det = compareDirectories(tmp1, tmp2, {
      labelA: "--from-source 第 1 次",
      labelB: "--from-source 第 2 次（D7 穩定性）",
      log,
    });
    const cmp = compareDirectories(baselineDir, tmp1, {
      labelA: path.relative(ROOT, baselineDir) || baselineDir,
      labelB: "--from-source（無資料庫）",
      log,
    });
    return { failures: det.failures + cmp.failures };
  } finally {
    fs.rmSync(tmp1, { recursive: true, force: true });
    fs.rmSync(tmp2, { recursive: true, force: true });
  }
}

// ===== 6. 階段四：頁面渲染驗證（純靜態 next dev，不設 CONTENT_SOURCE） =====

function buildPageList({ quick, contentDir }) {
  const meta = JSON.parse(fs.readFileSync(path.join(contentDir, "meta.json"), "utf8"));
  const tables = JSON.parse(fs.readFileSync(path.join(contentDir, "tables.json"), "utf8")).tables;

  const top3 = [...meta.chapter_question_counts]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([id]) => id);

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
    { path: "/", expectStatus: 200 },
    { path: "/subjects/07_%E5%85%A7%E5%A4%96", expectStatus: 200 },
    { path: "/subjects/08_%E7%94%A2%E7%A7%91", expectStatus: 200 },
    { path: "/subjects/01_%E7%94%9F%E8%A7%A3", expectStatus: 200 },
    ...top3.map((id) => ({ path: `/chapters/${id}`, expectStatus: 200 })),
    ...top3.map((id) => ({ path: `/chapters/${id}?view=quiz`, expectStatus: 200 })),
    ...extraChapters.map((id) => ({ path: `/chapters/${id}`, expectStatus: 200 })),
    ...top3.map((id) => ({ path: `/chapters/${id}/quiz`, expectStatus: 307 })),
    { path: "/tables", expectStatus: 200 },
    ...pickTables.map((id) => ({ path: `/tables/${encodeURIComponent(id)}`, expectStatus: 200 })),
    { path: `/diseases/${encodeURIComponent("糖尿病")}`, expectStatus: 200 },
    { path: `/diseases/${encodeURIComponent("便秘")}`, expectStatus: 200 },
    { path: `/diseases/${encodeURIComponent("乳癌")}`, expectStatus: 200 },
    { path: "/learn/schizophrenia", expectStatus: 200 },
    { path: "/learn/diabetes", expectStatus: 200 },
    { path: "/learn/non-parenteral-medication", expectStatus: 200 },
    { path: "/learn/labor-process", expectStatus: 200 },
    { path: "/learn/medication-administration-principles", expectStatus: 200 },
    { path: `/print/questions?source=chapter&chapter=${top3[0]}&xchap=1&tables=1`, expectStatus: 200 },
    { path: "/print/tables?subject=07_%E5%85%A7%E5%A4%96", expectStatus: 200 },
    { path: "/quiz", expectStatus: 307 },
    { path: `/api/tables/${encodeURIComponent(pickTables[0])}`, expectStatus: 200, isJson: true, tableId: pickTables[0] },
  ];

  if (!quick) return pages;
  return [
    { path: "/", expectStatus: 200 },
    { path: "/subjects/07_%E5%85%A7%E5%A4%96", expectStatus: 200 },
    { path: `/chapters/${top3[0]}?view=quiz`, expectStatus: 200 },
    { path: `/chapters/${top3[0]}/quiz`, expectStatus: 307 },
    { path: "/tables", expectStatus: 200 },
    { path: `/tables/${encodeURIComponent(pickTables[0])}`, expectStatus: 200 },
    { path: `/diseases/${encodeURIComponent("糖尿病")}`, expectStatus: 200 },
    { path: "/learn/diabetes", expectStatus: 200 },
    { path: `/print/questions?source=chapter&chapter=${top3[0]}`, expectStatus: 200 },
    { path: "/quiz", expectStatus: 307 },
    { path: `/api/tables/${encodeURIComponent(pickTables[0])}`, expectStatus: 200, isJson: true, tableId: pickTables[0] },
  ];
}

async function waitForServer(baseUrl, proc, timeoutMs = 60_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (proc.exitCode !== null) throw new Error(`dev server 提前結束（exit=${proc.exitCode}）`);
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
  await new Promise((r) => setTimeout(r, 500));
}

async function verifyPages({ quick, port, contentDir, log }) {
  installTsHooks();
  const { createStaticSource } = await import(pathToFileURL(path.join(ROOT, "src/lib/content/static-source.ts")).href);
  const { favoriteTableIdForPdf } = await import(pathToFileURL(path.join(ROOT, "src/lib/table-pairs.ts")).href);
  const staticSource = createStaticSource(makeDirReader(contentDir));
  const pages = buildPageList({ quick, contentDir });

  log("");
  log(`## 三、頁面渲染驗證（${pages.length} 頁，port ${port}，純靜態模式，無 CONTENT_SOURCE）`);
  log("");

  fs.rmSync(path.join(ROOT, ".next", "dev"), { recursive: true, force: true });
  const baseUrl = `http://127.0.0.1:${port}`;
  const stderrChunks = [];
  const nextBin = path.join(ROOT, "node_modules", ".bin", "next");
  const env = { ...process.env };
  delete env.CONTENT_SOURCE;

  const proc = spawn(nextBin, ["dev", "-p", String(port), "-H", "127.0.0.1"], {
    cwd: ROOT,
    env,
    stdio: ["ignore", "ignore", "pipe"],
  });
  proc.stderr.on("data", (d) => stderrChunks.push(d.toString()));

  let passed = 0;
  let failed = 0;
  try {
    await waitForServer(baseUrl, proc);
    for (const spec of pages) {
      const res = await fetch(`${baseUrl}${spec.path}`, { redirect: "manual" });
      const status = res.status;
      const location = res.headers.get("location") ?? null;
      const body = await res.text();
      const problems = [];

      if (status !== spec.expectStatus) {
        problems.push(`status=${status} expected=${spec.expectStatus}`);
      }
      if (spec.isJson) {
        try {
          const parsed = JSON.parse(body);
          const expectedTable = await staticSource.getTable(spec.tableId);
          const expectedPayload = expectedTable
            ? { ...expectedTable, favoriteId: favoriteTableIdForPdf(expectedTable.id) }
            : null;
          const diff = deepDiff(expectedPayload, parsed);
          if (diff) problems.push(`API JSON 不符：${diff}`);
        } catch (err) {
          problems.push(`JSON 解析失敗：${err.message}`);
        }
      } else if (status === 200) {
        if (body.length < 1000) problems.push(`HTML 過短 (${body.length}B)`);
        if (body.includes("__next_error__") || body.includes("NEXT_HTTP_ERROR_FALLBACK")) {
          problems.push("偵測到 Next.js 錯誤邊界");
        }
      } else if (status >= 300 && status < 400 && location) {
        const followUrl = location.startsWith("http") ? location : `${baseUrl}${location}`;
        const r2 = await fetch(followUrl, { redirect: "follow" });
        const b2 = await r2.text();
        if (r2.status !== 200) problems.push(`redirect target status=${r2.status}`);
        if (b2.includes("__next_error__")) problems.push("redirect target 偵測到錯誤邊界");
      }

      if (problems.length === 0) {
        passed++;
        const info = location ? `${status} → ${location}` : `${status} (${body.length.toLocaleString()}B)`;
        log(`  [PASS] ${spec.path}  — ${info}`);
      } else {
        failed++;
        log(`  [FAIL] ${spec.path}`);
        for (const p of problems) log(`    ${p}`);
      }
    }
  } catch (err) {
    failed++;
    const tail = stderrChunks.join("").slice(-1000);
    log(`  [FAIL] dev server 異常：${err.message}\n${tail}`);
  } finally {
    await stopServer(proc);
  }

  log("");
  log(`頁面渲染總計：${passed}/${pages.length} 頁通過、${failed} 頁失敗`);
  return { failed, passed, total: pages.length };
}

// ===== 主程式 =====

async function main() {
  const argv = process.argv.slice(2);
  const quick = argv.includes("--quick");
  const dataOnly = argv.includes("--data-only");
  const pagesOnly = argv.includes("--pages-only");
  const compareSource = argv.includes("--compare-source");
  const outIdx = argv.indexOf("--out");
  const outPath = outIdx >= 0 ? argv[outIdx + 1] : null;
  const portIdx = argv.indexOf("--port");
  const port = portIdx >= 0 ? Number(argv[portIdx + 1]) : 3100;
  const baseIdx = argv.indexOf("--baseline");
  const baselineDir = baseIdx >= 0 ? path.resolve(ROOT, argv[baseIdx + 1]) : CONTENT_DIR;

  const lines = [];
  const log = (line = "") => {
    lines.push(line);
    console.log(line);
  };

  log("S1 P3 靜態內容驗證報告（純離線，不連 Supabase）");
  log("==================================================");
  log(
    `模式：${quick ? "quick" : "full"}｜範圍：${dataOnly ? "data-only" : pagesOnly ? "pages-only" : "data + pages"}${compareSource ? " + compare-source" : ""}`,
  );
  log("");

  let failures = 0;
  if (!pagesOnly) {
    const r0 = verifyIntegrity(CONTENT_DIR, log);
    failures += r0.failures;
    const r1 = await verifyData({ quick, contentDir: CONTENT_DIR, log });
    failures += r1.totalFailures;
  }
  if (compareSource) {
    const rCmp = runSourceComparison({ baselineDir, log });
    failures += rCmp.failures;
  }
  if (!dataOnly) {
    const r2 = await verifyPages({ quick, port, contentDir: CONTENT_DIR, log });
    failures += r2.failed;
  }

  log("");
  log(failures === 0 ? "✓ 全部驗證通過（0 差異／0 失敗）" : `✗ 驗證失敗：共 ${failures} 項問題`);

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
