import { PAGE_SIZE, type Kind, type QuestionComment, type Reason, type ReplyNotice, type ReviewComment, type Status } from "./config";

const taipeiDay = (now: number) => Math.floor((now + 28_800_000) / 86_400_000);

export async function questionComments(db: D1Database, target: string, user: string | null) {
  // 只投影顯示欄位；用同一個查詢取得總數、本人狀態及此次實際讀到的未讀版本。
  const { results } = await db.prepare(`
    SELECT id, body, status, kind, pinned, created_at, reply_body, user_id IS ? AS mine,
      (SELECT COUNT(*) FROM comment_votes WHERE comment_id = c.id) AS votes,
      EXISTS (SELECT 1 FROM comment_votes WHERE comment_id = c.id AND user_id = ?) AS voted,
      EXISTS (SELECT 1 FROM comment_flags WHERE comment_id = c.id AND user_id = ?) AS flagged,
      CASE WHEN user_id = ? AND reply_at > COALESCE(reply_seen_at, 0) THEN reply_at END AS unread
    FROM comments c
    WHERE target_type = 'question' AND target_id = ?
      AND status IN ('approved','pending','rejected')
      AND (status = 'approved' OR user_id = ?)
    ORDER BY pinned DESC, votes DESC, created_at DESC, id DESC`).bind(user, user, user, user, target, user)
    .all<QuestionComment & { unread: number | null }>();
  const seen: D1PreparedStatement[] = [];
  const items = results.map(({ unread, mine, voted, flagged, ...item }) => {
    if (user && unread) seen.push(seenQuery(db, user, item.id, unread));
    return { ...item, mine: !!mine, voted: !!voted, flagged: !!flagged };
  });
  if (seen.length) await db.batch(seen);
  return items;
}

export async function submitComment(
  db: D1Database, target: string, user: string, email: string | undefined, body: string, kind: Kind,
) {
  const now = Date.now();
  const midnight = taipeiDay(now) * 86_400_000 - 28_800_000;
  const mask = Array.from(email?.split("@")[0] ?? "").slice(0, 3).join("") + "***";
  // 限制與寫入不可拆成先查再寫。刪除、下架與退回仍計入，跨日也要滿一分鐘。
  const result = await db.prepare(`
    INSERT INTO comments (id, target_type, target_id, user_id, email_mask, body, kind, created_at)
    SELECT ?, 'question', ?, ?, ?, ?, ?, ?
    WHERE (SELECT COUNT(*) FROM comments WHERE user_id = ? AND created_at >= ?) < 20
      AND NOT EXISTS (SELECT 1 FROM comments WHERE user_id = ? AND created_at > ?
        AND target_type = 'question' AND target_id = ?) RETURNING id`)
    .bind(crypto.randomUUID(), target, user, mask, body, kind, now, user, midnight, user, now - 60_000, target).all();
  return result.results.length === 1;
}

export async function deleteOwnComment(db: D1Database, user: string, id: string) {
  const result = await db.prepare(`
    UPDATE comments SET status = 'deleted', body = '', email_mask = '', reply_body = NULL,
      reply_at = NULL, reply_seen_at = NULL, pinned = 0
    WHERE id = ? AND user_id = ? RETURNING id`).bind(id, user).all();
  return result.results.length === 1;
}

export async function setVote(db: D1Database, user: string, id: string, on: boolean) {
  if (!on) {
    await db.prepare("DELETE FROM comment_votes WHERE comment_id = ? AND user_id = ?").bind(id, user).all();
    return true;
  }
  const result = await db.prepare(`
    INSERT INTO comment_votes (comment_id, user_id, created_at)
    SELECT id, ?, ? FROM comments WHERE id = ? AND status = 'approved' AND user_id <> ?
    ON CONFLICT DO NOTHING RETURNING comment_id`).bind(user, Date.now(), id, user).all();
  return result.results.length === 1;
}

export async function flag(db: D1Database, user: string, id: string, reason: Reason) {
  const now = Date.now();
  const result = await db.prepare(`
    INSERT INTO comment_flags (comment_id, user_id, reason, created_at)
    SELECT id, ?, ?, ? FROM comments WHERE id = ? AND status = 'approved' AND user_id <> ?
      AND NOT EXISTS (SELECT 1 FROM comment_flag_usage WHERE user_id = ? AND day = ? AND used >= 20)
    ON CONFLICT DO NOTHING RETURNING comment_id`).bind(user, reason, now, id, user, user, taipeiDay(now)).all();
  return result.results.length === 1;
}

