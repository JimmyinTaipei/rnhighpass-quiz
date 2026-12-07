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
 * - guest-plan:*（維持現狀）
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
] as const;

export interface RemovableStorageLike {
  removeItem(key: string): void;
}

export function clearLocalActivityOnLogout(options?: {
  localStorage?: RemovableStorageLike | null;
  sessionStorage?: RemovableStorageLike | null;
}): void {
  if (options) {
    for (const key of LOGOUT_CLEAR_LOCAL_KEYS) {
      try {
        options.localStorage?.removeItem(key);
      } catch {
        // ignore
      }
    }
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

  // 先走各 store 自己的 clear，立即通知 useSyncExternalStore 訂閱元件（首頁繼續、繼續閱讀等）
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
}
