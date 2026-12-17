"use server";

import { commentError, googleName } from "./validation";
import { notesDb } from "../notes/db";
import { resolveTarget } from "../notes/targets";
import { commentsEnabled, withCommentUser } from "./access";
import { subkinds, type Subkind, kinds, reasons, type Kind, type Reason } from "./config";
import { commentCounts, changeOwnComment, flag, questionComments, seenQuery, setVote, submitComment, unreadReplies } from "./repo";

const invalid = { ok: false, reason: "找不到這道題目，請重新整理後再試" } as const;

export async function getComments(target: string, expected: string | null) {
  if (typeof target !== "string" || !/^[\w-]{1,80}$/.test(target)) return invalid;
  if (expected === null) {
    if (!(await commentsEnabled())) return { ok: false, reason: "目前未開放留言" } as const;
    return { ok: true, ...await questionComments(notesDb(), target, null) } as const;
  }
  return withCommentUser(expected, async (db, user) =>
    ({ ok: true, ...await questionComments(db, target, user.id) }) as const);
}

export async function getCommentCounts(targets: string[]) {
  if (!Array.isArray(targets) || !targets.length || targets.length > 100 ||
      targets.some(t => typeof t !== "string" || !/^[\w-]{1,80}$/.test(t)) || !(await commentsEnabled())) return null;
  return commentCounts(notesDb(), [...new Set(targets)]);
}

export async function addComment(target: string, body: string, expected: string, kind: Kind = "supplement",
  subkind: Subkind | null = null, anonymous = true) {
  return withCommentUser(expected, async (db, user) => {
    const error = commentError(body);
    if (error) return { ok: false, reason: error } as const;
    if (typeof kind !== "string" || !Object.hasOwn(kinds, kind) || typeof anonymous !== "boolean" ||
        (subkind !== null && (kind !== "supplement" || typeof subkind !== "string" || !Object.hasOwn(subkinds, subkind)))) {
      return { ok: false, reason: "請重新選擇留言類型與匿名設定" } as const;
    }
    const name = anonymous ? null : googleName(user.user_metadata);
    if (!anonymous && !name) return { ok: false, reason: "你的帳號沒有名稱，只能匿名" } as const;
    if (!(await resolveTarget("question", target))) return invalid;
    const reason = await submitComment(db, target, user.id, body.trim(), kind, subkind, name);
    if (reason) return { ok: false, reason } as const;
    return { ok: true } as const;
  });
}

export async function anonymizeComment(id: string, expected: string) {
  return editOwn(id, expected, false);
}

export async function deleteComment(id: string, expected: string) {
  return editOwn(id, expected, true);
}

function editOwn(id: string, expected: string, remove: boolean) {
  return withCommentUser(expected, async (db, user) => {
    if (typeof id !== "string" || id.length !== 36 || !(await changeOwnComment(db, user.id, id, remove))) {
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
