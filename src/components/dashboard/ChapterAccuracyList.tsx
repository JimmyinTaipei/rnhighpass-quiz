"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Button, FOCUS, ProgressBar } from "@/components/ui/primitives";
import { selectWeakestChapters } from "@/lib/quiz-utils";
import { cn } from "@/lib/utils";

export interface ChapterAccuracyRow {
  id: string | number;
  /** 例：「2.1 心臟血管疾病」 */
  label: string;
  href: string;
  answered: number;
  total: number;
  /** 還沒作答過的章是 null */
  accuracy: number | null;
  /** 已做 12／共 40 題 */
  progressText: string;
}

const COLLAPSED_COUNT = 6;

/**
 * 各章正確率與涵蓋率（做題統計頁）。章多的科先只列「已作答且正確率最低」的最多 6 章，
 * 排除 0 題章節、未滿 6 章不補空章（R3 P1 / UT-2 #2）；其餘按「展開全部 N 章」，展開後依章節順序列出。
 */
export function ChapterAccuracyList({ rows }: { rows: ChapterAccuracyRow[] }) {
  const [expanded, setExpanded] = useState(false);
  const collapsible = rows.length > COLLAPSED_COUNT;
  const weakest = collapsible ? selectWeakestChapters(rows, COLLAPSED_COUNT) : rows;
  const visible = collapsible && !expanded ? weakest : rows;

  return (
    <>
      {collapsible && !expanded && (
        <p className="mb-1 px-2 text-meta text-ink-muted">
          {weakest.length === 0
            ? `此科目目前尚未作答（共 ${rows.length} 章）`
            : weakest.length < COLLAPSED_COUNT
              ? `正確率最低的 ${weakest.length} 章（僅列已作答，共 ${rows.length} 章）`
              : `正確率最低的 ${COLLAPSED_COUNT} 章（共 ${rows.length} 章）`}
        </p>
      )}
      <div className="flex flex-col gap-1">
        {visible.map((r) => {
          const coverage = r.total === 0 ? 0 : Math.min(100, Math.round((r.answered / r.total) * 100));
          return (
            <Link
              key={r.id}
              href={r.href}
              className={cn(
                "grid min-h-(--tap) grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 rounded-btn px-2 py-2 no-underline transition-colors duration-(--dur-fast) hover:bg-hover sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)_auto]",
                FOCUS,
              )}
            >
              <span className="truncate border-l-2 border-subj-accent pl-2 text-ui text-ink-strong">{r.label}</span>
              <div className="col-span-2 row-start-2 flex items-center gap-2 sm:col-span-1 sm:row-start-auto">
                <ProgressBar
                  value={r.answered}
                  max={r.total}
                  label={`${r.label} 涵蓋率 ${coverage}%`}
                  tone="subject"
                  className="flex-1"
                />
                <span className="min-w-36 shrink-0 text-right text-meta text-ink-muted tabular-nums">{r.progressText}</span>
              </div>
              <span
                className={cn(
                  "w-12 text-right text-ui font-semibold tabular-nums",
                  r.accuracy == null ? "text-ink-muted" : r.accuracy < 60 ? "text-incorrect-ink" : "text-subj-deep",
                )}
              >
                {r.accuracy != null ? `${r.accuracy}%` : "—"}
              </span>
            </Link>
          );
        })}
      </div>
      {collapsible && (
        <div className="mt-2 flex justify-center">
          <Button
            variant="plain"
            icon={expanded ? ChevronUp : ChevronDown}
            aria-expanded={expanded}
            onClick={() => setExpanded((v) => !v)}
          >
            {expanded ? "收合" : `展開全部 ${rows.length} 章`}
          </Button>
        </div>
      )}
    </>
  );
}
