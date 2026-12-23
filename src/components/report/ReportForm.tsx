"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { ExternalLink, Send } from "lucide-react";
import { AuthUnavailable } from "@/components/auth/AuthUnavailable";
import { CurrentPageLogin } from "@/components/auth/CurrentPageLogin";
import { EmptyState, Button, Chip, FOCUS, Notice, Textarea } from "@/components/ui/primitives";
import { submitReport } from "@/lib/actions";
import {
  computeEarliestReportRetryAt,
  countUnicodeChars,
  formatReportRateLimitMessage,
  guestReportUrl,
  REPORT_CATEGORIES,
  REPORT_MESSAGE_MAX,
  REPORT_MESSAGE_MIN,
  sliceUnicodeChars,
  type ReportCategory,
} from "@/lib/report-fields";
import { cn } from "@/lib/utils";

interface ReportFormProps {
  questionId?: string;
  tableId?: string;
  /** 題目/比較表的顯示名稱，只用來讓使用者確認自己在回報哪一個 */
  targetLabel?: string;
  defaultCategory?: ReportCategory;
  /** 只顯示這些類型(知識頁不需要「答案有爭議」等題目專用類型) */
  categories?: ReportCategory[];
  /** 記錄的位置(預設目前網址)。知識頁段落傳 "/learn/slug#段落"，站長才知道是哪一段 */
  pagePath?: string;
  /** undefined 表示身分尚未載入 */
  userId: string | null | undefined;
  /** 登入服務暫時失敗，不能當成沒登入 */
  authUnavailable?: boolean;
  /** 頁面已載入的使用者既有回報時間（ISO 字串），用於達 24 小時限額時在瀏覽器本地時間推算最早可再回報時刻 */
  recentReportTimestamps?: readonly string[];
  onDone?: () => void;
}

/** 錯誤回報表單。modal(題目卡、比較表)與 /report 頁共用。 */
export function ReportForm(props: ReportFormProps) {
  if (props.userId === undefined) return <p className="text-ui text-ink-muted">確認登入狀態中…</p>;
  if (props.authUnavailable) return <AuthUnavailable />;
  return <ReportFields key={props.userId ? "member" : "guest"} {...props} />;
}

function ReportFields({
  questionId,
  tableId,
  targetLabel,
  defaultCategory,
  categories,
  pagePath,
  userId,
  recentReportTimestamps,
  onDone,
}: ReportFormProps) {
  const [expectedUserId] = useState(userId);
  const [category, setCategory] = useState<ReportCategory>(
    defaultCategory ?? (questionId ? "question" : "site"),
  );
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<{ ok: true } | { ok: false; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  if (!expectedUserId) {
    return (
      <EmptyState
        className="px-0 py-4"
        title="登入後在站內回報"
        action={
          <>
            <a
              href={guestReportUrl(questionId, tableId, pagePath)}
              target="_blank"
              rel="noopener noreferrer"
              className={cn("inline-flex min-h-(--tap) items-center gap-1 rounded-chip text-ui font-medium text-blue-deep underline", FOCUS)}
            >
              不想登入？改用 Google 表單回報
              <ExternalLink size={14} aria-hidden />
            </a>
            <CurrentPageLogin />
          </>
        }
      >
        登入後可以追蹤處理進度
      </EmptyState>
    );
  }

  if (result?.ok) {
    return (
      <div className="space-y-3">
        <Notice tone="correct">
          已收到回報，謝謝！處理進度可以在「
          <Link href="/report" onNavigate={onDone} className={cn("text-blue-deep underline underline-offset-2", FOCUS)}>
            問題回報
          </Link>
          」頁查看
        </Notice>
        {onDone && (
          <Button variant="gray" onClick={onDone}>
            關閉
          </Button>
        )}
      </div>
    );
  }

  const submit = () => {
    setResult(null);
    startTransition(async () => {
      try {
        const res = await submitReport({
          expectedUserId,
          category,
          message,
          questionId: questionId ?? null,
          tableId: tableId ?? null,
          pagePath: pagePath ?? window.location.pathname + window.location.search,
        });
        setResult(
          res.ok
            ? { ok: true }
            : {
                ok: false,
                text:
                  res.reason === "not_logged_in"
                    ? "登入已過期，請重新登入後再試"
                    : res.code === "rate_limited"
                      ? formatReportRateLimitMessage(
                          computeEarliestReportRetryAt(recentReportTimestamps),
                        )
                      : (res.reason ?? "送出失敗，請稍後再試"),
              },
        );
        if (res.ok) setMessage("");
      } catch {
        setResult({
          ok: false,
          text: "連線異常，無法送出回報。請確認網路連線後再試一次",
        });
      }
    });
  };

  const length = countUnicodeChars(message.trim());

  return (
    <div className="text-ui">
      {targetLabel && (
        <p className="mb-3 rounded-btn bg-inset px-3 py-2 text-meta text-ink-muted">回報對象：{targetLabel}</p>
      )}
      <fieldset className="mb-4">
        <legend className="mb-2 text-ui font-medium text-ink-strong">類型</legend>
        <div className="flex flex-wrap gap-2">
          {(categories ?? (Object.keys(REPORT_CATEGORIES) as ReportCategory[])).map((key) => (
            <Chip key={key} selected={category === key} onToggle={() => setCategory(key)}>
              {REPORT_CATEGORIES[key]}
            </Chip>
          ))}
        </div>
      </fieldset>
      <Textarea
        id="report-message"
        label="說明"
        value={message}
        onChange={(e) => setMessage(sliceUnicodeChars(e.target.value, REPORT_MESSAGE_MAX))}
        rows={4}
        placeholder={questionId ? "例如：答案應該是 C，依據是…" : "例如：這段的劑量和最新指引不同，依據是…"}
      />
      <div className="mt-1 mb-3 flex items-center justify-between gap-2 text-meta text-ink-muted">
        <span>
          {length < REPORT_MESSAGE_MIN ? `至少輸入 ${REPORT_MESSAGE_MIN} 字` : ""}
        </span>
        <span className="tabular-nums">
          {length} / {REPORT_MESSAGE_MAX}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          variant="primary"
          icon={Send}
          loading={isPending}
          onClick={submit}
          disabled={length < REPORT_MESSAGE_MIN}
        >
          {isPending ? "送出中…" : "送出回報"}
        </Button>
      </div>
      {result && !result.ok && (
        <Notice tone="incorrect" className="mt-3">
          {result.text}
        </Notice>
      )}
    </div>
  );
}
