// A-4 驗證測試：靜態 meta.json 的 chapter_trends 與 chapters/<id>.json 主章題完全一致，並驗證 staticSource 讀取介面
// 執行方式：node --experimental-strip-types scripts/test-chapter-trends.ts

import assert from "node:assert/strict";
import fs from "node:fs";
import * as nodeModule from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type * as StaticSourceMod from "../src/lib/content/static-source";
import type { StaticChapterFile, StaticMetaFile } from "../src/lib/content/types";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC_DIR = path.join(ROOT, "src");
const CONTENT_DIR = path.join(ROOT, "public", "content-data");

type RegisterHooksFn = (hooks: {
  resolve: (
    specifier: string,
    context: { parentURL?: string },
    nextResolve: (specifier: string, context: { parentURL?: string }) => unknown,
  ) => unknown;
  load: (
    url: string,
    context: Record<string, unknown>,
    nextLoad: (url: string, context: Record<string, unknown>) => unknown,
  ) => unknown;
}) => void;

const registerHooks = (nodeModule as unknown as { registerHooks: RegisterHooksFn }).registerHooks;

registerHooks({
  resolve(specifier, context, nextResolve) {
    const tryResolve = (base: string) => {
      for (const candidate of [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts")]) {
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
          return { url: pathToFileURL(candidate).href, shortCircuit: true };
        }
      }
      return null;
    };
    if (specifier.startsWith("@/")) {
      const hit = tryResolve(path.join(SRC_DIR, specifier.slice(2)));
      if (hit) return hit;
    }
    if (
      (specifier.startsWith("./") || specifier.startsWith("../")) &&
      !path.extname(specifier) &&
      context.parentURL?.startsWith("file://")
    ) {
      const hit = tryResolve(path.resolve(path.dirname(fileURLToPath(context.parentURL)), specifier));
      if (hit) return hit;
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url.startsWith("file://") && url.endsWith(".json")) {
      return {
        format: "module",
        source: `export default ${fs.readFileSync(fileURLToPath(url), "utf8")};`,
        shortCircuit: true,
      };
    }
    return nextLoad(url, context);
  },
});

const { createStaticSource } = (await import("../src/lib/content/static-source")) as typeof StaticSourceMod;

const fsReader = async <T,>(base: string, rel: string): Promise<T | null> => {
  const full = path.join(ROOT, "public", base.replace(/^\/+/, ""), rel);
  if (!fs.existsSync(full)) return null;
  return JSON.parse(fs.readFileSync(full, "utf8")) as T;
};

let passed = 0;
async function test(name: string, fn: () => void | Promise<void>) {
  await fn();
  passed++;
  console.log(`✓ ${name}`);
}

const meta = JSON.parse(
  fs.readFileSync(path.join(CONTENT_DIR, "meta.json"), "utf8"),
) as StaticMetaFile;

await test("meta.json 包含完整 chapter_trends 結構與 162 章", () => {
  assert.ok(meta.chapter_trends, "缺少 chapter_trends");
  const ct = meta.chapter_trends;
  assert.ok(ct.years.length >= 10, "年份數不足");
  const latest = ct.years[ct.years.length - 1];
  assert.deepEqual(ct.recent_years, [latest - 4, latest]);
  assert.deepEqual(ct.prev_years, [latest - 9, latest - 5]);
  assert.equal(Object.keys(ct.chapters).length, meta.chapters.length);
});

await test("全部章節的 total、recent5、prev5、by_year 與 chapters/<id>.json 主章題 0 差異", () => {
  const ct = meta.chapter_trends!;
  const countsMap = new Map(meta.chapter_question_counts);
  const [recentFrom, recentTo] = ct.recent_years;
  const [prevFrom, prevTo] = ct.prev_years;

  for (const ch of meta.chapters) {
    const entry = ct.chapters[String(ch.id)];
    assert.ok(entry, `缺少章節 ${ch.id} 的趨勢`);
    assert.equal(entry.total, countsMap.get(ch.id) ?? 0, `章節 ${ch.id} total 與 chapter_question_counts 不符`);

    const chFile = JSON.parse(
      fs.readFileSync(path.join(CONTENT_DIR, "chapters", `${ch.id}.json`), "utf8"),
    ) as StaticChapterFile;

    let expectedRecent = 0;
    let expectedPrev = 0;
    const perYear = new Map<number, number>();
    for (const q of chFile.questions) {
      const y = Number(q.exam_sitting.split("-")[0]);
      perYear.set(y, (perYear.get(y) ?? 0) + 1);
      if (y >= recentFrom && y <= recentTo) expectedRecent++;
      if (y >= prevFrom && y <= prevTo) expectedPrev++;
    }

    assert.equal(entry.total, chFile.questions.length, `章節 ${ch.id} total 與主章題數不符`);
    assert.equal(entry.recent5, expectedRecent, `章節 ${ch.id} recent5 不符`);
    assert.equal(entry.prev5, expectedPrev, `章節 ${ch.id} prev5 不符`);
    assert.deepEqual(
      entry.by_year,
      ct.years.map((y) => perYear.get(y) ?? 0),
      `章節 ${ch.id} by_year 不符`,
    );
    assert.equal(
      entry.by_year.reduce((a, b) => a + b, 0),
      entry.total,
      `章節 ${ch.id} by_year 加總不等於 total`,
    );
  }
});

await test("staticSource.getChapterTrend 與 getChapterTrendsByIds 正確回傳趨勢物件", async () => {
  const src = createStaticSource(fsReader);
  const t412 = await src.getChapterTrend(412);
  assert.ok(t412);
  assert.equal(t412.chapterId, 412);
  assert.equal(t412.total, 95);
  assert.equal(t412.recent5, 48);
  assert.equal(t412.prev5, 41);
  assert.deepEqual(t412.recentYears, [111, 115]);
  assert.deepEqual(t412.prevYears, [106, 110]);
  assert.equal(t412.yearly.length, meta.chapter_trends!.years.length);

  const batch = await src.getChapterTrendsByIds([412, 413, 999999]);
  assert.equal(batch.size, 2);
  assert.equal(batch.get(412)?.recent5, 48);
  assert.ok(batch.get(413));
  assert.equal(batch.get(999999), undefined);
});

console.log(`\n全部通過（${passed}/${passed}）`);
