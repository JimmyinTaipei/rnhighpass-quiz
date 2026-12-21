"use server";

import { parseChapterSectionTarget } from "../knowledge-favorites";
import type { AiScope } from "../ai/config";
import { canonicalTableHref } from "../table-pairs";
import { withNotesAccount, withNotes } from "./access";
import { articleTables, kbTarget, resolveTarget } from "./targets";
import { isNoteType, noteTypes, type NoteType } from "./sources";
import {
  appendAI, categories, changeMeta, freeChoices, kbNotesSummary, largestNotes, notedIds, pageSummary,
  readNotes, readUsage, remove, removeSelected, restore, save,
  type FreeMeta, type MetaChange, type RestoreInput, type Selection,
} from "./repo";

export type NoteGuardOptions = {
  expectedUserId?: string | null;
  expectedUpdatedAt?: number;
};

export async function getMyNotedQuestionIds(expectedUserId?: string | null) {
  return withNotes(
    "question",
    async (db, user) => ({ ok: true, owner: user, ...(await notedIds(db, user)) }) as const,
    false,
    expectedUserId,
  );
}

const denied = { ok: false, reason: "not_allowed" } as const;
const invalid = { ok: false, reason: "bad_target" } as const;

export async function getPageNoteTargets(type: "kb" | "table", id: string, expectedUserId?: string | null) {
  if (type !== "kb" && type !== "table") return denied;
  // 文章可只開表格，兩種來源分別授權。管理舊資料的例外不適用於內容頁。
  return withNotesAccount(async (db, user, rights) => {
    const kb = type === "kb" && rights.canUseNotesScope("kb");
    const table = rights.canUseNotesScope("table");
    if (!kb && !table) return denied;
    if (type === "table") {
      const target = await resolveTarget(type, id);
      if (!target) return invalid;
      return { ok: true, owner: user, ...await pageSummary(db, user, null, [target.id]) } as const;
    }
    if (typeof id !== "string" || id.includes("#") || !kbTarget(id)) return invalid;
    const tables = table ? await articleTables(id) : [];
    return { ok: true, owner: user, ...await pageSummary(db, user, kb ? id : null, tables) } as const;
  }, expectedUserId);
}

/** 章節頁引用多個知識庫段落與表格時，一次取得本人知識庫段落與表格筆記計數與額度 */
export async function getChapterKbNoteTargets(expectedUserId?: string | null) {
  return withNotesAccount(async (db, user, rights) => {
    const kb = rights.canUseNotesScope("kb");
    const table = rights.canUseNotesScope("table");
    if (!kb && !table) return denied;
    return { ok: true, owner: user, ...(await kbNotesSummary(db, user, { kb, table })) } as const;
  }, expectedUserId);
}

export async function getTargetNotes(type: NoteType, id: string, expectedUserId?: string | null) {
  if (!isNoteType(type) || type === "free") return denied;
  return withNotes(type, async (db, user) => {
    const target = await resolveTarget(type, id);
    if (!target) return invalid;
    return { ok: true, owner: user, notes: await readNotes(db, user, target.id, type) } as const;
  }, false, expectedUserId);
}

function validAiTarget(type: AiScope, target: string) {
  return type !== "kb" || (typeof target === "string" && target.includes("#") && !parseChapterSectionTarget(target));
}

export async function saveNote(
  type: NoteType,
  target: string,
  body: string,
  id?: string,
  aiGenerated = false,
  options?: NoteGuardOptions,
) {
  if (!isNoteType(type) || type === "free") return denied;
  return withNotes(type, async (db, user) => {
    if (aiGenerated && (!validAiTarget(type, target) || id !== undefined)) return denied;
    if (typeof aiGenerated !== "boolean") return { ok: false, reason: "bad_flag" } as const;
    if (id !== undefined && !Number.isSafeInteger(options?.expectedUpdatedAt)) {
      return { ok: false, reason: "conflict" } as const;
    }
    return save(db, user, target, body, id, aiGenerated, type, undefined, options?.expectedUpdatedAt);
  }, aiGenerated === true, options?.expectedUserId ?? "");
}

export async function appendAnswerToNote(
  type: NoteType,
  target: string,
  id: string,
  answer: string,
  expectedUserId?: string | null,
) {
  if (!isNoteType(type) || type === "free") return denied;
  return withNotes(type, async (db, user) => {
    if (!validAiTarget(type, target)) return denied;
    const resolved = await resolveTarget(type, target);
    if (!resolved) return invalid;
    return appendAI(db, user, type, resolved.id, id, answer);
  }, true, expectedUserId ?? "");
}

export async function getFreeChoices(type: AiScope, expectedUserId?: string | null) {
  if (!isAiSource(type)) return denied;
  return withNotes(
    "free",
    async (db, user) => ({ ok: true, owner: user, choices: await freeChoices(db, user) }) as const,
    type,
    expectedUserId ?? "",
  );
}

function isAiSource(type: unknown): type is AiScope {
  return type === "question" || type === "kb" || type === "table";
}

