// Node 22。本機記憶體 SQLite，保留實際權限核對、Server Action、搬移和待送流程。
import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";

const require = createRequire(import.meta.url);
const { build } = require("../" + globSync("node_modules/.pnpm/esbuild@*/node_modules/esbuild")[0]);
const { outputFiles } = await build({
  stdin: {
    contents: `export * from "./src/lib/ai/usage-actions";
      export * from "./src/lib/ai/usage-sync";
      export * from "./src/lib/ai/usage";
      export * from "./scripts/test-notes-d1";
      export * from "./scripts/test-notes-collection";`,
    resolveDir: process.cwd(),
  },
  write: false, bundle: true, platform: "node", packages: "external",
  plugins: [{
    name: "local-only",
    setup(builder) {
      builder.onLoad({ filter: /src\/lib\/(dev-mode|data)\.ts$/ }, () => ({
        contents: "export const getDevMode=async()=>false, getCurrentUser=async()=>session.user;",
      }));
    },
  }],
});

function setup() {
  const sql = new DatabaseSync(":memory:");
  for (const file of globSync("database/d1-notes/migrations/000[1-4]*.sql").sort())
    sql.exec(readFileSync(file, "utf8"));
  const session = { user: { id: "a" }, offline: false, lost: false };
  const db = {
    prepare(text) {
      return { bind(...args) {
        function run() {
          if (session.offline) throw Error("D1 offline");
          const rows = sql.prepare(text).all(...args.map(a => a instanceof ArrayBuffer ? new Uint8Array(a) : a));
          if (session.lost && text.includes("INSERT INTO ai_usage")) {
            session.lost = false;
            throw Error("response lost");
          }
          return rows.map(row => ({ ...row }));
        }
        return {
          first: async () => run()[0] ?? null,
          all: async () => ({ success: true, results: run() }),
          run: async () => ({ success: true, results: run() }),
        };
      }};
    },
    batch: async list => Promise.all(list.map(q => q.all())),
  };
  function localRequire(name) {
    if (name === "@opennextjs/cloudflare") return { getCloudflareContext: () => ({ env: { NOTES_DB: db } }) };
    return require(name);
  }
  function device(values = new Map()) {
    const mod = { exports: {} };
    const storage = {
      get length() { return values.size; },
      key: i => [...values.keys()][i],
      getItem: k => values.get(k) ?? null,
      setItem: (k, v) => values.set(k, v),
      removeItem: k => values.delete(k),
    };
    new Function("module", "require", "session", "localStorage", outputFiles[0].text)(mod, localRequire, session, storage);
    return { values, ...mod.exports };
  }
  return { session, sql, device, ...device() };
}

const add = (micro, mode = "fast") => ({ kind: "add", id: crypto.randomUUID(), mode, micro });
test("雙裝置並行累加、各門檻同時達標只回一次、台灣跨月保留偏好", async t => {
  const env = setup();
  const a = env.syncAiUsage, b = env.device().syncAiUsage;
  const clock = t.mock.method(Date, "now", () => Date.parse("2026-12-31T15:59:59Z"));
  assert.deepEqual((await a("a")).data, {
    month: "2026-12", mode: "fast", budget: 300, fast: 0, careful: 0, micro: 0, notified: 0,
  });
  await Promise.all([a("a", { kind: "budget", budget: 10 }), b("a", { kind: "mode", mode: "careful" })]);
  await a("a", add(7e6));
  for (const percent of [80, 100]) {
    const both = await Promise.all([a("a", add(1e6)), b("a", add(1e6, "careful"))]);
    assert.deepEqual(both.flatMap(r => r.warnings), [percent]);
  }
  assert.deepEqual((await a("a")).data, {
    month: "2026-12", mode: "careful", budget: 10, fast: 3, careful: 2, micro: 11e6, notified: 100,
  });
  clock.mock.mockImplementation(() => Date.parse("2026-12-31T16:00:00Z"));
  assert.deepEqual((await b("a", { ...add(1), month: "2020-01" })).data, {
    month: "2027-01", mode: "careful", budget: 10, fast: 1, careful: 0, micro: 1, notified: 0,
  });
  assert.equal(env.sql.prepare("SELECT count(*) n FROM ai_usage").get().n, 2);
});

test("拒絕跨帳號、漏 UID、未登入、無效模式／預算／增量", async () => {
  const { session, syncAiUsage: sync, sql } = setup();
  for (const uid of ["b", undefined, null, ""]) {
    for (const change of [undefined, add(1), { kind: "budget", budget: 10 }])
      assert.equal((await sync(uid, change)).reason, "account_changed");
  }
  for (const budget of [0, -1, 1.1, "10", 1_000_001])
    assert.equal((await sync("a", { kind: "budget", budget })).ok, false);
  for (const micro of [-1, 1.1, NaN, 100_000_001])
    assert.equal((await sync("a", add(micro))).ok, false);
  assert.equal((await sync("a", { kind: "mode", mode: "slow" })).ok, false);
  session.user = null;
  assert.equal((await sync("a", add(1))).reason, "not_allowed");
  for (const table of ["ai_usage", "ai_prefs"])
    assert.equal(sql.prepare("SELECT count(*) n FROM " + table).get().n, 0);
});

