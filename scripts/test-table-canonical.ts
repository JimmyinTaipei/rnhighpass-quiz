/**
 * B-4 比較表正式頁與收藏對照單元測試。
 * 執行：node --experimental-strip-types scripts/test-table-canonical.ts
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import type * as TablePairsMod from "../src/lib/table-pairs";

const ROOT = path.resolve(import.meta.dirname, "..");
const {
  canonicalTableHref,
  favoriteTableIdForPdf,
  mergedKnowledgeTableRedirect,
  pairForKb,
  pairForPdf,
  resolveTableFavorite,
} = (await import(pathToFileURL(path.join(ROOT, "src/lib/table-pairs.ts")).href)) as typeof TablePairsMod;
const pairsRaw = JSON.parse(fs.readFileSync(path.join(ROOT, "src/data/table-pairs.json"), "utf8")) as Record<
  string,
  { kb: string; primary: "kb" | "pdf"; questions: number }
>;
const tablesRaw = JSON.parse(fs.readFileSync(path.join(ROOT, "public/content-data/tables.json"), "utf8")) as {
  tables?: Array<{ id: string; title: string }>;
} | Array<{ id: string; title: string }>;
const allPdfTables = Array.isArray(tablesRaw) ? tablesRaw : (tablesRaw.tables ?? []);
const kbIndex = JSON.parse(
  fs.readFileSync(path.join(ROOT, "public/knowledge-data/table-index.json"), "utf8"),
) as Record<
  string,
  { id: string; title: string; articleSlug: string; articleTitle: string; sectionId: string | null }
>;

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`✓ ${name}`);
}

test("已合併對照表筆數完整且雙向一致（338 對）", () => {
  const entries = Object.entries(pairsRaw);
  assert.equal(entries.length, 338);
  for (const [pdfId, v] of entries) {
    assert.equal(pairForPdf(pdfId)?.kb, v.kb);
    assert.equal(pairForKb(v.kb)?.pdf, pdfId);
    assert.ok(kbIndex[v.kb], `知識頁表格索引缺少 ${v.kb}`);
  }
});

test("canonicalTableHref：已合併 kb 與 pdf 皆指向 /tables/<tbl_…>，僅知識頁維持 /tables/knowledge/<kb-…>", () => {
  const mergedPdf = "tbl_acid_base_disorders";
  const mergedKb = "kb-abg-interpretation-777c1d75";
  assert.equal(canonicalTableHref(mergedPdf), `/tables/${mergedPdf}`);
  assert.equal(canonicalTableHref(mergedKb), `/tables/${mergedPdf}`);

  const kbOnlyId = Object.keys(kbIndex).find((id) => !pairForKb(id));
  assert.ok(kbOnlyId, "應有僅知識頁的表格");
  assert.equal(canonicalTableHref(kbOnlyId), `/tables/knowledge/${encodeURIComponent(kbOnlyId)}`);

  const pdfOnly = allPdfTables.find((t) => !pairForPdf(t.id));
  assert.ok(pdfOnly, "應有僅 PDF 的比較表");
  assert.equal(canonicalTableHref(pdfOnly.id), `/tables/${encodeURIComponent(pdfOnly.id)}`);
});

test("favoriteTableIdForPdf：已合併 338 張回傳對應 kb-…，僅 PDF 57 張回傳 null（共 395 張）", () => {
  let mergedCount = 0;
  let pdfOnlyCount = 0;
  for (const t of allPdfTables) {
    const favId = favoriteTableIdForPdf(t.id);
    if (pairForPdf(t.id)) {
      mergedCount++;
      assert.ok(favId && favId.startsWith("kb-"), `${t.id} 應回傳 kb-… 收藏 ID`);
    } else {
      pdfOnlyCount++;
      assert.equal(favId, null, `僅 PDF 表 ${t.id} 不應有收藏 ID`);
    }
  }
  assert.equal(mergedCount, 338);
  assert.equal(pdfOnlyCount, 57);
  assert.equal(allPdfTables.length, 395);
});

test("mergedKnowledgeTableRedirect：已合併 kb 轉址並保留 query，未合併與非此路徑回傳 null", () => {
  assert.equal(
    mergedKnowledgeTableRedirect("/tables/knowledge/kb-abg-interpretation-777c1d75"),
    "/tables/tbl_acid_base_disorders",
  );
  assert.equal(
    mergedKnowledgeTableRedirect("/tables/knowledge/kb-abg-interpretation-777c1d75", "?returnTo=%2Fsearch%3Fq%3DABG"),
    "/tables/tbl_acid_base_disorders?returnTo=%2Fsearch%3Fq%3DABG",
  );
  const kbOnlyId = Object.keys(kbIndex).find((id) => !pairForKb(id))!;
  assert.equal(mergedKnowledgeTableRedirect(`/tables/knowledge/${kbOnlyId}`), null);
  assert.equal(mergedKnowledgeTableRedirect("/tables/tbl_acid_base_disorders"), null);
  assert.equal(mergedKnowledgeTableRedirect("/tables/knowledge/kb-abg-interpretation-777c1d75/extra"), null);
});

test("resolveTableFavorite：收藏本已合併表顯示比較表標題與正式頁連結，僅知識頁顯示原頁連結", () => {
  const pdfTitleById = new Map(allPdfTables.map((t) => [t.id, t.title]));
  const mergedKb = "kb-abg-interpretation-777c1d75";
  const mergedResolved = resolveTableFavorite(mergedKb, kbIndex[mergedKb], pdfTitleById);
  assert.ok(mergedResolved);
  assert.equal(mergedResolved.id, mergedKb);
  assert.equal(mergedResolved.kind, "comparison");
  assert.equal(mergedResolved.href, "/tables/tbl_acid_base_disorders");
  assert.equal(mergedResolved.title, pdfTitleById.get("tbl_acid_base_disorders"));
  assert.equal(mergedResolved.sourceTitle, kbIndex[mergedKb].articleTitle);

  const kbOnlyId = Object.keys(kbIndex).find((id) => !pairForKb(id))!;
  const kbOnlyResolved = resolveTableFavorite(kbOnlyId, kbIndex[kbOnlyId], pdfTitleById);
  assert.ok(kbOnlyResolved);
  assert.equal(kbOnlyResolved.id, kbOnlyId);
  assert.equal(kbOnlyResolved.kind, "knowledge");
  assert.equal(kbOnlyResolved.href, `/tables/knowledge/${encodeURIComponent(kbOnlyId)}`);
  assert.equal(kbOnlyResolved.title, kbIndex[kbOnlyId].title);

  assert.equal(resolveTableFavorite("kb-nonexistent-00000000", null, pdfTitleById), null);
});

console.log(`\n全部 ${passed} 項測試通過`);
