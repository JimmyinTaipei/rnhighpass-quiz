import { backgrounds, type Background } from "./contrast";
import { staticSource } from "../content/static-source";
import { cache } from "react";
import { resolveTarget } from "./targets";
import type { NoteType } from "./sources";
import { appendAnswer, plainNote } from "./format";
import { estimate, type Limits, type Usage } from "./quota";

export type FreeMeta = { title: string; subject: string | null };
export type Note = {
  id: string;
  target_type: NoteType;
  target_id: string;
  subject: string | null;
  title?: string | null;
  pinned?: 0 | 1;
  bg_color?: Background | null;
  ai_generated?: 0 | 1;
  body: string;
  created_at: number;
  updated_at: number;
};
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

export type TargetCount = { target_type: NoteType; target_id: string; cnt: number };

// 精確比對整篇、以二進位範圍查「slug#」前綴，每支都走 notes_user_target。
// LEFT JOIN 保證空頁仍能取得額度，不必再叫 readUsage。
export async function pageSummary(db: D1Database, user: string, slug: string | null, tables: string[]) {
  const result = await db.prepare(`
    WITH targets AS (
      SELECT target_type,target_id,count(*) AS cnt FROM notes
      WHERE user_id=? AND target_type='kb' AND target_id=? GROUP BY target_id
      UNION ALL
      SELECT target_type,target_id,count(*) FROM notes
      WHERE user_id=? AND target_type='kb' AND target_id>=? AND target_id<? GROUP BY target_id
      UNION ALL
      SELECT target_type,target_id,count(*) FROM notes
      WHERE user_id=? AND target_type='table' AND target_id IN (SELECT value FROM json_each(?))
      GROUP BY target_id
    ), budget AS (
      SELECT COALESCE((SELECT quota_bytes FROM note_quota_overrides WHERE user_id=?),
        CAST((SELECT value FROM note_settings WHERE key='quota_bytes') AS INTEGER)) AS quota,
        CAST((SELECT value FROM note_settings WHERE key='note_max_bytes') AS INTEGER) AS max
    )
    SELECT targets.*,budget.*,u.bytes,u.count FROM budget
      LEFT JOIN note_usage u ON u.user_id=? LEFT JOIN targets ON 1
  `).bind(user,slug,user,slug && slug+"#",slug && slug+"$",user,JSON.stringify(tables),user,user)
    .all<TargetCount & Usage>();
  const row = result.results[0];
  if (!Number.isSafeInteger(row?.quota) || !Number.isSafeInteger(row?.max)) throw Error("note_settings");
  return {
    targets: result.results.flatMap(({ target_type, target_id, cnt }) =>
      target_type ? [{ target_type, target_id, cnt }] : []),
    usage: usage({ quota: row.quota, max: row.max },row),
  };
}

// 章節頁引用多篇知識庫段落與表格時，單次以 notes_user_target 查本人 kb／table 目標計數與額度，
// 避免隨引用篇數逐篇查詢或觸及 D1 參數上限，也不改任何表結構。
export async function kbNotesSummary(
  db: D1Database,
  user: string,
  options: { kb?: boolean; table?: boolean } = { kb: true, table: true },
) {
  const types: ("kb" | "table")[] = [];
  if (options.kb) types.push("kb");
  if (options.table) types.push("table");
  const filter =
    types.length === 2
      ? "target_type IN ('kb','table')"
      : types.length === 1
        ? `target_type='${types[0]}'`
        : "0";
  const result = await db.prepare(`
    WITH targets AS (
      SELECT target_type,target_id,count(*) AS cnt FROM notes
      WHERE user_id=? AND ${filter} GROUP BY target_type,target_id
    ), budget AS (
      SELECT COALESCE((SELECT quota_bytes FROM note_quota_overrides WHERE user_id=?),
        CAST((SELECT value FROM note_settings WHERE key='quota_bytes') AS INTEGER)) AS quota,
        CAST((SELECT value FROM note_settings WHERE key='note_max_bytes') AS INTEGER) AS max
    )
    SELECT targets.*,budget.*,u.bytes,u.count FROM budget
      LEFT JOIN note_usage u ON u.user_id=? LEFT JOIN targets ON 1
  `).bind(user, user, user).all<TargetCount & Usage>();
  const row = result.results[0];
  if (!Number.isSafeInteger(row?.quota) || !Number.isSafeInteger(row?.max)) throw Error("note_settings");
  return {
    targets: result.results.flatMap(({ target_type, target_id, cnt }) =>
      target_type ? [{ target_type, target_id, cnt }] : []),
    usage: usage({ quota: row.quota, max: row.max }, row),
  };
}

