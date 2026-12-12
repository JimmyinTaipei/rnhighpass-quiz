"use server";

import { withNotes } from "./access";
import { notedIds, readNotes, readUsage, remove, save } from "./repo";

export async function getMyNotedQuestionIds() {
  return withNotes(async (db,user) => ({ ok:true, ...await notedIds(db,user) } as const));
}

export async function getQuestionNotes(questionId: string) {
  return withNotes(async (db,user) => {
    if (typeof questionId !== "string") return { ok:false, reason:"bad_target" } as const;
    return { ok:true, notes:await readNotes(db,user,questionId) } as const;
  });
}

export async function saveNote(questionId: string, body: string, id?: string) {
  return withNotes((db,user) => save(db,user,questionId,body,id));
}

export async function deleteNote(id: string) {
  return withNotes(async (db,user) => ({ ok:true, usage:await remove(db,user,id) } as const));
}

export async function getNoteUsage() {
  return withNotes(async (db,user) => ({ ok:true, usage:await readUsage(db,user) } as const));
}
