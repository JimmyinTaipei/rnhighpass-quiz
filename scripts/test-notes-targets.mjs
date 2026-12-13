// node scripts/test-notes-targets.mjs （Node 22）。只使用記憶體 SQLite 與現有 0001。
import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";

const require = createRequire(import.meta.url);
const { build } = require("../" + globSync("node_modules/.pnpm/esbuild@*/node_modules/esbuild")[0]);
const sql = new DatabaseSync(":memory:");
sql.exec(readFileSync("database/d1-notes/migrations/0001_init.sql", "utf8"));
let queries = [];
const db = {
  prepare(text) {
    return {
      bind(...values) {
        const run = () => {
          queries.push(text);
          return sql.prepare(text).all(...values.map(v => v instanceof ArrayBuffer ? new Uint8Array(v) : v));
        };
        return { first: async () => run()[0], all: async () => ({ results: run() }) };
      },
    };
  },
  batch: async statements => Promise.all(statements.map(statement => statement.all())),
};

// 替換外部身分與 binding，實際執行 access、action、靜態索引、SQL 及 gzip。
const session = { user: { id: "a" }, dev: true, db };
const { outputFiles } = await build({
  entryPoints: ["src/lib/notes/actions.ts"], bundle: true, write: false, platform: "node", packages: "external",
  plugins: [{ name: "local-session", setup(builder) {
    builder.onLoad({ filter: /src\/lib\/(dev-mode|data|notes\/db)\.ts$/ }, () => ({
      contents: "export const getDevMode=async()=>session.dev, getCurrentUser=async()=>session.user, notesDb=()=>session.db;",
    }));
  } }],
});
const mod = { exports: {} };
new Function("require", "session", "module", outputFiles[0].text)(require, session, mod);
const { saveNote, getTargetNotes, getPageNoteTargets, deleteNote } = mod.exports;
const slug = "obstetric-nursing-foundations";
const pdf = "tbl_obs_ch01_care_models";
const pair = "kb-obstetric-nursing-foundations-care-models-comparison";
const pure = "kb-obstetric-nursing-foundations-family-centered-0f16cac1";
const denied = { ok: false, reason: "not_allowed" };

test("整篇、段落、合併考點、配對表及兩種單邊表", async () => {
  for (const [type, id, canonical] of [
    ["kb", slug, slug], ["kb", slug+"#history", slug+"#history"],
    ["kb", slug+"#exam-points", slug+"#summary"], ["table", pdf, pair],
    ["table", pure, pure], ["table", "tbl_生解Ch05_motor_neuron_and_posture", "tbl_生解Ch05_motor_neuron_and_posture"],
  ]) {
    const saved = await saveNote(type, id, "複習" + id);
    assert.equal(saved.ok, true, id);
    assert.equal(saved.note.target_id, canonical);
    if (type === "kb" || id === pure) assert.equal(saved.note.subject, "08_產科");
    assert.deepEqual((await getTargetNotes(type, canonical)).notes, [saved.note]);
  }
  queries = [];
  const summary = await getPageNoteTargets("kb", slug);
  assert.equal(queries.length, 1);
  assert.doesNotMatch(queries[0], /body_gz/);
  assert.equal(summary.usage.count, 6);
  assert.equal(summary.targets.length, 5);
  assert.equal((await getPageNoteTargets("table", pdf)).targets[0].target_id, pair);
});

test("拒絕非法目標、自由筆記及尚未開放的來源 AI", async () => {
  for (const [type, id] of [["kb","toString"],["kb","__proto__"],["kb",slug+"#"],["kb",slug+"#xx"],
    ["kb",slug+"#history#"],["table","tbl_unknown"],["table","kb-unknown"],["table",slug],["kb",null]]) {
    assert.equal((await saveNote(type,id,"x")).reason, "bad_target");
    assert.equal((await getTargetNotes(type,id)).reason, "bad_target");
  }
  assert.deepEqual(await saveNote("free", "", "x"), denied);
  assert.deepEqual(await saveNote("kb", slug, "x", undefined, true), denied);
});

test("跨帳號與跨目標隔離，關閉後禁止讀寫內容頁，保留本人刪除權", async () => {
  const { note } = await saveNote("table", pdf, "私人");
  assert.equal((await saveNote("table", pure, "x", note.id)).reason, "missing");
  assert.deepEqual(await deleteNote("kb", note.id), denied);
  session.user = { id: "b" };
  assert.deepEqual((await getTargetNotes("table", pdf)).notes, []);
  assert.deepEqual((await getPageNoteTargets("kb", slug)).targets, []);
  assert.equal((await saveNote("table", pdf, "x", note.id)).reason, "missing");
  assert.deepEqual(await deleteNote("table", note.id), denied);
  session.user = { id: "a" };
  session.dev = false;
  queries = [];
  for (const [type,id] of [["kb",slug],["table",pdf]]) {
    assert.deepEqual(await saveNote(type,id,"x"), denied);
    assert.deepEqual(await getTargetNotes(type,id), denied);
    assert.deepEqual(await getPageNoteTargets(type,id), denied);
  }
  assert.equal(queries.length, 0);
  assert.equal((await deleteNote("table", note.id)).ok, true);
  session.dev = true;
});
