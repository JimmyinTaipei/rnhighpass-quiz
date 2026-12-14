"use client";

import { useState, type CSSProperties } from "react";
import { ImageOff, RotateCcw } from "lucide-react";
import { Button, FOCUS } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

interface ExamImageProps {
  src: string;
  alt: string;
  className?: string;
  style?: CSSProperties;
  /** 行內圖片（選項內嵌掃描圖）使用精簡降級樣式 */
  inline?: boolean;
}

/**
 * 題目與選項附圖共用元件（靜態 P1-3）：
 * - 補齊 loading="lazy" 與 decoding="async"
 * - 破圖時顯示降級提示與「重試」按鈕，不留破圖空框
 */
export function ExamImage({ src, alt, className, style, inline = false }: ExamImageProps) {
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const retry = () => {
    setFailed(false);
    setAttempt((n) => n + 1);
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
          <button
            type="button"
            onClick={retry}
            className={cn(
              "inline-flex items-center gap-0.5 rounded-chip px-1 font-medium text-blue-deep underline underline-offset-2 hover:opacity-80",
              FOCUS,
            )}
          >
            重試
          </button>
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

  const effectiveSrc = attempt > 0 ? `${src}${src.includes("?") ? "&" : "?"}retry=${attempt}` : src;

  return (
    // eslint-disable-next-line @next/next/no-img-element -- 考卷掃描圖尺寸不固定，不走 next/image 裁切
    <img
      key={`${src}:${attempt}`}
      src={effectiveSrc}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={className}
      style={style}
    />
  );
}
