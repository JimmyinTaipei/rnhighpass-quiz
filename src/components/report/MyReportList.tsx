import { Flag } from "lucide-react";
import { EmptyState, LinkButton } from "@/components/ui/primitives";
import { REPORT_CATEGORIES, type ErrorReport } from "@/lib/report-fields";
import { sourceFromId } from "@/lib/question-label";
import { ReportStatusBadge } from "./ReportStatusBadge";

/** 使用者自己的回報與處理進度。/report 頁與我的題本共用。 */
export function MyReportList({ reports }: { reports: ErrorReport[] }) {
  if (reports.length === 0) {
    return (
      <EmptyState
        icon={Flag}
        title="還沒有回報紀錄"
        action={
          <LinkButton href="/subjects" variant="gray">
            瀏覽題庫
          </LinkButton>
        }
      >
        送出回報後，處理進度與站長回覆會顯示在這裡
      </EmptyState>
    );
  }
  return (
    <ul className="space-y-2">
      {reports.map((r) => (
        <li key={r.id} className="rounded-card bg-inset p-3 text-ui">
          <div className="mb-1 flex flex-wrap items-center gap-2 text-meta text-ink-muted">
            <ReportStatusBadge status={r.status} />
            <span>{REPORT_CATEGORIES[r.category]}</span>
            {r.question_id && <span>{sourceFromId(r.question_id)}</span>}
            <span className="tabular-nums">{new Date(r.created_at).toLocaleDateString("zh-TW")}</span>
          </div>
          <p className="whitespace-pre-wrap leading-relaxed text-ink-strong">{r.message}</p>
          {r.admin_note && (
            <p className="mt-2 rounded-btn border-l-4 border-l-subj-accent bg-card p-2 text-meta leading-relaxed text-ink">
              站長回覆：{r.admin_note}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}
