"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface Day {
  day: string;
  label: string;
  correct: number;
  wrong: number;
}

// 答對用品牌藍而不是綠：綠/紅對紅綠色盲幾乎無法分辨(驗證 ΔE 2.1)，藍/紅是 19.5
// 直接寫底層 CSS 變數（非 @theme inline 別名），深色模式覆寫 [data-ui="apple"] 時才會即時更新
const CORRECT = "var(--color-accent)";
const WRONG = "var(--color-incorrect)";
const GRID_LINE = "var(--color-card-border)";
const AXIS_TEXT = "var(--color-muted)";
const HOVER_BG = "var(--color-surface-hover)";

const W = 560;
const H = 160;
const PAD = { top: 12, right: 4, bottom: 22, left: 28 };
const GAP = 2; // 堆疊段之間的間隙
// 手機（< 640px）：每天固定 20px（長條 14＋間距 6），圖變寬、可左右捲動，載入時停在最右（今天）
const MOBILE_SLOT = 20;
const MOBILE_BAR = 14;
const MOBILE_LABEL_STEP = 2;

/**
 * 期間內每日(或每週)作答：答對 / 答錯堆疊長條，單一 y 軸(題數)。
 * 正確率不另外疊一條線(那會變成雙 y 軸)，放在 hover 提示裡。
 */
