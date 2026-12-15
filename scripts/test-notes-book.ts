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

test("自由筆記依 ID 分開，標題與科目異動後同步命中及排序", () => {
  const a = { ...notes[0], target_type: "free" as const, target_id: "", title: "關鍵字", pinned: 1 as const };
  const b = { ...a, id: "b", pinned: 0 as const, updated_at: 100 };
  const query = { ...filter, text: "關鍵" };
  const page = withNoteTitles(notePage([a, b], query), new Map());
  assert.equal(page.rows[0].items[0].id, a.id);
  const next = updateNotePage(page, query, page.rows[0], [{ ...a, title: "關鍵新標題", subject: null }]);
  assert.deepEqual([next.rows[0].title, next.counts.s, next.counts.none], ["關鍵新標題", 1, 1]);
  const lost = updateNotePage(next, query, next.rows[0], [{ ...a, title: "改名", subject: null }]);
  assert.deepEqual([lost.total, lost.counts.none, lost.sourceCounts.free], [1, 0, 2]);
});

test("從第二頁移到第一頁的置頂筆記可定位，預覽去除格式並保留負號", () => {
  const changed = [...notes];
  changed[0] = { ...notes[0], updated_at: 42, body: "# **重點**\n---\n- -1\n| 甲 | 乙 |\n| --- | --- |\n| **A** | *B* |" };
  const page = notePage(changed, { ...filter, page: 2 }, "0");
  assert.equal(page.locatedPage, 1);
  assert.equal(notePage(changed, filter).rows[0].preview, "重點\n-1\n甲 乙\nA B");
});