export async function readNotes(db: D1Database, user: string, target?: string, type: NoteType | "all" = "question") {
  const query = db.prepare(`SELECT bg_color,pinned,title,id,target_type,target_id,subject,ai_generated,body_gz,created_at,updated_at FROM notes
    WHERE user_id = ? AND ${type === "all" ? "target_type IN ('question','kb','table','free')" : "target_type=?"}
    ${target === undefined ? "" : "AND target_id = ?"} ORDER BY created_at,id`);
  const params = [user];
  if (type !== "all") params.push(type);
  if (target !== undefined) params.push(target);
  const { results } = await query.bind(...params).all<Row>();
  const notes: Note[] = [];
  for (let i = 0; i < results.length; i += 32) {
    notes.push(...await Promise.all(results.slice(i,i+32).map(decode)));
  }
  return notes;
}

export async function save(
  db: D1Database,
  user: string,
  raw: string,
  body: string,
  id?: string,
  aiGenerated = false,
  type: NoteType = "question",
  free?: FreeMeta,
  expectedUpdatedAt?: number,
) {
  if (id !== undefined && (typeof id !== "string" || !id)) return { ok:false, reason:"missing" } as const;
  if (id !== undefined && expectedUpdatedAt !== undefined && (!Number.isSafeInteger(expectedUpdatedAt) || expectedUpdatedAt < 0)) {
    return { ok:false, reason:"conflict" } as const;
  }
  if (type === "free") {
    if (raw !== "" || typeof free?.title !== "string" || Array.from(free.title).length > 80 || /[\r\n\0]/.test(free.title))
      return { ok:false, reason:"bad_title" } as const;
    if (free.subject !== null && !(await staticSource.getSubjects()).some(s => s.id === free.subject))
      return { ok:false, reason:"bad_subject" } as const;
  }
  const title = type === "free" ? free?.title.trim() || null : null;
  const resolved = type === "free" && free ? { id: "", subject: free.subject } : await resolveTarget(type, raw);
  if (!resolved) return { ok:false, reason:"bad_target" } as const;
  const { id: target, subject } = resolved;
  const limits = await limitsFor(db,user);
  if (typeof body !== "string" || new TextEncoder().encode((title ?? "") + body).length > limits.max)
    return { ok:false, reason:"too_long" } as const;
  if (!plainNote(body).trim()) return { ok:false, reason:"empty" } as const;
  const blob = await gzip(body);
  const size = blob.byteLength;
  const now = Date.now();
  const checkVersion = expectedUpdatedAt !== undefined;
  // 把額度與版本條件放進異動本身，避免兩個分頁同時用到最後一份空間或舊編輯稿覆蓋新版本
  const used = "COALESCE((SELECT bytes FROM note_usage WHERE user_id = ?),0)";
  const write = id === undefined
    ? db.prepare(`INSERT INTO notes(id,user_id,target_type,target_id,subject,body_gz,body_bytes,ai_generated,created_at,updated_at,title)
        SELECT ?,?,?,?,?,?,?,?,?,?,? WHERE ${used} + ? <= ? RETURNING id,created_at,updated_at,ai_generated,pinned,bg_color`)
      .bind(crypto.randomUUID(),user,type,target,subject,blob,size,aiGenerated ? 1 : 0,now,now,title,user,size,limits.quota)
    : db.prepare(`UPDATE notes SET body_gz=?,body_bytes=?,
        updated_at=CASE WHEN ? > updated_at THEN ? ELSE updated_at + 1 END,subject=?,title=?
        WHERE user_id = ? AND target_type=? AND target_id=? AND id=?${checkVersion ? " AND updated_at = ?" : ""}
        AND (? < body_bytes OR ${used} - body_bytes + ? <= ?) RETURNING id,created_at,updated_at,ai_generated,pinned,bg_color`)
      .bind(blob,size,now,now,subject,title,user,type,target,id,...(checkVersion ? [expectedUpdatedAt] : []),size,user,size,limits.quota);
  const [changed,summary] = await db.batch<Counts & Pick<Note,"id"|"created_at"|"updated_at"|"ai_generated"|"pinned"|"bg_color">>([write,usageQuery(db,user)]);
  const current = usage(limits,summary.results[0]);
  const row = changed.results[0];
  if (!row) {
    if (id !== undefined) {
      const existing = await db.prepare("SELECT updated_at FROM notes WHERE user_id = ? AND target_type=? AND target_id=? AND id=?")
        .bind(user,type,target,id).first<{ updated_at: number }>();
      if (!existing) return { ok:false, reason:"missing" } as const;
      if (checkVersion && existing.updated_at !== expectedUpdatedAt) {
        return { ok:false, reason:"conflict", updated_at:existing.updated_at } as const;
      }
    }
    return { ok:false, reason:"quota", usage:current, remaining:estimate(current).remaining } as const;
  }
  const note: Note = { bg_color:row.bg_color, pinned:row.pinned, title, id:row.id, target_type:type, ai_generated:row.ai_generated, target_id:target, subject, created_at:row.created_at, updated_at:row.updated_at, body };
  return { ok:true, note, usage:current } as const;
}

