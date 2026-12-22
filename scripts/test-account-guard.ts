/**
 * 16a 驗證腳本：換帳號核對（#1、#2、#3、#5、#6）
 *   1. deleteMyData 守衛：expectedUserId 不符時回 account_changed、不呼叫刪除、不清本機；相符時回實際刪除 UID 並只清該 UID
 *   2. submitAnswers 守衛：expectedUserId 不符時回 account_changed 且不寫入、原帳號 outbox 保留；空白不送出
 *   3. flushOutbox 帶入 expectedUserId，遇到 account_changed 立即停止多批迴圈、不扣 tries、不清原帳號佇列
 *   4. 登出本機清除：一般登出保留 outbox 與模擬考；共用電腦清除僅刪指定帳號，不動他帳號與 guest
 *   5. 跨分頁私人頁路徑與 UID 切換判斷、safeNextPath 允許 ?adopt=<nonce> 且拒絕對外導向
 *
 * 執行：node --experimental-strip-types scripts/test-account-guard.ts
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import module from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type * as AccountGuardMod from "../src/lib/account-guard";
import type * as AuthSyncMod from "../src/lib/auth-sync";
import type * as OutboxMod from "../src/lib/answer-outbox";
import type * as LogoutMod from "../src/lib/logout-cleanup";
import type * as RoutesMod from "../src/lib/routes";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function tryResolveTs(basePath: string): string | null {
  for (const candidate of [basePath, `${basePath}.ts`, `${basePath}.tsx`, path.join(basePath, "index.ts")]) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
  }
  return null;
}

interface ResolveHookContext {
  parentURL?: string;
}
type NextResolve = (specifier: string, context: ResolveHookContext) => unknown;
interface ModuleWithRegisterHooks {
  registerHooks: (hooks: {
    resolve: (specifier: string, context: ResolveHookContext, nextResolve: NextResolve) => unknown;
  }) => void;
}

(module as unknown as ModuleWithRegisterHooks).registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      const resolved = tryResolveTs(path.join(ROOT, "src", specifier.slice(2)));
      if (resolved) return { url: pathToFileURL(resolved).href, shortCircuit: true };
    }
    if ((specifier.startsWith("./") || specifier.startsWith("../")) && context.parentURL?.startsWith("file:")) {
      const parentDir = path.dirname(fileURLToPath(context.parentURL));
      const resolved = tryResolveTs(path.resolve(parentDir, specifier));
      if (resolved) return { url: pathToFileURL(resolved).href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

function createMemoryStorage(entries: Record<string, string> = {}) {
  const data = new Map<string, string>(Object.entries(entries));
  return {
    data,
    get length() {
      return data.size;
    },
    key(index: number) {
      return [...data.keys()][index] ?? null;
    },
    getItem(key: string) {
      return data.has(key) ? data.get(key)! : null;
    },
    setItem(key: string, value: string) {
      data.set(key, value);
    },
    removeItem(key: string) {
      data.delete(key);
    },
  };
}

let passed = 0;
async function test(name: string, fn: () => void | Promise<void>) {
  await fn();
  passed += 1;
  console.log(`  ✓ ${name}`);
}

async function main() {
  const guard = (await import("../src/lib/account-guard")) as typeof AccountGuardMod;
  const authSync = (await import("../src/lib/auth-sync")) as typeof AuthSyncMod;
  const outbox = (await import("../src/lib/answer-outbox")) as typeof OutboxMod;
  const logout = (await import("../src/lib/logout-cleanup")) as typeof LogoutMod;
  const routes = (await import("../src/lib/routes")) as typeof RoutesMod;

  const NOW = 1_800_000_000_000;
  const USER_A = "user-a";
  const USER_B = "user-b";

  console.log("=== 1. 刪除確認綁帳號（#1） ===");

  await test("deleteMyData 遇到換帳號（expected=A, actual=B）回 account_changed、不執行刪除、不清本機", async () => {
    const store = createMemoryStorage({
      [outbox.answerOutboxKey(USER_A)]: JSON.stringify([{ questionId: "114-3_FA_001", selectedOption: "A", at: NOW, tries: 0 }]),
      [outbox.answerOutboxKey(USER_B)]: JSON.stringify([{ questionId: "114-3_FA_002", selectedOption: "B", at: NOW, tries: 0 }]),
      "mock-exam:v1:user-a:115-3:BM": '{"version":1}',
      "mock-exam:v1:user-b:115-3:BM": '{"version":1}',
    });

    const deletedUsers: string[] = [];
    const res: AccountGuardMod.DeleteMyDataResult = await guard.runGuardedDeleteMyData("刪除", USER_A, {
      getActualUserId: async () => USER_B,
      deleteForUser: async (uid) => {
        deletedUsers.push(uid);
        return { ok: true };
      },
    });

    assert.equal(res.ok, false);
    assert.equal(res.reason, "account_changed");
    assert.equal(res.userId, undefined);
    assert.deepEqual(deletedUsers, [], "帳號不一致絕不可執行任何刪除");
    assert.equal(guard.formatDeleteError(res.reason), guard.ACCOUNT_CHANGED_DELETE_COPY);

    // 模擬 DeleteMyData.tsx 只有在 res.ok 時才清本機
    const afterCheck: AccountGuardMod.DeleteMyDataResult = res;
    if (afterCheck.ok && afterCheck.userId) {
      logout.clearUserDeviceAnswersOnLogout(afterCheck.userId, store);
    }
    assert.ok(store.getItem(outbox.answerOutboxKey(USER_A)), "A 本機 outbox 應保留");
    assert.ok(store.getItem(outbox.answerOutboxKey(USER_B)), "B 本機 outbox 應保留");
    assert.ok(store.getItem("mock-exam:v1:user-a:115-3:BM"));
    assert.ok(store.getItem("mock-exam:v1:user-b:115-3:BM"));
  });

  await test("deleteMyData 缺少 expectedUserId 或未登入時拒絕刪除；帳號一致時回傳伺服器 UID 並僅清該 UID 本機", async () => {
    const deletedUsers: string[] = [];
    const missingExpected = await guard.runGuardedDeleteMyData("刪除", "", {
      getActualUserId: async () => USER_B,
      deleteForUser: async (uid) => {
        deletedUsers.push(uid);
        return { ok: true };
      },
    });
    assert.deepEqual(missingExpected, { ok: false, reason: "account_changed" });

    const notLoggedIn = await guard.runGuardedDeleteMyData("刪除", USER_A, {
      getActualUserId: async () => null,
      deleteForUser: async (uid) => {
        deletedUsers.push(uid);
        return { ok: true };
      },
    });
    assert.deepEqual(notLoggedIn, { ok: false, reason: "not_logged_in" });
    assert.equal(deletedUsers.length, 0);

    const store = createMemoryStorage({
      [outbox.answerOutboxKey(USER_A)]: JSON.stringify([{ questionId: "114-3_FA_001", selectedOption: "A", at: NOW, tries: 0 }]),
      [outbox.answerOutboxKey(USER_B)]: JSON.stringify([{ questionId: "114-3_FA_002", selectedOption: "B", at: NOW, tries: 0 }]),
      "mock-exam:v1:user-a:115-3:BM": '{"version":1}',
      "mock-exam:recorded:user-a:115-3:BM:1700": "1",
      "mock-exam:v1:user-b:115-3:BM": '{"version":1}',
    });

    const okRes = await guard.runGuardedDeleteMyData("刪除", USER_A, {
      getActualUserId: async () => USER_A,
      deleteForUser: async (uid) => {
        deletedUsers.push(uid);
        return { ok: true };
      },
    });
    assert.deepEqual(okRes, { ok: true, userId: USER_A });
    assert.deepEqual(deletedUsers, [USER_A]);

    if (okRes.ok && okRes.userId) {
      logout.clearUserDeviceAnswersOnLogout(okRes.userId, store);
    }
    assert.equal(store.getItem(outbox.answerOutboxKey(USER_A)), null);
    assert.equal(store.getItem("mock-exam:v1:user-a:115-3:BM"), null);
    assert.equal(store.getItem("mock-exam:recorded:user-a:115-3:BM:1700"), null);
    assert.ok(store.getItem(outbox.answerOutboxKey(USER_B)), "不可誤刪 B 的 outbox");
    assert.ok(store.getItem("mock-exam:v1:user-b:115-3:BM"), "不可誤刪 B 的模擬考");
  });

  console.log("\n=== 2. 作答寫入與補送的預期帳號核對（#2） ===");

  await test("submitAnswers 預期帳號不一致 → 回 account_changed、不寫入、答案保留在原帳號 outbox", async () => {
    const store = createMemoryStorage();
    const writes: string[] = [];

    // 1. expectedUserId 為空（未登入）→ 不寫入也不進任何 outbox
    const anonRes = await guard.runGuardedSubmitAnswers("", {
      getActualUserId: async () => USER_B,
      writeForActualUser: async (uid) => {
        writes.push(uid);
        return { ok: true };
      },
    });
    assert.deepEqual(anonRes, { ok: false, reason: "not_logged_in" });
    assert.equal(writes.length, 0);

    // 2. 舊分頁（expected=A）在瀏覽器已換成 B 時送出 → 回 account_changed、不寫入 B
    const mismatchRes = await guard.runGuardedSubmitAnswers(USER_A, {
      getActualUserId: async () => USER_B,
      writeForActualUser: async (uid) => {
        writes.push(uid);
        return { ok: true };
      },
    });
    assert.deepEqual(mismatchRes, { ok: false, reason: "account_changed" });
    assert.deepEqual(writes, [], "換帳號時絕不可寫進新帳號");

    // 模擬呼叫端收到 account_changed：寫回原帳號 A 的 outbox，B 的 outbox 維持空白
    const enq = outbox.enqueueOutbox(
      USER_A,
      [{ questionId: "114-3_FA_001", selectedOption: "C", at: NOW }],
      store,
      outbox.ANSWER_OUTBOX_MAX,
      NOW,
    );
    assert.equal(enq.written, true);
    assert.equal(outbox.readOutbox(USER_A, store, NOW).length, 1);
    assert.equal(outbox.readOutbox(USER_B, store, NOW).length, 0);
    assert.equal(outbox.ANSWER_SAVE_STATUS_COPY.account_changed, guard.ACCOUNT_CHANGED_ANSWER_COPY);
  });

  await test("flushOutbox 帶入佇列 UID，遇到 account_changed 立即停止多批補送、不刪佇列、不累計 tries", async () => {
    const store = createMemoryStorage();
    // 放入 550 筆（超過單批 500 筆上限，會切成 2 批），確認第一批遇到 account_changed 就停掉不送第二批
    const rows = Array.from({ length: 550 }, (_, i) => ({
      questionId: `114-3_FA_${String(i + 1).padStart(3, "0")}`,
      selectedOption: (["A", "B", "C", "D"] as const)[i % 4],
      at: NOW - 1000 + i,
    }));
    outbox.enqueueOutbox(USER_A, rows, store, outbox.ANSWER_OUTBOX_MAX, NOW);

    const seenExpectedUids: Array<string | undefined> = [];
    let currentActualUid = USER_B;
    const writtenBatches: number[] = [];

    const mockSubmit: OutboxMod.SubmitAnswersFn = async (batchRows, _mode, expectedUserId) => {
      seenExpectedUids.push(expectedUserId);
      return guard.runGuardedSubmitAnswers(expectedUserId, {
        getActualUserId: async () => currentActualUid,
        writeForActualUser: async () => {
          writtenBatches.push(batchRows.length);
          return { ok: true };
        },
      });
    };

    // 重覆觸發 8 輪（超過 ANSWER_OUTBOX_MAX_TRIES=5），確認都不會累計 tries 丟掉答案，每輪都在第一批即停
    for (let i = 0; i < 8; i++) {
      const res = await outbox.flushOutbox(USER_A, mockSubmit, { storage: store, now: NOW });
      assert.deepEqual(res, {
        ok: false,
        flushed: 0,
        remaining: 550,
        reason: "account_changed",
      });
    }
    assert.equal(seenExpectedUids.length, 8, "每輪遇到 account_changed 應立即停止，不應送第二批");
    assert.ok(seenExpectedUids.every((id) => id === USER_A), "每次補送必須帶上原佇列 UID");
    assert.deepEqual(writtenBatches, [], "換帳號期間不可寫入任何批次");
    assert.ok(
      outbox.readOutbox(USER_A, store, NOW).every((e) => e.tries === 0),
      "account_changed 不得累計 tries 導致資料被丟棄",
    );

    // 原帳號 A 重新登入後，補送順利把兩批（500 + 50）全部送出並清空
    currentActualUid = USER_A;
    const flushed = await outbox.flushOutbox(USER_A, mockSubmit, { storage: store, now: NOW });
    assert.deepEqual(flushed, { ok: true, flushed: 550, remaining: 0 });
    assert.deepEqual(writtenBatches, [500, 50]);
    assert.equal(outbox.readOutbox(USER_A, store, NOW).length, 0);
  });

  console.log("\n=== 3. 登出本機清理與跨分頁／回跳路徑（#3、#5、#6） ===");

  await test("共用電腦登出可選清除指定帳號 outbox 與模擬考，且不動其他帳號與 guest", () => {
    const store = createMemoryStorage({
      [outbox.answerOutboxKey(USER_A)]: JSON.stringify([{ questionId: "114-3_FA_001", selectedOption: "A", at: NOW, tries: 0 }]),
      [outbox.answerOutboxKey(USER_B)]: JSON.stringify([{ questionId: "114-3_FA_002", selectedOption: "B", at: NOW, tries: 0 }]),
      "mock-exam:v1:user-a:115-3:BM": '{"version":1}',
      "mock-exam:recorded:user-a:115-3:BM:1700": "1",
      "mock-exam:v1:user-b:115-3:BM": '{"version":1}',
      "mock-exam:v1:guest:115-3:BM": '{"version":1}',
    });

    logout.clearUserDeviceAnswersOnLogout(USER_A, store);
    assert.equal(store.getItem(outbox.answerOutboxKey(USER_A)), null);
    assert.equal(store.getItem("mock-exam:v1:user-a:115-3:BM"), null);
    assert.equal(store.getItem("mock-exam:recorded:user-a:115-3:BM:1700"), null);
    assert.ok(store.getItem(outbox.answerOutboxKey(USER_B)), "不可清到他帳號 outbox");
    assert.ok(store.getItem("mock-exam:v1:user-b:115-3:BM"), "不可清到他帳號模擬考");
    assert.ok(store.getItem("mock-exam:v1:guest:115-3:BM"), "不可清到 guest 模擬考");
  });

  await test("isUidSwitchOrLogout、isPrivatePagePath 與 safeNextPath 規則正確", () => {
    assert.equal(authSync.isUidSwitchOrLogout(USER_A, null), true);
    assert.equal(authSync.isUidSwitchOrLogout(USER_A, USER_B), true);
    assert.equal(authSync.isUidSwitchOrLogout(null, USER_A), false);
    assert.equal(authSync.isUidSwitchOrLogout(USER_A, USER_A), false);
    assert.equal(authSync.isUidSwitchOrLogout(null, null), false);

    for (const p of [
      "/",
      "/me",
      "/stats",
      "/mistakes",
      "/favorites",
      "/plan",
      "/plan/new",
      "/quiz",
      "/quiz/review",
      "/quiz/07_內外/run",
      "/chapters/12/quiz",
      "/learn/heart-failure/quiz",
      "/settings",
      "/admin/reports",
      "/mock-exam/115-3/BM",
      "/exams",
      "/exams/114-2/MS",
      "/diseases/乳癌",
      "/diseases/乳癌/quiz",
    ]) {
      assert.equal(authSync.isPrivatePagePath(p), true, `${p} 應為私人頁（換帳號／登出時重載）`);
    }
    for (const p of ["/privacy", "/search", "/subjects", "/chapters/12", "/learn/heart-failure", "/tables", "/diseases", "/exams/trends"]) {
      assert.equal(authSync.isPrivatePagePath(p), false, `${p} 不應強制整頁重載`);
    }

    const adoptPath = "/mock-exam/115-3/BM?adopt=550e8400-e29b-41d4-a716-446655440000";
    assert.equal(routes.safeNextPath(adoptPath), adoptPath);
    assert.equal(routes.safeNextPath("//evil.example/mock-exam/115-3/BM?adopt=1"), "/");
    assert.equal(routes.safeNextPath("/\\evil.example"), "/");
  });

  console.log(`\n全部通過：${passed} 項測試`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
