import { PAGE_SIZE, type Ban, type Kind, type Subkind, type QuestionComment, type Reason, type ReplyNotice, type ReviewComment, type ReviewEvent, type Status } from "./config";
import { needsReview } from "./blocklist";
import { tooFrequent } from "./validation";

const taipeiDay = (now: number) => Math.floor((now + 28_800_000) / 86_400_000);

export function alias(n: number) {
  let label = "";
  while (n > 0) {
    n--;
    label = String.fromCharCode(65 + n % 26) + label;
    n = Math.floor(n / 26);
  }
  return "匿名同學 " + label;
}

export async function commentCounts(db: D1Database, targets: string[]) {
  const { results } = await db.prepare(`
    SELECT target_id, COUNT(*) AS n FROM comments WHERE target_type='question'
    AND status='approved' AND target_id IN (${targets.map(() => "?").join(",")}) GROUP BY target_id`)
    .bind(...targets).all<{ target_id: string; n: number }>();
  return Object.fromEntries(results.map(row => [row.target_id, row.n]));
}

export async function questionComments(db: D1Database, target: string, user: string | null) {
  // LEFT JOIN 讓空題也能一起取得發言限制。前台實名不附代號，匿名不附姓名。
  const { results } = await db.prepare(`
    WITH viewer AS (SELECT ? AS uid, ? AS target, ? AS now),
    limits AS (
      SELECT *, EXISTS(SELECT 1 FROM comment_bans WHERE user_id=uid) AS banned,
        MAX(COALESCE((SELECT MAX(created_at)+60000 FROM comments
          WHERE user_id=uid AND target_id=target AND created_at>now-60000),0),
          COALESCE((SELECT created_at+3600000 FROM comments WHERE user_id=uid AND created_at>now-3600000
          ORDER BY created_at DESC LIMIT 1 OFFSET 19),0)) AS retry_at FROM viewer
    )
    SELECT banned, retry_at, id, body, status, kind, subkind, pinned, created_at, reply_body,
      display_name, anon_no, user_id=uid AS mine,
      (SELECT COUNT(*) FROM comment_votes WHERE comment_id=c.id) AS votes,
      EXISTS (SELECT 1 FROM comment_votes WHERE comment_id=c.id AND user_id=uid) AS voted,
      EXISTS (SELECT 1 FROM comment_flags WHERE comment_id=c.id AND user_id=uid) AS flagged,
      CASE WHEN user_id=uid AND status='approved' AND reply_at>COALESCE(reply_seen_at,0) THEN reply_at END AS unread
    FROM limits LEFT JOIN comments c ON target_type='question' AND target_id=target
      AND (status='approved' OR (status='hidden' AND user_id=uid))
    ORDER BY pinned DESC, votes DESC, created_at DESC, id DESC`).bind(user, target, Date.now())
    .all<Omit<QuestionComment, "author" | "named"> & {
      unread: number | null; display_name: string | null; anon_no: number; banned: number; retry_at: number;
    }>();
  const seen: D1Statement[] = [];
  const items: QuestionComment[] = [];
  for (const row of results) {
    if (!row.id) continue;
    if (user && row.unread) seen.push(seenQuery(db, user, row.id, row.unread));
    items.push({
      id: row.id, body: row.body, status: row.status, kind: row.kind, subkind: row.subkind,
      pinned: row.pinned, created_at: row.created_at, reply_body: row.reply_body,
      author: row.display_name ?? alias(row.anon_no), named: !!row.display_name,
      mine: !!row.mine, votes: row.votes, voted: !!row.voted, flagged: !!row.flagged,
    });
  }
  if (seen.length) await db.batch(seen);
  return { items, banned: !!results[0].banned, retryIn: Math.max(0, results[0].retry_at - Date.now()) };
}

