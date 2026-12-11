"use client";

import { useRef } from "react";
import { Check } from "lucide-react";
import {
  ERROR_REASON_OPTIONS,
  MARK_REASONS_MASK,
  hasReasonBit,
  hasSlipMark,
  toggleReasonMark,
  toggleSlipMark,
} from "@/lib/answer-marks";
import { FOCUS } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

export interface ErrorMarkBarProps {
  /** 目前標記位元旗標 */
  marks: number;
  /** 點擊任一錯因或手滑點錯時回傳新的 bitmask */
  onChange: (nextMarks: number) => void;
  /** 是否顯示「手滑點錯」（按「不會，看答案」時不顯示） */
  allowSlip?: boolean;
  /** 是否為舊錯題（累計答錯 ≥ 2），影響手滑點錯後的提示文字 */
  isOldMistake?: boolean;
  disabled?: boolean;
  className?: string;
}

const pillBase =
  "relative inline-flex min-h-8 items-center gap-1 rounded-full px-3 py-1 text-meta whitespace-nowrap transition-[background-color,border-color,color,opacity] duration-(--dur-fast) after:absolute after:inset-x-0 after:-inset-y-1.5 after:content-[''] disabled:cursor-not-allowed disabled:opacity-50";

/**
 * 錯在哪？4 個錯因（可複選）＋ 細分隔線 ＋「手滑點錯」（與錯因互斥、原地切換並可再按一次復原）。
 * 依 docs/archive/specs-2026-12/w1-error-marking-plan.md 第五節實作，全部採用全站設計 token。
 */
export function ErrorMarkBar({
  marks,
  onChange,
  allowSlip = true,
  isOldMistake = false,
  disabled = false,
  className,
}: ErrorMarkBarProps) {
  const slipOn = hasSlipMark(marks);
  // 批次 32b #7：按「手滑點錯」會清掉已選的錯因；先記住，再按一次復原時還回去（只存在這個畫面，不寫入資料庫）
  const stashedReasons = useRef(0);
  const toggleSlip = () => {
    if (slipOn) {
      const restored = toggleSlipMark(marks) | stashedReasons.current;
      stashedReasons.current = 0;
      onChange(restored);
    } else {
      stashedReasons.current = marks & MARK_REASONS_MASK;
      onChange(toggleSlipMark(marks));
    }
  };

  return (
    <div
      role="group"
      aria-label="錯題原因標記"
      className={cn("rounded-btn border border-line bg-inset px-3.5 py-3", className)}
    >
      <p className="mb-2 text-meta text-ink">錯在哪？可複選，也可以不選</p>
      <div className="flex flex-wrap items-center gap-2">
        {ERROR_REASON_OPTIONS.map((opt) => {
          const active = hasReasonBit(marks, opt.bit);
          return (
            <button
              key={opt.bit}
              type="button"
              disabled={disabled}
              aria-pressed={active}
              onClick={() => onChange(toggleReasonMark(marks, opt.bit))}
              className={cn(
                pillBase,
                FOCUS,
                active
                  ? "border border-blue-deep bg-blue-deep font-medium text-on-deep"
                  : "border border-line bg-card text-ink hover:bg-hover",
                slipOn && !active && "opacity-45 hover:opacity-80",
              )}
            >
              {active && <Check size={13} aria-hidden className="shrink-0" />}
              {opt.label}
            </button>
          );
        })}

        {allowSlip && (
          <>
            <span aria-hidden className="mx-0.5 hidden h-4 w-px bg-line sm:inline-block" />
            <button
              type="button"
              disabled={disabled}
              aria-pressed={slipOn}
              onClick={toggleSlip}
              className={cn(
                pillBase,
                FOCUS,
                slipOn
                  ? "border border-blue-deep bg-blue-deep font-medium text-on-deep"
                  : "border border-dashed border-line-strong bg-transparent text-ink-muted hover:bg-hover hover:text-ink",
              )}
            >
              {slipOn && <Check size={13} aria-hidden className="shrink-0" />}
              手滑點錯
            </button>
          </>
        )}
      </div>

      {allowSlip && slipOn && (
        <p role="status" className="mt-2 text-right text-meta text-ink">
          {isOldMistake
            ? "已移出錯題本・複習排程保留。再按一次「手滑點錯」復原"
            : "已移出錯題本。再按一次「手滑點錯」復原"}
        </p>
      )}
    </div>
  );
}