// 只取目標那一則。比對原始 BLOB、標題與時間，避免並行追加或編輯互相覆蓋。
export async function appendAI(db: D1Database, user: string, type: NoteType, target: string, id: string, answer: string) {
  if (typeof answer !== "string" || new TextEncoder().encode(answer).length > 8192)
    return { ok: false, reason: "too_long" } as const;
  if (typeof id !== "string" || !id || !plainNote(answer).trim())
    return { ok: false, reason: "missing" } as const;
  const row = await db.prepare(`SELECT id,target_type,target_id,title,subject,pinned,bg_color,body_gz,created_at,updated_at
    FROM notes WHERE user_id=? AND target_type=? AND target_id=? AND id=?`)
    .bind(user, type, target, id).first<Row>();
  if (!row) return { ok: false, reason: "missing" } as const;
  const note = await decode(row);
  const body = appendAnswer(note.body, answer);
  const limits = await limitsFor(db, user);
  if (new TextEncoder().encode((note.title ?? "") + body).length > limits.max)
    return { ok: false, reason: "too_long" } as const;
  const blob = await gzip(body);
  const now = Math.max(Date.now(), note.updated_at + 1);
  const original = Array.isArray(row.body_gz) ? Uint8Array.from(row.body_gz).buffer : row.body_gz;
  const write = db.prepare(`UPDATE notes SET body_gz=?,body_bytes=?,updated_at=?,ai_generated=1
    WHERE user_id=? AND target_type=? AND target_id=? AND id=? AND updated_at=? AND body_gz=? AND title IS ?
    AND (SELECT bytes FROM note_usage WHERE user_id=?) - body_bytes + ? <= ? RETURNING id`)
    .bind(blob, blob.byteLength, now, user, type, target, id, note.updated_at, original, note.title ?? null,
      user, blob.byteLength, limits.quota);
  const [changed, summary] = await db.batch<Counts>([write, usageQuery(db, user)]);
  const current = usage(limits, summary.results[0]);
  if (!changed.results.length) {
    const same = await db.prepare("SELECT id FROM notes WHERE user_id=? AND id=? AND updated_at=? AND body_gz=? AND title IS ?")
      .bind(user, id, note.updated_at, original, note.title ?? null).first();
    return same ? { ok: false, reason: "quota", usage: current } as const
      : { ok: false, reason: "conflict" } as const;
  }
  return { ok: true, usage: current, note: { ...note, body, ai_generated: 1, updated_at: now } } as const;
}

// 有標題的筆記只傳中繼資料，未命名才解壓推導首行。只在選擇追加時呼叫。
export async function freeChoices(db: D1Database, user: string) {
  const { freeTitle } = await import("./collection");
  const { results } = await db.prepare(`SELECT id,title,updated_at,
    CASE WHEN title IS NULL THEN body_gz END AS body_gz
    FROM notes WHERE user_id=? AND target_type='free' ORDER BY pinned DESC,updated_at DESC`)
    .bind(user).all<Row>();
  const choices = [];
  for (let i = 0; i < results.length; i += 32) {
    choices.push(...await Promise.all(results.slice(i, i + 32).map(async row => ({
      id: row.id, updated: row.updated_at, title: row.title ?? freeTitle(await decode(row)),
    }))));
  }
  return choices;
}

