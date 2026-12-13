import { AI_PUBLIC, AI_SCOPE_PUBLIC, type AiScope } from "../ai/config";
import { isMockOnly } from "../site-mode";
import { NOTES_PUBLIC, NOTES_SCOPE_PUBLIC, type NoteScope } from "./config";

type Flags = {
  notes: boolean;
  ai: boolean;
  noteScopes: Record<NoteScope, boolean>;
  aiScopes: Record<AiScope, boolean>;
};
const flags: Flags = {
  notes: NOTES_PUBLIC,
  ai: AI_PUBLIC,
  noteScopes: NOTES_SCOPE_PUBLIC,
  aiScopes: AI_SCOPE_PUBLIC,
};

type Viewer = { userId: string | null; admin: boolean; devMode: boolean };

export function permissions(viewer?: Viewer, mock = isMockOnly(), config = flags) {
  const signedIn = !mock && !!viewer?.userId;
  const dev = signedIn && viewer.admin && viewer.devMode;
  const notePublic = (scope: NoteScope) => !mock && config.notes && config.noteScopes[scope];
  const aiPublic = (scope: AiScope) => notePublic(scope) && config.ai && config.aiScopes[scope];
  const anyNotesPublic = (Object.keys(config.noteScopes) as NoteScope[]).some(notePublic);
  const anyAiPublic = (Object.keys(config.aiScopes) as AiScope[]).some(aiPublic);

  return {
    anyNotesPublic,
    anyAiPublic,
    canUseAnyNotes: signedIn && (dev || anyNotesPublic),
    canUseAnyAi: signedIn && (dev || anyAiPublic),
    showLogin: (scope: NoteScope) => !signedIn && notePublic(scope),
    canUseNotesScope: (scope: NoteScope) => signedIn && (dev || notePublic(scope)),
    canUseAiScope: (scope: AiScope) => signedIn && (dev || aiPublic(scope)),
    // 預留給收藏本讀取、匯出、刪除。是否有該來源資料須由伺服器確認，待核准才接上 action。
    canReadClosedData: (scope: NoteScope, hasOwnData: boolean) =>
      signedIn && !dev && !notePublic(scope) && hasOwnData,
  };
}
