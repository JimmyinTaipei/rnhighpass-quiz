"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUp, ChevronRight } from "lucide-react";
import { AnswerSheet, type AnswerSheetCell } from "@/components/mock-exam/AnswerSheet";
import { Badge, Button, Chip, SectionTitle } from "@/components/ui/primitives";
import type { KnowledgeRef } from "@/lib/knowledge/exam";
import type { QuestionOutcome } from "@/lib/mock-exam/session";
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
import { DONT_KNOW_OPTION, hasUnsureMark } from "@/lib/answer-marks";

const STEM_PREVIEW_CHARS = 30;

export type ReviewFilter = "all" | "wrong" | "marked" | "unanswered";

export interface WrongItem {
  q: Question;
  choice: OptionKey | "" | null;
  /** 這題在整輪裡的題號（1 起算），跟答案方格上的 [N] 一致 */
  number: number;
  /** 結果狀態：未傳時依舊版預設視為 wrong */
  outcome?: QuestionOutcome;
  /** 是否在作答時有註記（不確定或錯因標記） */
  marked?: boolean;
  /** D1：本輪若開啟選項打亂，傳入該題顯示順序以維持畫面字母與原卷對照 */
  optionOrder?: readonly OptionKey[];
}

interface WrongQuestionListProps {
  sheetCells: AnswerSheetCell[];
  /** 整輪可檢討題目（含答對、答錯、註記、未作答）；舊呼叫端僅傳 wrong 時也相容 */
  items?: WrongItem[];
  wrong?: WrongItem[];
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
 * 測驗結束頁的「答案方格＋題目檢討」（Muse #3）：
 * - 支援「全部／錯題／註記／未作答」篩選，未作答題亦可展開檢討
 * - 預設每題收成一行（題號、題幹前 30 字、作答結果 → 正解），點開才看完整題目與詳解
 * - 從方格點任何題號：若不在目前篩選清單內會切回「全部」，並自動展開與捲動定位該題
 */
export function WrongQuestionList({
  sheetCells,
  items,
  wrong = [],
  knowledgeByQuestion,
  devMode,
  previewMode,
  canMark = false,
  guestQuiz = false,
  marksById,
  priorWrongCounts,
  onChangeMarks,
}: WrongQuestionListProps) {
  const reviewItems = useMemo<WrongItem[]>(
    () =>
      items ??
      wrong.map((item) => ({
        ...item,
        outcome: item.outcome ?? (item.choice === null ? "unanswered" : "wrong"),
      })),
    [items, wrong],
  );

  const isMarkedItem = (item: WrongItem) =>
    Boolean(item.marked) || Boolean(marksById?.[item.q.id]);

  const counts = useMemo(() => {
    let wrongCount = 0;
    let markedCount = 0;
    let unansweredCount = 0;
    for (const item of reviewItems) {
      if (item.outcome === "wrong") wrongCount += 1;
      if (item.outcome === "unanswered") unansweredCount += 1;
      if (Boolean(item.marked) || Boolean(marksById?.[item.q.id])) markedCount += 1;
    }
    return {
      all: reviewItems.length,
      wrong: wrongCount,
      marked: markedCount,
      unanswered: unansweredCount,
    };
  }, [reviewItems, marksById]);

  const [filter, setFilter] = useState<ReviewFilter>(() => {
    if (counts.wrong > 0) return "wrong";
    if (counts.unanswered > 0) return "unanswered";
    return "all";
  });
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set());
  const [pendingScroll, setPendingScroll] = useState<string | null>(null);
  const [sheetVisible, setSheetVisible] = useState(true);
  const sheetRef = useRef<HTMLDivElement>(null);
  const itemIds = useMemo(() => new Set(reviewItems.map((item) => item.q.id)), [reviewItems]);

