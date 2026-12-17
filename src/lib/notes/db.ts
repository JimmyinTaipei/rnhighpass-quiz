import { getCloudflareContext } from "@opennextjs/cloudflare";

export function notesDb(): D1Database {
  return getCloudflareContext().env.NOTES_DB;
}

function deletionDb(getDb: () => D1Database | undefined) {
  try {
    const db = getDb();
    if (db) {
      if (typeof db.prepare === "function" && typeof db.batch === "function") return db;
      console.error("NOTES_DB 綁定無效");
      return undefined;
    }
  } catch {
    // 本機開發可在沒有 Cloudflare context 的情況下運作
  }
  if (process.env.NODE_ENV === "development") return null;
  console.error("NOTES_DB 未綁定或無法取得");
  return undefined;
}

export function canClearMyNotes() {
  return deletionDb(notesDb) !== undefined;
}

export async function clearMyNotes(userId: string, getDb: () => D1Database | undefined = notesDb) {
  const db = deletionDb(getDb);
  if (db === null) return { ok: true as const };
  if (!db) return { ok: false as const, reason: "無法取得筆記資料庫" };
  try {
    // 先移除用量，使逐列刪除時 trigger 不會反覆更新同一列
    // comments 的外鍵會清除別人的互動。保留 comment_bans 與不含帳號的每題最大代號。
    const tables = ["note_usage", "notes", "highlights", "note_quota_overrides", "ai_usage", "ai_prefs",
      "comment_votes", "comment_flags", "comment_flag_usage", "comments"];
    const results = await db.batch(tables.map(table =>
      db.prepare("DELETE FROM " + table + " WHERE user_id = ?").bind(userId)));
    if (results.length === tables.length && results.every(r => r.success)) return { ok: true as const };
  } catch {
    console.error("D1 筆記清除失敗");
  }
  return { ok: false as const, reason: "筆記沒有刪除成功，請再按一次" };
}
