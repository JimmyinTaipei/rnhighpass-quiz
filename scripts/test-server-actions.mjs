// node --test scripts/test-server-actions.mjs — 真實 server actions，只替換 Supabase 與登入身分，不連線。
import assert from "node:assert/strict";
import { globSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const { build } = require("../" + globSync("node_modules/.pnpm/esbuild@*/node_modules/esbuild")[0]);
const { outputFiles } = await build({
  stdin: {
    contents: 'export * from "./src/lib/actions"; export * from "./src/lib/plan-actions"; export { getFavorites, getKnowledgeFavorites, getTableFavorites } from "./src/lib/data";',
    resolveDir: process.cwd(),
  },
  write: false, bundle: true, platform: "node", packages: "external", loader: { ".node": "empty" },
  plugins: [{
    name: "local-only",
    setup(builder) {
      builder.onLoad({ filter: /src\/lib\/supabase-server\.ts$/ }, () => ({
        contents: "export const createClient=async()=>session.client;",
      }));
    },
  }],
});

const UID = "11111111-1111-4111-8111-111111111111";
const SECRET = 'relation "user_favorites" violates constraint at host db.internal';

/** 假的查詢建構器：每次最多回 1,000 列，和 Supabase 專案設定相同 */
function table(session, name) {
  const call = { name, filters: {}, from: 0, to: Infinity };
  const run = () => {
    session.calls.push(call);
    if (session.error) return { data: null, error: session.error };
    const rows = (session.rows[name] ?? []).slice(call.from, Math.min(call.to + 1, call.from + 1000));
    return { data: rows, error: null };
  };
  const query = {
    then: (ok, fail) => Promise.resolve().then(run).then(ok, fail),
    maybeSingle: async () => {
      const { data, error } = run();
      return { data: data?.[0] ?? null, error };
    },
    single: () => query.maybeSingle(),
    range: (from, to) => (Object.assign(call, { from, to }), query),
    limit: (n) => (Object.assign(call, { to: call.from + n - 1 }), query),
    eq: (key, value) => ((call.filters[key] = value), query),
  };
  for (const key of ["select", "order", "upsert", "delete", "update", "insert", "is", "neq", "in", "lt"]) query[key] = () => query;
  return query;
}

function setup() {
  const session = { rows: {}, calls: [], error: null, user: { id: UID } };
  session.client = {
    auth: { getUser: async () => ({ data: { user: session.user }, error: null }) },
    from: (name) => table(session, name),
    rpc: async () => ({ data: null, error: session.error }),
  };
  const mod = { exports: {} };
  function localRequire(name) {
    if (name === "server-only") return {};
    if (name === "next/cache") return { refresh() {}, revalidatePath() {} };
    if (name === "next/headers") return { cookies: async () => ({ get: () => undefined }) };
    if (name === "react") return { ...require("react"), cache: (fn) => fn };
    return require(name);
  }
  new Function("module", "exports", "require", "session", outputFiles[0].text)(mod, mod.exports, localRequire, session);
  return { session, ...mod.exports };
}

/** 收集這段期間的 console.error，確認原文有留在伺服器 log */
async function withLog(run) {
  const original = console.error;
  const lines = [];
  console.error = (...args) => lines.push(args.join(" "));
  try {
    return { result: await run(), log: lines.join("\n") };
  } finally {
    console.error = original;
  }
}

test("收藏超過 1,000 筆仍完整讀到，1,000 筆以內只查一次", async () => {
  const env = setup();
  const make = (n, key) => Array.from({ length: n }, (_, i) => ({ [key]: "x" + i, created_at: "2026-12-22" }));
  env.session.rows = {
    user_favorites: make(1500, "question_id"),
    user_knowledge_favorites: make(400, "target"),
    user_table_favorites: make(100, "table_id"),
  };
  const list = await env.listFavoriteIds();
  assert.deepEqual([list.questions.ids.length, list.knowledge.ids.length, list.tables.ids.length], [1500, 400, 100]);
  assert.equal(new Set(list.questions.ids).size, 1500);
  assert.equal(env.session.calls.length, 4);
  assert(env.session.calls.every((call) => call.filters.user_id === UID));
  assert.equal((await env.getFavorites()).items.length, 1500);
  assert.equal((await env.getKnowledgeFavorites()).items.length, 400);
  assert.equal((await env.getTableFavorites()).items.length, 100);
});

test("任何一頁失敗就算失敗，不回傳半份收藏", async () => {
  const env = setup();
  env.session.rows.user_favorites = Array.from({ length: 1500 }, (_, i) => ({ question_id: "x" + i, created_at: "" }));
  const from = env.session.client.from;
  let reads = 0;
  env.session.client.from = (name) => {
    if (name === "user_favorites" && ++reads === 2) env.session.error = { message: SECRET };
    return from(name);
  };
  assert.deepEqual(await env.getFavorites(), { ok: false, items: [] });
});

test("資料庫錯誤原文只進伺服器 log，不回給前端", async () => {
  const env = setup();
  env.session.error = { code: "XX000", message: SECRET };
  const row = { questionId: "114-3_FA_001", selectedOption: "A", isCorrect: true, at: Date.now() };
  for (const run of [
    () => env.setFavorite("114-3_FA_001", true, UID),
    () => env.setKnowledgeFavorite("nursing-process", true, UID),
    () => env.setTableFavorite("kb-nursing-process-1", false, UID),
    () => env.setAnswerMarks("114-3_FA_001", 1, UID),
    () => env.submitAnswers([row], "practice", UID),
  ]) {
    const { result, log } = await withLog(run);
    assert.equal(result.ok, false, run.toString());
    assert(!JSON.stringify(result).includes("internal"), JSON.stringify(result));
    assert(log.includes(SECRET), run.toString() + JSON.stringify(result));
  }
});

test("回報類別不接受物件內建屬性名稱", async () => {
  const env = setup();
  for (const category of ["toString", "constructor", "__proto__", "hasOwnProperty"]) {
    const result = await env.submitReport({ expectedUserId: UID, category, message: "測試回報內容" });
    assert.deepEqual(result, { ok: false, reason: "請選擇回報類型" });
  }
  assert.equal(env.session.calls.length, 0);
});

test("國考與學校考試：換帳號後修改要說明原因，識別碼不是 UUID 不查資料庫", async () => {
  const env = setup();
  const scope = { groups: ["BM", "FA", "MS", "OP", "PC"], subjectId: "x", chapterIds: [] };
  const base = { examDate: "2027-02-01", scope, title: "期中考" };
  for (const save of [env.saveNationalPlan, env.saveSchoolPlan]) {
    const other = await save({ ...base, planId: UID, expectedUserId: "someone-else" });
    assert.equal(other.ok, false);
    assert.match(other.reason, /切回原帳號/);
    const bad = await save({ ...base, planId: "not-a-uuid", expectedUserId: UID });
    assert.equal(bad.ok, false);
    assert.equal(bad.code, "invalid");
  }
  for (const act of [env.archiveNationalPlan, env.reactivateNationalPlan, env.deleteNationalPlan, env.deleteSchoolPlan]) {
    assert.equal((await act("1 or 1=1")).code, "invalid");
  }
  assert.equal((await env.updateNationalPlanDate("x", "2027-02-01")).code, "invalid");
  assert.equal(env.session.calls.length, 0);
});

test("收藏：帳號不符或沒帶帳號不寫入，相符才寫", async () => {
  const env = setup();
  const saves = [
    (uid) => env.setFavorite("114-3_FA_001", true, uid),
    (uid) => env.setFavorite("114-3_FA_001", false, uid),
    (uid) => env.setKnowledgeFavorite("nursing-process", true, uid),
    (uid) => env.setTableFavorite("kb-nursing-process-1", false, uid),
  ];
  for (const save of saves) {
    for (const uid of ["22222222-2222-4222-8222-222222222222", "", null, undefined]) {
      assert.deepEqual(await save(uid), { ok: false, reason: "account_changed" });
    }
  }
  assert.equal(env.session.calls.length, 0);
  for (const save of saves) assert.deepEqual(await save(UID), { ok: true });
  assert.equal(env.session.calls.length, saves.length);
  env.session.user = null;
  for (const save of saves) assert.deepEqual(await save(UID), { ok: false, reason: "not_logged_in" });
  assert.equal(env.session.calls.length, saves.length);
});

test("登入服務暫時失敗：說明稍後再試，不說沒登入，也不碰資料庫", async () => {
  const report = { expectedUserId: UID, category: "site", message: "測試回報內容" };
  const plan = { examDate: "2027-02-01", scope: { groups: ["BM"], subjectId: "x", chapterIds: [] }, title: "期中考", expectedUserId: UID };
  const runs = (env) => [
    () => env.setFavorite("114-3_FA_001", true, UID),
    () => env.setKnowledgeFavorite("nursing-process", true, UID),
    () => env.setTableFavorite("kb-nursing-process-1", false, UID),
    () => env.submitReport(report),
    () => env.saveNationalPlan(plan),
    () => env.saveSchoolPlan(plan),
    () => env.archiveNationalPlan(UID),
    () => env.reactivateNationalPlan(UID),
    () => env.deleteNationalPlan(UID),
    () => env.deleteSchoolPlan(UID),
    () => env.updateNationalPlanDate(UID, "2027-02-01"),
    () => env.deleteMyData("刪除", UID),
  ];
  const down = setup();
  const failures = [
    async () => ({ data: { user: null }, error: { name: "AuthRetryableFetchError", status: 503, message: "upstream" } }),
    async () => { throw new Error("fetch failed"); },
  ];
  for (const getUser of failures) {
    down.session.client.auth.getUser = getUser;
    for (const run of runs(down)) {
      const { result } = await withLog(run);
      assert.equal(result.ok, false, run.toString());
      assert.equal(result.reason, "暫時無法確認登入，請稍後再試", run.toString());
    }
  }
  assert.equal(down.session.calls.length, 0);

  const guest = setup();
  guest.session.user = null;
  for (const run of runs(guest)) assert.match((await run()).code ?? (await run()).reason, /not_logged_in/, run.toString());
  assert.equal(guest.session.calls.length, 0);
});
