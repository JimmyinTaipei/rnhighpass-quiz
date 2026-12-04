"use client";

import { useEffect } from "react";
import { questionCountText } from "@/lib/question-sets";
import Link from "next/link";
import { Link2, Table2 } from "lucide-react";
import type { TableChapterSection } from "@/lib/table-placement";
import { UNCATEGORIZED } from "@/lib/notebook";
import { SearchBox } from "@/components/search/SearchBox";
import { EmptyState, FOCUS, LinkButton, SectionTitle } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

interface TablesBrowserProps {
  subjectId: string;
  sections: TableChapterSection[];
  subjectName: string;
  /** 已和知識庫表格合併的比較表：table_id → 知識頁名(C2) */
  origins?: Record<string, string>;
}

/**
 * 捲到某張表並短暫高亮。直接操作 DOM 屬性而不是 CSS :target 或 React state：
 * Next 的 Link 用 pushState 換網址，:target 不會更新；高亮只是暫時的視覺效果。
 */
function flashTable(id: string, behavior: ScrollBehavior) {
  const el = document.getElementById(`tbl-${id}`);
  if (!el) return;
  el.scrollIntoView({ block: "center", behavior });
  el.setAttribute("data-flash", "");
  const t = setTimeout(() => el.removeAttribute("data-flash"), 2400);
  return () => clearTimeout(t);
}

const tableHref = (id: string) => `/tables/${encodeURIComponent(id)}`;
const anchorHref = (subjectId: string, id: string) =>
  `/tables?subject=${encodeURIComponent(subjectId)}#tbl-${id}`;

/**
 * 比較表的章節分組清單 + 共用的本科表格全文搜尋入口。
 * 主要章節顯示一般卡片；次要章節顯示同一張表的「連結卡」，點下去跳回主要章節那張(並高亮)。
 */
export function TablesBrowser({ subjectId, sections, subjectName, origins = {} }: TablesBrowserProps) {
  // 從別科的連結卡跳過來：元件以 subjectId 為 key 重新掛載，這裡讀網址的 #tbl-xxx
  useEffect(() => {
    const hash = decodeURIComponent(window.location.hash);
    if (hash.startsWith("#tbl-")) return flashTable(hash.slice("#tbl-".length), "auto");
  }, []);

  return (
    <div>
      <SearchBox scope="tables" subject={subjectId === UNCATEGORIZED ? undefined : subjectId} label={`搜尋範圍：${subjectId === UNCATEGORIZED ? "全站" : subjectName}比較表`} className="mb-6" />
      <div className="flex flex-col gap-8">
        {sections.map((s) => (
          <section key={s.chapterId ?? "none"} id={s.chapterId != null ? `ch-${s.chapterId}` : undefined} className="scroll-mt-4">
            <SectionTitle
              className="mb-3"
              action={
                s.chapterId != null ? (
                  <LinkButton href={`/chapters/${s.chapterId}`} variant="plain">
                    看章節
                  </LinkButton>
                ) : undefined
              }
            >
              <span className="flex items-start gap-2.5">
                <span className="mt-1 h-5 w-1.5 shrink-0 rounded-full bg-subj-accent" aria-hidden />
                <span className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                  <span className="text-title font-bold text-subj-deep">{s.label}</span>
                  <span className="text-meta font-normal text-ink-muted tabular-nums">
                    {s.primary.length} 張{s.secondary.length > 0 && `・另有 ${s.secondary.length} 張相關`}
                  </span>
                </span>
              </span>
            </SectionTitle>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {s.primary.map((t) => (
                <Link
                  key={t.id}
                  id={`tbl-${t.id}`}
                  href={tableHref(t.id)}
                  className={cn(
                    "table-card flex scroll-mt-24 items-start gap-2 rounded-card border border-line bg-card p-3.5 text-ui font-medium text-subj-deep transition-colors duration-(--dur-fast) hover:bg-hover active:opacity-70",
                    FOCUS,
                  )}
                >
                  <Table2 size={16} aria-hidden className="mt-0.5 shrink-0 text-subj-accent" />
                  <span className="min-w-0 flex-1">
                    {t.title}
                    {origins[t.id] && <span className="mt-0.5 block text-meta font-normal text-ink-muted">出自〈{origins[t.id]}〉</span>}
                  </span>
                  {t.count > 0 && (
                    <span className="shrink-0 text-meta font-normal text-ink-muted tabular-nums" title={questionCountText("S8", t.count)}>
                      {t.count} 題
                    </span>
                  )}
                </Link>
              ))}
              {s.secondary.map((t) => (
                <Link
                  key={`sec-${t.id}`}
                  href={anchorHref(t.primarySubjectId, t.id)}
                  onClick={() => {
                    // 同一科內跳轉不會重新掛載，直接在這裡觸發高亮與捲動
                    if (t.primarySubjectId !== subjectId) return;
                    flashTable(t.id, "smooth");
                  }}
                  title={`這張表主要放在 ${t.primaryLabel}`}
                  className={cn(
                    "flex items-start gap-2 rounded-card border border-dashed border-line bg-card p-3 text-ui text-ink transition-colors duration-(--dur-fast) hover:bg-hover hover:text-subj-deep",
                    FOCUS,
                  )}
                >
                  <Link2 size={16} aria-hidden className="mt-0.5 shrink-0 text-ink-muted" />
                  <span className="min-w-0 flex-1">
                    {t.title}
                    <span className="mt-0.5 block text-meta text-ink-muted">主要在 {t.primaryLabel}</span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        ))}
        {sections.length === 0 && subjectId && (
          <EmptyState
            icon={Table2}
            title="這一科還沒有比較表"
            action={
              <LinkButton href="/tables" variant="gray">
                看其他科目
              </LinkButton>
            }
          >
            可切換上方科目，或使用搜尋找跨科比較表
          </EmptyState>
        )}
      </div>
    </div>
  );
}
