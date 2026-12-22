// node scripts/test-highlights-d1.mjs — 真實 actions、權限與 migration，僅替換外部認證及 D1 binding。
import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { createAnchor, locateAnchor, sectionText } from "../src/lib/notes/highlights-anchor.ts";

const require = createRequire(import.meta.url);
const { build } = require("../" + globSync("node_modules/.pnpm/esbuild@*/node_modules/esbuild")[0]);
const { outputFiles } = await build({
  stdin: {
    contents: 'export { NOTES_SCOPE_PUBLIC } from "./src/lib/notes/config"; export * from "./src/lib/notes/highlights-actions"; export {deleteMyData, submitReport} from "./src/lib/actions"; export {saveSchoolPlan, saveNationalPlan} from "./src/lib/plan-actions";',
    resolveDir: process.cwd(),
  },
  write: false, bundle: true, platform: "node", packages: "external",
  plugins: [{
    name: "local-only",
    setup(builder) {
      builder.onLoad({ filter: /src\/lib\/dev-mode\.ts$/ }, () => ({
        contents: 'export const DEV_MODE_COOKIE="devmode", getDevMode=async()=>session.dev;',
      }));
      builder.onLoad({ filter: /src\/lib\/data\.ts$/ }, () => ({
        contents: "export const getChapters=async()=>[], getSubject=async()=>null, getCurrentUser=async()=>session.user, getCurrentUserStatus=async()=>null, getAnswerData=async()=>null;",
      }));
      builder.onLoad({ filter: /src\/lib\/supabase-server\.ts$/ }, () => ({
        contents: "export const createClient=async()=>({auth:{getUser:async()=>({data:{user:session.user}})},rpc:session.rpc,from:session.from});",
      }));
    },
  }],
});
function setup() {
  const sql = new DatabaseSync(":memory:");
  for (const path of globSync("database/d1-notes/migrations/*.sql").sort()) sql.exec(readFileSync(path, "utf8"));
  const queries = [], batches = [];
  const db = {
    prepare(text) {
      return { bind(...args) {
        function run() {
          queries.push(text);
          return sql.prepare(text).all(...args);
        }
        return { first: async () => run()[0], all: async () => ({ success: true, results: run() }) };
      }};
    },
    async batch(list) {
      batches.push(list.length);
      return Promise.all(list.map(q => q.all()));
    },
  };
  const session = {
    binding: () => db, dev: true, user: { id: "a" },
    rpc: async name => {
      assert.equal(name, "delete_my_data");
      return { data: session.user.id, error: null };
    },
  };
  function device() {
    const mod = { exports: {} };
    function localRequire(name) {
      if (name === "@opennextjs/cloudflare") return { getCloudflareContext: () => ({ env: { NOTES_DB: session.binding() } }) };
      if (name === "next/cache") return { refresh() {}, revalidatePath() {} };
      return require(name);
    }
    new Function("module", "require", "session", outputFiles[0].text)(mod, localRequire, session);
    return mod.exports;
  }
  return { session, sql, queries, batches, device, ...device() };
}
const input = {
  slug: "abg", section_id: "summary", quote: "重點", prefix: "前文", suffix: "後文",
  color: "mint", start_offset: 2, end_offset: 4, content_hash: "0123456789abcdef",
};
const note = "INSERT INTO notes(id,user_id,target_type,target_id,body_gz,body_bytes,created_at,updated_at) VALUES ('n','a','kb','abg',x'00',?,1,1)";
test("正規化段落切出的 32 字邊界空白、段首與段尾都能存回並定位", async () => {
  const env = setup();
  const left = " " + "前".repeat(31);
  const right = "後".repeat(31) + " ";
  for (const [before, after, prefix, suffix] of [
    ["首" + left, "末", left, "末"],
    ["首", right + "末", "首", right],
    ["", " 末", "", " 末"],
    ["首 ", "", "首 ", ""],
  ]) {
    const section = sectionText(input.section_id, before + input.quote + after);
    const start = before.length, end = start + input.quote.length;
    const anchor = createAnchor(input.slug, section, start, end, section.id);
    assert.equal(anchor.prefix, prefix);
    assert.equal(anchor.suffix, suffix);
    const result = await env.addHighlight({ ...anchor, color: input.color }, "a");
    assert.equal(result.ok, true);
    const { marks } = await env.device().getArticleHighlights(input.slug, "a");
    assert.deepEqual(locateAnchor(marks.find(m => m.id === result.mark.id), input.slug, [section]), {
      kind: "located", section_id: section.id, start_offset: start, end_offset: end,
    });
  }
});
test("前後文拒絕連續或特殊空白，選字仍不能有首尾空白", async () => {
  const env = setup();
  for (const patch of [{ prefix: "  " }, { suffix: "後  文" }, { prefix: "前\t" },
    { suffix: "\n文" }, { suffix: "\u00a0文" }, { quote: " 重" }, { quote: "重 " }]) {
    assert.equal((await env.addHighlight({ ...input, ...patch }, "a")).reason, "bad_target");
  }
  assert.equal(env.queries.length, 0);
});
test("一篇一次、第二裝置讀回、換色與版本衝突", async () => {
  const env = setup();
  const { mark } = await env.addHighlight({ ...input, body_bytes: 1 }, "a");
  assert(mark.body_bytes > 200);
  assert.equal(env.queries.length, 1);
  assert.match(env.queries[0], /INSERT INTO highlights[^]*SELECT/);
  const second = env.device();
  const article = await second.getArticleHighlights("abg", "a");
  assert.equal(env.queries.length, 2);
  assert.deepEqual(article.marks, [mark]);
  const updated = await second.changeHighlightColor(mark, "blush", "a");
  assert.equal(updated.mark.body_bytes, mark.body_bytes + 1);
  assert.equal((await env.deleteHighlight(mark, "a")).reason, "conflict");
  assert.equal((await env.getArticleHighlights("abg", "a")).marks[0].color, "blush");
});
test("筆記和螢光共用 1 MiB、同時搶最後空間、滿額可刪、復原重驗額度", async () => {
  const env = setup();
  const { mark } = await env.addHighlight(input, "a");
  const usage = () => env.sql.prepare("SELECT bytes,count FROM note_usage WHERE user_id='a'").get();
  assert.equal(usage().bytes, mark.body_bytes);
  env.sql.prepare(note).run(1048576 - 2 * mark.body_bytes);
  const both = await Promise.all([env.addHighlight(input, "a"), env.addHighlight(input, "a")]);
  assert.equal(both.filter(r => r.ok).length, 1);
  assert.equal(both.find(r => !r.ok).reason, "quota");
  assert.deepEqual({ ...usage() }, { bytes: 1048576, count: 3 });
  assert.equal((await env.changeHighlightColor(mark, "cream", "a")).ok, false);
  assert((await env.deleteHighlight(mark, "a")).ok);
  assert.equal(usage().bytes, 1048576 - mark.body_bytes);
  env.sql.exec("INSERT INTO note_quota_overrides VALUES ('a',1)");
  assert.equal((await env.addHighlight(mark, "a")).reason, "quota");
  env.sql.exec("DELETE FROM note_quota_overrides");
  assert((await env.addHighlight(mark, "a")).ok);
  assert.equal(usage().bytes, 1048576);
});
test("靜態索引、摘要、白名單、長度與位移", async () => {
  const env = setup();
  for (const patch of [{ slug: "abg#summary" }, { slug: "__proto__" }, { section_id: "missing" },
    { quote: "文".repeat(401), end_offset: 403 }, { prefix: "文".repeat(33) }, { end_offset: -1 },
    { suffix: "文".repeat(33) }, { content_hash: "" }, { color: "red" }]) {
    assert.equal((await env.addHighlight({ ...input, ...patch }, "a")).reason, "bad_target");
  }
  assert.equal(env.queries.length, 0);
  assert((await env.addHighlight({ ...input, section_id: "_intro" }, "a")).ok);
});
test("螢光關閉時未登入、非 DEV、mock、缺少或錯誤身分全數拒絕，SQL 再限本人", async () => {
  const env = setup();
  const { mark } = await env.addHighlight(input, "a");
  async function denied(uid, reason) {
    for (const r of await Promise.all([env.getArticleHighlights("abg", uid), env.addHighlight(input, uid),
      env.changeHighlightColor(mark, "cream", uid), env.deleteHighlight(mark, uid)])) assert.equal(r.reason, reason);
  }
  // 只在本測試的獨立模組內模擬關閉，避免依賴站上當前開關。
  env.NOTES_SCOPE_PUBLIC.highlight = false;
  env.session.dev = false;
  await denied("a", "not_allowed");
  env.session.user = null;
  await denied("a", "not_allowed");
  env.session.dev = true;
  env.session.user = { id: "b" };
  const old = process.env.SITE_MODE;
  try {
    process.env.SITE_MODE = "mock";
    await denied("b", "not_allowed");
  } finally {
    if (old === undefined) delete process.env.SITE_MODE;
    else process.env.SITE_MODE = old;
  }
  await denied("a", "account_changed");
  await denied(undefined, "account_changed");
  assert.equal(env.queries.length, 1);
  assert.deepEqual((await env.getArticleHighlights("abg","b")).marks, []);
  assert.equal((await env.changeHighlightColor(mark,"mist","b")).ok, false);
  assert.equal((await env.deleteHighlight(mark,"b")).ok, false);
  assert.equal(env.sql.prepare("SELECT color FROM highlights").get().color, "mint");
});
test("deleteMyData 本人十表同 batch，關閉功能仍清除，不動別人", async () => {
  const env = setup();
  await env.addHighlight(input, "a");
  env.sql.prepare(note).run(10);
  env.sql.exec("INSERT INTO note_quota_overrides VALUES ('a',1000)");
  env.sql.exec("INSERT INTO comments(id,target_type,target_id,user_id,body,anon_no,created_at) VALUES ('c1','question','q','a','內容',1,1),('c2','question','q','b','內容',2,1)");
  env.sql.exec("INSERT INTO comment_votes(comment_id,user_id,created_at) VALUES ('c2','a',1),('c1','b',1)");
  env.sql.exec("INSERT INTO comment_flags(comment_id,user_id,reason,created_at) VALUES ('c2','a','other',1)");
  env.sql.exec("INSERT INTO ai_prefs VALUES ('a','fast',300,0), ('b','careful',100,0)");
  env.sql.exec("INSERT INTO ai_usage(user_id,month,updated_at) VALUES ('a','2026-11',0), ('a','2026-12',0), ('b','2026-12',0)");
  env.session.user = { id: "b" };
  await env.addHighlight(input, "b");
  env.session.dev = false;
  assert.equal((await env.deleteMyData("刪除", "a")).ok, false);
  assert.deepEqual(env.batches, []);
  env.session.user = { id: "a" };
  assert((await env.deleteMyData("刪除", "a")).ok);
  assert.deepEqual(env.batches, [10]);
  // 直接問資料庫有哪些表記了 user_id，新增資料表卻忘了加進刪除清單時會在這裡失敗。
  // comment_bans 刻意保留，避免被停權的帳號用刪除資料解除
  const owned = env.sql.prepare("SELECT m.name FROM sqlite_master m JOIN pragma_table_info(m.name) c WHERE m.type='table' AND c.name='user_id'")
    .all().map(row => row.name).filter(name => name !== "comment_bans");
  assert.equal(owned.length, 10);
  for (const table of owned)
    assert.equal(env.sql.prepare("SELECT count(*) n FROM " + table + " WHERE user_id='a'").get().n, 0, table);
  // 自己的留言刪除後，別人對它的讚也一併消失
  assert.equal(env.sql.prepare("SELECT count(*) n FROM comment_votes").get().n, 0);
  for (const table of ["highlights", "ai_usage", "ai_prefs", "comments"])
    assert.equal(env.sql.prepare("SELECT user_id FROM " + table).get().user_id, "b");
});

