import { verifyExpectedFormUser } from "../account-guard";
import { getCurrentUser } from "../data";
import { getDevMode } from "../dev-mode";
import { notesDb } from "../notes/db";
import { isMockOnly } from "../site-mode";
import { COMMENTS_PUBLIC } from "./config";

export async function canModerate() {
  return !isMockOnly() && await getDevMode();
}

export async function commentsEnabled() {
  return !isMockOnly() && (COMMENTS_PUBLIC || await getDevMode());
}

export async function withCommentUser<T>(
  expected: string,
  run: (db: D1Database, user: { id: string; user_metadata?: Record<string, unknown> }) => Promise<T>,
) {
  if (!(await commentsEnabled())) return { ok: false, reason: "目前未開放留言" } as const;
  const user = await getCurrentUser();
  if (!user || !verifyExpectedFormUser(user.id, expected).ok) {
    return { ok: false, reason: "登入狀態已變更，請重新整理後再試" } as const;
  }
  return run(notesDb(), user);
}
