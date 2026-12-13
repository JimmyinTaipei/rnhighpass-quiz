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

test("搜尋失去命中不扣科目小計，保留同題另一則", () => {
  const query = { ...filter, text: "命中" };
  const hit = { ...notes[0], id: "second", body: "命中" };
  const page = withNoteTitles(notePage([...notes, hit], query), new Map());
  const next = updateNotePage(page, query, page.rows[0], [notes[0]]);
  assert.deepEqual([next.total, next.counts.s, next.rows.length], [0, 21, 0]);
});

test("編輯重排最新預覽、時間與 AI 標記，題數不變", () => {
  const page = withNoteTitles(notePage(notes.slice(0, 2), filter), new Map());
  const edited = { ...notes[0], ai_generated: 1 as const, body: "**重點**", updated_at: 10 };
  const next = updateNotePage(page, filter, page.rows[1], [edited]);
  const first = next.rows[0];
  assert.deepEqual([first.id, first.updated, first.preview, first.previewAI, next.total], ["q0", 10, "重點", true, 2]);
});
