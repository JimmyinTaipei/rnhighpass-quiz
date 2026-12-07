import type { NextRequest } from "next/server";
import { staticSource } from "@/lib/content/static-source";
import { safeDecodeURIComponent } from "@/lib/routes";
import { favoriteTableIdForPdf } from "@/lib/table-pairs";

const TABLE_CACHE_CONTROL = "public, max-age=3600, s-maxage=86400";
const NOT_FOUND_CACHE_CONTROL = "public, max-age=60";

/**
 * 比較表內容的按需載入端點，給 TableModalLink 在使用者「點開」時才抓。
 *
 * 為什麼不直接把表格內容當 props 傳給 client component：一個章節可能引用十幾張表，
 * 每張又有 5~6 欄 × 數列的中文，全部塞進 RSC payload 會讓章節頁明顯變重，
 * 而使用者多半只會點開其中一兩張。
 *
 * 內容完全來自公開靜態檔（tables.json 與 table-pairs.json），不含任何使用者個人資料，
 * 也不讀取 cookie，可直接交由 CDN 快取；`favoriteId` 僅為該表格固定的對應鍵（kb-… 或 null）。
 */
export async function GET(
  _req: NextRequest,
  ctx: RouteContext<"/api/tables/[tableId]">,
) {
  const { tableId } = await ctx.params;
  const decodedId = safeDecodeURIComponent(tableId);
  if (decodedId === null) {
    return Response.json(
      { error: "not_found" },
      { status: 404, headers: { "Cache-Control": NOT_FOUND_CACHE_CONTROL } },
    );
  }
  const table = await staticSource.getTable(decodedId);
  if (!table) {
    return Response.json(
      { error: "not_found" },
      { status: 404, headers: { "Cache-Control": NOT_FOUND_CACHE_CONTROL } },
    );
  }
  return Response.json(
    {
      ...table,
      favoriteId: favoriteTableIdForPdf(table.id),
    },
    {
      headers: { "Cache-Control": TABLE_CACHE_CONTROL },
    },
  );
}