export async function submitComment(
  db: D1Database, target: string, user: string, body: string, kind: Kind, subkind: Subkind | null, name: string | null,
) {
  const now = Date.now();
  const hidden = needsReview(body) || (name && needsReview(name));
  // 限流與編號都在同一個 INSERT。失敗原因也在同一批讀取，避免停權狀態改變。
  const [added, ban] = await db.batch([
    db.prepare(`
      INSERT INTO comments (id,target_type,target_id,user_id,body,kind,subkind,display_name,
        status,hidden_reason,hidden_at,created_at,anon_no)
      SELECT ?, 'question', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
        COALESCE((SELECT anon_no FROM comments WHERE target_id=? AND user_id=? LIMIT 1),
          (SELECT last_no+1 FROM comment_numbers WHERE target_id=?), 1)
      WHERE NOT EXISTS (SELECT 1 FROM comment_bans WHERE user_id=?)
        AND NOT EXISTS (SELECT 1 FROM comments WHERE user_id=? AND created_at>? LIMIT 1 OFFSET 19)
        AND NOT EXISTS (SELECT 1 FROM comments WHERE user_id=? AND created_at>? AND target_id=?)
      RETURNING id`)
      .bind(crypto.randomUUID(), target, user, body, kind, subkind, name,
        hidden ? "hidden" : "approved", hidden ? "words" : null, hidden ? now : null, now,
        target, user, target, user, user, now - 3600000, user, now - 60000, target),
    db.prepare("SELECT 1 FROM comment_bans WHERE user_id=?").bind(user),
  ]);
  return added.results.length
    ? { ok: true, pending: !!hidden } as const
    : { ok: false, reason: ban.results.length ? "目前無法留言" : tooFrequent } as const;
}

