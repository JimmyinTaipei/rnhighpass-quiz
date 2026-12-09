// 批次 26 單元測試：舊版未登入本機目標靜默刪除，不動其他裝置偏好
// 執行方式：node --experimental-strip-types scripts/test-legacy-guest-plan.ts

import assert from "node:assert/strict";
import type * as LegacyMod from "../src/lib/legacy-guest-plan";

const { LEGACY_GUEST_PLAN_KEYS, removeLegacyGuestPlanKeys } = (await import(
  new URL("../src/lib/legacy-guest-plan.ts", import.meta.url).href
)) as typeof LegacyMod;

function makeStore(initial: Record<string, string>) {
  const map = new Map(Object.entries(initial));
  return {
    map,
    removeItem: (k: string) => {
      map.delete(k);
    },
  };
}

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`✓ ${name}`);
}

test("刪掉三個舊本機目標 key，其餘 key 原封不動", () => {
  const store = makeStore({
    "guest-plan:v1": "{}",
    "guest-archived-national-plans:v1": "[]",
    "guest-school-plans:v1": "[]",
    "plan:ended-prompt:v1": '["a"]',
    "prefs:v1": "{}",
    theme: "dark",
    "home:first-visit-dismissed:v1": "browse",
  });
  removeLegacyGuestPlanKeys(store);
  for (const key of LEGACY_GUEST_PLAN_KEYS) assert.equal(store.map.has(key), false);
  assert.deepEqual(
    [...store.map.keys()].sort(),
    ["home:first-visit-dismissed:v1", "plan:ended-prompt:v1", "prefs:v1", "theme"],
  );
});

test("沒有舊資料或 storage 拋錯時不報錯", () => {
  removeLegacyGuestPlanKeys(makeStore({}));
  removeLegacyGuestPlanKeys({
    removeItem: () => {
      throw new Error("denied");
    },
  });
});

console.log(`\n全部 ${passed} 項通過`);
