import assert from "node:assert/strict";
import test from "node:test";
import { createAnchor, locateAnchor, sectionText } from "../src/lib/notes/highlights-anchor";

const s = (text: string, id = "summary") => sectionText(id, text);
const prefix = "開始前先核對流程與姓名，確認完畢之後，";
const quote = "再次確認（重點）";
const suffix = "，並且記錄過程和日期與後續變化";
const body = prefix + quote + suffix;
function mark(text = body, q = quote) {
  const part = s(text);
  const at = part.text.indexOf(q);
  const anchor = createAnchor("abg", part, at, at + q.length, part.id);
  assert(anchor);
  return anchor;
}
const a = mark();
function hit(raw: string, offset: number, id = "summary", anchor = a) {
  assert.deepEqual(locateAnchor(anchor, "abg", [s(raw, id)]),
    { kind: "located", section_id: id, start_offset: offset, end_offset: offset + anchor.quote.length });
}
test("未改，版本相同仍核對位移", () => {
  hit(body, prefix.length);
  assert.equal(locateAnchor({...a, start_offset: 0}, "abg", [s(body)]).kind, "orphan");
});
test("前段增刪字，2000 次位移", () => {
  for (let i = 0; i < 1000; i++) {
    const before = "前".repeat(i);
    hit(before + body, i + prefix.length);
    const tail = "完整上下文".repeat(8) + body;
    hit(tail, tail.indexOf(quote), "summary", mark(before + tail));
  }
});
test("全半形標點，不摺疊數字", () => {
  hit(body.normalize("NFKC"), prefix.length);
  assert.equal(locateAnchor(mark(prefix+"１"+suffix,"１"), "abg", [s(prefix+"1"+suffix)]).kind, "orphan");
});
test("重複句消歧，平手與近分保留", () => {
  hit(quote + body, quote.length + prefix.length);
  for (const t of [body + body, body + body.slice(1)])
    assert.equal(locateAnchor(a, "abg", [s(t)]).kind, "orphan");
});
test("段落改名或合併僅允許同篇完整唯一上下文", () => {
  hit("合併"+body, 2+prefix.length, "new");
  assert.equal(locateAnchor(a, "other", [s(body)]).kind, "orphan");
  assert.equal(locateAnchor(a, "abg", [s(body,"a"),s(body,"b")]).kind, "orphan");
  assert.equal(locateAnchor(a, "abg", [s(quote,"b")]).kind, "orphan");
});
test("原文大改，不誤標別處殘留的相同字句", () => {
  for (const t of ["", prefix+"改寫"+suffix, "別的句子"+quote+"另一段", "甲".repeat(100)+quote])
    assert.equal(locateAnchor(a, "abg", [s(t),s(body,"a")]).kind, "orphan");
});
test("跨段拒絕，400 字上限與代理對", () => {
  const part = s("🩺".repeat(401));
  assert.equal(createAnchor("abg", part, 0, 4, "other"), null);
  assert.equal(createAnchor("abg", part, 1, 4, part.id), null);
  assert.equal(createAnchor("abg", part, 0, 802, part.id), null);
  assert(createAnchor("abg", part, 0, 800, part.id));
  const x = mark("🩺".repeat(40)+quote+"🩺".repeat(40));
  assert.equal(x.prefix, "🩺".repeat(32));
  assert.equal(x.suffix, x.prefix);
});
test("空白與換行正規化", () => {
  const x = mark(" 前文 \t原文\n\n摘要 後文 ", "原文 摘要");
  hit("前文\n原文    摘要\t後文", 3, "summary", x);
});