test("production 缺綁定或 context 異常不呼叫 RPC，第二階段失敗可重試", async t => {
  const previous = process.env.NODE_ENV;
  t.after(() => {
    if (previous === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previous;
  });
  process.env.NODE_ENV = "production";
  const env = setup();
  const binding = env.session.binding;
  let calls = 0;
  env.session.rpc = async () => {
    calls++;
    env.session.binding = () => undefined;
    return { data: "a", error: null };
  };
  for (const missing of [() => undefined, () => ({}), () => { throw Error(); }]) {
    env.session.binding = missing;
    const result = await env.deleteMyData("刪除", "a");
    assert.equal(result.ok, false);
    assert.match(result.reason, /尚未刪除/);
    assert.equal(calls, 0);
  }
  env.session.binding = binding;
  const partial = await env.deleteMyData("刪除", "a");
  assert.equal(partial.ok, false);
  assert.match(partial.reason, /目標已刪除.*再按一次/);
  assert.equal(calls, 1);
  assert.deepEqual(env.batches, []);
  env.session.binding = binding;
  env.session.rpc = async () => ({ data: "a", error: null });
  assert((await env.deleteMyData("刪除", "a")).ok);
  assert.deepEqual(env.batches, [10]);
  env.session.binding = () => ({ ...binding(), batch: async () => [{ success: true }] });
  assert.equal((await env.deleteMyData("刪除", "a")).ok, false);
  process.env.NODE_ENV = "development";
  env.session.binding = () => undefined;
  assert((await env.deleteMyData("刪除", "a")).ok);
});

test("缺少原帳號或跨帳號送出時，三種表單都在查表前拒絕", async () => {
  const env = setup();
  const report = { category: "site", message: "測試回報內容" };
  for (const expectedUserId of [undefined, " ", "b"]) {
    for (const action of [env.saveSchoolPlan, env.saveNationalPlan, env.submitReport]) {
      const result = await action({ ...report, expectedUserId });
      assert.equal(result.ok, false);
      assert.match(result.reason, /切回原帳號/);
    }
  }
  let owner;
  env.session.from = () => ({ insert: row => { owner = row.user_id; return { error: null }; } });
  assert((await env.submitReport({ ...report, expectedUserId: " a " })).ok);
  assert.equal(owner, "a");
});