export async function unreadReplies(db: D1Database, user: string) {
  return (await db.prepare(`
    SELECT id, target_id, reply_at, substr(reply_body, 1, 80) AS summary FROM comments
    WHERE user_id = ? AND reply_at IS NOT NULL AND reply_at > COALESCE(reply_seen_at, 0)
      AND status = 'approved' AND target_type = 'question'
    ORDER BY reply_at DESC`).bind(user).all<ReplyNotice>()).results;
}

// 僅標記讀到的那一版，舊通知不會誤清剛改過的回覆。
export function seenQuery(db: D1Database, user: string, id: string, version: number) {
  return db.prepare(`
    UPDATE comments SET reply_seen_at = MAX(?, reply_at)
    WHERE id = ? AND user_id = ? AND status = 'approved' AND reply_at = ?
      AND reply_at > COALESCE(reply_seen_at, 0)`).bind(Date.now(), id, user, version);
}

function pendingQuery(db: D1Database) {
  return db.prepare("SELECT COUNT(*) AS n FROM comments WHERE status = 'pending'");
}

export async function reviewCount(db: D1Database) {
  const row = await db.prepare(`
    SELECT (SELECT COUNT(*) FROM comments WHERE status = 'pending') +
      (SELECT COUNT(DISTINCT comment_id) FROM comment_flags WHERE reason IS NOT NULL) AS n`).first<{ n: number }>();
  return row?.n ?? 0;
}

export async function reviewPage(db: D1Database, status: Status, search: string, page: number, kind: string, unanswered: boolean) {
  const flagged = status === "flagged";
  let where = "WHERE status = ?";
  const args: string[] = [flagged ? "approved" : status];
  if (flagged) where += " AND id IN (SELECT comment_id FROM comment_flags WHERE reason IS NOT NULL)";
  if (search) { where += " AND instr(lower(target_id), lower(?)) > 0"; args.push(search); }
  if (kind) { where += " AND kind = ?"; args.push(kind); }
  if (status === "approved" && unanswered) where += " AND reply_body IS NULL";
  const flags = flagged ? `, (SELECT json_group_object(reason, n) FROM (
    SELECT reason, COUNT(*) AS n FROM comment_flags WHERE comment_id = c.id AND reason IS NOT NULL
    GROUP BY reason)) AS counts` : "";
  const order = status === "pending" ? "ASC" : "DESC";
  const [pending, total, rows] = await db.batch<ReviewComment & { n: number; counts?: string }>([
    pendingQuery(db),
    db.prepare("SELECT COUNT(*) AS n FROM comments " + where).bind(...args),
    db.prepare(`SELECT id, target_id, body, kind, pinned, status, created_at, email_mask, reply_body ${flags}
      FROM comments c ${where} ORDER BY created_at ${order}, id ${order} LIMIT ? OFFSET ?`)
      .bind(...args, PAGE_SIZE, page * PAGE_SIZE),
  ]);
  return {
    pending: Number(pending.results[0].n),
    total: Number(total.results[0].n),
    items: rows.results.map(({ counts, ...item }) => counts ? { ...item, flags: JSON.parse(counts) } : item),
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

export async function managePublished(db: D1Database, action: "keep" | "pin" | "unpin", id: string) {
  const query = action === "keep"
    ? db.prepare("UPDATE comment_flags SET reason = NULL WHERE comment_id = ? AND reason IS NOT NULL RETURNING comment_id").bind(id)
    : db.prepare("UPDATE comments SET pinned = ? WHERE id = ? AND status = 'approved' RETURNING id").bind(action === "pin" ? 1 : 0, id);
  return (await query.all()).results.length ? 1 : 0;
}

export async function reply(db: D1Database, id: string, body: string) {
  const result = await db.prepare(`
    UPDATE comments SET reply_body = ?, reply_at = MAX(?, COALESCE(reply_at, 0) + 1), reply_seen_at = NULL
    WHERE id = ? AND status = 'approved' RETURNING id`)
    .bind(body, Date.now(), id).all();
  return result.results.length;
}
