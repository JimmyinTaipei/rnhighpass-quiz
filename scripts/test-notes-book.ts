import assert from "node:assert/strict";
import test from "node:test";
import { notePage, updateNotePage, withNoteTitles } from "../src/lib/notes/collection";

const filter = { text: "", subject: "", page: 1 };
const notes = Array.from({ length: 21 }, (_, index) => ({
  id: String(index),
  target_type: "question" as const,
  target_id: "q" + index,
  subject: "s",
  body: "筆記" + index,
  updated_at: index,
  created_at: index,
}));

test("刪掉最後一頁唯一一題後頁碼回到前頁，小計保留其他頁", () => {
  const page = withNoteTitles(notePage(notes, { ...filter, page: 2 }), new Map());
  const next = updateNotePage(page, filter, page.rows[0], []);
  assert.deepEqual([next.page, next.pages, next.total, next.counts.s], [1, 1, 20, 20]);
});

test("搜尋失去命中會同步扣科目小計，並排除本科條件計算其他科組數", () => {
  const query = { ...filter, text: "命中" };
  const hit = { ...notes[0], id: "second", body: "命中" };
  const otherSubj = { ...notes[1], id: "other", target_id: "q_other", subject: "t", body: "也命中" };
  const page = withNoteTitles(notePage([...notes, hit, otherSubj], { ...query, subject: "s" }), new Map());
  assert.deepEqual([page.total, page.counts.s, page.counts.t], [1, 1, 1]);
  const next = updateNotePage(page, { ...query, subject: "s" }, page.rows[0], [notes[0]]);
  assert.deepEqual([next.total, next.counts.s, next.counts.t, next.rows.length], [0, 0, 1, 0]);
});

test("編輯重排最新預覽、時間與 AI 標記，題數不變", () => {
  const page = withNoteTitles(notePage(notes.slice(0, 2), filter), new Map());
  const edited = { ...notes[0], ai_generated: 1 as const, body: "**重點**", updated_at: 10 };
  const next = updateNotePage(page, filter, page.rows[1], [edited]);
  const first = next.rows[0];
  assert.deepEqual([first.id, first.updated, first.preview, first.previewAI, next.total], ["q0", 10, "重點", true, 2]);
});

test("同 ID 不同來源分開，刪掉最後一則只影響該來源與科目", () => {
  const kb = { ...notes[0], id: "kb", target_type: "kb" as const };
  const table = { ...notes[0], id: "table", target_type: "table" as const };
  const page = withNoteTitles(notePage([kb, table, ...notes], filter), new Map());
  assert.equal(page.total, 23);
  const one = withNoteTitles(notePage([kb, table], filter), new Map());
  const next = updateNotePage(one, filter, one.rows.find(row => row.type === "kb")!, []);
  assert.deepEqual(next.sourceCounts, { kb: 0, table: 1, question: 0, free: 0 });
  assert.equal(next.rows[0].type, "table");
  assert.equal(next.counts.s, 1);
  assert.equal(notePage([kb, table, ...notes], { ...filter, source: "table" }).total, 1);
});
