// Node 22，沿用筆記測試的 esbuild 載入方式，資料只在記憶體。每次 setup 都有獨立的開關與身分。
import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";

const require = createRequire(import.meta.url);
const { build } = require("../" + globSync("node_modules/.pnpm/esbuild@*/node_modules/esbuild")[0]);
const { outputFiles } = await build({
  stdin: {
    contents: `export * from "./src/lib/comments/actions";
      export * from "./src/app/(site)/api/admin/comments/route";
      export {clearMyNotes} from "./src/lib/notes/db";`,
    resolveDir: process.cwd(),
  },
  write: false, bundle: true, platform: "node", packages: "external",
  plugins: [{
    name: "local-only",
    setup(builder) {
      builder.onLoad({ filter: /src\/lib\/(dev-mode|data)\.ts$/ }, () => ({
        contents: "export const getDevMode=async()=>session.dev, getCurrentUser=async()=>session.user;",
      }));
      builder.onLoad({ filter: /comments\/config\.ts$/ }, ({ path }) => ({
        contents: readFileSync(path, "utf8").replace(/COMMENTS_PUBLIC = (true|false)/, "COMMENTS_PUBLIC = session.open"),
        loader: "ts",
      }));
    },
  }],
});

const origin = "https://test.invalid";
const q = "105-1_BM_001";
function setup(open = true) {
  const sql = new DatabaseSync(":memory:");
  for (const path of globSync("database/d1-notes/migrations/*.sql").sort()) sql.exec(readFileSync(path, "utf8"));
  const db = {
    prepare(text) {
      const query = (...args) => ({
        bind: query,
        all: async () => ({ success: true, results: sql.prepare(text).all(...args) }),
      });
      return query();
    },
    batch: list => Promise.all(list.map(stmt => stmt.all())),
  };
  const session = { open, dev: false, user: { id: "author", email: "student@example.test" } };
  const mod = { exports: {} };
  function localRequire(name) {
    if (name === "@opennextjs/cloudflare") return { getCloudflareContext: () => ({ env: { NOTES_DB: db } }) };
    return require(name);
  }
  new Function("module", "require", "session", outputFiles[0].text)(mod, localRequire, session);
  const api = mod.exports;
  const get = (query = "") => api.GET(new Request(origin + "/api/admin/comments" + query));
  const post = (action, ids, body, source = origin) => api.POST(new Request(origin + "/api/admin/comments", {
    method: "POST", headers: { origin: source, "Content-Type": "application/json" },
    body: JSON.stringify({ action, ids, body }),
  }));
  return { session, get, post, ...api };
}

test("DEV 開關與管理 API 的讀寫授權", async () => {
  const env = setup(false);
  assert.equal((await env.getComments(q, "author")).ok, false);
  assert.equal((await env.addComment(q, "留言", "author")).ok, false);
  assert.equal((await env.get()).status, 403);
  assert.equal((await env.post("approved", [])).status, 403);
  env.session.dev = true;
  assert.equal((await env.post("approved", [], "", "https://other.invalid")).status, 403);
  assert((await env.getComments(q, "author")).ok);
});

test("先審後公開、本人隔離、遮罩、批次決定、回覆與移除", async () => {
  const env = setup();
  const second = "105-1_BM_002";
  for (const target of [q, second]) assert((await env.addComment(target, "純文字 <b>內容</b>", "author")).ok);
  const [own] = (await env.getComments(q, "author")).items;
  assert.equal(own.status, "pending");
  env.session.user = { id: "other" };
  assert.equal((await env.getComments(q, "author")).ok, false);
  assert.equal((await env.deleteComment(own.id, "other")).ok, false);
  for (const viewer of ["other", null]) assert.deepEqual((await env.getComments(q, viewer)).items, []);
  env.session.dev = true;
  const page = await (await env.get("?q=bm_00")).json();
  assert.equal(page.pending, 2);
  assert.equal(page.items[0].email_mask, "stu***");
  const ids = page.items.map(item => item.id);
  assert.equal((await (await env.post("approved", ids)).json()).changed, 2);
  assert.equal((await (await env.post("rejected", ids)).json()).changed, 0);
  for (const text of ["回覆", "改過的回覆"]) {
    assert.equal((await (await env.post("reply", [own.id], text)).json()).changed, 1);
    const result = await env.getComments(q, null);
    assert.equal(result.items[0].reply_body, text);
    assert.doesNotMatch(JSON.stringify(result), /email|stu|author|user_id/);
  }
  assert.equal((await (await env.post("deleted", [own.id])).json()).changed, 1);
  assert.deepEqual((await env.getComments(q, null)).items, []);
  assert((await env.addComment(q, "退回範例", "other")).ok);
  const id = (await env.getComments(q, "other")).items[0].id;
  assert.equal((await (await env.post("rejected", [id])).json()).changed, 1);
  assert.equal((await env.getComments(q, "other")).items[0].status, "rejected");
  assert.deepEqual((await env.getComments(q, null)).items, []);
  assert((await env.deleteComment(id, "other")).ok);
  assert((await env.clearMyNotes("author")).ok);
  assert.deepEqual((await env.getComments(second, null)).items, []);
});

test("字數、刪除後仍限流、台灣跨日和一分鐘邊界", async t => {
  const env = setup();
  let now = Date.parse("2026-12-16T15:59:59Z");
  t.mock.method(Date, "now", () => now);
  for (const body of [" ", "文".repeat(501)]) assert.equal((await env.addComment(q, body, "author")).ok, false);
  assert((await env.addComment(q, "🌱".repeat(500), "author")).ok);
  const id = (await env.getComments(q, "author")).items[0].id;
  assert((await env.deleteComment(id, "author")).ok);
  for (let i = 2; i <= 21; i++) {
    const added = await env.addComment("105-1_BM_" + String(i).padStart(3, "0"), "內容", "author");
    assert.equal(added.ok, i <= 20);
  }
  now += 1000;
  assert((await env.addComment("105-1_BM_021", "內容", "author")).ok);
  now += 58_999;
  assert.equal((await env.addComment(q, "內容", "author")).ok, false);
  now++;
  assert((await env.addComment(q, "內容", "author")).ok);
});
