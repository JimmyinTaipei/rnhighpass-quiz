import { cache } from "react";
import { createClient } from "../supabase-server";
import {
  EDITABLE_QUESTION_FIELDS,
  REQUIRED_QUESTION_FIELDS,
  type EditableQuestionField,
} from "../question-fields";
import type { ComparisonTable, Question } from "../types";
import type { ContentSource, MockQuestion, QuestionMeta } from "./types";

/** 0019_content_edits.sql 尚未套用時，改題／改表 action 回傳的錯誤訊息 */
export const CONTENT_EDITS_TABLE_MISSING_REASON = "待套用修改表尚未建立";

export type ContentEditKind = "question" | "table";

export interface PendingContentEdit {
  fields: Record<string, unknown>;
  createdAt: string;
}

export type PendingEditLoader = (
  kind: ContentEditKind,
  targetIds: string[],
) => Promise<Map<string, PendingContentEdit>>;

const REQUIRED_QUESTION_FIELD_SET = new Set<string>(REQUIRED_QUESTION_FIELDS);
const CHUNK_SIZE = 200;

export function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

export function isContentEditsTableMissingError(
  error: { code?: string; message?: string } | null | undefined,
): boolean {
  if (!error) return false;
  if (error.code === "42P01" || error.code === "PGRST205") return true;
  const msg = (error.message ?? "").toLowerCase();
  return (
    msg.includes("content_edits") &&
    (msg.includes("does not exist") ||
      msg.includes("could not find") ||
      msg.includes("schema cache"))
  );
}

function isStringArray(v: unknown): v is string[] {
  return Array.isArray(v) && v.every((x) => typeof x === "string");
}

function isStringMatrix(v: unknown): v is string[][] {
  return Array.isArray(v) && v.every(isStringArray);
}

/** 將未套用的 content_edits 欄位疊加到靜態 Question（不變動原物件） */
export function applyQuestionEdit(question: Question, edit: PendingContentEdit): Question {
  const patch: Partial<Question> = {};
  const applied: string[] = [];

  for (const field of EDITABLE_QUESTION_FIELDS) {
    if (!(field in edit.fields)) continue;
    const raw = edit.fields[field];
    if (REQUIRED_QUESTION_FIELD_SET.has(field)) {
      if (typeof raw !== "string") continue;
      (patch as Record<string, string | null>)[field] = raw;
      applied.push(field);
    } else {
      if (raw !== null && typeof raw !== "string") continue;
      (patch as Record<string, string | null>)[field] = raw;
      applied.push(field);
    }
  }

  if (applied.length === 0) return question;
  const prevEdited = Array.isArray(question.edited_fields) ? question.edited_fields : [];
  return {
    ...question,
    ...patch,
    edited_fields: [...new Set([...prevEdited, ...applied])],
    edited_at: edit.createdAt,
    preview_edit: true,
  };
}

/** 將未套用的 content_edits 欄位疊加到 QuestionMeta（目前僅 stem 可編輯） */
export function applyQuestionMetaEdit(
  meta: QuestionMeta,
  edit: PendingContentEdit,
): QuestionMeta {
  if (typeof edit.fields.stem !== "string") return meta;
  return { ...meta, stem: edit.fields.stem };
}

/** 將未套用的 content_edits 欄位疊加到 MockQuestion */
export function applyMockQuestionEdit(
  question: MockQuestion,
  edit: PendingContentEdit,
): MockQuestion {
  const requiredFields: readonly (EditableQuestionField & keyof MockQuestion)[] = [
    "stem",
    "option_a",
    "option_b",
    "option_c",
    "option_d",
    "answer",
  ];
  const optionalFields: readonly (EditableQuestionField & keyof MockQuestion)[] = [
    "key_point",
    "correct_reason",
    "wrong_options_reason",
    "extra_notes",
    "explanation_text",
  ];
  const patch: Partial<MockQuestion> = {};
  let examChanged = false;
  let explanationChanged = false;
  for (const field of requiredFields) {
    const raw = edit.fields[field];
    if (typeof raw === "string") {
      patch[field] = raw;
      examChanged = true;
    }
  }
  for (const field of optionalFields) {
    if (!(field in edit.fields)) continue;
    const raw = edit.fields[field];
    if (raw === null || typeof raw === "string") {
      (patch as Record<string, string | null>)[field] = raw;
      explanationChanged = true;
    }
  }
  if (!examChanged && !explanationChanged) return question;
  return examChanged ? { ...question, ...patch, preview_edit: true } : { ...question, ...patch };
}

