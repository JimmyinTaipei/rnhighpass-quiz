/**
 * 16d 驗證腳本：刪除 RPC 與錯誤碼對應（#7、#14、#18，純本機不連資料庫）
 *   1. deleteUserDataWithRpc：只呼叫刪除 RPC，核對回傳帳號
 *   2. RPC 缺少、拒絕或逾時時，直接回傳失敗
 *   3. runGuardedDeleteMyData：換帳號時在呼叫 RPC 前即攔截
 *   5. isFavoritesLimitError 與 isSchoolPlansLimitError 精準對應 0023 觸發器錯誤訊息
 *
 * 執行：node --experimental-strip-types scripts/test-launch-hardening.ts
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import module from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type * as AccountGuardMod from "../src/lib/account-guard";
import type * as DbErrorsMod from "../src/lib/db-errors";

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

let passed = 0;
async function test(name: string, fn: () => void | Promise<void>) {
  await fn();
  passed += 1;
  console.log(`  ✓ ${name}`);
}

async function main() {
  const guard = (await import("../src/lib/account-guard")) as typeof AccountGuardMod;
  const dbErrors = (await import("../src/lib/db-errors")) as typeof DbErrorsMod;

  const USER_A = "88888888-8888-4888-8888-888888888881";
  const USER_B = "88888888-8888-4888-8888-888888888882";

  console.log("=== 1. delete_my_data 單一交易入口 ===");

  await test("RPC 只執行一次，成功後回傳經核對的 UID", async () => {
    let rpcCalls = 0;
    const res = await guard.runGuardedDeleteMyData("刪除", USER_A, {
      getActualUserId: async () => USER_A,
      deleteForUser: (uid) =>
        dbErrors.deleteUserDataWithRpc(uid, async () => {
          rpcCalls += 1;
          return { data: USER_A, error: null };
        }),
    });
    assert.deepEqual(res, { ok: true, userId: USER_A });
    assert.equal(rpcCalls, 1);
  });

  await test("換帳號（expected=A, actual=B）在刪除前就攔截", async () => {
    let rpcCalls = 0;
    const res = await guard.runGuardedDeleteMyData("刪除", USER_A, {
      getActualUserId: async () => USER_B,
      deleteForUser: (uid) =>
        dbErrors.deleteUserDataWithRpc(uid, async () => {
          rpcCalls += 1;
          return { data: uid, error: null };
        }),
    });
    assert.deepEqual(res, { ok: false, reason: "account_changed" });
    assert.equal(rpcCalls, 0);
  });

  await test("缺函式、逾時、權限拒絕與帳號回傳不符皆回傳失敗", async () => {
    for (const error of [
      { code: "PGRST202", message: "Could not find the function public.delete_my_data" },
      { code: "57014", message: "canceling statement due to statement timeout" },
      { code: "42501", message: "not_logged_in" },
    ]) {
      const res = await dbErrors.deleteUserDataWithRpc(USER_A, async () => ({ data: null, error }));
      // 原文只進伺服器 log；登入失效維持代碼，前端才會提示重新登入
      assert.deepEqual(res, {
        ok: false,
        reason: error.message === "not_logged_in" ? "not_logged_in" : "delete_failed",
      });
    }
    const mismatched = await dbErrors.deleteUserDataWithRpc(USER_A, async () => ({ data: USER_B, error: null }));
    assert.deepEqual(mismatched, { ok: false, reason: "delete_failed" });
  });

  console.log("\n=== 2. 0023 觸發器錯誤碼比對（#14、#18） ===");

  await test("isMissingRpcFunctionError、isFavoritesLimitError、isSchoolPlansLimitError 判定準確", () => {
    assert.equal(
      dbErrors.isMissingRpcFunctionError({ code: "PGRST202", message: "missing" }, "delete_my_data"),
      true,
    );
    assert.equal(
      dbErrors.isMissingRpcFunctionError({ code: "42883", message: "missing" }, "delete_my_data"),
      true,
    );
    assert.equal(
      dbErrors.isMissingRpcFunctionError({ code: "42501", message: "permission denied for function delete_my_data" }, "delete_my_data"),
      false,
    );
    assert.equal(
      dbErrors.isMissingRpcFunctionError({ message: "function other_fn() does not exist" }, "delete_my_data"),
      false,
    );

    assert.equal(dbErrors.isFavoritesLimitError({ code: "P0001", message: "favorites_limit" }), true);
    assert.equal(dbErrors.isFavoritesLimitError({ code: "P0001", message: "ERROR: favorites_limit" }), true);
    assert.equal(dbErrors.isFavoritesLimitError({ code: "23505", message: "duplicate key" }), false);
    assert.equal(dbErrors.isFavoritesLimitError(null), false);

    assert.equal(dbErrors.isSchoolPlansLimitError({ code: "P0001", message: "school_plans_limit" }), true);
    assert.equal(dbErrors.isSchoolPlansLimitError({ code: "P0001", message: "ERROR: school_plans_limit" }), true);
    assert.equal(dbErrors.isSchoolPlansLimitError({ code: "23505", message: "idx_user_plans_one_active_national" }), false);
    assert.equal(dbErrors.isSchoolPlansLimitError(undefined), false);
  });

  console.log(`\n全部通過：${passed} 項測試`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
