/**
 * 16b 驗證腳本：訪客目標承接確認（#4、#15）
 *   1. 部分匯入（帳號已有 11 場進行中學校考試、本機送 2 場）→ 第 1 筆 imported、第 2 筆 skipped_quota；前端只刪第 1 筆，第 2 筆完整留在本機
 *   2. 去重鍵納入出題梯次（from／to）：同名、同日、同科、同章但梯次不同不被當重複；完全相同才判 duplicate 並可移除
 *   3. 舊資料缺少 id 時讀取會補上穩定 ID 並寫回 localStorage，再次讀取維持相同 ID
 *   4. 未勾選／超過單批上限／invalid 項目不會被前端誤刪；已過期或 archived 學校考試不佔進行中 12 場名額
 *
 * 執行：node --experimental-strip-types scripts/test-guest-plan-sync.ts
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import * as nodeModule from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type * as GuestPlanMod from "../src/lib/guest-plan";
import type * as GuestPlanSyncMod from "../src/lib/guest-plan-sync";
import type * as PlansMod from "../src/lib/plans";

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

(nodeModule as unknown as { registerHooks: RegisterHooksFn }).registerHooks({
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

const guestPlan = (await import("../src/lib/guest-plan")) as typeof GuestPlanMod;
const syncMod = (await import("../src/lib/guest-plan-sync")) as typeof GuestPlanSyncMod;
const plansMod = (await import("../src/lib/plans")) as typeof PlansMod;

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`  ✓ ${name}`);
}

const TODAY = "2026-12-08";

console.log("=== 1. 部分匯入只移除已匯入／重複項目，保留 skipped_quota 與未勾選項目 ===");

test("帳號已有 11 場進行中考試，本機送 2 場新考試 → 只刪 imported、skipped_quota 完整留在本機", () => {
  store.clear();
  guestPlan.clearGuestSchoolPlans();

  const s1 = guestPlan.saveGuestSchoolPlan(
    {
      title: "兒科 期末考",
      examDate: "2027-01-12",
      scope: { subjectId: "09_兒科", chapterIds: [101, 102], from: null, to: null },
    },
    TODAY,
  );
  const s2 = guestPlan.saveGuestSchoolPlan(
    {
      title: "產科 期末考",
      examDate: "2027-01-15",
      scope: { subjectId: "08_產科", chapterIds: [201], from: null, to: null },
    },
    TODAY,
  );
  const sUnchecked = guestPlan.saveGuestSchoolPlan(
    {
      title: "精神 期末考",
      examDate: "2027-01-20",
      scope: { subjectId: "10_精神", chapterIds: [301], from: null, to: null },
    },
    TODAY,
  );
  assert.equal(s1.ok, true);
  assert.equal(s2.ok, true);
  assert.equal(sUnchecked.ok, true);
  if (!s1.ok || !s2.ok || !sUnchecked.ok) throw new Error("setup failed");

  const existing11: GuestPlanSyncMod.ExistingSchoolPlanLike[] = Array.from({ length: 11 }, (_, i) => ({
    title: `既有考試 ${i + 1}`,
    exam_date: `2027-02-${String(i + 1).padStart(2, "0")}`,
    scope: { subjectId: "07_內外", chapterIds: [i + 1], from: null, to: null },
    status: "active",
  }));

  const planned = syncMod.planGuestSchoolSyncBatch(
    existing11,
    [
      { id: s1.plan.id, title: s1.plan.title, examDate: s1.plan.examDate, scope: s1.plan.scope, status: s1.plan.status },
      { id: s2.plan.id, title: s2.plan.title, examDate: s2.plan.examDate, scope: s2.plan.scope, status: s2.plan.status },
    ],
    TODAY,
  );

  assert.deepEqual(planned.results, [
    { id: s1.plan.id, status: "imported" },
    { id: s2.plan.id, status: "skipped_quota" },
  ]);
  assert.equal(planned.importedCount, 1);
  assert.equal(planned.skippedCount, 1);

  const removable = syncMod.selectRemovableGuestSchoolIds(planned.results);
  assert.deepEqual(removable, [s1.plan.id]);

  guestPlan.removeGuestSchoolPlansByIds(removable);
  const remaining = guestPlan.readGuestSchoolPlans();
  assert.deepEqual(
    remaining.map((p) => p.id),
    [s2.plan.id, sUnchecked.plan.id],
    "skipped_quota 與未勾選項目都必須留在本機",
  );
});

console.log("\n=== 2. 去重鍵納入出題梯次（from／to） ===");

test("同名、同日、同科、同章但出題梯次不同不被判為重複；完全相同才判 duplicate", () => {
  const existing: GuestPlanSyncMod.ExistingSchoolPlanLike[] = [
    {
      title: "內外 期中考",
      exam_date: "2027-01-10",
      scope: { subjectId: "07_內外", chapterIds: [325, 326], from: "111-1", to: "115-3" },
      status: "active",
    },
  ];

  const incoming: GuestPlanSyncMod.GuestSchoolSyncInputItem[] = [
    {
      id: "same-range",
      title: "內外 期中考",
      examDate: "2027-01-10",
      scope: { subjectId: "07_內外", chapterIds: [326, 325], from: "111-1", to: "115-3" },
      status: "active",
    },
    {
      id: "different-range",
      title: "內外 期中考",
      examDate: "2027-01-10",
      scope: { subjectId: "07_內外", chapterIds: [325, 326], from: "113-1", to: "115-3" },
      status: "active",
    },
    {
      id: "follow-global-range",
      title: "內外 期中考",
      examDate: "2027-01-10",
      scope: { subjectId: "07_內外", chapterIds: [325, 326], from: null, to: null },
      status: "active",
    },
    {
      id: "same-batch-dup-different-range",
      title: "內外 期中考",
      examDate: "2027-01-10",
      scope: { subjectId: "07_內外", chapterIds: [325, 326], from: "113-1", to: "115-3" },
      status: "active",
    },
  ];

  const planned = syncMod.planGuestSchoolSyncBatch(existing, incoming, TODAY);
  assert.deepEqual(planned.results, [
    { id: "same-range", status: "duplicate" },
    { id: "different-range", status: "imported" },
    { id: "follow-global-range", status: "imported" },
    { id: "same-batch-dup-different-range", status: "duplicate" },
  ]);
  assert.equal(planned.importedCount, 2);
  assert.deepEqual(syncMod.selectRemovableGuestSchoolIds(planned.results), [
    "same-range",
    "different-range",
    "follow-global-range",
    "same-batch-dup-different-range",
  ]);
});

test("invalid 不自動移除，且已結束（archived／過期）不佔進行中 12 場名額", () => {
  const existing12: GuestPlanSyncMod.ExistingSchoolPlanLike[] = Array.from({ length: 12 }, (_, i) => ({
    title: `進行中 ${i + 1}`,
    exam_date: `2027-03-${String(i + 1).padStart(2, "0")}`,
    scope: { subjectId: "07_內外", chapterIds: [i + 1], from: null, to: null },
    status: "active",
  }));

  const planned = syncMod.planGuestSchoolSyncBatch(
    existing12,
    [
      {
        id: "active-over-quota",
        title: "超過名額的新考試",
        examDate: "2027-04-01",
        scope: { subjectId: "09_兒科", chapterIds: [10], from: null, to: null },
        status: "active",
      },
      {
        id: "past-exam",
        title: "已考完的期中考",
        examDate: "2026-11-01",
        scope: { subjectId: "09_兒科", chapterIds: [11], from: null, to: null },
        status: "active",
      },
      {
        id: "invalid-item",
        title: "",
        examDate: "2027-04-02",
        scope: { subjectId: "09_兒科", chapterIds: [12], from: null, to: null },
        status: "active",
      },
    ],
    TODAY,
  );

  assert.deepEqual(planned.results, [
    { id: "active-over-quota", status: "skipped_quota" },
    { id: "past-exam", status: "imported" },
    { id: "invalid-item", status: "invalid" },
  ]);
  assert.equal(planned.toInsert[0].status, "archived");
  assert.deepEqual(syncMod.selectRemovableGuestSchoolIds(planned.results), ["past-exam"]);
});

console.log("\n=== 3. 舊資料缺少 ID 時讀取自動補穩定 ID 並寫回 localStorage ===");

test("缺少 id 的舊 guest-plan 與 guest-school-plans 讀取後自動補寫穩定 ID", () => {
  store.clear();
  guestPlan.clearGuestPlan();
  guestPlan.clearGuestSchoolPlans();

  store.set(
    guestPlan.GUEST_PLAN_STORAGE_KEY,
    JSON.stringify({
      examDate: "2027-02-20",
      scope: { from: "111-1", to: "115-3", groups: ["BM", "MS"] },
    }),
  );
  store.set(
    guestPlan.GUEST_SCHOOL_PLANS_STORAGE_KEY,
    JSON.stringify([
      {
        title: "舊兒科期中考",
        examDate: "2027-01-12",
        scope: { subjectId: "09_兒科", chapterIds: [101], from: null, to: null },
        status: "active",
      },
      {
        title: "舊內外期末考",
        examDate: "2027-01-20",
        scope: { subjectId: "07_內外", chapterIds: [201], from: "112-1", to: "115-3" },
        status: "active",
      },
    ]),
  );

  const nat1 = guestPlan.readGuestPlan();
  assert.ok(nat1 && nat1.id.startsWith("local-national-"));
  const persistedNat = JSON.parse(store.get(guestPlan.GUEST_PLAN_STORAGE_KEY) ?? "null") as { id?: string };
  assert.equal(persistedNat.id, nat1.id, "補上的國考目標 ID 應已寫回 localStorage");
  assert.equal(guestPlan.readGuestPlan()?.id, nat1.id, "再次讀取應維持同一個穩定 ID");

  const schools1 = guestPlan.readGuestSchoolPlans();
  assert.equal(schools1.length, 2);
  assert.ok(schools1[0].id.startsWith("local-school-"));
  assert.ok(schools1[1].id.startsWith("local-school-"));
  assert.notEqual(schools1[0].id, schools1[1].id);
  const persistedSchools = JSON.parse(store.get(guestPlan.GUEST_SCHOOL_PLANS_STORAGE_KEY) ?? "[]") as Array<{ id?: string }>;
  assert.deepEqual(
    persistedSchools.map((p) => p.id),
    schools1.map((p) => p.id),
    "補上的學校考試 ID 應已寫回 localStorage",
  );
  assert.deepEqual(
    guestPlan.readGuestSchoolPlans().map((p) => p.id),
    schools1.map((p) => p.id),
  );
});

console.log("\n=== 4. 18c #14：匯入訪客學校目標共用科目／章節驗證，失效範圍標記 invalid_scope 且不寫入 ===");

test("不存在的科目、已移除的章節、跨科章節一律回傳 invalid_scope、不寫入、不被前端誤刪", () => {
  const catalog = new Map<string, Set<number>>([
    ["07_內外", new Set([411, 412])],
    ["09_兒科", new Set([501, 502])],
  ]);

  // 共用驗證函式直接測試
  assert.equal(
    plansMod.validateSchoolPlanScope({ subjectId: "07_內外", chapterIds: [411] }, catalog).ok,
    true,
  );
  assert.deepEqual(
    plansMod.validateSchoolPlanScope({ subjectId: "99_不存在", chapterIds: [1] }, catalog),
    { ok: false, code: "invalid_subject", reason: "找不到所選科目，請重新選擇" },
  );
  assert.deepEqual(
    plansMod.validateSchoolPlanScope({ subjectId: "07_內外", chapterIds: [411, 9999] }, catalog),
    { ok: false, code: "invalid_chapters", reason: "範圍已失效，請重新選擇" },
  );
  assert.deepEqual(
    plansMod.validateSchoolPlanScope({ subjectId: "07_內外", chapterIds: [501] }, catalog),
    { ok: false, code: "invalid_chapters", reason: "範圍已失效，請重新選擇" },
  );

  // 批次匯入只寫入合法項目，失效範圍回 invalid_scope 並保留在 localStorage 供卡片提示
  const planned = syncMod.planGuestSchoolSyncBatch(
    [],
    [
      {
        id: "valid-ms",
        title: "內外 期中考",
        examDate: "2027-01-20",
        scope: { subjectId: "07_內外", chapterIds: [411, 412], from: null, to: null },
        status: "active",
      },
      {
        id: "stale-chapter",
        title: "內外 舊章節",
        examDate: "2027-01-22",
        scope: { subjectId: "07_內外", chapterIds: [411, 9999], from: null, to: null },
        status: "active",
      },
      {
        id: "unknown-subject",
        title: "未知科 期中考",
        examDate: "2027-01-25",
        scope: { subjectId: "99_不存在", chapterIds: [1], from: null, to: null },
        status: "active",
      },
      {
        id: "cross-subject-chapter",
        title: "跨科章節",
        examDate: "2027-01-28",
        scope: { subjectId: "07_內外", chapterIds: [501], from: null, to: null },
        status: "active",
      },
    ],
    TODAY,
    { validChaptersBySubject: catalog },
  );

  assert.deepEqual(planned.results, [
    { id: "valid-ms", status: "imported" },
    { id: "stale-chapter", status: "invalid_scope" },
    { id: "unknown-subject", status: "invalid_scope" },
    { id: "cross-subject-chapter", status: "invalid_scope" },
  ]);
  assert.deepEqual(
    planned.toInsert.map((x) => x.id),
    ["valid-ms"],
  );
  assert.deepEqual(syncMod.selectRemovableGuestSchoolIds(planned.results), ["valid-ms"]);
});

console.log(`\n全部通過：${passed} 項 16b／18c 測試`);
