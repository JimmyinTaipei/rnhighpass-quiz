// A-6 單元測試：已封存國考目標排序、解析與未登入 localStorage 封存／重新啟用／刪除流程
// 執行方式：node --experimental-strip-types scripts/test-archived-plan.ts

import assert from "node:assert/strict";
import fs from "node:fs";
import * as nodeModule from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type * as GuestPlanMod from "../src/lib/guest-plan";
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

// 在 Node 中提供最小 window / localStorage 模擬，測試 guest-plan.ts 完整生命週期
const store = new Map<string, string>();
const mockWindow = {
  localStorage: {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, String(v));
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
  },
  addEventListener: () => {},
  removeEventListener: () => {},
};
(globalThis as unknown as { window: typeof mockWindow }).window = mockWindow;

const { parseGuestArchivedNationalPlansPayload, sortArchivedPlans } = (await import(
  new URL("../src/lib/plans.ts", import.meta.url).href
)) as typeof PlansMod;

const guestPlan = (await import(
  new URL("../src/lib/guest-plan.ts", import.meta.url).href
)) as typeof GuestPlanMod;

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

test("parseGuestArchivedNationalPlansPayload 過濾無效列、去重並強制 status=archived", () => {
  const parsed = parseGuestArchivedNationalPlansPayload([
    {
      id: "a1",
      examDate: "2026-07-25",
      scope: { from: "111-1", to: "115-3", groups: ["BM", "MS"] },
      status: "active",
    },
    {
      id: "a1",
      examDate: "2026-02-15",
      scope: { from: "111-1", to: "115-3", groups: ["BM"] },
    },
    {
      id: "bad-date",
      examDate: "2026-99-99",
      scope: { from: null, to: null, groups: ["BM"] },
    },
    {
      id: "empty-groups",
      examDate: "2026-07-25",
      scope: { from: null, to: null, groups: [] },
    },
    {
      id: "a2",
      examDate: "2026-11-01",
      scope: { from: null, to: null, groups: ["PC"] },
    },
  ]);

  assert.equal(parsed.length, 2);
  assert.deepEqual(
    parsed.map((p) => p.id),
    ["a2", "a1"],
  );
  assert.ok(parsed.every((p) => p.status === "archived"));
});

test("未登入完整流程：建立 → 封存 → 已結束看得到 → 重新啟用 → 衝突擋下 → 刪除", () => {
  store.clear();
  guestPlan.clearGuestPlan();
  guestPlan.clearGuestArchivedNationalPlans();

  // 1. 建立進行中國考目標
  const created = guestPlan.saveGuestPlan({
    examDate: "2027-02-20",
    scope: { from: "111-1", to: "115-3", groups: ["BM", "FA", "MS", "OP", "PC"] },
  });
  assert.equal(guestPlan.readGuestPlan()?.id, created.id);
  assert.equal(guestPlan.readGuestArchivedNationalPlans().length, 0);

  // 2. 封存 → 移入已封存清單，進行中清空
  const archived = guestPlan.archiveGuestPlan();
  assert.equal(archived?.id, created.id);
  assert.equal(archived?.status, "archived");
  assert.equal(guestPlan.readGuestPlan(), null);
  assert.equal(guestPlan.readGuestArchivedNationalPlans().length, 1);
  assert.equal(guestPlan.readGuestArchivedNationalPlans()[0].id, created.id);

  // 3. 沒有進行中國考時重新啟用 → 成功恢復為進行中、從已封存移除
  const reactivated = guestPlan.reactivateGuestNationalPlan(created.id);
  assert.equal(reactivated.ok, true);
  assert.equal(guestPlan.readGuestPlan()?.id, created.id);
  assert.equal(guestPlan.readGuestPlan()?.status, "active");
  assert.equal(guestPlan.readGuestArchivedNationalPlans().length, 0);

  // 4. 再封存並新建另一筆進行中國考 → 嘗試重新啟用舊的會被擋下
  guestPlan.archiveGuestPlan();
  const second = guestPlan.saveGuestPlan({
    examDate: "2027-07-24",
    scope: { from: "112-1", to: "115-3", groups: ["BM", "MS"] },
  });
  assert.notEqual(second.id, created.id);
  const blocked = guestPlan.reactivateGuestNationalPlan(created.id);
  assert.equal(blocked.ok, false);
  if (!blocked.ok) {
    assert.equal(blocked.code, "active_exists");
  }

  // 5. 刪除進行中國考 → 不影響已封存清單
  guestPlan.deleteGuestNationalPlan(second.id);
  assert.equal(guestPlan.readGuestPlan(), null);
  assert.equal(guestPlan.readGuestArchivedNationalPlans().length, 1);

  // 6. 刪除已封存國考 → 清空
  guestPlan.deleteGuestNationalPlan(created.id);
  assert.equal(guestPlan.readGuestArchivedNationalPlans().length, 0);
});

console.log(`\n全部 ${passed} 項 A-6 單元測試通過`);
