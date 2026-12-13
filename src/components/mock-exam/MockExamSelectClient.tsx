"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Clock, FileText, Timer } from "lucide-react";
import {
  EXAM_DURATION_MS,
  GROUP_FULL_NAMES,
  TIME_WARNING_MS,
  formatSitting,
  parsePaperSlug,
  type MockGroupId,
} from "@/lib/mock-exam/labels";
import {
  GUEST_STORAGE_SCOPE,
  listInProgressSessions,
  type InProgressMockExamSummary,
} from "@/lib/mock-exam/session";
import { useIsClient } from "@/lib/use-is-client";

interface SittingOption {
  slug: string;
  label: string;
}

interface SubjectCardItem {
  id: MockGroupId;
  name: string;
  count: number;
}

function formatClock(ms: number): string {
  const total = Math.ceil(Math.max(0, ms) / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
}

function sittingLabelFromSlug(slug: string): string {
  const parsed = parsePaperSlug(slug);
  if (!parsed) return slug;
  return formatSitting(parsed.sitting, parsed.isMakeup);
}

/**
 * 國考模擬選卷頁互動區（UT-1）：
 * - R4 P1-1：梯次下拉一改就切換科目卡，拿掉「切換」按鈕
 * - R4 P1-2：掃描本機進行中的模擬考（按 storageScope 隔離），即時顯示剩餘時間與「繼續作答」入口
 */
export function MockExamSelectClient({
  sittings,
  currentSlug,
  currentTitle,
  groups,
  simplified,
  userId,
}: {
  sittings: SittingOption[];
  currentSlug: string;
  currentTitle: string;
  groups: SubjectCardItem[];
  simplified: boolean;
  userId?: string | null;
}) {
  const router = useRouter();
  const isClient = useIsClient();
  const storageScope = simplified ? (userId || GUEST_STORAGE_SCOPE) : undefined;
  const [now, setNow] = useState(() => Date.now());
  const [inProgress, setInProgress] = useState<InProgressMockExamSummary[]>([]);

  useEffect(() => {
    if (!isClient) return;
    const refresh = () => {
      const t = Date.now();
      setNow(t);
      setInProgress(listInProgressSessions(storageScope, t));
    };
    refresh();
    const timer = setInterval(refresh, 1000);
    window.addEventListener("storage", refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("storage", refresh);
    };
  }, [isClient, storageScope]);

  const activeByGroup = new Map<string, InProgressMockExamSummary>();
  for (const item of inProgress) {
    if (item.paperSlug === currentSlug) {
      activeByGroup.set(item.groupId, item);
    }
  }

  return (
    <div className="space-y-6">
      {inProgress.length > 0 && (
        <section
          aria-label="尚未交卷的模擬考"
          className="rounded-card border border-accent bg-light/50 p-4 sm:p-5"
        >
          <div className="mb-3 flex items-center gap-2 text-sm font-bold text-deep">
            <Timer size={16} aria-hidden />
            <span>進行中的模擬考（計時中，離開不會暫停）</span>
          </div>
          <ul className="space-y-2.5">
            {inProgress.map((item) => {
              const rem = Math.max(0, item.startedAt + EXAM_DURATION_MS - now);
              const isWarn = rem <= TIME_WARNING_MS;
              const groupName =
                GROUP_FULL_NAMES[item.groupId as MockGroupId] ?? item.groupId;
              return (
                <li
                  key={`${item.paperSlug}:${item.groupId}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-btn border border-card-border bg-card px-4 py-3"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-bold text-deep">
                      {sittingLabelFromSlug(item.paperSlug)}・{groupName}
                    </p>
                    <p className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted tabular-nums">
                      <span>
                        已作答 {item.answeredCount} / {item.totalCount} 題
                      </span>
                      <span
                        className={
                          isWarn
                            ? "font-mono font-bold text-incorrect"
                            : "font-mono font-semibold text-deep"
                        }
                      >
                        剩餘 {formatClock(rem)}
                      </span>
                    </p>
                  </div>
                  <Link
                    href={`/mock-exam/${item.paperSlug}/${item.groupId}`}
                    className="shrink-0 rounded-btn bg-deep px-4 py-2 text-sm font-medium text-on-accent hover:opacity-90"
                  >
                    繼續作答
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <label htmlFor="paper" className="font-medium text-strong">
          考試梯次
        </label>
        <select
          id="paper"
          name="paper"
          value={currentSlug}
          onChange={(e) => {
            router.push(`/mock-exam/select?paper=${encodeURIComponent(e.target.value)}`);
          }}
          className="rounded-btn border border-card-border bg-card px-3 py-1.5 text-base text-strong sm:text-sm"
        >
          {sittings.map((s) => (
            <option key={s.slug} value={s.slug}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      <section>
        <h2 className="mb-3 text-lg font-bold text-deep">
          {currentTitle}・請選擇科目
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {groups.map((g) => {
            const active = activeByGroup.get(g.id);
            const activeRem = active
              ? Math.max(0, active.startedAt + EXAM_DURATION_MS - now)
              : 0;
            return g.count > 0 ? (
              <Link
                key={g.id}
                href={`/mock-exam/${currentSlug}/${g.id}`}
                className="group rounded-card border border-card-border bg-card p-5 transition-colors hover:border-accent hover:bg-hover"
              >
                <div className="mb-3 flex items-start justify-between gap-2">
                  <p className="font-bold text-deep group-hover:text-accent">{g.name}</p>
                  {active && activeRem > 0 && (
                    <span className="shrink-0 rounded-full border border-accent bg-light/70 px-2 py-0.5 font-mono text-xs font-semibold text-deep tabular-nums">
                      續考 {formatClock(activeRem)}
                    </span>
                  )}
                </div>
                <p className="flex items-center gap-4 text-xs text-muted">
                  <span className="flex items-center gap-1">
                    <FileText size={14} />
                    {g.count} 題
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock size={14} />
                    60 分鐘
                  </span>
                </p>
              </Link>
            ) : (
              <div
                key={g.id}
                className="rounded-card border border-dashed border-card-border p-5 text-muted"
              >
                <p className="mb-3 font-bold">{g.name}</p>
                <p className="text-xs">這一次沒有題目資料</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
