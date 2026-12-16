import { PAGE_SIZE, type QuestionComment, type ReviewComment, type Status } from "./config";

export async function questionComments(db: D1Database, target: string, user: string | null) {
  // 公開回應只投影顯示欄位；自己的未公開留言在 SQL 內篩選。
  const { results } = await db.prepare(`
    SELECT id, body, status, created_at, reply_body, user_id IS ? AS mine
    FROM comments
    WHERE target_type = 'question' AND target_id = ?
      AND status IN ('approved','pending','rejected')
      AND (status = 'approved' OR user_id = ?)
    ORDER BY created_at DESC, id DESC`).bind(user, target, user).all<QuestionComment>();
  return results;
}

export async function submitComment(
  db: D1Database, target: string, user: string, email: string | undefined, body: string,
) {
  const now = Date.now();
  const day = 86_400_000;
  const offset = 8 * 3_600_000;
  const midnight = Math.floor((now + offset) / day) * day - offset;
  const mask = Array.from(email?.split("@")[0] ?? "").slice(0, 3).join("") + "***";
  // 限制與寫入不可拆成先查再寫。刪除、下架與退回仍計入，跨日也要滿一分鐘。
  const result = await db.prepare(`
    INSERT INTO comments (id, target_type, target_id, user_id, email_mask, body, created_at)
    SELECT ?, 'question', ?, ?, ?, ?, ?
    WHERE (SELECT COUNT(*) FROM comments WHERE user_id = ? AND created_at >= ?) < 20
      AND NOT EXISTS (SELECT 1 FROM comments WHERE user_id = ? AND created_at > ?
        AND target_type = 'question' AND target_id = ?) RETURNING id`)
    .bind(crypto.randomUUID(), target, user, mask, body, now, user, midnight, user, now - 60_000, target).all();
  return result.results.length === 1;
}

export async function deleteOwnComment(db: D1Database, user: string, id: string) {
  // 只保留限流所需的紀錄；刪除我的所有紀錄會連同這些列一起清掉。
  const result = await db.prepare(`
    UPDATE comments SET status = 'deleted', body = '', email_mask = '', reply_body = NULL, reply_at = NULL
    WHERE id = ? AND user_id = ? RETURNING id`).bind(id, user).all();
  return result.results.length === 1;
}

function pendingQuery(db: D1Database) {
  return db.prepare("SELECT COUNT(*) AS n FROM comments WHERE status = 'pending'");
}

export async function pendingCount(db: D1Database) {
  return (await pendingQuery(db).first<{ n: number }>())?.n ?? 0;
}

export async function reviewPage(db: D1Database, status: Status, search: string, page: number) {
  const where = "WHERE status = ?" + (search ? " AND instr(lower(target_id), lower(?)) > 0" : "");
  const args = search ? [status, search] : [status];
  const order = status === "pending" ? "ASC" : "DESC";
  const [pending, total, rows] = await db.batch<ReviewComment & { n: number }>([
    pendingQuery(db),
    db.prepare("SELECT COUNT(*) AS n FROM comments " + where).bind(...args),
    db.prepare(`SELECT id, target_id, body, status, created_at, email_mask, reply_body
      FROM comments ${where} ORDER BY created_at ${order}, id ${order} LIMIT ? OFFSET ?`)
      .bind(...args, PAGE_SIZE, page * PAGE_SIZE),
  ]);
  return {
    pending: Number(pending.results[0].n),
    total: Number(total.results[0].n),
    items: rows.results,
  };
}

export async function moderate(db: D1Database, action: "approved" | "rejected" | "deleted", ids: string[]) {
  const from = action === "deleted" ? "approved" : "pending";
  const result = await db.prepare(`
    UPDATE comments SET status = ?, reviewed_at = ?
    WHERE status = ? AND id IN (${ids.map(() => "?").join(",")}) RETURNING id`)
    .bind(action, Date.now(), from, ...ids).all();
  return result.results.length;
}

export async function reply(db: D1Database, id: string, body: string) {
  const result = await db.prepare(`
    UPDATE comments SET reply_body = ?, reply_at = ? WHERE id = ? AND status = 'approved' RETURNING id`)
    .bind(body, Date.now(), id).all();
  return result.results.length;
}
