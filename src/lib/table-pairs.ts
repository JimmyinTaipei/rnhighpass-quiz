// 已合併的表格對(C2，docs/archive/specs-2026-12/table-merge.md 3.4；B-4 正式頁收斂)。
// 來源：分章專案 tables/merge-ledger.json（status="merged"，294 對），
// 由 `node scripts/table-merge.mjs pairs` 於建置前輸出成 src/data/table-pairs.json（執行時不讀題庫 repo）。
// 一對已合併表格共用唯一正式頁 `/tables/<tbl_…>`，收藏 ID 共用對應的 `kb-…`。

import pairsJson from "../data/table-pairs.json" with { type: "json" };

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

/**
 * 任一表格 ID（`tbl_…` 或 `kb-…`）的正式頁面網址：
 * - 已合併的 294 對：一律連比較表頁 `/tables/<tbl_…>`
 * - 只有知識頁有的表（未合併 `kb-…`）：維持 `/tables/knowledge/<kb-…>`
 * - 只有 PDF 有的表（未合併 `tbl_…`）：`/tables/<tbl_…>`
 */
export function canonicalTableHref(id: string): string {
  const pair = byKb.get(id);
  if (pair) return `/tables/${encodeURIComponent(pair.pdf)}`;
  if (id.startsWith("kb-")) return `/tables/knowledge/${encodeURIComponent(id)}`;
  return `/tables/${encodeURIComponent(id)}`;
}

/**
 * 比較表頁（`/tables/<tbl_…>`）收藏按鈕要寫入 `user_table_favorites` 的 ID：
 * - 已合併的 294 張：回傳對應 `kb-…`（與知識頁星號同步、不重複）
 * - 只有 PDF 有的 90 張：回傳 `null`（不放收藏星號）
 */
export function favoriteTableIdForPdf(pdfId: string): string | null {
  return byPdf.get(pdfId)?.kb ?? null;
}

/**
 * 已合併知識頁表格的舊網址 `/tables/knowledge/<kb-…>` → 轉址到正式頁 `/tables/<tbl_…>`。
 * 保留 query string（例如 `?returnTo=...`）；未合併或非此路徑回傳 null。
 */
export function mergedKnowledgeTableRedirect(pathname: string, search = ""): string | null {
  if (!pathname.startsWith("/tables/knowledge/")) return null;
  const rawSegment = pathname.slice("/tables/knowledge/".length);
  if (!rawSegment || rawSegment.includes("/")) return null;
  let tableId: string;
  try {
    tableId = decodeURIComponent(rawSegment);
  } catch {
    return null;
  }
  const pair = byKb.get(tableId);
  if (!pair) return null;
  return `/tables/${encodeURIComponent(pair.pdf)}${search}`;
}

export interface ResolvedTableFavorite {
  /** `user_table_favorites.table_id`（`kb-…`，供 FavoriteButton 與去重用） */
  id: string;
  /** 正式頁網址（已合併 → `/tables/<tbl_…>`；僅知識頁 → `/tables/knowledge/<kb-…>`） */
  href: string;
  /** 正式頁標題（已合併用比較表標題；僅知識頁用知識頁表格標題） */
  title: string;
  /** 來源知識頁連結（找不到對應知識頁時為 null） */
  sourceHref: string | null;
  /** 來源知識頁名稱 */
  sourceTitle: string | null;
  /** 是否為已合併的比較表 */
  kind: "comparison" | "knowledge";
}

/**
 * 將收藏本的 `kb-…` 表格 ID 解析成正式頁標題、網址與來源知識頁。
 * 找不到任何對應表格時回傳 `null`（UI 顯示「此表格已移除，可取消收藏」）。
 */
export function resolveTableFavorite(
  kbId: string,
  kbTable: { title: string; articleSlug: string; articleTitle: string; sectionId: string | null } | null,
  pdfTitleById: ReadonlyMap<string, string>,
): ResolvedTableFavorite | null {
  const pair = byKb.get(kbId);
  const sourceHref = kbTable
    ? `/learn/${kbTable.articleSlug}${kbTable.sectionId ? `#${kbTable.sectionId}` : ""}`
    : null;
  const sourceTitle = kbTable?.articleTitle ?? null;

  if (pair) {
    const pdfTitle = pdfTitleById.get(pair.pdf);
    const title = pdfTitle ?? kbTable?.title;
    if (!title) return null;
    return {
      id: kbId,
      href: `/tables/${encodeURIComponent(pair.pdf)}`,
      title,
      sourceHref,
      sourceTitle,
      kind: "comparison",
    };
  }

  if (!kbTable) return null;
  return {
    id: kbId,
    href: `/tables/knowledge/${encodeURIComponent(kbId)}`,
    title: kbTable.title,
    sourceHref,
    sourceTitle,
    kind: "knowledge",
  };
}
