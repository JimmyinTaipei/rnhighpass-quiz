"use server";

import { notesDb } from "../notes/db";
import { resolveTarget } from "../notes/targets";
import { commentsEnabled, withCommentUser } from "./access";
import { COMMENT_LIMIT } from "./config";
import { deleteOwnComment, questionComments, submitComment } from "./repo";

const invalid = { ok: false, reason: "找不到這道題目，請重新整理後再試" } as const;

export async function getComments(target: string, expected: string | null) {
  if (typeof target !== "string" || !/^[\w-]{1,80}$/.test(target)) return invalid;
  if (expected === null) {
    if (!(await commentsEnabled())) return { ok: false, reason: "目前未開放留言" } as const;
    return { ok: true, items: await questionComments(notesDb(), target, null) } as const;
  }
  return withCommentUser(expected, async (db, user) =>
    ({ ok: true, items: await questionComments(db, target, user.id) }) as const);
}

export async function addComment(target: string, body: string, expected: string) {
  return withCommentUser(expected, async (db, user) => {
    if (typeof body !== "string" || !body.trim() || Array.from(body).length > COMMENT_LIMIT) {
      return { ok: false, reason: "請輸入 1 至 500 字的留言" } as const;
    }
    if (!(await resolveTarget("question", target))) return invalid;
    const added = await submitComment(db, target, user.id, user.email, body.trim());
    if (!added) return { ok: false, reason: "同一題請間隔 1 分鐘，每天最多 20 則。請稍後再試" } as const;
    return { ok: true } as const;
  });
}

export async function deleteComment(id: string, expected: string) {
  return withCommentUser(expected, async (db, user) => {
    if (typeof id !== "string" || id.length !== 36 || !(await deleteOwnComment(db, user.id, id))) {
      return { ok: false, reason: "找不到這則留言，請重新整理後再試" } as const;
    }
    return { ok: true } as const;
  });
}
