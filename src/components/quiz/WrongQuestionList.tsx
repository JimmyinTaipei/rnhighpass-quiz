"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, ChevronRight } from "lucide-react";
import { AnswerSheet, type AnswerSheetCell } from "@/components/mock-exam/AnswerSheet";
import { Button, SectionTitle } from "@/components/ui/primitives";
import type { KnowledgeRef } from "@/lib/knowledge/exam";
import {
  formatDisplayCorrectAnswer,
  isOptionOrderShuffled,
  toDisplayOptionLetter,
  type OptionKey,
} from "@/lib/quiz-utils";
import type { Question } from "@/lib/types";
import { cn } from "@/lib/utils";
import { QuestionCard } from "./QuestionCard";
import { ErrorMarkBar } from "./ErrorMarkBar";
import { DONT_KNOW_OPTION } from "@/lib/answer-marks";

const STEM_PREVIEW_CHARS = 30;

export interface WrongItem {
  q: Question;
  choice: OptionKey | "" | null;
  /** 這題在整輪裡的題號（1 起算），跟答案方格上的 [N] 一致 */
  number: number;
  /** D1：本輪若開啟選項打亂，傳入該題顯示順序以維持畫面字母與原卷對照 */
  optionOrder?: readonly OptionKey[];
}

interface WrongQuestionListProps {
  sheetCells: AnswerSheetCell[];
  wrong: WrongItem[];
  knowledgeByQuestion?: Record<string, KnowledgeRef[]>;
  devMode?: boolean;
  previewMode?: boolean;
  /** W1：登入且非預覽模式時顯示錯因標記 */
  canMark?: boolean;
  /** 臨時測驗只提供登入提示，不接受標記。 */
  guestQuiz?: boolean;
  marksById?: Record<string, number>;
  priorWrongCounts?: Record<string, number>;
  onChangeMarks?: (questionId: string, nextMarks: number) => void;
}

function stemPreview(stem: string): string {
  const chars = Array.from(stem.replace(/\s+/g, " ").trim());
  return chars.length > STEM_PREVIEW_CHARS ? `${chars.slice(0, STEM_PREVIEW_CHARS).join("")}…` : chars.join("");
}

/**
 * 測驗結束頁的「答案方格＋答錯的題目」（21c）：
 * - 答錯的題目預設每題收成一行（題號、題幹前 30 字、你的答案 → 正解），點開才看完整題目與詳解；不分頁，方格跳題才不用先換頁
 * - 從方格點題號：自動展開那一題並捲過去；每題展開後右上有「回到答案表 ↑」，捲離方格後右下也浮一顆「答案表」鈕
 */
