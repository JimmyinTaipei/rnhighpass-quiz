import { cache } from "react";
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
  requireAi = false,
) {
  const session = await access();
  if (
    !session ||
    !session.rights.canUseNotesScope(scope) ||
    (requireAi && (scope !== "question" || !session.rights.canUseAiScope(scope)))
  ) return { ok: false, reason: "not_allowed" } as const;
  return run(notesDb(), session.user.id);
}

// 只供收藏本／設定管理本人既有資料。題卡、寫入及 AI 一律走 withNotes。
// 是否已有資料直接使用同一筆 SQL 的結果，避免額外查詢或信任客戶端。
export async function withManagedNotes<T>(
  scope: NoteScope,
  run: (
    db: D1Database,
    user: string,
    rights: ReturnType<typeof permissions>,
    canRead: (hasOwnData: boolean) => boolean,
  ) => Promise<T>,
) {
  const session = await access();
  if (!session) return { ok: false, reason: "not_allowed" } as const;
  const { rights, user } = session;
  return run(notesDb(), user.id, rights, (hasOwnData) =>
    rights.canUseNotesScope(scope) || rights.canReadClosedData(scope, hasOwnData),
  );
}
