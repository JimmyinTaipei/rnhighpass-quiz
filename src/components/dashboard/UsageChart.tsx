"use client";

import { useLayoutEffect, useRef, useState } from "react";

interface Point {
  label: string;
  value: number;
  detail: string;
}

const GRID_LINE = "var(--color-card-border)";
const AXIS_TEXT = "var(--color-muted)";
const HOVER_BG = "var(--color-surface-hover)";
const BAR_FILL = "var(--color-accent)";

const W = 640;
const H = 150;
const PAD = { top: 10, right: 4, bottom: 20, left: 30 };

/** 單一數列的每日長條(站長統計的活躍人數)。hover 顯示當天明細。 */
export function UsageChart({ points, title }: { points: Point[]; title: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const max = Math.max(1, ...points.map((p) => p.value));
  const niceMax = max <= 5 ? 5 : Math.ceil(max / 5) * 5;
  // 手機（批次 D 42-8）：每筆固定 16px 寬，圖變寬、可左右滑，載入時停在最右（最新）；電腦整張縮進容器
  const mobileW = PAD.left + PAD.right + points.length * MOBILE_SLOT;

  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [points.length]);

  return (
    <figure className="m-0">
      <div className="mb-1 flex items-center justify-between gap-2 text-xs">
        <span className="font-medium text-ink">{title}</span>
        <span className="h-4 text-right text-muted" aria-live="polite">
          {hover != null && `${points[hover].label}：${points[hover].detail}`}
        </span>
      </div>
      <div className="hidden sm:block">
        <Chart points={points} niceMax={niceMax} width={W} hover={hover} setHover={setHover} title={title} className="h-auto w-full" />
      </div>
      <div className="sm:hidden">
        <div
          ref={scrollRef}
          tabIndex={0}
          role="region"
          aria-label={`${title}，可左右捲動`}
          className="no-scrollbar overflow-x-auto overscroll-x-contain"
        >
          <Chart
            points={points}
            niceMax={niceMax}
            width={Math.max(mobileW, 320)}
            hover={hover}
            setHover={setHover}
            title={title}
            className="block max-w-none"
            fixedWidth
          />
        </div>
        {points.length * MOBILE_SLOT > 300 && <p aria-hidden className="mt-1 text-meta text-ink-muted">‹ 往左滑看更早</p>}
      </div>
    </figure>
  );
}

const MOBILE_SLOT = 16;

function Chart({
  points,
  niceMax,
  width,
  hover,
  setHover,
  title,
  className,
  fixedWidth = false,
}: {
  points: Point[];
  niceMax: number;
  width: number;
  hover: number | null;
  setHover: (i: number | null) => void;
  title: string;
  className?: string;
  fixedWidth?: boolean;
}) {
  const innerW = width - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const slot = innerW / Math.max(points.length, 1);
  const barW = Math.max(2, Math.min(16, slot - 2));
  const baseY = PAD.top + innerH;
  const every = fixedWidth ? 2 : Math.ceil(points.length / 8);

  return (
    <svg
      viewBox={`0 0 ${width} ${H}`}
      {...(fixedWidth ? { width, height: H } : {})}
      className={className}
      role="img"
      aria-label={title}
      onMouseLeave={() => setHover(null)}
    >
      {[0, niceMax / 2, niceMax].map((v) => {
        const y = baseY - (v / niceMax) * innerH;
        return (
          <g key={v}>
            <line x1={PAD.left} x2={width - PAD.right} y1={y} y2={y} stroke={GRID_LINE} />
            <text x={PAD.left - 6} y={y + 3} textAnchor="end" fontSize={10} fill={AXIS_TEXT}>
              {v}
            </text>
          </g>
        );
      })}
      {points.map((p, i) => {
        const h = (p.value / niceMax) * innerH;
        const x = PAD.left + slot * i + (slot - barW) / 2;
        const r = Math.min(4, barW / 2, h);
        return (
          <g key={i}>
            <rect
              x={PAD.left + slot * i}
              y={PAD.top}
              width={slot}
              height={innerH}
              fill={hover === i ? HOVER_BG : "transparent"}
              onMouseEnter={() => setHover(i)}
              onClick={() => setHover(i)}
            />
            {h > 0 && (
              <path
                d={`M${x},${baseY} L${x},${baseY - h + r} Q${x},${baseY - h} ${x + r},${baseY - h} L${x + barW - r},${baseY - h} Q${x + barW},${baseY - h} ${x + barW},${baseY - h + r} L${x + barW},${baseY} Z`}
                fill={BAR_FILL}
                pointerEvents="none"
              />
            )}
            {(points.length - 1 - i) % every === 0 && (
              <text x={PAD.left + slot * i + slot / 2} y={H - 5} textAnchor="middle" fontSize={10} fill={AXIS_TEXT}>
                {p.label}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
