"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ImageOff, RotateCcw } from "lucide-react";
import { Button, FOCUS } from "@/components/ui/primitives";
import { buildExamImageSrc } from "@/lib/exam-inline-images";
import { cn } from "@/lib/utils";

export { buildExamImageSrc };

interface ExamImageProps {
  src: string;
  alt: string;
  className?: string;
  style?: CSSProperties;
  /** 行內圖片（選項內嵌掃描圖）使用精簡降級樣式 */
  inline?: boolean;
  /** C01：移出重試按鈕至外層同列，不在 radio 按鈕內巢狀放 <button> */
  externalRetry?: boolean;
  /** 外部控制的重試次數（遞增即重新載入） */
  retryAttempt?: number;
  /** 回報圖片載入失敗或恢復成功 */
  onFailedChange?: (failed: boolean) => void;
}

/**
 * 題目與選項附圖共用元件（靜態 P1-3／C01）：
 * - 補齊 loading="lazy" 與 decoding="async"
 * - 破圖時顯示降級提示與「重試」按鈕，不留破圖空框
 * - 選項內行內圖（externalRetry）只顯示純文字狀態，將「重試圖片」移出選項按鈕外，防止誤觸作答
 */
export function ExamImage({
  src,
  alt,
  className,
  style,
  inline = false,
  externalRetry = false,
  retryAttempt,
  onFailedChange,
}: ExamImageProps) {
  const [internalAttempt, setInternalAttempt] = useState(0);
  const effectiveAttempt = retryAttempt ?? internalAttempt;
  const attemptKey = `${src}:${effectiveAttempt}`;
  const [failedKey, setFailedKey] = useState<string | null>(null);
  const failed = failedKey === attemptKey;
  const imgRef = useRef<HTMLImageElement>(null);
  const onFailedChangeRef = useRef(onFailedChange);
  useEffect(() => {
    onFailedChangeRef.current = onFailedChange;
  }, [onFailedChange]);
  useEffect(() => {
    if (failed) return;
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth === 0) {
      setFailedKey(attemptKey);
      onFailedChangeRef.current?.(true);
    }
  }, [attemptKey, failed]);

  const retry = () => {
    setFailedKey(null);
    setInternalAttempt((n) => n + 1);
    onFailedChange?.(false);
  };

  if (failed) {
    if (inline) {
      return (
        <span
          role="status"
          className="mx-1 inline-flex items-center gap-1.5 rounded-chip border border-line bg-inset px-2 py-0.5 align-middle text-meta text-ink-muted"
        >
          <ImageOff size={13} aria-hidden className="shrink-0" />
          <span>圖片載入失敗</span>
          {!externalRetry && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                retry();
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.stopPropagation();
                }
              }}
              className={cn(
                "inline-flex items-center gap-0.5 rounded-chip px-1 font-medium text-blue-deep underline underline-offset-2 hover:opacity-80",
                FOCUS,
              )}
            >
              重試
            </button>
          )}
        </span>
      );
    }

    return (
      <div
        role="status"
        className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-btn border border-line bg-inset px-4 py-3 text-meta text-ink-muted"
      >
        <span className="inline-flex items-center gap-2">
          <ImageOff size={16} aria-hidden className="shrink-0" />
          <span>題目附圖暫時無法載入，請確認網路連線後再試</span>
        </span>
        <Button type="button" variant="gray" size="md" icon={RotateCcw} onClick={retry}>
          重試
        </Button>
      </div>
    );
  }

  const effectiveSrc = buildExamImageSrc(src, effectiveAttempt);

  return (
    // eslint-disable-next-line @next/next/no-img-element -- 考卷掃描圖尺寸不固定，不走 next/image 裁切
    <img
      ref={imgRef}
      key={attemptKey}
      src={effectiveSrc}
      alt={alt}
      loading="lazy"
      decoding="async"
      onLoad={() => {
        if (failedKey !== null) setFailedKey(null);
        onFailedChange?.(false);
      }}
      onError={() => {
        setFailedKey(attemptKey);
        onFailedChange?.(true);
      }}
      className={className}
      style={style}
    />
  );
}
