// 比照 test-ai.ts，以鎖檔內的 esbuild 打包後用 node --test 執行。
import assert from "node:assert/strict";
import test from "node:test";
import { permissions } from "../src/lib/notes/permissions";

const scopes = ["question", "kb", "table", "free", "highlight"] as const;
const aiScopes = ["question", "kb", "table"] as const;

for (const mock of [false, true]) {
  for (const [role, userId, admin, devMode] of [
    ["訪客", null, false, false],
    ["學生", "user", false, false],
    ["學生帶 DEV cookie", "user", false, true],
    ["管理員", "admin", true, false],
    ["管理員 DEV", "admin", true, true],
  ] as const) {
    test((mock ? "考場" : "主站") + role + " × 1024 種公開設定", () => {
      for (let mask = 0; mask < 1024; mask++) {
        const bit = (n: number) => !!(mask & (1 << n));
        const rights = permissions({ userId, admin, devMode }, mock, {
          notes: bit(0), ai: bit(1),
          noteScopes: { question: bit(2), kb: bit(3), table: bit(4), free: bit(5), highlight: bit(6) },
          aiScopes: { question: bit(7), kb: bit(8), table: bit(9) },
        });
        const loggedIn = !mock && !!userId;
        const dev = loggedIn && admin && devMode;
        const open = scopes.map((_, i) => !mock && bit(0) && bit(i + 2));
        const ai = aiScopes.map((_, i) => open[i] && bit(1) && bit(i + 7));
        assert.equal(rights.anyNotesPublic, open.includes(true));
        assert.equal(rights.anyAiPublic, ai.includes(true));
        assert.equal(rights.canUseAnyNotes, dev || (loggedIn && open.includes(true)));
        assert.equal(rights.canUseAnyAi, dev || (loggedIn && ai.includes(true)));
        scopes.forEach((s, i) => {
          assert.equal(rights.showLogin(s), !userId && open[i]);
          assert.equal(rights.canUseNotesScope(s), dev || (loggedIn && open[i]));
          assert.equal(rights.canReadClosedData(s, false), false);
          assert.equal(rights.canReadClosedData(s, true), loggedIn && !dev && !open[i]);
        });
        aiScopes.forEach((s, i) => assert.equal(rights.canUseAiScope(s), dev || (loggedIn && ai[i])));
      }
    });
  }
}

test("正式設定題目、知識頁、表格 AI 都公開，訪客與考場全關", () => {
  const admin = { userId: "admin", admin: true, devMode: true };
  // 知識頁與表格 AI 12-16 起開放（e67e5d27）
  assert.deepEqual(aiScopes.map(permissions({ userId: "user", admin: false, devMode: false }, false).canUseAiScope), [true, true, true]);
  assert.deepEqual(aiScopes.map(permissions({ userId: null, admin: false, devMode: false }, false).canUseAiScope), [false, false, false]);
  assert.deepEqual(aiScopes.map(permissions(admin, false).canUseAiScope), [true, true, true]);
  assert.deepEqual(aiScopes.map(permissions(admin, true).canUseAiScope), [false, false, false]);
});
