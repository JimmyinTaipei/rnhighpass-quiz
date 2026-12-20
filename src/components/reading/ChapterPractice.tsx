"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { BookOpenCheck, Eye, EyeOff, RotateCcw } from "lucide-react";
import { QuestionModeToggle } from "@/components/learn/QuestionList";
import { QuestionBlockFrame } from "@/components/learn/ScopedQuestionBlock";
import type { QuestionCardProps } from "@/components/quiz/QuestionCard";
import { Badge, OptionRow, Spinner, buttonClass } from "@/components/ui/primitives";
import { useViewer } from "@/components/viewer/ViewerProvider";
import type { ReadingSection, ReadingStamp } from "@/lib/chapter-reading/types";
import { questionCountText } from "@/lib/question-sets";
import { OPTION_KEYS, isAnswerCorrect, isBonusAnswer, parseAcceptedAnswers, type OptionKey } from "@/lib/quiz-utils";
import type { Question } from "@/lib/types";
import { ChapterCard, useChapterAnswers } from "./ChapterAnswerProvider";

export function sectionUrl(stamp: ReadingStamp, key: string, preview = true) {
  return `/api/chapter-reading/${stamp.chapterId}/${key}?digest=${stamp.sourceDigest}${preview ? "" : "&published=1"}`;
}

function TrialExplanation({ q }: { q: Question }) {
  const bonus = isBonusAnswer(q.answer);
  const accepted = parseAcceptedAnswers(q.answer);
  const sections = [
    { label: "考點", text: q.key_point },
    { label: "正解原因", text: q.correct_reason },
    { label: "其他選項為何錯", text: q.wrong_options_reason },
    { label: "延伸提醒", text: q.extra_notes },
  ].filter((s): s is { label: string; text: string } => !!s.text);

  return (
    <div className="mt-4">
      <div className="mb-2 flex flex-wrap items-center gap-2 font-bold text-deep">
        <BookOpenCheck size={18} aria-hidden />
        <span>詳解</span>
        {bonus && <Badge tone="warning">送分題</Badge>}
        {!bonus && accepted.length > 1 && <Badge tone="warning">爭議題・正解 {q.answer}</Badge>}
        {!bonus && accepted.length <= 1 && (
          <span className="rounded-chip bg-correct-bg px-1.5 py-0.5 text-meta font-semibold text-correct-ink">
            正解 {q.answer}
          </span>
        )}
      </div>
      {sections.length > 0 ? (
        <div className="space-y-2">
          {sections.map((section) => (
            <section key={section.label} className="px-3.5 py-1.5">
              <h4 className="mb-1 text-ui font-bold text-subj-deep">【{section.label}】</h4>
              <p className="whitespace-pre-wrap text-body leading-[1.7] text-strong [overflow-wrap:anywhere]">
                {section.text}
              </p>
            </section>
          ))}
        </div>
      ) : q.explanation_text?.trim() ? (
        <p className="whitespace-pre-wrap px-3.5 py-1.5 text-body leading-[1.7] text-strong [overflow-wrap:anywhere]">
          {q.explanation_text}
        </p>
      ) : (
        <p className="px-3.5 py-1.5 text-ui text-ink-muted">本題目前暫無詳解</p>
      )}
    </div>
  );
}

