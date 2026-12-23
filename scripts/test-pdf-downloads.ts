import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chapterPdfs } from "../src/lib/pdf-downloads";

const { chapters } = JSON.parse(readFileSync("public/content-data/meta.json", "utf8"));
const seen = new Set<string>();
for (const chapter of chapters) {
  const no = chapter.subject_id.slice(0, 2) + "_" + chapter.chapter_no;
  const [full, recent] = chapterPdfs(chapter.id);
  assert.match(full.label, /^\d{3}–\d{3} 年$/);
  assert.notEqual(full.label, recent.label);
  for (const [edition, suffix] of [[full, ""], [recent, "-5y"]] as const) {
    assert.match(edition.date, /^\d{4}-\d{2}-\d{2}$/);
    assert.deepEqual(edition.files.map((f) => f.type), ["題本", "詳解"]);
    edition.files.forEach((file, i) => {
      const folder = ["workbooks", "explanations"][i] + suffix;
      assert.match(file.href, new RegExp(`^https://rnhighpass\\.com/api/file/${folder}/${no}_[0-9a-f]{10}\\.pdf$`), chapter.full_title);
      assert.match(file.size, /^\d+\.\d MB$/);
      seen.add(file.href);
    });
  }
}
assert.equal(chapters.length, 162);
assert.equal(seen.size, 648);
assert.deepEqual(chapterPdfs(0), []);
console.log("162 章 × 4 份 PDF 連結都齊、沒有重複");