export async function changeOwnComment(db: D1Database, user: string, id: string, remove: boolean) {
  const change = remove ? "status='deleted', delete_source='author'" : "display_name=NULL";
  const result = await db.prepare(`UPDATE comments SET ${change}
    WHERE id=? AND user_id=? AND status<>'deleted' RETURNING id`).bind(id, user).all();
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

export async function reviewCount(db: D1Database) {
  const row = await db.prepare("SELECT COUNT(*) AS n FROM comments WHERE status='hidden'").first<{ n: number }>();
  return row?.n ?? 0;
}

export async function reviewPage(db: D1Database, status: Status, search: string, page: number,
  kind: string, subkind: string, unanswered: boolean, includeTotal: boolean, action = "", start?: number) {
  const all = includeTotal ? [db.prepare(`SELECT (SELECT COUNT(*) FROM comments) AS n,
    (SELECT COUNT(*) FROM comments WHERE status='deleted') AS deleted`)] : [];
  type Counts = { n: number; deleted: number };
  if (status === "history") {
    const from = "FROM comment_events e LEFT JOIN comments c ON c.id=e.comment_id";
    const conditions: string[] = [];
    const args: (string | number)[] = [];
    if (search) { conditions.push("instr(lower(c.target_id), lower(?)) > 0"); args.push(search); }
    if (action) { conditions.push("e.action=?"); args.push(action); }
    if (start !== undefined) {
      conditions.push("e.happened_at>=? AND e.happened_at<?");
      args.push(start, start + 86400000);
    }
    const where = conditions.length ? " WHERE " + conditions.join(" AND ") : "";
    const [total, events, count] = await db.batch<ReviewEvent & Counts>([
      where ? db.prepare("SELECT COUNT(*) AS n " + from + where).bind(...args)
        : db.prepare("SELECT COUNT(*) AS n FROM comment_events"),
      db.prepare(`SELECT e.id, e.action, e.reason, e.happened_at, c.target_id, substr(c.user_id,1,8) AS account
        ${from}${where} ORDER BY e.happened_at DESC, e.id DESC LIMIT ? OFFSET ?`).bind(...args, PAGE_SIZE, page * PAGE_SIZE),
      ...all,
    ]);
    return { all: count?.results[0].n, deleted: count?.results[0].deleted, total: total.results[0].n,
      events: events.results, bans: [], items: [] };
  }
  if (status === "banned") {
    const [total, bans, count] = await db.batch<Ban & Counts>([
      db.prepare("SELECT COUNT(*) AS n FROM comment_bans"),
      db.prepare(`SELECT ban_id AS id, substr(user_id,1,8) AS account, created_at, note FROM comment_bans
        ORDER BY created_at DESC, ban_id LIMIT ? OFFSET ?`).bind(PAGE_SIZE, page * PAGE_SIZE),
      ...all,
    ]);
    return { all: count?.results[0].n, deleted: count?.results[0].deleted, total: total.results[0].n, bans: bans.results, items: [] };
  }
  let where = "WHERE status = ?";
  const args: string[] = [status];
  if (search) { where += " AND instr(lower(target_id), lower(?)) > 0"; args.push(search); }
  if (kind) { where += " AND kind = ?"; args.push(kind); }
  if (subkind) { where += " AND subkind = ?"; args.push(subkind); }
  if (status === "approved" && unanswered) where += " AND reply_body IS NULL";
  const order = status === "hidden" ? "hidden_at ASC, id ASC" : "created_at DESC, id DESC";
  const [total, rows, count] = await db.batch<ReviewComment & Counts & { counts: string; review_name: string | null }>([
    db.prepare("SELECT COUNT(*) AS n FROM comments " + where).bind(...args),
    db.prepare(`SELECT id, target_id, body, kind, subkind, pinned, status, created_at, reply_body,
      hidden_reason, substr(user_id,1,8) AS account, delete_source,
      CASE WHEN status='hidden' THEN display_name END AS review_name,
      CASE WHEN status='deleted' THEN (SELECT happened_at FROM comment_events WHERE comment_id=c.id
        AND action IN ('admin','author','purge','unknown') ORDER BY id DESC LIMIT 1) END AS deleted_at,
      (SELECT COUNT(*) FROM comments WHERE user_id=c.user_id AND status<>'deleted') AS posts,
      EXISTS(SELECT 1 FROM comment_bans WHERE user_id=c.user_id) AS banned,
      (SELECT json_group_object(reason, n) FROM (
        SELECT reason, COUNT(*) AS n FROM comment_flags WHERE comment_id=c.id AND reason IS NOT NULL
        GROUP BY reason)) AS counts
      FROM comments c ${where} ORDER BY ${order} LIMIT ? OFFSET ?`)
      .bind(...args, PAGE_SIZE, page * PAGE_SIZE),
    ...all,
  ]);
  return {
    all: count?.results[0].n, deleted: count?.results[0].deleted, total: total.results[0].n, bans: [],
    items: rows.results.map(({ counts, review_name, ...item }) => ({
      ...item, nameFlagged: !!review_name && needsReview(review_name), flags: JSON.parse(counts),
    })),
  };
}

export async function moderate(db: D1Database, action: "restore" | "deleted" | "pin" | "unpin" | "unban", id: string) {
  const query = {
    restore: "UPDATE comments SET status='approved', hidden_at=NULL, hidden_reason=NULL, reviewed_at=? WHERE id=? AND status='hidden'",
    deleted: "UPDATE comments SET status='deleted', delete_source='admin', reviewed_at=? WHERE id=? AND status<>'deleted'",
    pin: "UPDATE comments SET pinned=1 WHERE id=? AND status='approved'",
    unpin: "UPDATE comments SET pinned=0 WHERE id=? AND status='approved'",
    unban: "DELETE FROM comment_bans WHERE ban_id=?",
  }[action];
  const args = action === "restore" || action === "deleted" ? [Date.now(), id] : [id];
  return (await db.prepare(query + " RETURNING 1").bind(...args).all()).results.length;
}

export async function banAuthor(db: D1Database, id: string, note: string, purge: boolean) {
  const token = crypto.randomUUID();
  const statements = [db.prepare(`
    INSERT INTO comment_bans (user_id, created_at, note, ban_id, source_id)
    SELECT user_id, ?, ?, ?, id FROM comments WHERE id=? AND status<>'deleted'
    ON CONFLICT DO NOTHING RETURNING 1`).bind(Date.now(), note || null, token, id)];
  if (purge) statements.push(db.prepare(`
    UPDATE comments SET status='deleted', delete_source='purge', reviewed_at=? WHERE status<>'deleted'
      AND user_id=(SELECT user_id FROM comment_bans WHERE ban_id=?)`).bind(Date.now(), token));
  return (await db.batch(statements))[0].results.length;
}

export async function reply(db: D1Database, id: string, body: string) {
  const result = await db.prepare(`
    UPDATE comments SET reply_body = ?, reply_at = MAX(?, COALESCE(reply_at, 0) + 1), reply_seen_at = NULL
    WHERE id = ? AND status = 'approved' RETURNING id`)
    .bind(body, Date.now(), id).all();
  return result.results.length;
}
