import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { FOCUS, ProgressBar, SectionTitle } from "@/components/ui/primitives";
import type { MistakeReasons, TopSubject } from "@/lib/stats-marks";
import { cn } from "@/lib/utils";

const ROW =
  "flex min-h-7 items-center gap-3 rounded-btn px-2 text-ui no-underline transition-colors duration-(--dur-fast) hover:bg-hover";

/**
 * 做題統計「錯在哪」卡（批次 28a）：目前錯題本（已排除手滑）依錯因統計，每列連到
 * /mistakes?reason=…。錯題本是空的整張不顯示；錯題都還沒標只顯示「未標記」一行。
 */
/** 錯題本一次只顯示一科：連結帶「這個原因最多的科」，並在名稱下寫出來，點進去數字才對得上 */
function reasonHref(reason: string, top: TopSubject | null) {
  const q = new URLSearchParams({ reason });
  if (top) q.set("subject", top.subjectId);
  return `/mistakes?${q.toString()}`;
}

/** 原因名稱＋「最多：內外 9」小字 */
function ReasonLabel({ label, top, subjectNames }: { label: string; top: TopSubject | null; subjectNames: Map<string, string> }) {
  const name = top ? subjectNames.get(top.subjectId) : undefined;
  return (
    <span className="flex w-32 shrink-0 flex-col py-1 leading-tight">
      <span className="whitespace-nowrap text-ink">{label}</span>
      {top && name && <span className="whitespace-nowrap text-meta text-ink-muted">最多：{name} {top.count}</span>}
    </span>
  );
}

export function MistakeReasonsCard({
  data,
  subjectNames = new Map(),
}: {
  data: MistakeReasons;
  /** 科目 id → 短名（「內外」）；沒給就不顯示「最多：」小字 */
  subjectNames?: Map<string, string>;
}) {
  if (data.total === 0) return null;
  const max = Math.max(1, data.unmarked, ...data.rows.map((r) => r.count));
  const noneMarked = data.unmarked === data.total;

  return (
    <section>
      <SectionTitle
        className="mb-0"
        action={
          <Link href="/mistakes" className={cn("inline-flex items-center gap-0.5 rounded-chip text-ui text-blue-deep hover:underline", FOCUS)}>
            看錯題本
            <ChevronRight size={14} aria-hidden />
          </Link>
        }
      >
        錯在哪
      </SectionTitle>
      <p className="mb-2 text-meta text-ink-muted">以目前錯題本為準，不隨上面的期間改變；一題可以有多個原因。點進去會先看題數最多的那一科</p>

      <ul className="flex flex-col gap-0.5">
        {!noneMarked &&
          data.rows.map((r) => (
            <li key={r.bit}>
              <Link href={reasonHref(String(r.bit), r.top)} className={cn(ROW, FOCUS)}>
                <ReasonLabel label={r.label} top={r.top} subjectNames={subjectNames} />
                <ProgressBar value={r.count} max={max} label={`${r.label} ${r.count} 題`} tone="blue" className="min-w-0 flex-1" />
                <span className="w-8 shrink-0 text-right text-ui font-semibold text-ink-strong tabular-nums">{r.count}</span>
              </Link>
            </li>
          ))}
        <li>
          <Link href={reasonHref("unmarked", data.unmarkedTop)} className={cn(ROW, FOCUS)}>
            <ReasonLabel label="未標記" top={data.unmarkedTop} subjectNames={subjectNames} />
            {noneMarked ? (
              <span className="min-w-0 flex-1 text-ui font-semibold text-ink-strong tabular-nums">
                {data.unmarked} 題
                <span className="ml-3 whitespace-nowrap text-meta font-normal text-blue-deep">去補標 ›</span>
              </span>
            ) : (
              <>
                <ProgressBar value={data.unmarked} max={max} label={`未標記 ${data.unmarked} 題`} tone="blue" className="min-w-0 flex-1" />
                <span className="w-8 shrink-0 text-right text-ui font-semibold text-ink-strong tabular-nums">{data.unmarked}</span>
              </>
            )}
            {!noneMarked && <span className="shrink-0 whitespace-nowrap text-meta text-blue-deep">去補標 ›</span>}
          </Link>
        </li>
      </ul>

      {data.slip > 0 && (
        <p className="mt-1 px-2 text-meta text-ink-muted">另有 {data.slip} 題標了「手滑點錯」，不在錯題本</p>
      )}

      {/* 批次 30：「先讀這幾篇」整張卡拿掉（錯題本已有），這裡只留一行連結 */}
      <Link href="/mistakes" className={cn("mt-2 inline-flex items-center gap-0.5 rounded-chip px-2 text-ui text-blue-deep hover:underline", FOCUS)}>
        去錯題本看建議先讀的文章
        <ChevronRight size={14} aria-hidden />
      </Link>
    </section>
  );
}
