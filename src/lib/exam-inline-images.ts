/**
 * C01：題目與選項行內掃描圖網址與重試狀態純函式（供 ExamImage、RichText、QuestionCard、QuestionView 與單元測試共用）。
 */

export interface FailedInlineImage {
  src: string;
  alt: string;
}

export function examImageSrc(filename: string): string {
  return `/exam-images/${encodeURIComponent(filename)}`;
}

export function buildExamImageSrc(src: string, attempt: number): string {
  return attempt > 0 ? `${src}${src.includes("?") ? "&" : "?"}retry=${attempt}` : src;
}

/** 更新某個選項中載入失敗的行內圖片清單 */
export function updateFailedInlineImages(
  current: Readonly<Record<string, FailedInlineImage[]>>,
  optionKey: string,
  image: FailedInlineImage,
  failed: boolean,
): Record<string, FailedInlineImage[]> {
  const existing = current[optionKey] ?? [];
  if (failed) {
    if (existing.some((item) => item.src === image.src)) return current as Record<string, FailedInlineImage[]>;
    return { ...current, [optionKey]: [...existing, image] };
  }
  if (!existing.some((item) => item.src === image.src)) return current as Record<string, FailedInlineImage[]>;
  const remaining = existing.filter((item) => item.src !== image.src);
  if (remaining.length === 0) {
    const next = { ...current };
    delete next[optionKey];
    return next;
  }
  return { ...current, [optionKey]: remaining };
}

/** 重試某個選項所有破圖行內圖：遞增對應圖片 attempt 並清除該選項破圖紀錄 */
export function retryOptionInlineImages(
  failedByOption: Readonly<Record<string, FailedInlineImage[]>>,
  retryAttempts: Readonly<Record<string, number>>,
  optionKey: string,
): {
  failedByOption: Record<string, FailedInlineImage[]>;
  retryAttempts: Record<string, number>;
} {
  const failedList = failedByOption[optionKey];
  if (!failedList || failedList.length === 0) {
    return {
      failedByOption: failedByOption as Record<string, FailedInlineImage[]>,
      retryAttempts: retryAttempts as Record<string, number>,
    };
  }
  const nextAttempts = { ...retryAttempts };
  for (const img of failedList) {
    nextAttempts[img.src] = (nextAttempts[img.src] ?? 0) + 1;
  }
  const nextFailed = { ...failedByOption };
  delete nextFailed[optionKey];
  return { failedByOption: nextFailed, retryAttempts: nextAttempts };
}