test("當月 5 次只搬一次、第二台 0 次不覆蓋設定、舊月只搬偏好", async () => {
  const a = setup(), b = a.device();
  const data = { month: a.month(), fast: 3, careful: 2, budget: 10, mode: "careful", micro: 8e6, notified: 80 };
  a.values.set(a.legacyKey("a"), JSON.stringify(data));
  a.session.offline = true;
  await a.refreshUsage("a");
  assert.notEqual(a.values.get(a.importKey("a")), "done");
  a.session.offline = false;
  assert.deepEqual(await a.refreshUsage("a"), { data, notice: "" });
  assert.equal(a.values.get(a.importKey("a")), "done");
  a.values.set(a.legacyKey("a"), JSON.stringify(data));
  assert.deepEqual((await a.device(a.values).refreshUsage("a")).data, data);
  b.values.set(b.legacyKey("a"), JSON.stringify({ month: a.month(), mode: "fast", budget: 300 }));
  assert.deepEqual((await b.refreshUsage("a")).data, data);
  a.session.user = { id: "b" };
  b.values.set(b.legacyKey("b"), JSON.stringify({ ...data, month: "2001-01" }));
  assert.deepEqual((await b.refreshUsage("b")).data, { ...data, fast: 0, careful: 0, micro: 0, notified: 0 });
});

test("D1 中斷與回應遺失，重開或下一題補送，帳號切換不清原待送", async () => {
  const a = setup();
  a.session.offline = true;
  const update = { kind: "add", micro: 500, mode: "fast" };
  assert.match((await a.refreshUsage("a", update)).notice, /尚未同步/);
  assert.equal(a.pendingKeys("a").length, 1);
  a.session.offline = false;
  a.session.user = { id: "b" };
  await a.refreshUsage("a");
  assert.equal(a.pendingKeys("a").length, 1);
  a.session.user = { id: "a" };
  assert.equal((await a.device(a.values).refreshUsage("a")).data.fast, 1);
  assert.equal(a.pendingKeys("a").length, 0);
  a.session.lost = true;
  await a.refreshUsage("a", update);
  assert.equal(a.pendingKeys("a").length, 1);
  const { data } = await a.refreshUsage("a", update);
  assert.equal(data.fast, 3);
  assert.equal(data.micro, 1500);
  assert.equal(a.pendingKeys("a").length, 0);
});

test("月底成功後遺失回應，次月補送不重複計入；無效暫存不阻塞新題", async t => {
  const a = setup();
  const clock = t.mock.method(Date, "now", () => Date.parse("2026-12-31T15:59:59Z"));
  const update = { kind: "add", micro: 500, mode: "fast" };
  a.session.lost = true;
  await a.refreshUsage("a", update);
  clock.mock.mockImplementation(() => Date.parse("2026-12-31T16:00:00Z"));
  assert.equal((await a.refreshUsage("a")).data.fast, 0);
  assert.equal(a.pendingKeys("a").length, 0);
  a.values.set(a.pendingPrefix("a") + crypto.randomUUID(), JSON.stringify({ ...update, micro: -1 }));
  assert.equal((await a.refreshUsage("a")).data.budget, 300);
  const result = await a.refreshUsage("a", update);
  assert.equal(result.data.fast, 1);
  assert.match(result.notice, /格式錯誤/);
  assert.equal(a.pendingKeys("a").length, 1);
});

test("調低預算會提醒，並行調整模式不覆蓋預算，重送不再跳", async () => {
  const { syncAiUsage: sync } = setup();
  await sync("a", add(10e6));
  const budget = { kind: "budget", budget: 10 };
  const both = await Promise.all([sync("a", budget), sync("a", { kind: "mode", mode: "careful" })]);
  assert.deepEqual(both.flatMap(r => r.warnings).sort((x, y) => x - y), [80, 100]);
  const again = await sync("a", budget);
  assert.deepEqual(again.warnings, []);
  assert.equal(again.data.mode, "careful");
  assert.equal(again.data.budget, 10);
});

test("既有 test-notes-d1.ts 與 test-notes-collection.ts 在 0001～0004 記憶體庫", async () => {
  const env = setup();
  env.session.user = null;
  const previous = process.env.NODE_ENV;
  process.env.NODE_ENV = "development";
  try {
    await env.testNotes();
    await env.testCollection(Array.from({ length: 25 }, (_, i) => ({
      id: String(i), target_type: "question", target_id: "105-1_BM_" + String(i + 1).padStart(3, "0"),
      body: "筆記", subject: i === 0 ? "01_生解" : "02_藥理", created_at: i, updated_at: i,
    })));
  } finally {
    if (previous === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previous;
  }
});