// DEV 專用。只共用選項外觀與判分，支援「小測驗」與「直接看考題」兩種模式，不初始化個人工具、選項種子或提交佇列。
function Trial({ q, browse }: { q: Question; browse: boolean }) {
  const [selected, select] = useState<OptionKey | null>(null);
  const [peek, setPeek] = useState(false);
  const options = [q.option_a, q.option_b, q.option_c, q.option_d];
  const showAll = browse || (!selected && peek);
  const revealed = showAll || selected !== null;
  const correct = selected !== null && isAnswerCorrect(q.answer, selected);

  return (
    <article id={"question-" + q.id} className="space-y-3 border-t border-line py-4 first:border-t-0 first:pt-1">
      <p className="text-meta text-ink-muted">{q.source_text}</p>
      <p className="whitespace-pre-line text-body leading-relaxed font-medium text-strong">{q.stem}</p>
      <div role="radiogroup" aria-label={q.source_text} className="space-y-2">
        {OPTION_KEYS.map((k, index) => {
          const right = isAnswerCorrect(q.answer, k);
          const state = !revealed
            ? "idle"
            : showAll
              ? right
                ? "missed"
                : "dimmed"
              : right
                ? selected === k
                  ? "correct"
                  : "missed"
                : selected === k
                  ? "incorrect"
                  : "dimmed";
          return (
            <OptionRow
              key={k}
              letter={k}
              locked={revealed}
              onSelect={() => select(k)}
              state={state}
            >
              {options[index]}
            </OptionRow>
          );
        })}
      </div>

      {!browse && selected === null && (
        <button
          type="button"
          aria-expanded={peek}
          onClick={() => setPeek((v) => !v)}
          className={buttonClass({ variant: "plain", className: "-ml-2" })}
        >
          {peek ? <EyeOff size={16} aria-hidden /> : <Eye size={16} aria-hidden />}
          {peek ? "收起答案與詳解" : "看這一題的答案與詳解"}
        </button>
      )}

      {!browse && selected !== null && (
        <div className="flex items-center justify-between gap-3 text-ui">
          <strong role="status" className={correct ? "text-correct-ink" : "text-incorrect-ink"}>
            {correct ? "答對了，" : "答錯了，"}正解 {q.answer}
          </strong>
          <button
            type="button"
            className="inline-flex items-center gap-1 py-1 text-ink-muted hover:underline"
            onClick={() => {
              select(null);
              setPeek(false);
            }}
          >
            <RotateCcw size={14} aria-hidden />
            再練一次
          </button>
        </div>
      )}

      {showAll ? (
        <TrialExplanation q={q} />
      ) : selected !== null ? (
        <details open={!correct} className="rounded-btn bg-inset px-3 py-2">
          <summary className="cursor-pointer text-ui font-semibold text-subj-deep">看詳解</summary>
          <TrialExplanation q={q} />
        </details>
      ) : null}
    </article>
  );
}

type Related = Record<string, Pick<QuestionCardProps, "tables" | "knowledge" | "otherChapters" | "diseaseTags">>;

const noop = () => () => {};

export function ChapterPractice({ stamp, section, preview }: { stamp: ReadingStamp; section: ReadingSection; preview: boolean }) {
  const viewer = useViewer();
  const store = useChapterAnswers();
  const key = stamp.sourceDigest + ":" + section.key;
  const [trialOpen, setTrialOpen] = useState(false);
  const expanded = useSyncExternalStore(store?.subscribe ?? noop, () => !!store?.expanded.has(key), () => false);
  const open = preview ? trialOpen : expanded;
  const [browse, setBrowse] = useState(false);
  const [related, setRelated] = useState<Related>({});
  const [questions, setQuestions] = useState<Question[]>();
  const [status, setStatus] = useState<"idle" | "loading" | "failed">("idle");
  const [attempt, retry] = useState(0);

  useEffect(() => {
    if (!open || questions) return;
    const controller = new AbortController();
    async function load() {
      setStatus("loading");
      try {
        const res = await fetch(sectionUrl(stamp, section.key, preview) + "&practice=1", { cache: "no-store", signal: controller.signal });
        if (preview && res.status === 404) { location.reload(); return; }
        if (!res.ok) throw new Error();
        const result: { questions: Question[]; sourceDigest: string; related?: Related } = await res.json();
        if (result.sourceDigest !== stamp.sourceDigest) throw new Error();
        const ordered = section.practiceIds.map(id => result.questions.find(q => q.id === id));
        if (ordered.some(q => !q)) throw new Error();
        if (controller.signal.aborted) return;
        setRelated(result.related ?? {});
        setQuestions(ordered as Question[]);
        setStatus("idle");
      } catch { if (!controller.signal.aborted) setStatus("failed"); }
    }
    void load();
    return () => controller.abort();
  }, [open, questions, attempt, stamp, section, preview]);

  // 返回題組入口時，等還原的精選卡有實際高度再對齊一次。
  useEffect(() => {
    const target = section.id + "-questions";
    if (preview || !questions || location.hash !== "#" + target) return;
    const node = document.getElementById(target);
    if (node && document.activeElement === node) node.scrollIntoView({ block: "center" });
  }, [questions, preview, section.id]);

  const quizHint = preview
    ? "DEV 預覽試答，不會寫入帳號與本機紀錄"
    : viewer.loggedIn
      ? "選答後立即對答並記錄，答錯會納入錯題本"
      : "可練習，作答不會儲存";

  return (
    <QuestionBlockFrame
      label={`本節精選・${questionCountText("S9", section.practiceIds.length)}`}
      tone="subject"
      open={open}
      summaryDataPractice={section.key}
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
              <Trial q={q} browse={browse} key={q.id} />
            ) : (
              <ChapterCard
                key={`${q.id}-${browse}`}
                question={q}
                isLoggedIn={false}
                browseMode={browse}
                hideExplanationWhenCorrect
                {...related[q.id]}
              />
            ),
          )}
        </>
      )}
    </QuestionBlockFrame>
  );
}
