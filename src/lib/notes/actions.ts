"use server";

import { withNotes } from "./access";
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
  return withNotes("question", async (db, user) => ({ ok: true, usage: await remove(db, user, id) }) as const);
}

export async function getNoteUsage() {
  return withNotes("any", async (db, user) => ({ ok: true, usage: await readUsage(db, user) }) as const);
}

export async function getNotePage(filter: import("./collection").Filter) {
  return withNotes("question", async (db, user) => {
    if (
      typeof filter?.text !== "string" ||
      typeof filter.subject !== "string" ||
      !Number.isSafeInteger(filter.page)
    ) {
      return { ok: false, reason: "bad_filter" } as const;
    }
    const { notePage, withNoteTitles } = await import("./collection");
    const page = notePage(await readNotes(db, user), filter);
    const { staticSource } = await import("../content/static-source");
    const questions = await staticSource.getQuestionMetaByIds(page.rows.map((row) => row.id));
    const sources = new Map(questions.map((q) => [q.id, q.source_text]));
    return { ok: true, result: withNoteTitles(page, sources) } as const;
  });
}

export async function downloadNotes() {
  return withNotes("question", async (db, user) => {
    const { exportNotes } = await import("./export");
    return { ok: true, ...(await exportNotes(await readNotes(db, user))) } as const;
  });
}
