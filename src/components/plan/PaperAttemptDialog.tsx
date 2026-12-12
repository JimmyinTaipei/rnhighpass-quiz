"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight, Clock, FileText } from "lucide-react";
import { Dialog, Sheet } from "@/components/ui/overlays";
import { Button, FOCUS, type ButtonVariant } from "@/components/ui/primitives";
import { mockExamPaperHref, paperFullQuizHref } from "@/lib/plans";
import { questionCountText } from "@/lib/question-sets";
import { loginRedirectPath } from "@/lib/routes";
import { sittingLabel } from "@/lib/sitting-filter";
import { EXAM_GROUP_LABELS, type ExamGroupId } from "@/lib/subject-groups";
import { useMediaQuery } from "@/lib/use-media-query";
import { cn } from "@/lib/utils";

interface PaperAttempt {
  sitting: string;
  group: ExamGroupId;
  total: number;
  answered: number;
  isLoggedIn: boolean;
}

const optionClass = cn(
  "flex min-h-(--option-h) items-start gap-3 rounded-card border border-line bg-inset p-3.5 no-underline hover:bg-hover",
  FOCUS,
);

export function PaperAttemptDialog({
  sitting,
  group,
  total,
  answered,
  isLoggedIn,
  open,
  onClose,
}: PaperAttempt & { open: boolean; onClose: () => void }) {
  const desktop = useMediaQuery("(min-width: 768px)");
  const title = `寫整卷：${sittingLabel(sitting)} ${EXAM_GROUP_LABELS[group]}（${questionCountText("S9", total)}）`;
  const fullHref = paperFullQuizHref(sitting, group);
  const choices = (
    <div data-group={group} className="grid gap-3">
      <Link
        href={isLoggedIn ? fullHref : loginRedirectPath(fullHref)}
        prefetch={false}
        onNavigate={onClose}
        className={optionClass}
      >
        <FileText size={20} aria-hidden className="shrink-0 text-subj-deep" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <span className="text-ui font-semibold text-ink-strong">一般作答</span>
            {!isLoggedIn && <span className="text-meta font-medium text-subj-deep">登入後可用</span>}
          </div>
          <p className="mt-1 text-meta text-ink-muted">可選立即對答或交卷後對答，能標不確定與錯因，不計時</p>
          {answered > 0 && (
            <p className="mt-1 text-meta text-ink-muted">會從第 1 題整卷重寫，作答照常記錄</p>
          )}
        </div>
        <ChevronRight size={18} aria-hidden className="self-center text-ink-muted" />
      </Link>
      <Link
        href={mockExamPaperHref(sitting, group)}
        prefetch={false}
        onNavigate={onClose}
        className={optionClass}
      >
        <Clock size={20} aria-hidden className="shrink-0 text-subj-deep" />
        <div className="min-w-0 flex-1">
          <p className="text-ui font-semibold text-ink-strong">仿真國考</p>
          <p className="mt-1 text-meta text-ink-muted">計時、考場介面，交卷後才看答案</p>
        </div>
        <ChevronRight size={18} aria-hidden className="self-center text-ink-muted" />
      </Link>
    </div>
  );

  if (!desktop) {
    return (
      <Sheet open={open} onClose={onClose} title={title}>
        <div className="p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{choices}</div>
      </Sheet>
    );
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      actions={<Button variant="plain" onClick={onClose}>關閉</Button>}
    >
      {choices}
    </Dialog>
  );
}

export function PaperAttemptButton({ variant, ...paper }: PaperAttempt & { variant: ButtonVariant }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        variant={variant}
        size="lg"
        icon={FileText}
        aria-haspopup="dialog"
        onClick={(event) => {
          event.currentTarget.focus({ preventScroll: true });
          setOpen(true);
        }}
      >
        寫整卷
      </Button>
      <PaperAttemptDialog {...paper} open={open} onClose={() => setOpen(false)} />
    </>
  );
}
