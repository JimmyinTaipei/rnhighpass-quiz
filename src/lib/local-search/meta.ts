// 搜尋頁的科目、章節、梯次名稱(database/scripts/export_search_index.py 產生 src/data/search-meta.json)
import meta from "@/data/search-meta.json";

export interface SearchMeta {
  /** [科目 id, 名稱, 題目包檔名, 題數] */
  subjects: [string, string, string, number][];
  /** 章節 id → [科目 id, 章節編號, 標題] */
  chapters: Record<string, [string, string, string]>;
  /** 梯次鍵(舊到新)，題目包裡的梯次是這裡的序號 */
  sittings: string[];
}
export const searchMeta = meta as unknown as SearchMeta;
