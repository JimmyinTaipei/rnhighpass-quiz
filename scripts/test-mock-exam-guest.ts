/**
 * 13b＋15a 驗證腳本：主站模擬考未登入作答、承接意圖標記與確認後承接條件
 *   1. 未登入（guest）讀取本機 guest scope、不標記 adoptedFromGuest
 *   2. 已登入且本卷無存檔、有 24 小時內已交卷 guest 存檔：
 *      - 有 30 分鐘內且 paperSlug/groupId/startedAt/finishedAt 皆一致的登入意圖標記 → 自動承接（adoptedFromGuest=true，純讀取 StrictMode 安全）
 *      - 沒標記 → 不自動承接，回傳 pendingGuestAdoption（需要確認），staleAdoptIntent=false
 *      - 有標記但過期（> 30 分鐘）／卷別不同／startedAt 不同／finishedAt 不同／格式損壞 → 不自動承接，回傳 pendingGuestAdoption 與 staleAdoptIntent=true
 *   3. 超過 24 小時、未來異常時間、未交卷（finishedAt === null）的 guest 存檔一律不承接也不提示
 *   4. 該帳號本卷已有「進行中」或「已完成」存檔時絕不覆蓋、不提示
 *   5. 僅承接同卷（不同梯次或不同科目不互相承接）
 *   6. clearMatchingGuestSession 僅在 startedAt 與 finishedAt 完全相符時清除該卷 guest 存檔，不誤刪其他場次或他卷
 *   7. clearUserMockExamStorage 維持帳號隔離，不誤刪 guest 存檔
 *
 * 執行：node --experimental-strip-types scripts/test-mock-exam-guest.ts
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import module from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type { MockQuestion } from "../src/lib/mock-exam/data";
import type * as SessionMod from "../src/lib/mock-exam/session";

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
    if (specifier === "next/headers") {
      return {
        url: "data:text/javascript,export async function cookies() { return { getAll: () => [], set: () => {} }; }",
        shortCircuit: true,
      };
    }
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
    getItem(k: string) {
      return data.has(k) ? data.get(k)! : null;
    },
    setItem(k: string, v: string) {
      data.set(k, v);
    },
    removeItem(k: string) {
      data.delete(k);
    },
  };
}

function makeQuestions(prefix: string): MockQuestion[] {
  return [
    {
      id: `${prefix}_001`,
      question_no: 1,
      stem: "題目一",
      option_a: "A",
      option_b: "B",
      option_c: "C",
      option_d: "D",
      answer: "A",
      images: [],
    },
    {
      id: `${prefix}_002`,
      question_no: 2,
      stem: "題目二",
      option_a: "A",
      option_b: "B",
      option_c: "C",
      option_d: "D",
      answer: "B",
      images: [],
    },
  ];
}

function makeSession(
  questions: MockQuestion[],
  overrides: Partial<SessionMod.ExamSession> = {},
): SessionMod.ExamSession {
  return {
    version: 1,
    startedAt: 1_700_000_000_000,
    finishedAt: 1_700_000_600_000,
    orders: Object.fromEntries(questions.map((q) => [q.id, ["A", "B", "C", "D"]])),
    answers: { [questions[0].id]: "A" },
    marks: {},
    index: 0,
    zoom: 100,
    showScore: true,
    ...overrides,
  };
}

let passed = 0;
async function test(name: string, fn: () => void | Promise<void>) {
  await fn();
  passed += 1;
  console.log(`  ✓ ${name}`);
}

async function main() {
  const sessionMod = (await import("../src/lib/mock-exam/session")) as typeof SessionMod;
    const {
    ADOPT_INTENT_MAX_AGE_MS,
    ADOPT_INTENT_STORAGE_KEY,
    GUEST_ADOPT_MAX_AGE_MS,
    GUEST_STORAGE_SCOPE,
    canPersistSessionStorage,
    clearAdoptIntent,
    clearMatchingGuestSession,
    clearUserMockExamStorage,
    createAdoptNonce,
    isAdoptableGuestSession,
    loadAdoptIntent,
    loadSession,
    resolveSessionForUser,
    revokeAdoptedGuestSessionsForUser,
    saveAdoptIntent,
    saveSession,
    sessionStorageKey,
  } = sessionMod;

  const bmQuestions = makeQuestions("115-3_BM");
  const faQuestions = makeQuestions("115-3_FA");
  const NOW = 1_700_010_000_000;

  console.log("=== 1. 未登入已交卷承接時效條件（24h 內） ===");

  await test("isAdoptableGuestSession 接受 24 小時內已交卷存檔（含邊界），拒絕未交卷、超時與異常未來時間", () => {
    const recent = makeSession(bmQuestions, { finishedAt: NOW - 10 * 60 * 1000 });
    const exactBoundary = makeSession(bmQuestions, { finishedAt: NOW - GUEST_ADOPT_MAX_AGE_MS });
    const expired = makeSession(bmQuestions, { finishedAt: NOW - GUEST_ADOPT_MAX_AGE_MS - 1 });
    const inProgress = makeSession(bmQuestions, { finishedAt: null });
    const slightClockSkew = makeSession(bmQuestions, { finishedAt: NOW + 30_000 });
    const farFuture = makeSession(bmQuestions, { finishedAt: NOW + 5 * 60 * 1000 });

    assert.equal(isAdoptableGuestSession(null, NOW), false);
    assert.equal(isAdoptableGuestSession(recent, NOW), true);
    assert.equal(isAdoptableGuestSession(exactBoundary, NOW), true);
    assert.equal(isAdoptableGuestSession(expired, NOW), false);
    assert.equal(isAdoptableGuestSession(inProgress, NOW), false);
    assert.equal(isAdoptableGuestSession(slightClockSkew, NOW), true);
    assert.equal(isAdoptableGuestSession(farFuture, NOW), false);
  });

  console.log("\n=== 2. 登入意圖標記、需要確認、StrictMode 冪等與不覆蓋帳號既有存檔 ===");

  await test("nonce 相符且 30 分鐘內完全一致 → 自動承接（StrictMode 純讀取安全），承接後清除 intent 為一次性", () => {
    const store = createMemoryStorage();
    const nonce = createAdoptNonce();
    assert.ok(nonce.length >= 16);
    const guestSession = makeSession(bmQuestions, {
      startedAt: NOW - 20 * 60 * 1000,
      finishedAt: NOW - 5 * 60 * 1000,
      answers: { "115-3_BM_001": "A", "115-3_BM_002": "C" },
    });
    saveSession("115-3", "BM", guestSession, GUEST_STORAGE_SCOPE, store);
    saveAdoptIntent(
      {
        paperSlug: "115-3",
        groupId: "BM",
        startedAt: guestSession.startedAt,
        finishedAt: guestSession.finishedAt!,
        createdAt: NOW - 2 * 60 * 1000,
        nonce,
      },
      store,
    );

    // 連呼兩次模擬 React StrictMode useState initializer 雙重執行
    const r1 = resolveSessionForUser("115-3", "BM", bmQuestions, "user-a", {
      storage: store,
      now: NOW,
      adoptNonce: nonce,
    });
    const r2 = resolveSessionForUser("115-3", "BM", bmQuestions, "user-a", {
      storage: store,
      now: NOW,
      adoptNonce: nonce,
    });

    assert.equal(r1.adoptedFromGuest, true);
    assert.deepEqual(r1.session, guestSession);
    assert.equal(r1.pendingGuestAdoption, null);
    assert.equal(r1.staleAdoptIntent, false);
    assert.deepEqual(r2, r1);
    assert.equal(store.getItem(sessionStorageKey("115-3", "BM", "user-a")), null, "純讀取不應提前寫入 user scope");
    assert.notEqual(loadAdoptIntent(store), null, "純讀取不應提前清除標記");

    // 頁面 effect 清除 intent 後（一次性），同一 nonce 再回來也不會自動承接給其他帳號
    clearAdoptIntent(store);
    assert.equal(loadAdoptIntent(store), null);
    const replay = resolveSessionForUser("115-3", "BM", bmQuestions, "user-b", {
      storage: store,
      now: NOW,
      adoptNonce: nonce,
    });
    assert.equal(replay.adoptedFromGuest, false);
    assert.equal(replay.session, null);
    assert.deepEqual(replay.pendingGuestAdoption, guestSession);
  });

  await test("取消登入（有 intent 但網址沒有 adopt nonce）→ 不自動承接，改顯示確認卡片並標記 staleAdoptIntent", () => {
    const store = createMemoryStorage();
    const guestSession = makeSession(bmQuestions, {
      startedAt: NOW - 20 * 60 * 1000,
      finishedAt: NOW - 5 * 60 * 1000,
    });
    saveSession("115-3", "BM", guestSession, GUEST_STORAGE_SCOPE, store);
    saveAdoptIntent(
      {
        paperSlug: "115-3",
        groupId: "BM",
        startedAt: guestSession.startedAt,
        finishedAt: guestSession.finishedAt!,
        createdAt: NOW - 2 * 60 * 1000,
        nonce: "nonce-cancelled-login",
      },
      store,
    );

    const res = resolveSessionForUser("115-3", "BM", bmQuestions, "user-b", {
      storage: store,
      now: NOW,
      adoptNonce: undefined,
    });
    assert.equal(res.session, null);
    assert.equal(res.adoptedFromGuest, false);
    assert.deepEqual(res.pendingGuestAdoption, guestSession);
    assert.equal(res.staleAdoptIntent, true);
  });

  await test("網址 adopt nonce 與 intent 不符 → 不自動承接，改顯示確認卡片並標記 staleAdoptIntent", () => {
    const store = createMemoryStorage();
    const guestSession = makeSession(bmQuestions, {
      startedAt: NOW - 20 * 60 * 1000,
      finishedAt: NOW - 5 * 60 * 1000,
    });
    saveSession("115-3", "BM", guestSession, GUEST_STORAGE_SCOPE, store);
    saveAdoptIntent(
      {
        paperSlug: "115-3",
        groupId: "BM",
        startedAt: guestSession.startedAt,
        finishedAt: guestSession.finishedAt!,
        createdAt: NOW - 2 * 60 * 1000,
        nonce: "nonce-expected",
      },
      store,
    );

    const res = resolveSessionForUser("115-3", "BM", bmQuestions, "user-a", {
      storage: store,
      now: NOW,
      adoptNonce: "nonce-different",
    });
    assert.equal(res.session, null);
    assert.equal(res.adoptedFromGuest, false);
    assert.deepEqual(res.pendingGuestAdoption, guestSession);
    assert.equal(res.staleAdoptIntent, true);
  });

  await test("沒標記但本機有可承接 guest 存檔 → 不自動承接，回傳需要確認（pendingGuestAdoption）", () => {
    const store = createMemoryStorage();
    const guestSession = makeSession(bmQuestions, {
      startedAt: NOW - 20 * 60 * 1000,
      finishedAt: NOW - 5 * 60 * 1000,
    });
    saveSession("115-3", "BM", guestSession, GUEST_STORAGE_SCOPE, store);

    const res = resolveSessionForUser("115-3", "BM", bmQuestions, "user-a", { storage: store, now: NOW });
    assert.equal(res.session, null);
    assert.equal(res.adoptedFromGuest, false);
    assert.deepEqual(res.pendingGuestAdoption, guestSession);
    assert.equal(res.staleAdoptIntent, false);
  });

  await test("標記過期（> 30 分鐘）、卷別不同、startedAt／finishedAt 不同、缺 nonce 或損壞 → 不自動承接，回傳需要確認並標記 staleAdoptIntent", () => {
    const guestSession = makeSession(bmQuestions, {
      startedAt: NOW - 45 * 60 * 1000,
      finishedAt: NOW - 35 * 60 * 1000,
    });
    const validNonce = "nonce-ok";

    const invalidCases: Array<{ label: string; setup: (s: ReturnType<typeof createMemoryStorage>) => void }> = [
      {
        label: "過期（超過 30 分鐘）",
        setup: (s) =>
          saveAdoptIntent(
            {
              paperSlug: "115-3",
              groupId: "BM",
              startedAt: guestSession.startedAt,
              finishedAt: guestSession.finishedAt!,
              createdAt: NOW - ADOPT_INTENT_MAX_AGE_MS - 1,
              nonce: validNonce,
            },
            s,
          ),
      },
      {
        label: "卷別不同（groupId 不同）",
        setup: (s) =>
          saveAdoptIntent(
            {
              paperSlug: "115-3",
              groupId: "FA",
              startedAt: guestSession.startedAt,
              finishedAt: guestSession.finishedAt!,
              createdAt: NOW - 60_000,
              nonce: validNonce,
            },
            s,
          ),
      },
      {
        label: "卷別不同（paperSlug 不同）",
        setup: (s) =>
          saveAdoptIntent(
            {
              paperSlug: "115-2",
              groupId: "BM",
              startedAt: guestSession.startedAt,
              finishedAt: guestSession.finishedAt!,
              createdAt: NOW - 60_000,
              nonce: validNonce,
            },
            s,
          ),
      },
      {
        label: "startedAt 不同",
        setup: (s) =>
          saveAdoptIntent(
            {
              paperSlug: "115-3",
              groupId: "BM",
              startedAt: guestSession.startedAt + 1000,
              finishedAt: guestSession.finishedAt!,
              createdAt: NOW - 60_000,
              nonce: validNonce,
            },
            s,
          ),
      },
      {
        label: "finishedAt 不同",
        setup: (s) =>
          saveAdoptIntent(
            {
              paperSlug: "115-3",
              groupId: "BM",
              startedAt: guestSession.startedAt,
              finishedAt: guestSession.finishedAt! + 1000,
              createdAt: NOW - 60_000,
              nonce: validNonce,
            },
            s,
          ),
      },
      {
        label: "舊版缺少 nonce 欄位",
        setup: (s) =>
          s.setItem(
            ADOPT_INTENT_STORAGE_KEY,
            JSON.stringify({
              paperSlug: "115-3",
              groupId: "BM",
              startedAt: guestSession.startedAt,
              finishedAt: guestSession.finishedAt!,
              createdAt: NOW - 60_000,
            }),
          ),
      },
      {
        label: "格式損壞的 JSON",
        setup: (s) => s.setItem(ADOPT_INTENT_STORAGE_KEY, "{broken"),
      },
    ];

    for (const c of invalidCases) {
      const store = createMemoryStorage();
      saveSession("115-3", "BM", guestSession, GUEST_STORAGE_SCOPE, store);
      c.setup(store);

      const res = resolveSessionForUser("115-3", "BM", bmQuestions, "user-a", {
        storage: store,
        now: NOW,
        adoptNonce: validNonce,
      });
      assert.equal(res.session, null, `${c.label}：不應自動承接`);
      assert.equal(res.adoptedFromGuest, false, `${c.label}：adoptedFromGuest 應為 false`);
      assert.deepEqual(res.pendingGuestAdoption, guestSession, `${c.label}：應回傳需要確認`);
      assert.equal(res.staleAdoptIntent, true, `${c.label}：應標記 staleAdoptIntent 供 effect 清除`);
      assert.notEqual(store.getItem(ADOPT_INTENT_STORAGE_KEY), null, `${c.label}：純讀取不應直接刪 storage`);
    }
  });

  await test("未登入（userId 空或 guest）直接讀 guest scope，不標記 adoptedFromGuest", () => {
    const store = createMemoryStorage();
    const guestSession = makeSession(bmQuestions, { finishedAt: NOW - 1000 });
    saveSession("115-3", "BM", guestSession, GUEST_STORAGE_SCOPE, store);

    for (const uid of [undefined, null, "", "   ", GUEST_STORAGE_SCOPE]) {
      const res = resolveSessionForUser("115-3", "BM", bmQuestions, uid, { storage: store, now: NOW });
      assert.equal(res.adoptedFromGuest, false);
      assert.deepEqual(res.session, guestSession);
    }
  });

  await test("超過 24 小時或尚未交卷的 guest 存檔不承接", () => {
    const store = createMemoryStorage();
    const expiredGuest = makeSession(bmQuestions, {
      startedAt: NOW - GUEST_ADOPT_MAX_AGE_MS - 3_600_000,
      finishedAt: NOW - GUEST_ADOPT_MAX_AGE_MS - 1,
    });
    saveSession("115-3", "BM", expiredGuest, GUEST_STORAGE_SCOPE, store);

    const resExpired = resolveSessionForUser("115-3", "BM", bmQuestions, "user-a", {
      storage: store,
      now: NOW,
    });
    assert.equal(resExpired.session, null);
    assert.equal(resExpired.adoptedFromGuest, false);

    const activeGuest = makeSession(bmQuestions, {
      startedAt: NOW - 10 * 60 * 1000,
      finishedAt: null,
    });
    saveSession("115-3", "BM", activeGuest, GUEST_STORAGE_SCOPE, store);

    const resActive = resolveSessionForUser("115-3", "BM", bmQuestions, "user-a", {
      storage: store,
      now: NOW,
    });
    assert.equal(resActive.session, null);
    assert.equal(resActive.adoptedFromGuest, false);
  });

  await test("帳號本卷已有「進行中」存檔時絕不覆蓋，也不觸碰 guest 存檔", () => {
    const store = createMemoryStorage();
    const userInProgress = makeSession(bmQuestions, {
      startedAt: NOW - 30 * 60 * 1000,
      finishedAt: null,
      answers: { "115-3_BM_001": "D" },
    });
    const guestFinished = makeSession(bmQuestions, {
      startedAt: NOW - 15 * 60 * 1000,
      finishedAt: NOW - 2 * 60 * 1000,
      answers: { "115-3_BM_001": "A" },
    });
    saveSession("115-3", "BM", userInProgress, "user-a", store);
    saveSession("115-3", "BM", guestFinished, GUEST_STORAGE_SCOPE, store);

    const nonce = createAdoptNonce();
    saveAdoptIntent({
      paperSlug: "115-3", groupId: "BM", nonce, createdAt: NOW,
      startedAt: guestFinished.startedAt, finishedAt: guestFinished.finishedAt!,
    }, store);
    const { adoptionNotice } = resolveSessionForUser("115-3", "BM", bmQuestions, "user-a", {
      storage: store, now: NOW, adoptNonce: nonce,
    });
    const taipei = (time: number) => new Date(time).toLocaleString("zh-TW", { timeZone: "Asia/Taipei" });
    assert.ok(adoptionNotice?.includes(taipei(userInProgress.startedAt) + " 開始"));
    assert.ok(adoptionNotice?.includes(taipei(guestFinished.finishedAt!) + " 交卷"));

    const res = resolveSessionForUser("115-3", "BM", bmQuestions, "user-a", { storage: store, now: NOW });
    assert.equal(res.adoptedFromGuest, false);
    assert.equal(res.pendingGuestAdoption, null);
    assert.deepEqual(res.session, userInProgress);
    assert.deepEqual(loadSession("115-3", "BM", bmQuestions, GUEST_STORAGE_SCOPE, store), guestFinished);
  });

  await test("帳號本卷已有「已完成」存檔時絕不覆蓋、不提示", () => {
    const store = createMemoryStorage();
    const userFinished = makeSession(bmQuestions, {
      startedAt: NOW - 3_600_000,
      finishedAt: NOW - 3_000_000,
      answers: { "115-3_BM_001": "B" },
    });
    const guestFinished = makeSession(bmQuestions, {
      startedAt: NOW - 15 * 60 * 1000,
      finishedAt: NOW - 2 * 60 * 1000,
      answers: { "115-3_BM_001": "A" },
    });
    saveSession("115-3", "BM", userFinished, "user-a", store);
    saveSession("115-3", "BM", guestFinished, GUEST_STORAGE_SCOPE, store);

    const res = resolveSessionForUser("115-3", "BM", bmQuestions, "user-a", { storage: store, now: NOW });
    assert.equal(res.adoptedFromGuest, false);
    assert.equal(res.pendingGuestAdoption, null);
    assert.deepEqual(res.session, userFinished);
  });

  console.log("\n=== 3. 只承接同卷、入帳後精準清除 guest 與隔離不破壞 ===");

  await test("不同卷（不同科目或不同梯次）的 guest 存檔不互相承接", () => {
    const store = createMemoryStorage();
    const guestFa = makeSession(faQuestions, {
      startedAt: NOW - 20 * 60 * 1000,
      finishedAt: NOW - 5 * 60 * 1000,
    });
    saveSession("115-3", "FA", guestFa, GUEST_STORAGE_SCOPE, store);

    // 訪問同梯不同科（115-3/BM）
    const resOtherGroup = resolveSessionForUser("115-3", "BM", bmQuestions, "user-a", {
      storage: store,
      now: NOW,
    });
    assert.equal(resOtherGroup.session, null);
    assert.equal(resOtherGroup.adoptedFromGuest, false);

    // 訪問不同梯同科（115-2/FA）
    const resOtherPaper = resolveSessionForUser("115-2", "FA", faQuestions, "user-a", {
      storage: store,
      now: NOW,
    });
    assert.equal(resOtherPaper.session, null);
    assert.equal(resOtherPaper.adoptedFromGuest, false);

    // 原 115-3/FA guest 存檔原封不動
    assert.deepEqual(loadSession("115-3", "FA", faQuestions, GUEST_STORAGE_SCOPE, store), guestFa);
  });

  await test("複製進帳號待補送時維持 adoptedFromGuest=true，入帳成功呼叫 clearMatchingGuestSession 才清掉該卷 guest", () => {
    const store = createMemoryStorage();
    const guestBm = makeSession(bmQuestions, {
      startedAt: NOW - 20 * 60 * 1000,
      finishedAt: NOW - 5 * 60 * 1000,
    });
    const guestFa = makeSession(faQuestions, {
      startedAt: NOW - 10 * 60 * 1000,
      finishedAt: NOW - 1 * 60 * 1000,
    });
    saveSession("115-3", "BM", guestBm, GUEST_STORAGE_SCOPE, store);
    saveSession("115-3", "FA", guestFa, GUEST_STORAGE_SCOPE, store);

    // 模擬已複製到 user-a 但尚未送出成功（例如離線重整）
    saveSession("115-3", "BM", guestBm, "user-a", store);
    const pendingRetry = resolveSessionForUser("115-3", "BM", bmQuestions, "user-a", {
      storage: store,
      now: NOW,
    });
    assert.equal(pendingRetry.adoptedFromGuest, true);
    assert.deepEqual(pendingRetry.session, guestBm);

    // 不同場次時間戳不誤刪
    assert.equal(
      clearMatchingGuestSession("115-3", "BM", bmQuestions, guestBm.startedAt + 1, guestBm.finishedAt, store),
      false,
    );
    assert.ok(loadSession("115-3", "BM", bmQuestions, GUEST_STORAGE_SCOPE, store));

    // 相符時間戳精準清除 BM 的 guest 存檔，保留 FA 的 guest 存檔
    assert.equal(
      clearMatchingGuestSession("115-3", "BM", bmQuestions, guestBm.startedAt, guestBm.finishedAt, store),
      true,
    );
    assert.equal(loadSession("115-3", "BM", bmQuestions, GUEST_STORAGE_SCOPE, store), null);
    assert.deepEqual(loadSession("115-3", "FA", faQuestions, GUEST_STORAGE_SCOPE, store), guestFa);

    // 清除後再讀 user-a，不再標記 adoptedFromGuest
    const afterCleared = resolveSessionForUser("115-3", "BM", bmQuestions, "user-a", {
      storage: store,
      now: NOW,
    });
    assert.equal(afterCleared.adoptedFromGuest, false);
    assert.deepEqual(afterCleared.session, guestBm);

    // clearUserMockExamStorage 只刪 user-a，保留 guest FA 存檔
    const removed = clearUserMockExamStorage("user-a", store);
    assert.equal(removed, 1);
    assert.equal(loadSession("115-3", "BM", bmQuestions, "user-a", store), null);
    assert.deepEqual(loadSession("115-3", "FA", faQuestions, GUEST_STORAGE_SCOPE, store), guestFa);
  });

  await test("16c #8：刪除紀錄時一併撤銷該帳號已承接的訪客模擬考副本與 adopt intent，不碰其他人的訪客考卷", () => {
    const store = createMemoryStorage();
    const adoptedBm = makeSession(bmQuestions, {
      startedAt: NOW - 20 * 60 * 1000,
      finishedAt: NOW - 5 * 60 * 1000,
    });
    const otherUserGuestFa = makeSession(faQuestions, {
      startedAt: NOW - 15 * 60 * 1000,
      finishedAt: NOW - 3 * 60 * 1000,
    });
    const msQuestions = makeQuestions("115-3_MS");
    const userMsOld = makeSession(msQuestions, {
      startedAt: NOW - 90 * 60 * 1000,
      finishedAt: NOW - 60 * 60 * 1000,
    });
    const otherGuestMs = makeSession(msQuestions, {
      startedAt: NOW - 10 * 60 * 1000,
      finishedAt: NOW - 2 * 60 * 1000,
    });

    // BM：user-a 已承接 guest（startedAt/finishedAt 完全相同）但尚未入帳清除
    saveSession("115-3", "BM", adoptedBm, GUEST_STORAGE_SCOPE, store);
    saveSession("115-3", "BM", adoptedBm, "user-a", store);
    // FA：只有其他人的 guest 考卷（user-a 無此卷存檔）
    saveSession("115-3", "FA", otherUserGuestFa, GUEST_STORAGE_SCOPE, store);
    // MS：user-a 有自己較早的場次，guest 是另一人的新場次（時間戳不同）
    saveSession("115-3", "MS", userMsOld, "user-a", store);
    saveSession("115-3", "MS", otherGuestMs, GUEST_STORAGE_SCOPE, store);
    // 殘留 adopt intent
    saveAdoptIntent(
      {
        paperSlug: "115-3",
        groupId: "BM",
        startedAt: adoptedBm.startedAt,
        finishedAt: adoptedBm.finishedAt!,
        createdAt: NOW - 60_000,
        nonce: "nonce-to-clear",
      },
      store,
    );

    const revoked = revokeAdoptedGuestSessionsForUser("user-a", store);
    assert.equal(revoked, 1, "只應撤銷 BM 那份已承接的訪客原件");
    clearUserMockExamStorage("user-a", store);

    assert.equal(loadSession("115-3", "BM", bmQuestions, GUEST_STORAGE_SCOPE, store), null, "BM 訪客原件應已撤銷");
    assert.equal(loadSession("115-3", "BM", bmQuestions, "user-a", store), null, "BM 帳號存檔應已清除");
    assert.equal(loadAdoptIntent(store), null, "adopt intent 應一併清除");
    // 其他人的訪客考卷完整不動
    assert.deepEqual(loadSession("115-3", "FA", faQuestions, GUEST_STORAGE_SCOPE, store), otherUserGuestFa);
    assert.deepEqual(loadSession("115-3", "MS", msQuestions, GUEST_STORAGE_SCOPE, store), otherGuestMs);
  });

  console.log("\n=== 4. 18b：模擬考存檔回傳成敗（#9） ===");

  await test("saveSession 與 canPersistSessionStorage 正確回傳 true／false（無 storage 或拋錯時不吞掉）", () => {
    const okStore = createMemoryStorage();
    const s = makeSession(bmQuestions, { finishedAt: null });
    assert.equal(canPersistSessionStorage(okStore), true);
    assert.equal(saveSession("115-3", "BM", s, "user-a", okStore), true);

    assert.equal(canPersistSessionStorage(null), false);
    assert.equal(saveSession("115-3", "BM", s, "user-a", null), false);

    const throwingStore = {
      getItem: () => null,
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
      removeItem: () => {},
    };
    assert.equal(canPersistSessionStorage(throwingStore), false);
    assert.equal(saveSession("115-3", "BM", s, "user-a", throwingStore), false);
  });

  console.log("\n=== 5. 18b：管理者待發布修訂預覽標記（#10） ===");

  await test("applyMockQuestionEdit 與 applyQuestionEdit 套用修訂時標記 preview_edit=true，未變更時不標記", async () => {
    const { applyMockQuestionEdit, applyQuestionEdit } = await import(
      "../src/lib/content/content-edits"
    );
    const editedMock = applyMockQuestionEdit(bmQuestions[0], {
      fields: { answer: "B" },
      createdAt: "2026-12-08T00:00:00Z",
    });
    assert.equal(editedMock.answer, "B");
    assert.equal(editedMock.preview_edit, true);

    const untouchedMock = applyMockQuestionEdit(bmQuestions[0], {
      fields: { key_point: "只在詳解才有的欄位" },
      createdAt: "2026-12-08T00:00:00Z",
    });
    assert.equal(untouchedMock.preview_edit, undefined);

    const baseQ = {
      id: "115-3_BM_001",
      exam_sitting: "115-3",
      is_makeup: false,
      exam_group_id: "BM",
      question_no: 1,
      ref: "115-3_BM_001",
      stem: "原題幹",
      option_a: "A",
      option_b: "B",
      option_c: "C",
      option_d: "D",
      answer: "A",
      explanation_text: "",
      key_point: null,
      correct_reason: null,
      wrong_options_reason: null,
      extra_notes: null,
      topic_id: null,
      primary_chapter_id: null,
      source_text: "115-3 基醫 #1",
    };
    const editedQ = applyQuestionEdit(baseQ, {
      fields: { answer: "C" },
      createdAt: "2026-12-08T00:00:00Z",
    });
    assert.equal(editedQ.answer, "C");
    assert.equal(editedQ.preview_edit, true);

    const untouchedQ = applyQuestionEdit(baseQ, {
      fields: { unknown_field: "x" },
      createdAt: "2026-12-08T00:00:00Z",
    });
    assert.equal(untouchedQ.preview_edit, undefined);
  });

  console.log(`\n全部通過：${passed} 項測試`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
