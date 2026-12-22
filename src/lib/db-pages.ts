/** Supabase 單次查詢最多回 1,000 列（專案的 Max rows），.limit(5000) 不會變多，也不會報錯 */
export const DB_PAGE_ROWS = 1000;

/**
 * 分頁讀完整份清單。不滿一頁就停，所以 1,000 列以內仍是一次查詢。
 * 查詢要有固定排序（最後一欄用主鍵），換頁才不會漏列；讀取途中有新增時同一列可能出現兩次，用 keyOf 去除。
 * 任何一頁失敗就整份算失敗，不回傳不完整的清單。
 */
export async function readAllRows<T>(
  readPage: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
  keyOf: (row: T) => string,
  maxRows = 5000,
): Promise<{ ok: boolean; items: T[] }> {
  const rows = new Map<string, T>();
  for (let from = 0; from < maxRows; from += DB_PAGE_ROWS) {
    const { data, error } = await readPage(from, from + DB_PAGE_ROWS - 1);
    if (error || !data) return { ok: false, items: [] };
    for (const row of data) if (!rows.has(keyOf(row))) rows.set(keyOf(row), row);
    if (data.length < DB_PAGE_ROWS) break;
  }
  return { ok: true, items: [...rows.values()] };
}