/** 將未套用的 content_edits 欄位疊加到靜態 ComparisonTable（不變動原物件） */
export function applyTableEdit(
  table: ComparisonTable,
  edit: PendingContentEdit,
): ComparisonTable {
  const patch: Partial<ComparisonTable> = {};
  const applied: string[] = [];

  if ("title" in edit.fields && typeof edit.fields.title === "string") {
    patch.title = edit.fields.title;
    applied.push("title");
  }
  if ("reason" in edit.fields && (edit.fields.reason === null || typeof edit.fields.reason === "string")) {
    patch.reason = edit.fields.reason;
    applied.push("reason");
  }
  if ("headers" in edit.fields && isStringArray(edit.fields.headers)) {
    patch.headers = edit.fields.headers;
    applied.push("headers");
  }
  if ("rows" in edit.fields && isStringMatrix(edit.fields.rows)) {
    patch.rows = edit.fields.rows;
    applied.push("rows");
  }

  if (applied.length === 0) return table;
  const prevEdited = Array.isArray(table.edited_fields) ? table.edited_fields : [];
  return {
    ...table,
    ...patch,
    edited_fields: [...new Set([...prevEdited, ...applied])],
    edited_at: edit.createdAt,
  };
}

// ===== 單一請求內快取（只供管理者 dev mode 讀取 content_edits） =====

interface RequestEditsCache {
  byKey: Map<string, PendingContentEdit | null>;
  tableUnavailable: boolean;
}

const getEditsCache = cache(
  (): RequestEditsCache => ({
    byKey: new Map(),
    tableUnavailable: false,
  }),
);

/**
 * 查詢本頁用到的 target_id 尚未套用的修改（applied_at is null）。
 * - 同一請求內以 React cache() 去重，同 id 不重複查。
 * - 若 0019 尚未套用（42P01 / PGRST205），優雅退回空 Map，確保畫面不壞。
 */
export async function loadPendingEditsFromSupabase(
  kind: ContentEditKind,
  targetIds: string[],
): Promise<Map<string, PendingContentEdit>> {
  const result = new Map<string, PendingContentEdit>();
  if (targetIds.length === 0) return result;

  const store = getEditsCache();
  const uniqueIds = [...new Set(targetIds)];
  const missing: string[] = [];
  for (const id of uniqueIds) {
    const key = `${kind}:${id}`;
    if (store.byKey.has(key)) {
      const cached = store.byKey.get(key);
      if (cached) result.set(id, cached);
    } else if (!store.tableUnavailable) {
      missing.push(id);
    }
  }
  if (missing.length === 0) return result;

  try {
    const supabase = await createClient();
    const chunks: string[][] = [];
    for (let i = 0; i < missing.length; i += CHUNK_SIZE) {
      chunks.push(missing.slice(i, i + CHUNK_SIZE));
    }

    const responses = await Promise.all(
      chunks.map((chunk) =>
        supabase
          .from("content_edits")
          .select("target_id, fields, created_at")
          .eq("kind", kind)
          .is("applied_at", null)
          .in("target_id", chunk)
          .order("id", { ascending: true }),
      ),
    );

    for (const { data, error } of responses) {
      if (error) {
        if (isContentEditsTableMissingError(error)) {
          store.tableUnavailable = true;
          for (const id of missing) store.byKey.set(`${kind}:${id}`, null);
          return result;
        }
        console.warn("[content-edits] 讀取待套用修改失敗，已退回靜態內容：", error.message);
        return result;
      }

      for (const row of data ?? []) {
        const tid = typeof row.target_id === "string" ? row.target_id : null;
        if (!tid || !isPlainObject(row.fields)) continue;
        const key = `${kind}:${tid}`;
        const prev = store.byKey.get(key);
        const merged: PendingContentEdit = {
          fields: prev ? { ...prev.fields, ...row.fields } : { ...row.fields },
          createdAt:
            typeof row.created_at === "string"
              ? row.created_at
              : (prev?.createdAt ?? new Date().toISOString()),
        };
        store.byKey.set(key, merged);
        result.set(tid, merged);
      }
    }

    for (const id of missing) {
      const key = `${kind}:${id}`;
      if (!store.byKey.has(key)) store.byKey.set(key, null);
    }
  } catch (err) {
    console.warn("[content-edits] 讀取待套用修改發生例外，已退回靜態內容：", err);
  }

  return result;
}

