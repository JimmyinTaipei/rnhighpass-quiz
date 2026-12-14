import { getCloudflareContext } from "@opennextjs/cloudflare";

export function notesDb(): D1Database {
  return getCloudflareContext().env.NOTES_DB;
}

export async function clearMyNotes(userId: string, getDb = notesDb) {
  let db;
  try {
    db = getDb();
  } catch (error) {
    if (process.env.NODE_ENV === "production") {
      console.error("NOTES_DB context unavailable", error);
      return { ok: false as const, reason: "筆記沒有刪除成功，請再按一次" };
    }
  }
  if (!db) {
    console.warn("NOTES_DB 未綁定，略過筆記清除");
    return { ok: true as const };
  }
  try {
    // 先移除用量，使逐列刪除時 trigger 不會反覆更新同一列
    const results = await db.batch(["note_usage", "notes", "highlights", "note_quota_overrides"].map(table =>
      db.prepare("DELETE FROM " + table + " WHERE user_id = ?").bind(userId)));
    if (results.every(r => r.success)) return { ok: true as const };
  } catch {
    console.error("D1 筆記清除失敗");
  }
  return { ok: false as const, reason: "筆記沒有刪除成功，請再按一次" };
}