export type MetaChange =
  | { field: "bg_color"; value: Background | null }
  | { field: "pinned"; value: boolean }
  | { field: "subject"; value: string | null };

export async function changeMeta(
  db: D1Database,
  user: string,
  type: NoteType,
  id: string,
  change: MetaChange,
  expectedUpdatedAt?: number,
) {
  if (typeof id !== "string" || !id) return { ok: false, reason: "bad_target" } as const;
  if (expectedUpdatedAt !== undefined && (!Number.isSafeInteger(expectedUpdatedAt) || expectedUpdatedAt < 0)) {
    return { ok: false, reason: "conflict" } as const;
  }
  if (change?.field === "subject") {
    if (type !== "free" || (change.value !== null && !(await staticSource.getSubjects()).some(s => s.id === change.value)))
      return { ok: false, reason: "bad_target" } as const;
  } else if (change?.field === "bg_color") {
    if (change.value !== null && (typeof change.value !== "string" || !Object.hasOwn(backgrounds, change.value))) {
      return { ok: false, reason: "bad_target" } as const;
    }
  } else if (change?.field !== "pinned" || typeof change.value !== "boolean") {
    return { ok: false, reason: "bad_target" } as const;
  }
  // 欄名限於上述白名單。只改整理欄位，不觸發 AFTER UPDATE OF body_bytes。
  const value = change.field === "pinned" ? Number(change.value) : change.value;
  const now = Date.now();
  const checkVersion = expectedUpdatedAt !== undefined;
  const meta = await db.prepare(`UPDATE notes SET ${change.field}=?,
    updated_at=CASE WHEN ? > updated_at THEN ? ELSE updated_at + 1 END
    WHERE user_id=? AND target_type=? AND id=?${checkVersion ? " AND updated_at=?" : ""}
    RETURNING bg_color,pinned,subject,updated_at`)
    .bind(value, now, now, user, type, id, ...(checkVersion ? [expectedUpdatedAt] : []))
    .first<Pick<Note, "bg_color" | "pinned" | "subject" | "updated_at">>();
  if (!meta) {
    if (checkVersion) {
      const existing = await db.prepare("SELECT id FROM notes WHERE user_id=? AND target_type=? AND id=?")
        .bind(user, type, id).first();
      if (existing) return { ok: false, reason: "conflict" } as const;
    }
    return { ok: false, reason: "bad_target" } as const;
  }
  return { ok: true, meta } as const;
}

export type RestoreInput = {
  target_type: NoteType;
  target_id: string;
  body: string;
  title?: string | null;
  subject: string | null;
  pinned?: 0 | 1;
  bg_color?: Background | null;
  ai_generated?: 0 | 1;
};

/** 刪除後即時復原：重新建立筆記並還原標題、科目、置頂、背景色與 AI 標記，額度檢查放進同一個 INSERT */
export async function restore(db: D1Database, user: string, input: RestoreInput) {
  const type = input.target_type;
  const pinned = input.pinned ? 1 : 0;
  const aiGenerated = input.ai_generated ? 1 : 0;
  const bgColor = input.bg_color ?? null;
  if (bgColor !== null && (typeof bgColor !== "string" || !Object.hasOwn(backgrounds, bgColor))) {
    return { ok: false, reason: "bad_target" } as const;
  }
  let target = "";
  let subject: string | null = null;
  let title: string | null = null;
  if (type === "free") {
    const rawTitle = input.title ?? "";
    if (
      input.target_id !== "" ||
      typeof rawTitle !== "string" ||
      Array.from(rawTitle).length > 80 ||
      /[\r\n\0]/.test(rawTitle)
    ) {
      return { ok: false, reason: "bad_title" } as const;
    }
    if (input.subject !== null && !(await staticSource.getSubjects()).some((s) => s.id === input.subject)) {
      return { ok: false, reason: "bad_subject" } as const;
    }
    title = rawTitle.trim() || null;
    subject = input.subject;
  } else {
    const resolved = await resolveTarget(type, input.target_id);
    if (!resolved) return { ok: false, reason: "bad_target" } as const;
    target = resolved.id;
    subject = resolved.subject;
  }
  const limits = await limitsFor(db, user);
  if (typeof input.body !== "string" || new TextEncoder().encode((title ?? "") + input.body).length > limits.max) {
    return { ok: false, reason: "too_long" } as const;
  }
  if (!plainNote(input.body).trim()) return { ok: false, reason: "empty" } as const;
  const blob = await gzip(input.body);
  const size = blob.byteLength;
  const now = Date.now();
  const used = "COALESCE((SELECT bytes FROM note_usage WHERE user_id = ?),0)";
  const write = db
    .prepare(
      `INSERT INTO notes(id,user_id,target_type,target_id,subject,body_gz,body_bytes,ai_generated,created_at,updated_at,title,pinned,bg_color)
       SELECT ?,?,?,?,?,?,?,?,?,?,?,?,? WHERE ${used} + ? <= ?
       RETURNING id,created_at,updated_at,ai_generated,pinned,bg_color`,
    )
    .bind(
      crypto.randomUUID(),
      user,
      type,
      target,
      subject,
      blob,
      size,
      aiGenerated,
      now,
      now,
      title,
      pinned,
      bgColor,
      user,
      size,
      limits.quota,
    );
  const [changed, summary] = await db.batch<
    Counts & Pick<Note, "id" | "created_at" | "updated_at" | "ai_generated" | "pinned" | "bg_color">
  >([write, usageQuery(db, user)]);
  const current = usage(limits, summary.results[0]);
  const row = changed.results[0];
  if (!row) {
    return { ok: false, reason: "quota", usage: current, remaining: estimate(current).remaining } as const;
  }
  const note: Note = {
    bg_color: row.bg_color,
    pinned: row.pinned,
    title,
    id: row.id,
    target_type: type,
    ai_generated: row.ai_generated,
    target_id: target,
    subject,
    created_at: row.created_at,
    updated_at: row.updated_at,
    body: input.body,
  };
  return { ok: true, note, usage: current } as const;
}

