"use client";

import { useState, useTransition } from "react";
import { ExternalLink, Send } from "lucide-react";
import { Button, Chip, FOCUS, Notice } from "@/components/ui/primitives";
import { submitReport } from "@/lib/actions";
import {
  GOOGLE_FORM_URL,
  REPORT_CATEGORIES,
  REPORT_MESSAGE_MAX,
  REPORT_MESSAGE_MIN,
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
  /** null = 還不知道(載入中) */
  loggedIn: boolean | null;
  onDone?: () => void;
}

/** 錯誤回報表單。modal(題目卡、比較表)與 /report 頁共用。 */
export function ReportForm({
  questionId,
  tableId,
  targetLabel,
  defaultCategory,
  categories,
  pagePath,
  loggedIn,
  onDone,
}: ReportFormProps) {
  const [category, setCategory] = useState<ReportCategory>(
    defaultCategory ?? (questionId ? "question" : "site"),
  );
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  if (loggedIn === false) {
    return (
      <Notice tone="blue">
        <p>登入後就能直接在網站上回報，並追蹤處理進度。</p>
        <a
          href={GOOGLE_FORM_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={cn("mt-2 inline-flex items-center gap-1 rounded-chip font-medium text-blue-deep underline", FOCUS)}
        >
          不想登入？改用 Google 表單回報
          <ExternalLink size={14} aria-hidden />
        </a>
      </Notice>
    );
  }

  if (result?.ok) {
    return (
      <div className="space-y-3">
        <Notice tone="correct">{result.text}</Notice>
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
      const res = await submitReport({
        category,
        message,
        questionId: questionId ?? null,
        tableId: tableId ?? null,
        pagePath: pagePath ?? window.location.pathname + window.location.search,
      });
      setResult(
        res.ok
          ? { ok: true, text: "已收到回報，謝謝！處理進度可以在「回報錯誤」頁查看。" }
          : {
              ok: false,
              text: res.reason === "not_logged_in" ? "請先登入" : (res.reason ?? "送出失敗"),
            },
      );
      if (res.ok) setMessage("");
    });
  };

  const length = message.trim().length;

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
      <label className="mb-1.5 block text-ui font-medium text-ink-strong" htmlFor="report-message">
        說明
      </label>
      <textarea
        id="report-message"
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        maxLength={REPORT_MESSAGE_MAX}
        rows={4}
        placeholder={questionId ? "例如：答案應該是 C，依據是…" : "例如：這段的劑量和最新指引不同，依據是…"}
        className={cn(
          "w-full min-w-0 rounded-btn border border-line-strong bg-card px-3 py-2 text-base leading-relaxed text-ink-strong placeholder:text-ink-muted",
          FOCUS,
          "focus-visible:outline-offset-0",
        )}
      />
      <div className="mt-1 mb-3 text-right text-meta text-ink-muted tabular-nums">
        {length} / {REPORT_MESSAGE_MAX}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          variant="primary"
          icon={Send}
          loading={isPending}
          onClick={submit}
          disabled={loggedIn === null || length < REPORT_MESSAGE_MIN}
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
