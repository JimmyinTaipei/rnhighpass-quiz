"use server";

import { withManagedNotes, withNotes } from "./access";
import { articleTables, isNoteType, kbTarget, resolveTarget, type NoteType } from "./targets";
import { pageSummary, notedIds, readNotes, readUsage, remove, save } from "./repo";

export async function getMyNotedQuestionIds() {
  return withNotes("question", async (db, user) => ({ ok: true, ...(await notedIds(db, user)) }) as const);
}

const denied = { ok: false, reason: "not_allowed" } as const;
const invalid = { ok: false, reason: "bad_target" } as const;

export async function getPageNoteTargets(type: "kb" | "table", id: string) {
  if (type !== "kb" && type !== "table") return denied;
  // 文章可只開表格，兩種來源分別授權。管理舊資料的例外不適用於內容頁。
  return withManagedNotes(type, async (db, user, rights) => {
    const kb = type === "kb" && rights.canUseNotesScope("kb");
    const table = rights.canUseNotesScope("table");
    if (!kb && !table) return denied;
    if (type === "table") {
      const target = await resolveTarget(type, id);
      if (!target) return invalid;
      return { ok: true, ...await pageSummary(db, user, null, [target.id]) } as const;
    }
    if (typeof id !== "string" || id.includes("#") || !kbTarget(id)) return invalid;
    const tables = table ? await articleTables(id) : [];
    return { ok: true, ...await pageSummary(db, user, kb ? id : null, tables) } as const;
  });
}

export async function getTargetNotes(type: NoteType, id: string) {
  if (!isNoteType(type)) return denied;
  return withNotes(type, async (db, user) => {
    const target = await resolveTarget(type, id);
    if (!target) return invalid;
    return { ok: true, notes: await readNotes(db, user, target.id, type) } as const;
  });
}

export async function saveNote(type: NoteType, target: string, body: string, id?: string, aiGenerated = false) {
  if (!isNoteType(type)) return denied;
  return withNotes(type, async (db, user) => {
    if (typeof aiGenerated !== "boolean") return { ok: false, reason: "bad_flag" } as const;
    return save(db, user, target, body, id, aiGenerated, type);
  }, aiGenerated === true);
}

export async function deleteNote(type: NoteType, id: string) {
  if (!isNoteType(type)) return denied;
  return withManagedNotes(type, async (db, user) => {
    if (typeof id !== "string" || !id) return denied;
    const usage = await remove(db, user, id, type);
    if (!usage) return denied;
    return { ok: true, usage } as const;
  });
}

export async function getNoteUsage() {
  return withManagedNotes("question", async (db, user, rights, canRead) => {
    const usage = await readUsage(db, user);
    if (!rights.canUseAnyNotes && !canRead(usage.count > 0)) return { ok: false, reason: "not_allowed" } as const;
    return { ok: true, usage, canEdit: rights.canUseNotesScope("question") } as const;
  });
}

export async function getNotePage(filter: import("./collection").Filter) {
  return withManagedNotes("question", async (db, user, rights, canRead) => {
    if (
      typeof filter?.text !== "string" ||
      typeof filter.subject !== "string" ||
      !Number.isSafeInteger(filter.page)
    ) {
      return { ok: false, reason: "bad_filter" } as const;
    }
    const { notePage, withNoteTitles } = await import("./collection");
    const notes = await readNotes(db, user);
    if (!canRead(notes.length > 0) && !rights.canUseAnyNotes) {
      return { ok: false, reason: "not_allowed" } as const;
    }
    const page = notePage(notes, filter);
    const { staticSource } = await import("../content/static-source");
    const questions = await staticSource.getQuestionMetaByIds(page.rows.map((row) => row.id));
    const sources = new Map(questions.map((q) => [q.id, q.source_text]));
    return { ok: true, result: withNoteTitles(page, sources) } as const;
  });
}

export async function downloadNotes() {
  return withManagedNotes("question", async (db, user, _rights, canRead) => {
    const notes = await readNotes(db, user);
    if (!canRead(notes.length > 0)) return { ok: false, reason: "not_allowed" } as const;
    const { exportNotes } = await import("./export");
    return { ok: true, ...(await exportNotes(notes)) } as const;
  });
}
