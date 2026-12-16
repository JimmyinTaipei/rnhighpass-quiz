"use server";

import { notesDb } from "../notes/db";
import { resolveTarget } from "../notes/targets";
import { commentsEnabled, withCommentUser } from "./access";
import { COMMENT_LIMIT, kinds, reasons, type Kind, type Reason } from "./config";
import { deleteOwnComment, flag, questionComments, seenQuery, setVote, submitComment, unreadReplies } from "./repo";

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

export async function addComment(target: string, body: string, expected: string, kind: Kind = "question") {
  return withCommentUser(expected, async (db, user) => {
    if (typeof body !== "string" || !body.trim() || Array.from(body).length > COMMENT_LIMIT) {
      return { ok: false, reason: "請輸入 1 至 500 字的留言" } as const;
    }
    if (typeof kind !== "string" || !Object.hasOwn(kinds, kind)) return invalid;
    if (!(await resolveTarget("question", target))) return invalid;
    const added = await submitComment(db, target, user.id, user.email, body.trim(), kind);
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

export async function voteComment(id: string, on: boolean, expected: string) {
  return withCommentUser(expected, async (db, user) => {
    if (typeof id !== "string" || id.length !== 36 || typeof on !== "boolean" ||
        !(await setVote(db, user.id, id, on))) {
      return { ok: false, reason: "無法重複按讚或按自己的留言，請重新讀取" } as const;
    }
    return { ok: true } as const;
  });
}

export async function flagComment(id: string, reason: Reason, expected: string) {
  return withCommentUser(expected, async (db, user) => {
    if (typeof id !== "string" || id.length !== 36 || typeof reason !== "string" || !Object.hasOwn(reasons, reason) ||
        !(await flag(db, user.id, id, reason))) {
      return { ok: false, reason: "無法檢舉。每則限一次，每天最多 20 次，請重新讀取" } as const;
    }
    return { ok: true } as const;
  });
}

export async function getReplyNotices(expected: string) {
  return withCommentUser(expected, async (db, user) =>
    ({ ok: true, items: await unreadReplies(db, user.id) }) as const);
}

export async function readReply(id: string, version: number, expected: string) {
  return withCommentUser(expected, async (db, user) => {
    if (typeof id !== "string" || id.length !== 36 || !Number.isSafeInteger(version)) return invalid;
    await seenQuery(db, user.id, id, version).all();
    return { ok: true } as const;
  });
}
