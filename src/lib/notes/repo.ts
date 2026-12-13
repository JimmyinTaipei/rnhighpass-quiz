import { cache } from "react";
import { staticSource } from "../content/static-source";
import { plainNote } from "./format";
import { estimate, type Limits, type Usage } from "./quota";

export type Note = { id: string; target_id: string; subject: string | null; ai_generated?: 0 | 1; body: string; created_at: number; updated_at: number };
type Row = Omit<Note, "body"> & { body_gz: number[] | ArrayBuffer };
type Counts = Pick<Usage, "bytes" | "count">;

export const limitsFor = cache(async (db: D1Database, user: string): Promise<Limits> => {
  const limits = await db.prepare(`
    SELECT COALESCE((SELECT quota_bytes FROM note_quota_overrides WHERE user_id = ?),
      CAST((SELECT value FROM note_settings WHERE key='quota_bytes') AS INTEGER)) AS quota,
      CAST((SELECT value FROM note_settings WHERE key='note_max_bytes') AS INTEGER) AS max
  `).bind(user).first<Limits>();
  if (!limits || !Number.isSafeInteger(limits.quota) || !Number.isSafeInteger(limits.max)) throw Error("note_settings");
  return limits;
});

function usageQuery(db: D1Database, user: string) {
  return db.prepare("SELECT bytes,count FROM note_usage WHERE user_id = ?").bind(user);
}

function usage(limits: Limits, row?: Counts | null): Usage {
  return { ...limits, bytes: row?.bytes ?? 0, count: row?.count ?? 0 };
}

export async function readUsage(db: D1Database, user: string) {
  return usage(await limitsFor(db,user), await usageQuery(db,user).first<Counts>());
}

export async function notedIds(db: D1Database, user: string) {
  const ids = await db.prepare("SELECT DISTINCT target_id FROM notes WHERE user_id = ? AND target_type='question'")
    .bind(user).all<{ target_id: string }>();
  return { ids: ids.results.map(row => row.target_id), usage: await readUsage(db,user) };
}

export async function gzip(body: string) {
  return new Response(new Blob([body]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer();
}

async function decode({ body_gz, ...row }: Row): Promise<Note> {
  const bytes = Array.isArray(body_gz) ? Uint8Array.from(body_gz) : body_gz;
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
  return { ...row, body: await new Response(stream).text() };
}

export async function readNotes(db: D1Database, user: string, question?: string) {
  const query = db.prepare(`SELECT id,target_id,subject,ai_generated,body_gz,created_at,updated_at FROM notes
    WHERE user_id = ? AND target_type='question' ${question === undefined ? "" : "AND target_id = ?"}
    ORDER BY created_at,id`);
  const { results } = await (question === undefined ? query.bind(user) : query.bind(user,question)).all<Row>();
  const notes: Note[] = [];
  for (let i = 0; i < results.length; i += 32) {
    notes.push(...await Promise.all(results.slice(i,i+32).map(decode)));
  }
  return notes;
}

export async function save(db: D1Database, user: string, target: string, body: string, id?: string, aiGenerated = false) {
  if (typeof target !== "string" || !/^[\w-]{1,80}$/.test(target)) return { ok:false, reason:"bad_target" } as const;
  const limits = await limitsFor(db,user);
  if (typeof body !== "string" || new TextEncoder().encode(body).length > limits.max)
    return { ok:false, reason:"too_long" } as const;
  if (!plainNote(body).trim()) return { ok:false, reason:"empty" } as const;
  const [q] = await staticSource.getQuestionMetaByIds([target]);
  if (!q) return { ok:false, reason:"bad_target" } as const;
  const chapter = q.primary_chapter_id && await staticSource.getChapter(q.primary_chapter_id);
  const subject = chapter ? chapter.subject_id : null;
  const blob = await gzip(body);
  const size = blob.byteLength;
  const now = Date.now();
  // 把額度條件放進異動本身，避免兩個分頁同時用到最後一份空間
  const used = "COALESCE((SELECT bytes FROM note_usage WHERE user_id = ?),0)";
  const write = id === undefined
    ? db.prepare(`INSERT INTO notes(id,user_id,target_type,target_id,subject,body_gz,body_bytes,ai_generated,created_at,updated_at)
        SELECT ?,?,'question',?,?,?,?,?,?,? WHERE ${used} + ? <= ? RETURNING id,created_at,ai_generated`)
      .bind(crypto.randomUUID(),user,target,subject,blob,size,aiGenerated ? 1 : 0,now,now,user,size,limits.quota)
    : db.prepare(`UPDATE notes SET body_gz=?,body_bytes=?,updated_at=?,subject=?
        WHERE user_id = ? AND target_type='question' AND target_id=? AND id=?
        AND (? < body_bytes OR ${used} - body_bytes + ? <= ?) RETURNING id,created_at,ai_generated`)
      .bind(blob,size,now,subject,user,target,id,size,user,size,limits.quota);
  const [changed,summary] = await db.batch<Counts & Pick<Note,"id"|"created_at"|"ai_generated">>([write,usageQuery(db,user)]);
  const current = usage(limits,summary.results[0]);
  const row = changed.results[0];
  if (!row) {
    if (id !== undefined && !await db.prepare("SELECT id FROM notes WHERE user_id = ? AND target_type='question' AND target_id=? AND id=?")
      .bind(user,target,id).first()) return { ok:false, reason:"missing" } as const;
    return { ok:false, reason:"quota", usage:current, remaining:estimate(current).remaining } as const;
  }
  const note: Note = { id:row.id, ai_generated:row.ai_generated, target_id:target, subject, created_at:row.created_at, updated_at:now, body };
  return { ok:true, note, usage:current } as const;
}

export async function remove(db: D1Database, user: string, id: string) {
  const [deleted,summary] = await db.batch<Counts>([
    db.prepare("DELETE FROM notes WHERE user_id = ? AND id=? AND target_type='question' RETURNING id").bind(user,id),
    usageQuery(db,user),
  ]);
  return deleted.results.length ? usage(await limitsFor(db,user),summary.results[0]) : null;
}