  const filteredItems = useMemo(() => {
    if (filter === "all") return reviewItems;
    if (filter === "wrong") return reviewItems.filter((item) => item.outcome === "wrong");
    if (filter === "unanswered") return reviewItems.filter((item) => item.outcome === "unanswered");
    return reviewItems.filter((item) => Boolean(item.marked) || Boolean(marksById?.[item.q.id]));
  }, [reviewItems, filter, marksById]);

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
  }, [pendingScroll, filter]);

  const toggle = (id: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const jumpTo = (id: string) => {
    if (!itemIds.has(id)) return;
    if (!filteredItems.some((item) => item.q.id === id)) {
      setFilter("all");
    }
    setOpen((prev) => new Set(prev).add(id));
    setPendingScroll(id);
  };

  const backToSheet = () => sheetRef.current?.scrollIntoView({ behavior: scrollBehavior(), block: "center" });

  const allOpen = filteredItems.length > 0 && filteredItems.every((w) => open.has(w.q.id));
  const anyOpen = filteredItems.some((w) => open.has(w.q.id));

  const filterTitle: Record<ReviewFilter, string> = {
    all: `全部題目（${filteredItems.length} 題）`,
    wrong: `答錯的題目（${filteredItems.length} 題）`,
    marked: `有註記的題目（${filteredItems.length} 題）`,
    unanswered: `未作答的題目（${filteredItems.length} 題）`,
  };

  return (
    <>
      <div ref={sheetRef} id="answer-sheet" className="mb-6 scroll-mt-20">
        <AnswerSheet cells={sheetCells} onSelect={jumpTo} />
      </div>

      {reviewItems.length > 0 && (
        <div className="mb-6">
          <div role="group" aria-label="檢討題目篩選" className="mb-3 flex flex-wrap gap-2">
            {(
              [
                { key: "all", label: "全部", count: counts.all },
                { key: "wrong", label: "錯題", count: counts.wrong },
                { key: "marked", label: "註記", count: counts.marked },
                { key: "unanswered", label: "未作答", count: counts.unanswered },
              ] as const
            ).map((opt) => (
              <Chip
                key={opt.key}
                selected={filter === opt.key}
                count={opt.count}
                onToggle={() => setFilter(opt.key)}
              >
                {opt.label}
              </Chip>
            ))}
          </div>

          <SectionTitle
            action={
              filteredItems.length > 0 ? (
                <div className="flex items-center gap-1">
                  <Button
                    size="md"
                    onClick={() => setOpen(new Set(filteredItems.map((w) => w.q.id)))}
                    disabled={allOpen}
                  >
                    全部展開
                  </Button>
                  <Button
                    size="md"
                    onClick={() =>
                      setOpen((prev) => {
                        const next = new Set(prev);
                        for (const item of filteredItems) next.delete(item.q.id);
                        return next;
                      })
                    }
                    disabled={!anyOpen}
                  >
                    全部收合
                  </Button>
                </div>
              ) : undefined
            }
          >
            {filterTitle[filter]}
          </SectionTitle>

          {filteredItems.length === 0 ? (
            <p className="rounded-card border border-line bg-inset px-4 py-6 text-center text-ui text-ink-muted">
              這個篩選條件下沒有題目
            </p>
          ) : (
            <ul className="space-y-2">
              {filteredItems.map((item) => {
                const { q, choice, number, optionOrder } = item;
                const outcome = item.outcome ?? (choice === null ? "unanswered" : "wrong");
                const isOpen = open.has(q.id);
                const shuffled = isOptionOrderShuffled(optionOrder);
                const shownChoice =
                  choice !== null && choice !== DONT_KNOW_OPTION
                    ? toDisplayOptionLetter(choice, optionOrder)
                    : null;
                const correctInfo = formatDisplayCorrectAnswer(q.answer, optionOrder);
                const itemMarks = marksById?.[q.id] ?? 0;
                const showUnsureBadge = hasUnsureMark(itemMarks) || (Boolean(item.marked) && outcome !== "wrong");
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
                        {isMarkedItem(item) && (
                          <Badge tone="warning" className="hidden shrink-0 sm:inline-flex">
                            註記
                          </Badge>
                        )}
                        <span className="shrink-0 whitespace-nowrap text-meta tabular-nums text-ink-muted">
                          {outcome === "unanswered" ? (
                            <>
                              <span className="font-semibold text-ink-muted">未作答</span> → 正解{" "}
                              <span className="font-semibold text-correct-ink">{correctInfo.display}</span>
                            </>
                          ) : outcome === "correct" ? (
                            <>
                              你的答案{" "}
                              <span className="font-semibold text-correct-ink">{shownChoice ?? "—"}</span>
                              {shuffled && shownChoice && <span>（原卷 {choice}）</span>}
                            </>
                          ) : choice === DONT_KNOW_OPTION ? (
                            <>
                              <span className="font-semibold text-incorrect-ink">不會</span> → 正解{" "}
                              <span className="font-semibold text-correct-ink">{correctInfo.display}</span>
                            </>
                          ) : (
                            <>
                              你的答案{" "}
                              <span className="font-semibold text-incorrect-ink">{shownChoice ?? "—"}</span>
                              {shuffled && shownChoice && <span>（原卷 {choice}）</span>} → 正解{" "}
                              <span className="font-semibold text-correct-ink">{correctInfo.display}</span>
                            </>
                          )}
                          {outcome !== "correct" &&
                            shuffled &&
                            !correctInfo.isBonus &&
                            correctInfo.displayLetters.length > 0 && (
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
                          browseMode={outcome === "unanswered"}
                          revealAnswer={outcome === "unanswered" ? undefined : (choice ?? undefined)}
                          shuffleOptions={shuffled}
                          optionOrder={shuffled ? optionOrder : undefined}
                          unsureBadge={showUnsureBadge}
                          unsureMuted={outcome === "wrong"}
                          knowledge={knowledgeByQuestion?.[q.id]}
                          devMode={devMode}
                          previewMode={previewMode}
                          belowOptions={
                            outcome === "wrong" && (canMark || guestQuiz) && onChangeMarks ? (
                              <ErrorMarkBar
                                marks={itemMarks}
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
          )}
        </div>
      )}

      {/* 捲離答案方格後，右下浮一顆「答案表」（疊在「回到頂端」上方，兩顆不重疊） */}
      {reviewItems.length > 0 && !sheetVisible && (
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