export async function remove(db: D1Database, user: string, id: string, type: NoteType = "question") {
  const [deleted,summary] = await db.batch<Counts>([
    db.prepare("DELETE FROM notes WHERE user_id = ? AND id=? AND target_type=? RETURNING id").bind(user,id,type),
    usageQuery(db,user),
  ]);
  return deleted.results.length ? usage(await limitsFor(db,user),summary.results[0]) : null;
}

export type Category = Counts & { target_type: NoteType };
export async function categories(db: D1Database, user: string) {
  const rows = await db.prepare(`SELECT target_type,SUM(body_bytes) AS bytes,COUNT(*) AS count
    FROM notes WHERE user_id=? GROUP BY target_type`).bind(user).all<Category>();
  return rows.results;
}

export type Selection = { id: string; updated_at: number };
export async function largestNotes(db: D1Database, user: string, type: NoteType | "", page: number) {
  const query = db.prepare(`SELECT id,title,target_type,target_id,updated_at,body_bytes,body_gz FROM notes
    WHERE user_id=? ${type ? "AND target_type=?" : ""}
    ORDER BY body_bytes DESC,id LIMIT 21 OFFSET ?`);
  const { results } = await query.bind(user, ...(type ? [type] : []), page * 20).all<Row & { body_bytes: number }>();
  const items = await Promise.all(results.slice(0, 20).map(async row => ({
    id: row.id, updated_at: row.updated_at, type: row.target_type, bytes: row.body_bytes,
    target: row.target_id, title: row.title,
    preview: Array.from(plainNote((await decode(row)).body).trim()).slice(0, 80).join(""),
  })));
  return { items, more: results.length > 20 };
}

export async function removeSelected(db: D1Database, user: string, selected: Selection[]) {
  // 整批須屬於本人且版本未變。先固定命中集合，避免逐列觸發器影響判斷。
  const targets = JSON.stringify(selected.map(({ id, updated_at }) => [id, updated_at]));
  const write = db.prepare(`WITH matched AS MATERIALIZED (
      SELECT n.id FROM json_each(?) j JOIN notes n ON n.id=json_extract(j.value,'$[0]')
      WHERE n.user_id=? AND n.updated_at=json_extract(j.value,'$[1]')
    )
    DELETE FROM notes WHERE user_id=? AND id IN (SELECT id FROM matched)
      AND (SELECT count(*) FROM matched)=? RETURNING id`).bind(targets, user, user, selected.length);
  const limits = await limitsFor(db, user);
  const [deleted, summary] = await db.batch<Counts>([write, usageQuery(db, user)]);
  return deleted.results.length === selected.length ? usage(limits, summary.results[0]) : null;
}
