"use client";

import { ChapterCard, useChapterAnswers } from "./ChapterAnswerProvider";
import type { QuestionCardProps } from "@/components/quiz/QuestionCard";
import { useEffect, useState, useSyncExternalStore } from "react";
import { ChevronDown, RotateCcw } from "lucide-react";
import { OptionRow } from "@/components/ui/primitives";
import { OPTION_KEYS, isAnswerCorrect, type OptionKey } from "@/lib/quiz-utils";
import type { Question } from "@/lib/types";
import type { ReadingSection, ReadingStamp } from "@/lib/chapter-reading/types";
import { questionCountText } from "@/lib/question-sets";

export function sectionUrl(stamp: ReadingStamp, key: string, preview = true) {
  return `/api/chapter-reading/${stamp.chapterId}/${key}?digest=${stamp.sourceDigest}${preview ? "" : "&published=1"}`;
}

// DEV 專用。只共用選項外觀與判分，不初始化正式卡的個人工具、選項種子或提交佇列。
function Trial({ q }: { q: Question }) {
  const [selected, select] = useState<OptionKey | "peek" | null>(null);
  const options = [q.option_a, q.option_b, q.option_c, q.option_d];
  const correct = selected && isAnswerCorrect(q.answer, selected);
  return <article id={"question-" + q.id} className="space-y-3 border-t border-line py-4">
    <p className="text-meta text-ink-muted">{q.source_text}</p>
    <p className="whitespace-pre-line text-body leading-relaxed font-medium text-strong">{q.stem}</p>
    <div role="radiogroup" aria-label={q.source_text} className="space-y-2">
      {OPTION_KEYS.map((k, index) => {
        const right = isAnswerCorrect(q.answer, k);
        return <OptionRow key={k} letter={k} locked={!!selected} onSelect={() => select(k)}
          state={!selected ? "idle" : right ? (selected === k ? "correct" : "missed") : selected === k ? "incorrect" : "dimmed"}>
          {options[index]}
        </OptionRow>;
      })}
    </div>
    {!selected ? <button type="button" className="py-1 text-ui text-subj-deep hover:underline" onClick={() => select("peek")}>看這一題的答案</button> :
      <>
        <div className="flex items-center justify-between gap-3 text-ui">
          <strong role="status" className={correct || selected === "peek" ? "text-correct-ink" : "text-incorrect-ink"}>
            {selected === "peek" ? "" : correct ? "答對了，" : "答錯了，"}正解 {q.answer}
          </strong>
          <button type="button" className="inline-flex items-center gap-1 py-1 text-ink-muted hover:underline" onClick={() => select(null)}>
            <RotateCcw size={14} aria-hidden />再練一次
          </button>
        </div>
        <details className="rounded-btn bg-page px-3 py-2">
          <summary className="cursor-pointer text-ui font-semibold text-subj-deep">看詳解</summary>
          <p className="mt-2 text-ui leading-relaxed whitespace-pre-line">{q.explanation_text || q.correct_reason}</p>
        </details>
      </>}
  </article>;
}

type Related = Record<string, Pick<QuestionCardProps, "tables" | "knowledge" | "otherChapters" | "diseaseTags">>;

const noop = () => () => {};

export function ChapterPractice({ stamp, section, preview }: { stamp: ReadingStamp; section: ReadingSection; preview: boolean }) {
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
  return <div className="my-3 rounded-btn border border-line bg-card px-3 sm:px-4">
    <button type="button" data-practice={section.key} aria-expanded={open}
      className="flex w-full items-center justify-between gap-2 py-3 text-ui font-semibold text-subj-deep"
      onClick={() => {
        if (preview) setTrialOpen(!trialOpen);
        else store?.toggle(key);
      }}>
      就地練 {questionCountText("S9", section.practiceIds.length)}
      <ChevronDown size={18} aria-hidden className={open ? "rotate-180" : ""} />
    </button>
    <div hidden={!open}>
      {!preview && questions && <button type="button" aria-pressed={browse} className="mb-2 py-2 text-ui text-subj-deep hover:underline"
        onClick={() => setBrowse(!browse)}>{browse ? "回到練習" : "看這組答案"}</button>}
      {status === "loading" && <p role="status">正在載入精選題…</p>}
      {status === "failed" && <p role="alert">無法取得題目，請
        <button type="button" onClick={() => retry(attempt + 1)} className="p-2 text-subj-deep underline">重試</button></p>}
      {questions?.map(q => preview ? <Trial q={q} key={q.id} /> :
        <ChapterCard key={q.id} question={q} isLoggedIn={false} browseMode={browse}
          hideExplanationWhenCorrect {...related[q.id]} />)}
    </div>
  </div>;
}
