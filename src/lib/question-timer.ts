// 單題作答計時器（純類別，支援 visibilitychange 暫停、切題累計、送出凍結、300 秒封頂）。
// 供 ChapterQuizRunner 使用，也能在單元測試裡用假時間直接驗證。

import { clampAnswerSecondsFromMs } from "./answer-marks";

export class QuestionTimer {
  private accumulatedMs = new Map<string, number>();
  private frozen = new Set<string>();
  private activeId: string | null = null;
  private startedAt: number | null = null;
  private paused = false;

  private flushActive(now: number): void {
    if (!this.activeId || this.startedAt === null || this.paused || this.frozen.has(this.activeId)) {
      return;
    }
    const delta = Math.max(0, now - this.startedAt);
    if (delta > 0) {
      this.accumulatedMs.set(this.activeId, (this.accumulatedMs.get(this.activeId) ?? 0) + delta);
    }
    this.startedAt = now;
  }

  /** 切換到指定題目（或剛載入第一題） */
  enter(questionId: string | null, now = Date.now()): void {
    this.flushActive(now);
    this.activeId = questionId;
    if (questionId && !this.paused && !this.frozen.has(questionId)) {
      this.startedAt = now;
    } else {
      this.startedAt = null;
    }
  }

  /** 切到別的分頁或手機鎖屏時暫停累計 */
  pause(now = Date.now()): void {
    if (this.paused) return;
    this.flushActive(now);
    this.paused = true;
    this.startedAt = null;
  }

  /** 回到前景時繼續累計 */
  resume(now = Date.now()): void {
    if (!this.paused) return;
    this.paused = false;
    if (this.activeId && !this.frozen.has(this.activeId)) {
      this.startedAt = now;
    }
  }

  /** 題目送出（或按「不會，看答案」）當下凍結該題計時，並回傳 0–300 秒 */
  freeze(questionId: string, now = Date.now()): number {
    if (this.activeId === questionId) {
      this.flushActive(now);
      this.startedAt = null;
    }
    this.frozen.add(questionId);
    return clampAnswerSecondsFromMs(this.accumulatedMs.get(questionId) ?? 0);
  }

  /** 取得指定題目目前累計的秒數（0–300）；交卷後顯示模式交卷／離開時使用 */
  getSeconds(questionId: string, now = Date.now()): number {
    let ms = this.accumulatedMs.get(questionId) ?? 0;
    if (
      this.activeId === questionId &&
      this.startedAt !== null &&
      !this.paused &&
      !this.frozen.has(questionId)
    ) {
      ms += Math.max(0, now - this.startedAt);
    }
    return clampAnswerSecondsFromMs(ms);
  }

  /** 重測一次時清空全部狀態 */
  reset(firstQuestionId: string | null = null, now = Date.now()): void {
    this.accumulatedMs.clear();
    this.frozen.clear();
    this.activeId = null;
    this.startedAt = null;
    this.paused = false;
    if (firstQuestionId) {
      this.enter(firstQuestionId, now);
    }
  }
}