export function DailyChart({ days, unit = "day" }: { days: Day[]; unit?: "day" | "week" }) {
  const unitLabel = unit === "week" ? "每週" : "每日";
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...days.map((d) => d.correct + d.wrong));
  const niceMax = max <= 5 ? 5 : Math.ceil(max / 10) * 10;

  const hovered = hover != null ? days[hover] : null;
  const total = hovered ? hovered.correct + hovered.wrong : 0;

  return (
    <figure className="m-0">
      <div className="mb-2 flex items-center gap-4 text-meta text-ink">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-chip" style={{ background: CORRECT }} />
          答對
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-chip" style={{ background: WRONG }} />
          答錯
        </span>
        <span className="ml-auto min-h-5 text-ink-muted tabular-nums" aria-live="polite">
          {hovered &&
            `${hovered.label}${unit === "week" ? " 起一週" : ""}：${total} 題，答對 ${hovered.correct}・答錯 ${hovered.wrong}${
              total ? `（${Math.round((hovered.correct / total) * 100)}%）` : ""
            }`}
        </span>
      </div>

      {/* 電腦（sm 以上）：整張縮放進容器；手機：固定每天寬度、可左右捲動。兩份用 CSS 切換，不靠 JS 判斷螢幕寬度，避免水合後閃一下 */}
      <div className="hidden sm:block">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="h-auto w-full"
          role="img"
          aria-label={`${unitLabel}作答題數`}
          onMouseLeave={() => setHover(null)}
        >
          <ChartBody days={days} niceMax={niceMax} hover={hover} setHover={setHover} desktop />
        </svg>
      </div>
      <div className="sm:hidden">
        <ScrollableChart days={days} niceMax={niceMax} hover={hover} setHover={setHover} label={`${unitLabel}作答題數`} />
      </div>

      {/* 螢幕閱讀器用的表格版本 */}
      <table className="sr-only">
        <caption>{unitLabel}作答</caption>
        <thead>
          <tr>
            <th>日期</th>
            <th>答對</th>
            <th>答錯</th>
          </tr>
        </thead>
        <tbody>
          {days.map((d) => (
            <tr key={d.day}>
              <td>{d.label}</td>
              <td>{d.correct}</td>
              <td>{d.wrong}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

interface BodyProps {
  days: Day[];
  niceMax: number;
  hover: number | null;
  setHover: (i: number | null) => void;
}

/** 手機版：y 軸數字固定在左邊，長條區可左右捲動（打開時停在今天），左側有淡出遮罩，下方一行小字提示 */
function ScrollableChart({ days, niceMax, hover, setHover, label }: BodyProps & { label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [hasScrolled, setHasScrolled] = useState(false);
  const innerH = H - PAD.top - PAD.bottom;
  const baseY = PAD.top + innerH;
  const y = (v: number) => (v / niceMax) * innerH;
  const width = days.length * MOBILE_SLOT + PAD.right;

  // 載入時捲到最右（今天），直接跳過去、不用平滑捲動（prefers-reduced-motion 也不會動）
  useLayoutEffect(() => {
    const el = ref.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [days.length]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setCanScrollLeft(el.scrollLeft > 4);
    const onScroll = () => {
      // 捲離最右邊一小段就算「已經知道可以滑」，提示文字收起來
      if (el.scrollWidth - el.clientWidth - el.scrollLeft > 24) setHasScrolled(true);
      measure();
    };
    measure();
    const ro = new ResizeObserver(() => {
      measure();
    });
    ro.observe(el);
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <div>
      <div className="flex">
        {/* 固定的 y 軸數字 */}
        <svg width={PAD.left} height={H} viewBox={`0 0 ${PAD.left} ${H}`} aria-hidden className="shrink-0">
          {[0, niceMax / 2, niceMax].map((v) => (
            <text key={v} x={PAD.left - 6} y={baseY - y(v) + 3} textAnchor="end" fontSize={10} fill={AXIS_TEXT}>
              {v}
            </text>
          ))}
        </svg>
        <div className="relative min-w-0 flex-1">
          <div
            ref={ref}
            tabIndex={0}
            role="region"
            aria-label={`${label}，可左右捲動`}
            className="no-scrollbar overflow-x-auto overscroll-x-contain"
          >
            <svg
              width={width}
              height={H}
              viewBox={`0 0 ${width} ${H}`}
              className="block max-w-none"
              role="img"
              aria-label={label}
            >
              <ChartBody days={days} niceMax={niceMax} hover={hover} setHover={setHover} width={width} />
            </svg>
          </div>
          <span
            aria-hidden
            className={cn(
              "pointer-events-none absolute inset-y-0 left-0 z-10 w-8 bg-gradient-to-r from-card to-transparent transition-opacity duration-(--dur-fast)",
              canScrollLeft ? "opacity-100" : "opacity-0",
            )}
          />
        </div>
      </div>
      {canScrollLeft && !hasScrolled && (
        <p aria-hidden className="mt-1 text-meta text-ink-muted">
          ‹ 往左滑看更早
        </p>
      )}
    </div>
  );
}

/** 長條與格線：desktop 用固定 viewBox（含左邊 y 軸），手機版只畫長條區（y 軸數字另外固定） */
function ChartBody({
  days,
  niceMax,
  hover,
  setHover,
  desktop = false,
  width = W,
}: BodyProps & { desktop?: boolean; width?: number }) {
  const innerH = H - PAD.top - PAD.bottom;
  const padLeft = desktop ? PAD.left : 0;
  const slot = desktop ? (W - PAD.left - PAD.right) / days.length : MOBILE_SLOT;
  const barW = desktop ? Math.min(22, slot * 0.6) : MOBILE_BAR;
  // x 軸最多約 10 個日期，避免 30 根以上時字擠在一起；手機每 2 根標一次
  const labelStep = desktop ? Math.max(1, Math.ceil(days.length / 10)) : MOBILE_LABEL_STEP;
  const y = (v: number) => (v / niceMax) * innerH;
  const baseY = PAD.top + innerH;

  return (
    <>
      {[0, niceMax / 2, niceMax].map((v) => (
        <g key={v}>
          <line x1={padLeft} x2={width - PAD.right} y1={baseY - y(v)} y2={baseY - y(v)} stroke={GRID_LINE} strokeWidth={1} />
          {desktop && (
            <text x={PAD.left - 6} y={baseY - y(v) + 3} textAnchor="end" fontSize={10} fill={AXIS_TEXT}>
              {v}
            </text>
          )}
        </g>
      ))}
      {days.map((d, i) => {
        const cx = padLeft + slot * i + slot / 2;
        const hc = y(d.correct);
        const hw = y(d.wrong);
        const gap = d.correct > 0 && d.wrong > 0 ? GAP : 0;
        const showLabel = days.length <= 7 || (days.length - 1 - i) % labelStep === 0;
        return (
          <g key={d.day}>
            {/* 命中區比長條大，方便滑鼠與手指點 */}
            <rect
              x={padLeft + slot * i}
              y={PAD.top}
              width={slot}
              height={innerH}
              fill={hover === i ? HOVER_BG : "transparent"}
              onMouseEnter={() => setHover(i)}
              onClick={() => setHover(i)}
            />
            {d.correct > 0 && (
              <path
                d={roundedTopBar(cx - barW / 2, baseY - hc, barW, hc, d.wrong > 0 ? 0 : 4)}
                fill={CORRECT}
                pointerEvents="none"
              />
            )}
            {d.wrong > 0 && (
              <path
                d={roundedTopBar(cx - barW / 2, baseY - hc - gap - hw, barW, hw, 4)}
                fill={WRONG}
                pointerEvents="none"
              />
            )}
            {showLabel && (
              <text x={cx} y={H - 6} textAnchor="middle" fontSize={10} fill={AXIS_TEXT}>
                {d.label}
              </text>
            )}
          </g>
        );
      })}
    </>
  );
}

/** 只有上緣圓角的長條(底部貼齊基線) */
function roundedTopBar(x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h);
  return `M${x},${y + h} L${x},${y + rr} Q${x},${y} ${x + rr},${y} L${x + w - rr},${y} Q${x + w},${y} ${x + w},${y + rr} L${x + w},${y + h} Z`;
}
