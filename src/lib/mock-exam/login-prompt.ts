// 歷年考題模擬考（主站）開始前的「登入可儲存作答紀錄」提示：每台裝置只跳一次，屬裝置偏好（批次 26）

export const MOCK_LOGIN_PROMPT_STORAGE_KEY = "mock-exam:login-prompt-seen:v1";

let seenInMemory = false;

/** 這台裝置是否已看過登入提示（無痕或讀不到 storage 時，只以本次載入記憶體為準） */
export function hasSeenMockLoginPrompt(): boolean {
  if (seenInMemory) return true;
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(MOCK_LOGIN_PROMPT_STORAGE_KEY) !== null;
  } catch {
    return false;
  }
}

export function markMockLoginPromptSeen(): void {
  seenInMemory = true;
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(MOCK_LOGIN_PROMPT_STORAGE_KEY, "1");
  } catch {
    // 儲存空間受限時，本次載入內不再重複跳
  }
}