/**
 * 管理者 dev mode 專用資料層（S1 P2，D5 新做法）：
 * 先讀靜態檔，再針對這次頁面實際用到的題號／表格 ID 查一次 content_edits（where applied_at is null）疊加。
 * 不再向 Supabase 讀 questions / tables_ 全文。
 */
export function createDevOverlaySource(
  base: ContentSource,
  loader: PendingEditLoader = loadPendingEditsFromSupabase,
): ContentSource {
  async function overlayQuestions(questions: Question[]): Promise<Question[]> {
    if (questions.length === 0) return questions;
    const edits = await loader(
      "question",
      questions.map((q) => q.id),
    );
    if (edits.size === 0) return questions;
    return questions.map((q) => {
      const edit = edits.get(q.id);
      return edit ? applyQuestionEdit(q, edit) : q;
    });
  }

  async function overlayTables(tables: ComparisonTable[]): Promise<ComparisonTable[]> {
    if (tables.length === 0) return tables;
    const edits = await loader(
      "table",
      tables.map((t) => t.id),
    );
    if (edits.size === 0) return tables;
    return tables.map((t) => {
      const edit = edits.get(t.id);
      return edit ? applyTableEdit(t, edit) : t;
    });
  }

  return {
    ...base,

    async getQuestionsByTopicIds(topicIds) {
      return overlayQuestions(await base.getQuestionsByTopicIds(topicIds));
    },

    async getQuestionsByIds(ids) {
      return overlayQuestions(await base.getQuestionsByIds(ids));
    },

    async getQuestionMetaByIds(ids) {
      const metas = await base.getQuestionMetaByIds(ids);
      if (metas.length === 0) return metas;
      const edits = await loader(
        "question",
        metas.map((m) => m.id),
      );
      if (edits.size === 0) return metas;
      return metas.map((m) => {
        const edit = edits.get(m.id);
        return edit ? applyQuestionMetaEdit(m, edit) : m;
      });
    },

    async getTablesForQuestions(questionIds) {
      const byQuestion = await base.getTablesForQuestions(questionIds);
      if (byQuestion.size === 0) return byQuestion;
      const tableIds = new Set<string>();
      for (const list of byQuestion.values()) {
        for (const t of list) tableIds.add(t.id);
      }
      const edits = await loader("table", [...tableIds]);
      if (edits.size === 0) return byQuestion;
      const next = new Map<string, ComparisonTable[]>();
      for (const [qid, list] of byQuestion.entries()) {
        next.set(
          qid,
          list.map((t) => {
            const edit = edits.get(t.id);
            return edit ? applyTableEdit(t, edit) : t;
          }),
        );
      }
      return next;
    },

    async getTable(tableId) {
      const table = await base.getTable(tableId);
      if (!table) return null;
      const edits = await loader("table", [table.id]);
      const edit = edits.get(table.id);
      return edit ? applyTableEdit(table, edit) : table;
    },

    async getAllTables() {
      return overlayTables(await base.getAllTables());
    },

    async getQuestionsForTable(tableId) {
      return overlayQuestions(await base.getQuestionsForTable(tableId));
    },

    async getQuestionsByDiseaseTag(tag, max) {
      return overlayQuestions(await base.getQuestionsByDiseaseTag(tag, max));
    },

    async getQuestionsForScope(scope) {
      return overlayQuestions(await base.getQuestionsForScope(scope));
    },

    async getExamPaperQuestions(paperKey) {
      const items = await base.getExamPaperQuestions(paperKey);
      if (!items || items.length === 0) return items;
      const overlaid = await overlayQuestions(items.map((item) => item.question));
      return items.map((item, idx) => ({
        question: overlaid[idx],
        images: item.images,
      }));
    },

    async getMockExamPaper(paper, groupId) {
      const questions = await base.getMockExamPaper(paper, groupId);
      if (questions.length === 0) return questions;
      const edits = await loader(
        "question",
        questions.map((q) => q.id),
      );
      if (edits.size === 0) return questions;
      return questions.map((q) => {
        const edit = edits.get(q.id);
        return edit ? applyMockQuestionEdit(q, edit) : q;
      });
    },
  };
}
