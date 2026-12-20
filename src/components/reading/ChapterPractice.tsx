"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { QuestionModeToggle } from "@/components/learn/QuestionList";
import { QuestionBlockFrame } from "@/components/learn/ScopedQuestionBlock";
import { QuestionCard, type QuestionCardProps } from "@/components/quiz/QuestionCard";
import { Spinner } from "@/components/ui/primitives";
import { useViewer } from "@/components/viewer/ViewerProvider";
import type { ChapterAnswer } from "@/lib/chapter-reading/answers";
import type { ReadingStamp } from "@/lib/chapter-reading/types";
import { questionCountText } from "@/lib/question-sets";
import type { OptionKey } from "@/lib/quiz-utils";
import type { Question } from "@/lib/types";
import { ChapterCard, useChapterAnswers } from "./ChapterAnswerProvider";

export function sectionUrl(stamp: ReadingStamp, key: string, preview = true) {
  return `/api/chapter-reading/${stamp.chapterId}/${key}?digest=${stamp.sourceDigest}${preview ? "" : "&published=1"}`;
}

type Related = Record<string, Pick<QuestionCardProps, "tables" | "knowledge" | "otherChapters" | "diseaseTags">>;

const INITIAL_PREVIEW_STATE: ChapterAnswer = {
  selected: null,
  status: "idle",
  at: 0,
  peek: false,
  explanation: false,
};

/**
 * DEV 預覽專用的記憶體作答包裝：直接使用與正式考題頁完全相同的 QuestionCard（含詳解／筆記／留言選單），
 * 僅以本地 state 保存試答，不呼叫 submitAnswers、不寫入 outbox 或 sessionStorage（DATA-2）。
 */
function PreviewChapterCard({
  question,
  browse,
  related,
}: {
  question: Question;
  browse: boolean;
  related?: Related[string];
}) {
  const [state, setState] = useState<ChapterAnswer>(INITIAL_PREVIEW_STATE);
  const control = useMemo(
    () => ({
      state,
      waiting: false,
      blocked: false,
      peek: (peek: boolean) => setState((prev) => ({ ...prev, peek })),
      explain: (explanation: boolean) => setState((prev) => ({ ...prev, explanation })),
      retry: () => {},
      restart: () => setState(INITIAL_PREVIEW_STATE),
    }),
    [state],
  );

  return (
    <QuestionCard
      question={question}
      mode="chapter"
      isLoggedIn={false}
      previewMode
      browseMode={browse}
      selected={state.selected}
      onSelect={(key: OptionKey) => {
        if (browse || state.selected !== null) return;
        setState((prev) => ({ ...prev, selected: key, peek: false }));
      }}
      chapterControl={control}
      {...related}
    />
  );
}

const noop = () => () => {};

export function ChapterPractice({
  stamp,
  groupKey,
  groupId,
  practiceIds,
  preview,
  className,
}: {
  stamp: ReadingStamp;
  groupKey: string;
  groupId: string;
  practiceIds: string[];
  preview: boolean;
  className?: string;
}) {
  const viewer = useViewer();
  const store = useChapterAnswers();
  const key = stamp.sourceDigest + ":" + groupKey;
  const [trialOpen, setTrialOpen] = useState(false);
  const expanded = useSyncExternalStore(store?.subscribe ?? noop, () => !!store?.expanded.has(key), () => false);
  const open = preview ? trialOpen : expanded;
  const [browse, setBrowse] = useState(false);
  const [related, setRelated] = useState<Related>({});
  const [questions, setQuestions] = useState<Question[]>();
  const [status, setStatus] = useState<"idle" | "loading" | "failed">("idle");
  const [attempt, retry] = useState(0);

  useEffect(() => {
    if (!open || questions || !practiceIds.length) return;
    const controller = new AbortController();
    async function load() {
      setStatus("loading");
      try {
        const res = await fetch(sectionUrl(stamp, groupKey, preview) + "&practice=1", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (preview && res.status === 404) {
          location.reload();
          return;
        }
        if (!res.ok) throw new Error();
        const result: { questions: Question[]; sourceDigest: string; related?: Related } = await res.json();
        if (result.sourceDigest !== stamp.sourceDigest) throw new Error();
        const ordered = practiceIds.map((id) => result.questions.find((q) => q.id === id));
        if (ordered.some((q) => !q)) throw new Error();
        if (controller.signal.aborted) return;
        setRelated(result.related ?? {});
        setQuestions(ordered as Question[]);
        setStatus("idle");
      } catch {
        if (!controller.signal.aborted) setStatus("failed");
      }
    }
    void load();
    return () => controller.abort();
  }, [open, questions, attempt, stamp, groupKey, practiceIds, preview]);

  // 返回題組入口時，等還原的精選卡有實際高度再對齊一次。
  useEffect(() => {
    const target = groupId + "-questions";
    if (preview || !questions || location.hash !== "#" + target) return;
    const node = document.getElementById(target);
    if (node && document.activeElement === node) node.scrollIntoView({ block: "center" });
  }, [questions, preview, groupId]);

  if (!practiceIds.length) return null;

  const quizHint = preview
    ? "DEV 預覽試答，不會寫入帳號與本機紀錄"
    : viewer.loggedIn
      ? "選答後立即對答並記錄，答錯會納入錯題本"
      : "可練習，作答不會儲存";

  return (
    <QuestionBlockFrame
      label={`精選練習・${questionCountText("S9", practiceIds.length)}`}
      tone="subject"
      open={open}
      summaryDataPractice={groupKey}
      className={className}
      onToggle={(nextOpen) => {
        if (preview) setTrialOpen(nextOpen);
        else if (nextOpen !== expanded) store?.toggle(key);
      }}
    >
      {status === "loading" && (
        <div className="flex items-center gap-2 py-4 text-ui text-ink-muted">
          <Spinner label="載入考題中" /> 載入考題中…
        </div>
      )}
      {status === "failed" && (
        <p role="alert" className="text-ui text-incorrect-ink">
          無法取得題目，請
          <button type="button" onClick={() => retry(attempt + 1)} className="p-2 text-subj-deep underline">
            重試
          </button>
        </p>
      )}
      {questions && (
        <>
          <QuestionModeToggle
            browse={browse}
            onChange={setBrowse}
            quizHint={quizHint}
            browseLabel="直接看考題"
            tone="subject"
          />
          {questions.map((q) =>
            preview ? (
              <PreviewChapterCard key={`${q.id}-${browse}`} question={q} browse={browse} related={related[q.id]} />
            ) : (
              <ChapterCard
                key={`${q.id}-${browse}`}
                question={q}
                isLoggedIn={false}
                browseMode={browse}
                {...related[q.id]}
              />
            ),
          )}
        </>
      )}
    </QuestionBlockFrame>
  );
}
