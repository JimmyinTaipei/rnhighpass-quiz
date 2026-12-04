// 已合併的表格對(C2，docs/specs/table-merge.md 3.4)。
// 來源：分章專案 tables/merge-ledger.json，由 `node scripts/table-merge.mjs pairs` 輸出成 src/data/table-pairs.json。
// 一對表格內容相同、各自保留 ID 與網址；這裡只負責「互相找到對方」與去重。

import pairsJson from "../data/table-pairs.json";

export interface TablePair {
  /** PDF 比較表 ID(tbl_…) */
  pdf: string;
  /** 知識庫表格 ID(kb-…) */
  kb: string;
  /** 主檔在哪一邊：kb＝內容在知識頁維護；pdf＝內容在 PDF 比較表維護 */
  primary: "kb" | "pdf";
  /** PDF 比較表引用的題數 */
  questions: number;
}

const raw = pairsJson as Record<string, { kb: string; primary: "kb" | "pdf"; questions: number }>;
const byPdf = new Map<string, TablePair>();
const byKb = new Map<string, TablePair>();
for (const [pdf, v] of Object.entries(raw)) {
  const pair = { pdf, ...v };
  byPdf.set(pdf, pair);
  byKb.set(v.kb, pair);
}

export function pairForPdf(id: string): TablePair | undefined {
  return byPdf.get(id);
}

export function pairForKb(id: string): TablePair | undefined {
  return byKb.get(id);
}

/** 收藏、搜尋去重用：一對表格的共同鍵(用知識庫表格 ID) */
export function tablePairKey(id: string): string {
  return byPdf.get(id)?.kb ?? id;
}
