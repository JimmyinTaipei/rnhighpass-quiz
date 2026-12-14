import { cache } from "react";
import { ACCOUNT_CHANGED_REASON, verifyExpectedNoteUser } from "../account-guard";
import { getDevMode } from "../dev-mode";
import { getCurrentUser } from "../data";
import { isMockOnly } from "../site-mode";
import type { NoteScope } from "./config";
import { permissions } from "./permissions";
import { notesDb } from "./db";

const currentUser = cache(getCurrentUser);

// 使用伺服器認證的身分。getDevMode 本身會驗證管理員，不能只靠 cookie。
const access = cache(async () => {
  if (isMockOnly()) return null;
  const dev = await getDevMode();
  const user = await currentUser();
  if (!user) return null;
  return { user, rights: permissions({ userId: user.id, admin: dev, devMode: dev }) };
});

export async function canUseNotesScope(scope: NoteScope) {
  return (await access())?.rights.canUseNotesScope(scope) ?? false;
}

export async function canUseAnyNotes() {
  if (isMockOnly()) return false;
  if (!permissions().anyNotesPublic && !(await getDevMode())) return false;
  return (await access())?.rights.canUseAnyNotes ?? false;
}

export async function withNotes<T>(
  scope: NoteScope,
  run: (db: D1Database, user: string) => Promise<T>,
  requireAi: boolean | "question" = false,
  expectedUserId?: string | null,
) {
  const session = await access();
  if (!session) return { ok: false, reason: "not_allowed" } as const;
  if (expectedUserId !== undefined) {
    const guard = verifyExpectedNoteUser(session.user.id, expectedUserId);
    if (!guard.ok) return { ok: false, reason: ACCOUNT_CHANGED_REASON } as const;
  }
  if (
    !session.rights.canUseNotesScope(scope) ||
    (requireAi === true && (scope !== "question" || !session.rights.canUseAiScope(scope))) ||
    (requireAi === "question" && !session.rights.canUseAiScope("question"))
  ) return { ok: false, reason: "not_allowed" } as const;
  return run(notesDb(), session.user.id);
}

// 僅確認主站與登入身分。摘要須分別檢查來源，管理舊資料以 SQL 限本人。
// 讀取單目標、寫入和 AI 仍須走 withNotes。
export async function withNotesAccount<T>(
  run: (db: D1Database, user: string, rights: ReturnType<typeof permissions>) => Promise<T>,
  expectedUserId?: string | null,
) {
  const session = await access();
  if (!session) return { ok: false, reason: "not_allowed" } as const;
  if (expectedUserId !== undefined) {
    const guard = verifyExpectedNoteUser(session.user.id, expectedUserId);
    if (!guard.ok) return { ok: false, reason: ACCOUNT_CHANGED_REASON } as const;
  }
  return run(notesDb(), session.user.id, session.rights);
}
