// A-6 單元測試：已封存國考目標排序（批次 26 起未登入不再有本機目標，相關解析與流程測試已移除）
// 執行方式：node --experimental-strip-types scripts/test-archived-plan.ts

import assert from "node:assert/strict";
import fs from "node:fs";
import * as nodeModule from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type * as PlansMod from "../src/lib/plans";
import type { AnyUserPlan, NationalPlan, SchoolPlan } from "../src/lib/plans";

const SRC_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../src");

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

// 讓 Node 原生 ESM 解析 tsconfig 的 @/ 與無副檔名相對 .ts/.json import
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

const { sortArchivedPlans } = (await import(
  new URL("../src/lib/plans.ts", import.meta.url).href
)) as typeof PlansMod;

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`✓ ${name}`);
}

test("sortArchivedPlans 混合國考與學校考試依 examDate 新到舊排序", () => {
  const n1: NationalPlan = {
    id: "n-old",
    kind: "national",
    title: "護理師國考",
    examDate: "2026-02-15",
    scope: { from: "110-1", to: "115-3", groups: ["BM", "FA", "MS", "OP", "PC"] },
    status: "archived",
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-02-20T00:00:00Z",
  };
  const s1: SchoolPlan = {
    id: "s-mid",
    kind: "school",
    title: "內外 期中考",
    examDate: "2026-06-10",
    scope: { subjectId: "07_內外", chapterIds: [101], from: null, to: null },
    status: "archived",
    createdAt: "2026-05-01T00:00:00Z",
    updatedAt: "2026-06-11T00:00:00Z",
  };
  const n2: NationalPlan = {
    id: "n-new",
    kind: "national",
    title: "護理師國考",
    examDate: "2026-07-25",
    scope: { from: "111-1", to: "115-3", groups: ["BM", "FA", "MS", "OP", "PC"] },
    status: "archived",
    createdAt: "2026-03-01T00:00:00Z",
    updatedAt: "2026-08-01T00:00:00Z",
  };
  const nNull: NationalPlan = {
    ...n1,
    id: "n-null",
    examDate: null,
  };

  const sorted = sortArchivedPlans<AnyUserPlan>([n1, nNull, s1, n2]);
  assert.deepEqual(
    sorted.map((p) => p.id),
    ["n-new", "s-mid", "n-old", "n-null"],
  );
});

console.log(`\n全部 ${passed} 項 A-6 單元測試通過`);