export function WrongQuestionList({
  sheetCells,
  wrong,
  knowledgeByQuestion,
  devMode,
  previewMode,
  canMark = false,
  guestQuiz = false,
  marksById,
  priorWrongCounts,
  onChangeMarks,
}: WrongQuestionListProps) {
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set());
  const [pendingScroll, setPendingScroll] = useState<string | null>(null);
  const [sheetVisible, setSheetVisible] = useState(true);
  const sheetRef = useRef<HTMLDivElement>(null);
  const wrongIds = new Set(wrong.map((w) => w.q.id));

  // 方格是否還在畫面上：不在了就浮出「答案表」鈕
  useEffect(() => {
    const el = sheetRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => setSheetVisible(entry.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // 展開後再捲過去（展開前後高度不同，等 DOM 更新）
  useEffect(() => {
    if (!pendingScroll) return;
    const id = pendingScroll;
    const frame = requestAnimationFrame(() => {
      document.getElementById(`result-${id}`)?.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
      setPendingScroll(null);
    });
    return () => cancelAnimationFrame(frame);
  }, [pendingScroll]);

  const toggle = (id: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const jumpTo = (id: string) => {
    if (!wrongIds.has(id)) return;
    setOpen((prev) => new Set(prev).add(id));
    setPendingScroll(id);
  };

  const backToSheet = () => sheetRef.current?.scrollIntoView({ behavior: scrollBehavior(), block: "center" });

  const allOpen = wrong.length > 0 && wrong.every((w) => open.has(w.q.id));

  return (
    <>
      <div ref={sheetRef} id="answer-sheet" className="mb-6 scroll-mt-20">
        <AnswerSheet cells={sheetCells} onSelect={jumpTo} />
      </div>

      {wrong.length > 0 && (
        <div className="mb-6">
          <SectionTitle
            action={
              <div className="flex items-center gap-1">
                <Button size="md" onClick={() => setOpen(new Set(wrong.map((w) => w.q.id)))} disabled={allOpen}>
                  全部展開
                </Button>
                <Button size="md" onClick={() => setOpen(new Set())} disabled={open.size === 0}>
                  全部收合
                </Button>
              </div>
            }
          >
            答錯的題目（{wrong.length} 題）
          </SectionTitle>
          <ul className="space-y-2">
            {wrong.map(({ q, choice, number, optionOrder }) => {
              const isOpen = open.has(q.id);
              const shuffled = isOptionOrderShuffled(optionOrder);
              const shownChoice =
                choice !== null && choice !== DONT_KNOW_OPTION
                  ? toDisplayOptionLetter(choice, optionOrder)
                  : null;
              const correctInfo = formatDisplayCorrectAnswer(q.answer, optionOrder);
              return (
                <li key={q.id} id={`result-${q.id}`} className="scroll-mt-20 rounded-card border border-line bg-card">
                  <div className="flex items-center gap-2 pr-2">
                    <button
                      type="button"
                      onClick={() => toggle(q.id)}
                      aria-expanded={isOpen}
                      className="flex min-h-(--tap) min-w-0 flex-1 items-center gap-2 rounded-card px-3 py-2 text-left text-ui transition-colors duration-(--dur-fast) hover:bg-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-accent"
                    >
                      <ChevronRight
                        size={16}
                        aria-hidden
                        className={cn("shrink-0 text-ink-muted transition-transform duration-(--dur-fast)", isOpen && "rotate-90")}
                      />
                      <span className="shrink-0 font-semibold tabular-nums text-blue-accent">[{number}]</span>
                      <span className="min-w-0 flex-1 truncate text-ink-strong">{stemPreview(q.stem)}</span>
                      <span className="shrink-0 whitespace-nowrap text-meta tabular-nums text-ink-muted">
                        {choice === DONT_KNOW_OPTION ? (
                          <span className="font-semibold text-incorrect-text">不會</span>
                        ) : (
                          <>
                            你的答案{" "}
                            <span className="font-semibold text-incorrect-text">{shownChoice ?? "—"}</span>
                            {shuffled && shownChoice && <span>（原卷 {choice}）</span>}
                          </>
                        )}{" "}
                        → 正解{" "}
                        <span className="font-semibold text-correct-text">{correctInfo.display}</span>
                        {shuffled && !correctInfo.isBonus && correctInfo.displayLetters.length > 0 && (
                          <span>（原卷 {correctInfo.original}）</span>
                        )}
                      </span>
                    </button>
                    {isOpen && (
                      <button
                        type="button"
                        onClick={backToSheet}
                        className="inline-flex h-8 shrink-0 items-center gap-1 rounded-btn px-2 text-meta font-medium text-ink-muted transition-colors duration-(--dur-fast) hover:bg-hover hover:text-ink-strong"
                      >
                        回到答案表 <ArrowUp size={13} aria-hidden />
                      </button>
                    )}
                  </div>
                  {isOpen && (
                    <div className="border-t border-line px-3 pt-3">
                      <QuestionCard
                        question={q}
                        mode="quiz"
                        isLoggedIn={false}
                        guestQuiz={guestQuiz}
                        revealAnswer={choice ?? undefined}
                        shuffleOptions={shuffled}
                        optionOrder={shuffled ? optionOrder : undefined}
                        knowledge={knowledgeByQuestion?.[q.id]}
                        devMode={devMode}
                        previewMode={previewMode}
                        belowOptions={
                          (canMark || guestQuiz) && onChangeMarks ? (
                            <ErrorMarkBar
                              marks={marksById?.[q.id] ?? 0}
                              onChange={(nextMarks) => onChangeMarks(q.id, nextMarks)}
                              allowSlip={choice !== DONT_KNOW_OPTION}
                              isOldMistake={(priorWrongCounts?.[q.id] ?? 0) >= 1}
                              className="mb-3"
                            />
                          ) : undefined
                        }
                      />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* 捲離答案方格後，右下浮一顆「答案表」（疊在「回到頂端」上方，兩顆不重疊） */}
      {wrong.length > 0 && !sheetVisible && (
        <button
          type="button"
          onClick={backToSheet}
          className="fixed right-3 bottom-[calc(3.5rem+env(safe-area-inset-bottom)+var(--scroll-top-mobile-offset,1rem)+3.25rem)] z-30 inline-flex h-11 items-center gap-1.5 rounded-full border border-line bg-card/90 px-4 text-ui font-medium text-blue-accent shadow-pop backdrop-blur-xl transition-colors duration-(--dur-fast) hover:bg-hover md:right-(--desktop-float-right,1.5rem) md:bottom-20"
        >
          <ArrowUp size={16} aria-hidden /> 答案表
        </button>
      )}
    </>
  );
}

function scrollBehavior(): ScrollBehavior {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
}
