"use server";

import { withManagedNotes, withNotes } from "./access";
import { notedIds, readNotes, readUsage, remove, save } from "./repo";

export async function getMyNotedQuestionIds() {
  return withNotes("question", async (db, user) => ({ ok: true, ...(await notedIds(db, user)) }) as const);
}

export async function getQuestionNotes(questionId: string) {
  return withNotes("question", async (db, user) => {
    if (typeof questionId !== "string") return { ok: false, reason: "bad_target" } as const;
    return { ok: true, notes: await readNotes(db, user, questionId) } as const;
  });
}

export async function saveNote(questionId: string, body: string, id?: string, aiGenerated = false) {
  return withNotes("question", async (db, user) => {
    if (typeof aiGenerated !== "boolean") return { ok: false, reason: "bad_flag" } as const;
    return save(db, user, questionId, body, id, aiGenerated);
  }, aiGenerated === true);
}

export async function deleteNote(id: string) {
  return withManagedNotes("question", async (db, user) => {
    if (typeof id !== "string" || !id) return { ok: false, reason: "not_allowed" } as const;
    // DELETE 本身限定本人、來源與 id，RETURNING 只在確實刪到該筆時才回傳用量。
    const usage = await remove(db, user, id);
    if (!usage) return { ok: false, reason: "not_allowed" } as const;
    return { ok: true, usage } as const;
  });
}

export async function getNoteUsage() {
  return withManagedNotes("question", async (db, user, rights, canRead) => {
    const usage = await readUsage(db, user);
    // 第一階段 note_usage 只含題目。多來源後整體額度仍共用，內容另依來源確認。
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
