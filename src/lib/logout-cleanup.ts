import { clearKeyAndCaches } from "./ai/key-store";
import { clearOutbox, type StorageLike } from "./answer-outbox";
import { clearUserMockExamStorage, type KeyedStorageLike } from "./mock-exam/session";
import { clearResumableQuiz } from "./quiz-resume";
import { resetChainUserState } from "./chain-store";
import { clearReadingPositions } from "./reading-position";
import { clearRecentQuizzes } from "./recent-quiz";

export const LOCAL_ACTIVITY_CLEARED_EVENT = "rnhighpass:local-activity-cleared";

/**
 * 登出時應清除的「未按 userId 分開」個人活動 localStorage 鍵：
 * - quiz:last-chapter:v1、quiz:last-paper:v1（最近做過的章節／考卷）
 * - reading:position（上次閱讀章節位置）
 * - search:recent:v1（最近搜尋詞）
 * - practice:last:v1（刷題頁上次出題設定；一併清掉舊／規格名 practice:setup:v1）
 *
 * 刻意保留：
 * - answers:outbox:v1:<userId>、mock-exam:*:<userId>:*（已按帳號區隔，避免遺失待補送作答與進行中模擬考）
 * - prefs:v1、theme、qscope、kb:basics-mode、login_hints:v1、各式 dismissed 提示（屬於裝置偏好）
 */
export const LOGOUT_CLEAR_LOCAL_KEYS = [
  "quiz:last-chapter:v1",
  "quiz:last-paper:v1",
  "reading:position",
  "search:recent:v1",
  "practice:last:v1",
  "practice:setup:v1",
] as const;

/**
 * 登出時應清除的個人活動 sessionStorage 鍵：
 * - search:return:v2（搜尋頁返回狀態；一併清掉舊／規格名 search:return:v1）
 */
export const LOGOUT_CLEAR_SESSION_KEYS = [
  "search:return:v2",
  "search:return:v1",
  "reading:back-views:v1",
  "chain:order-seeds",
  "reading:school:v1",
  "reading:chapter-back:v1",
] as const;

export interface RemovableStorageLike {
  removeItem(key: string): void;
  readonly length?: number;
  key?(index: number): string | null;
}

const READING_CHAPTER_PREFIX = "reading:chapter:v1:";

function clearReadingChapterPrefix(storage: RemovableStorageLike | null | undefined) {
  if (!storage) return;
  try {
    const keys: string[] = [];
    if (typeof storage.length === "number" && typeof storage.key === "function") {
      for (let i = 0; i < storage.length; i++) {
        const k = storage.key(i);
        if (k && k.startsWith(READING_CHAPTER_PREFIX)) keys.push(k);
      }
    } else {
      for (const k of Object.keys(storage)) {
        if (k.startsWith(READING_CHAPTER_PREFIX)) keys.push(k);
      }
    }
    for (const k of keys) storage.removeItem(k);
  } catch {
    // ignore
  }
}

export function clearLocalActivityOnLogout(options?: {
  localStorage?: RemovableStorageLike | null;
  sessionStorage?: RemovableStorageLike | null;
}) {
  const result = clearKeyAndCaches(options ? options.localStorage ?? null : undefined);
  if (options) {
    for (const key of LOGOUT_CLEAR_LOCAL_KEYS) {
      try {
        options.localStorage?.removeItem(key);
      } catch {
        // ignore
      }
    }
    clearReadingChapterPrefix(options.localStorage);
    for (const key of LOGOUT_CLEAR_SESSION_KEYS) {
      try {
        options.sessionStorage?.removeItem(key);
      } catch {
        // ignore
      }
    }
    return result;
  }

  if (typeof window === "undefined") return result;

  // 先走各 store 自己的 clear，立即通知 useSyncExternalStore 訂閱元件（首頁繼續、繼續閱讀等）
  resetChainUserState();
  clearRecentQuizzes();
  clearReadingPositions();

  try {
    for (const key of LOGOUT_CLEAR_LOCAL_KEYS) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // 無痕視窗或停用 storage 時略過
  }

  try {
    for (const key of LOGOUT_CLEAR_SESSION_KEYS) {
      window.sessionStorage.removeItem(key);
    }
  } catch {
    // ignore
  }

  try {
    window.dispatchEvent(new Event(LOCAL_ACTIVITY_CLEARED_EVENT));
  } catch {
    // ignore
  }
  return result;
}

/**
 * 清除目前分頁自己的 sessionStorage 活動鍵並通知本分頁記憶體（搜尋近期紀錄、閱讀位置、進度快取等），
 * 供其他分頁收到跨分頁登出／換帳號通知時呼叫，不重複寫刪共用 localStorage 鍵。
 */
export function clearTabActivityOnAccountChange(options?: {
  sessionStorage?: RemovableStorageLike | null;
}): void {
  if (options) {
    for (const key of LOGOUT_CLEAR_SESSION_KEYS) {
      try {
        options.sessionStorage?.removeItem(key);
      } catch {
        // ignore
      }
    }
    return;
  }

  if (typeof window === "undefined") return;

  resetChainUserState();
  clearRecentQuizzes();
  clearReadingPositions();

  try {
    for (const key of LOGOUT_CLEAR_SESSION_KEYS) {
      window.sessionStorage.removeItem(key);
    }
  } catch {
    // ignore
  }

  try {
    window.dispatchEvent(new Event(LOCAL_ACTIVITY_CLEARED_EVENT));
  } catch {
    // ignore
  }
}

/**
 * 共用電腦登出時可選：一併清除該帳號留在本機的待補送作答佇列、模擬考存檔與入帳旗標。
 * 不影響其他帳號與未登入 guest 存檔。
 */
export function clearUserDeviceAnswersOnLogout(
  userId: string | null | undefined,
  storage?: (StorageLike & KeyedStorageLike) | null,
): void {
  if (!userId || !userId.trim()) return;
  clearOutbox(userId, storage);
  clearUserMockExamStorage(userId, storage);
  clearResumableQuiz(userId, { storage });
}