export async function transferAnswerToFree(
  type: AiScope,
  target: string,
  answer: string,
  destination: { title: string } | { id: string },
  expectedUserId?: string | null,
) {
  if (!isAiSource(type) || !validAiTarget(type, target)) return denied;
  return withNotes("free", async (db, user) => {
    if (typeof answer !== "string" || !answer.trim() || !destination || typeof destination !== "object") return invalid;
    const source = await resolveTarget(type, target);
    if (!source) return invalid;
    const path = type === "table" ? canonicalTableHref(source.id)
      : type === "kb" ? "/learn/" + source.id.split("#").map(encodeURIComponent).join("#")
      : (await import("../chain-store")).chainPaperHref(source.id);
    if (!path) return invalid;
    const body = answer + "\n\n來源：https://quiz.rnhighpass.com" + path;
    if ("id" in destination) return appendAI(db, user, "free", "", destination.id, body);
    return save(db, user, "", body, undefined, true, "free", { title: destination.title, subject: source.subject });
  }, type, expectedUserId ?? "");
}

export async function saveFreeNote(meta: FreeMeta, body: string, id?: string, options?: NoteGuardOptions) {
  return withNotes("free", async (db, user) => {
    if (id !== undefined && !Number.isSafeInteger(options?.expectedUpdatedAt)) {
      return { ok: false, reason: "conflict" } as const;
    }
    return save(db, user, "", body, id, false, "free", meta, options?.expectedUpdatedAt);
  }, false, options?.expectedUserId ?? "");
}

export async function updateNoteMeta(
  type: NoteType,
  id: string,
  change: MetaChange,
  options?: NoteGuardOptions,
) {
  if (!isNoteType(type)) return denied;
  return withNotes(type, async (db, user) => {
    return changeMeta(db, user, type, id, change, options?.expectedUpdatedAt);
  }, false, options?.expectedUserId ?? "");
}

export async function deleteNote(type: NoteType, id: string, expectedUserId?: string | null) {
  if (!isNoteType(type)) return denied;
  return withNotesAccount(async (db, user) => {
    if (typeof id !== "string" || !id) return denied;
    const usage = await remove(db, user, id, type);
    if (!usage) return denied;
    return { ok: true, usage } as const;
  }, expectedUserId ?? "");
}

export async function restoreNote(input: RestoreInput, expectedUserId?: string | null) {
  if (!input || typeof input !== "object" || !isNoteType(input.target_type)) return denied;
  const type = input.target_type;
  const requireAi = !!input.ai_generated && type !== "free";
  if (requireAi && !validAiTarget(type, input.target_id)) return denied;
  return withNotes(type, async (db, user) => restore(db, user, input), requireAi, expectedUserId ?? "");
}

export async function getNoteUsage(expectedUserId?: string | null) {
  return withNotesAccount(async (db, user, rights) => {
    const usage = await readUsage(db, user);
    if (!rights.canUseAnyNotes && !usage.count) return { ok: false, reason: "not_allowed" } as const;
    return { ok: true, owner: user, usage, editable: noteTypes.filter(rights.canUseNotesScope) } as const;
  }, expectedUserId);
}

export async function getNotePage(filter: import("./collection").Filter, expectedUserId?: string | null, locateId?: string) {
  return withNotesAccount(async (db, user, rights) => {
    if (
      typeof filter?.text !== "string" ||
      typeof filter.subject !== "string" ||
      (filter.source !== undefined && filter.source !== "" && !isNoteType(filter.source)) ||
      !Number.isSafeInteger(filter.page)
    ) {
      return { ok: false, reason: "bad_filter" } as const;
    }
    const { notePage, withNoteTitles } = await import("./collection");
    const notes = await readNotes(db, user, undefined, "all");
    if (!notes.length && !rights.canUseAnyNotes) {
      return { ok: false, reason: "not_allowed" } as const;
    }
    const page = notePage(notes, filter, typeof locateId === "string" ? locateId : undefined);
    const { noteOrigins } = await import("./origins");
    return { ok: true, owner: user, result: withNoteTitles(page, await noteOrigins(page.rows)) } as const;
  }, expectedUserId);
}

export async function downloadNotes(expectedUserId?: string | null) {
  return withNotesAccount(async (db, user, rights) => {
    const notes = await readNotes(db, user, undefined, "all");
    if (!rights.canUseAnyNotes && !notes.length) return { ok: false, reason: "not_allowed" } as const;
    const { exportNotes } = await import("./export");
    return { ok: true, owner: user, ...(await exportNotes(notes)) } as const;
  }, expectedUserId);
}

export async function getNoteCategories(expectedUserId?: string | null) {
  return withNotesAccount(async (db, user, rights) => {
    const rows = await categories(db, user);
    if (!rights.canUseAnyNotes && !rows.length) return denied;
    return { ok: true, owner: user, rows } as const;
  }, expectedUserId);
}

export async function getLargestNotes(type: NoteType | "", page: number, expectedUserId?: string | null) {
  if ((type !== "" && !isNoteType(type)) || !Number.isSafeInteger(page) || page < 0 || page > 100000) return invalid;
  return withNotesAccount(async (db, user, rights) => {
    const result = await largestNotes(db, user, type, page);
    if (!rights.canUseAnyNotes && !result.items.length) return denied;
    return { ok: true, owner: user, ...result } as const;
  }, expectedUserId);
}

export async function deleteSelectedNotes(selected: Selection[], expectedUserId?: string | null) {
  if (!Array.isArray(selected) || !selected.length || selected.length > 20 ||
    selected.some(item => typeof item?.id !== "string" || !item.id || item.id.length > 80 || !Number.isSafeInteger(item.updated_at)) ||
    new Set(selected.map(item => item.id)).size !== selected.length) return invalid;
  return withNotesAccount(async (db, user) => {
    const usage = await removeSelected(db, user, selected);
    return usage ? { ok: true, usage } as const : denied;
  }, expectedUserId ?? "");
}
