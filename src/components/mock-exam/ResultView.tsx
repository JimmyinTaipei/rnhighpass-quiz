"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUp, BookmarkCheck, BookOpen, BookOpenCheck, CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import {
  formatDisplayCorrectAnswer,
  isAnswerCorrect,
  isBonusAnswer,
  isOptionOrderShuffled,
  OPTION_KEYS,
  parseAcceptedAnswers,
  toDisplayOptionLetter,
} from "@/lib/quiz-utils";
import {
  ANSWER_SAVE_STATUS_COPY,
  PREVIEW_MODE_NO_RECORD_COPY,
  type AnswerSaveStatus,
} from "@/lib/answer-outbox";
import { GoogleLoginButton } from "@/components/ui/GoogleLoginButton";
import { explanationParts } from "@/components/print/PrintQuestion";
import type { MockQuestion } from "@/lib/mock-exam/data";
import { parsePaperSlug } from "@/lib/mock-exam/labels";
import type { ExamResult, ExamSession } from "@/lib/mock-exam/session";
import { examPaperBrowseHref, isExamGroupId } from "@/lib/plans";
import { AnswerSheet } from "./AnswerSheet";
import { QuestionStem, optionText } from "./QuestionView";
import { RichText } from "./RichText";

export function correctAnswerLabel(answer: string) {
  if (isBonusAnswer(answer)) return "送分";
  const accepted = parseAcceptedAnswers(answer);
  return accepted.length > 0 ? accepted.join("/") : answer.trim() || "—";
}

export function mockExamPaperBrowseHref(paperSlug: string, groupId: string): string | null {
  const parsed = parsePaperSlug(paperSlug);
  if (!parsed || !isExamGroupId(groupId)) return null;
  const sittingKey = parsed.isMakeup ? `${parsed.sitting}m` : parsed.sitting;
  return examPaperBrowseHref(sittingKey, groupId);
}

/**
 * 交卷後的成績頁（D1 模擬考、D4 詳解、UT-1）：
 * - 題號格的作答與正解皆依作答當下的畫面字母顯示（沿用 session.orders）
 * - 點開題目依作答順序呈現，並另標「原卷 X」方便對照歷年考卷詳解
 * - 判分與寫入資料庫仍以原始字母為準
 */
export function ResultView({
  paperSlug,
  groupId,
  title,
  subjectName,
  questions,
  session,
  result,
  onRestart,
  simplified = false,
  isLoggedIn = false,
  saveStatus = "idle",
  saveMessage = null,
  previewMode = false,
  sessionSaveFailed = false,
  loginNextPath,
  onBeforeLogin,
  onRetrySave,
  onRetryLocalSave,
  onAbandonAndLeave,
  adoptedSaved = false,
}: {
  paperSlug: string;
  groupId: string;
  title: string;
  subjectName: string;
  questions: MockQuestion[];
  session: ExamSession;
  result: ExamResult;
  onRestart: () => void;
  /** 主站模擬考（非獨立考場站）才顯示「查看本卷詳解」與「查看錯題管理」 */
  simplified?: boolean;
  isLoggedIn?: boolean;
  saveStatus?: AnswerSaveStatus;
  saveMessage?: string | null;
  previewMode?: boolean;
  sessionSaveFailed?: boolean;
  /** 主站未登入者交卷後顯示登入儲存卡片，並指定登入後回跳這張考卷的路徑 */
  loginNextPath?: string;
  /** 按下登入儲存卡片的登入鈕前呼叫（回傳 false 時中止導頁，例如本機快照寫入失敗） */
  onBeforeLogin?: () => string | false | void;
  /** B20：成績寫入帳號失敗（saveStatus === "failed"）時手動重試送出 */
  onRetrySave?: () => void;
  /** B05：本機交卷快照寫入失敗時，重新寫入並回讀核對 */
  onRetryLocalSave?: () => boolean;
  /** B05：本機存檔失敗時明確放棄本次成績並離開 */
  onAbandonAndLeave?: () => void;
  /** 剛從本機 guest 存檔承接並成功入帳時顯示提示 */
  adoptedSaved?: boolean;
}) {
  const [filter, setFilter] = useState<"all" | "wrong" | "marked" | "unanswered">("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const sheetSectionRef = useRef<HTMLElement>(null);
  const detailRef = useRef<HTMLElement>(null);

  const allCells = useMemo(
    () =>
      questions.map((q, i) => {
        const order = session.orders[q.id] ?? [...OPTION_KEYS];
        const origChoice = session.answers[q.id];
        const displayChoice = origChoice ? toDisplayOptionLetter(origChoice, order) : "";
        const correctInfo = formatDisplayCorrectAnswer(q.answer, order);
        return {
          id: q.id,
          number: i + 1,
          bonus: isBonusAnswer(q.answer),
          answer: displayChoice,
          mark: session.marks[q.id],
          outcome: result.outcomes[q.id],
          correctAnswer: correctInfo.display,
        };
      }),
    [questions, session.orders, session.answers, session.marks, result.outcomes],
  );

  const filterCounts = useMemo(
    () => ({
      all: allCells.length,
      wrong: allCells.filter((c) => c.outcome === "wrong").length,
      marked: allCells.filter((c) => Boolean(c.mark)).length,
      unanswered: allCells.filter((c) => c.outcome === "unanswered").length,
    }),
    [allCells],
  );

  const visibleCells = useMemo(() => {
    if (filter === "all") return allCells;
    if (filter === "wrong") return allCells.filter((c) => c.outcome === "wrong");
    if (filter === "marked") return allCells.filter((c) => Boolean(c.mark));
    return allCells.filter((c) => c.outcome === "unanswered");
  }, [allCells, filter]);

  useEffect(() => {
    if (!openId) return;
    const frame = requestAnimationFrame(() => {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      detailRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    });
    return () => cancelAnimationFrame(frame);
  }, [openId]);

  const openQuestion = questions.find((q) => q.id === openId);
  const openIndex = questions.findIndex((q) => q.id === openId);
  const openOrder = openQuestion ? (session.orders[openQuestion.id] ?? [...OPTION_KEYS]) : [...OPTION_KEYS];
  const openIsShuffled = isOptionOrderShuffled(openOrder);
  const openBonus = openQuestion ? isBonusAnswer(openQuestion.answer) : false;
  const openAccepted = openQuestion ? parseAcceptedAnswers(openQuestion.answer) : [];
  const openCorrectInfo = openQuestion
    ? formatDisplayCorrectAnswer(openQuestion.answer, openOrder)
    : null;
  const openMyOrig = openQuestion ? session.answers[openQuestion.id] : undefined;
  const openMyDisplay = openMyOrig ? toDisplayOptionLetter(openMyOrig, openOrder) : null;
  const openExplanationParts = openQuestion ? explanationParts(openQuestion) : [];
  const bonusCount = questions.filter(q => isBonusAnswer(q.answer)).length;
  const passed = result.score >= 60;
  const hasWrong = result.wrong > 0;

  const usedMinutes = Math.max(
    1,
    Math.round(Math.max(0, (session.finishedAt ?? session.startedAt) - session.startedAt) / 60000),
  );
  const browseHref = simplified ? mockExamPaperBrowseHref(paperSlug, groupId) : null;

  return (
    <div className="space-y-6">
      {sessionSaveFailed && !loginNextPath && saveStatus !== "saved" && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-warning/40 bg-warning-bg px-4 py-3 text-sm font-medium text-warning-ink"
        >
          <span>瀏覽器無法寫入本機存檔，重新整理或離開頁面會遺失這次成績</span>
          {(onRetryLocalSave || onAbandonAndLeave) && (
            <div className="flex flex-wrap items-center gap-2">
              {onAbandonAndLeave && (
                <button
                  type="button"
                  onClick={onAbandonAndLeave}
                  className="inline-flex min-h-8 items-center rounded-full border border-incorrect/40 bg-incorrect-bg px-3 py-1 text-xs font-medium text-incorrect-ink hover:opacity-85"
                >
                  放棄並離開
                </button>
              )}
              {onRetryLocalSave && (
                <button
                  type="button"
                  onClick={() => onRetryLocalSave()}
                  className="inline-flex min-h-8 items-center gap-1 rounded-full bg-deep px-3 py-1 text-xs font-medium text-on-accent hover:opacity-90"
                >
                  <RotateCcw size={13} aria-hidden />
                  重試儲存
                </button>
              )}
            </div>
          )}
        </div>
      )}
      {loginNextPath && (
        sessionSaveFailed ? (
          <section
            aria-label="本機存檔失敗"
            role="alert"
            className="flex flex-col gap-4 rounded-card border border-warning/40 bg-warning-bg p-5 md:flex-row md:items-center md:justify-between"
          >
            <div className="space-y-1">
              <p className="text-ui font-semibold text-warning-ink">
                無法寫入本機存檔，暫時不能前往登入承接
              </p>
              <p className="text-meta text-warning-ink">
                瀏覽器停用了本機儲存或空間不足。若現在前往登入或離開頁面，這次模擬考成績會遺失；請先清理空間後按「重試儲存」，或選擇「放棄並離開」
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {onAbandonAndLeave && (
                <button
                  type="button"
                  onClick={onAbandonAndLeave}
                  className="inline-flex min-h-(--tap) items-center rounded-full border border-incorrect/40 bg-incorrect-bg px-4 py-2 text-ui font-medium text-incorrect-ink hover:opacity-85"
                >
                  放棄並離開
                </button>
              )}
              {onRetryLocalSave && (
                <button
                  type="button"
                  onClick={() => onRetryLocalSave()}
                  className="inline-flex min-h-(--tap) items-center gap-1.5 rounded-full bg-deep px-4 py-2 text-ui font-semibold text-on-accent hover:opacity-90"
                >
                  <RotateCcw size={15} aria-hidden />
                  重試儲存
                </button>
              )}
            </div>
          </section>
        ) : (
          <section
            aria-label="登入儲存作答紀錄"
            className="flex flex-col gap-4 rounded-card border border-line bg-card p-5 md:flex-row md:items-center md:justify-between"
          >
            <div className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-btn bg-blue-light text-blue-deep"
              >
                <BookmarkCheck size={18} />
              </span>
              <div className="space-y-1">
                <p className="text-ui font-semibold text-ink-strong">
                  登入後可把這次作答與錯題存進你的帳號
                </p>
                <p className="text-meta text-ink-muted">
                  請在交卷後 24 小時內用這台裝置登入。帳號已有同卷存檔時會保留原場次，不會承接這場
                </p>
              </div>
            </div>
            <div className="shrink-0">
              <GoogleLoginButton next={loginNextPath} onBeforeLogin={onBeforeLogin} />
            </div>
          </section>
        )
      )}

      {adoptedSaved && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-card border border-correct/40 bg-correct-bg px-4 py-3 text-ui font-medium text-correct-ink"
        >
          <CheckCircle2 size={18} className="shrink-0 text-correct" />
          <span>
            {hasWrong
              ? "已將這次模擬考作答儲存到你的帳號，答錯的題目已收進錯題管理"
              : "已將這次模擬考作答儲存到你的帳號"}
          </span>
        </div>
      )}

      <section className="rounded-card border border-card-border bg-card p-6">
        <p className="mb-1 text-sm text-muted">{title}</p>
        <h1 className="mb-4 text-xl font-bold text-deep">{subjectName}・成績</h1>
        <div className="flex flex-wrap items-end gap-x-8 gap-y-3">
          <div>
            <p className="text-xs text-muted">得分</p>
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1.5">
              <p className="text-5xl font-bold text-deep tabular-nums">
                {result.score}
                <span className="ml-1.5 text-2xl font-semibold text-muted">/ 100</span>
              </p>
              {bonusCount > 0 && <span className="text-meta text-ink">含送分 {bonusCount} 題</span>}
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-meta font-semibold ${
                  passed
                    ? "bg-correct-bg text-correct-ink"
                    : "bg-incorrect-bg text-incorrect-ink"
                }`}
              >
                {passed ? "達及格線" : "未達及格線"}（60 分及格）
              </span>
            </div>
          </div>
          {/* 批次 sA-2 #4：標籤 text-ui、數字 text-display，跟左邊的大分數協調（原本都是 14px） */}
          <dl className="grid grid-cols-2 gap-x-8 gap-y-3 text-ui sm:grid-cols-4 sm:gap-x-6">
            <div>
              <dt className="text-ink-muted">答對</dt>
              <dd className="text-display font-bold text-correct-ink">{result.correct}</dd>
            </div>
            <div>
              <dt className="text-ink-muted">答錯</dt>
              <dd className="text-display font-bold text-incorrect-ink">{result.wrong}</dd>
            </div>
            <div>
              <dt className="text-ink-muted">未作答</dt>
              <dd className="text-display font-bold text-ink">{result.unanswered}</dd>
            </div>
            <div>
              <dt className="whitespace-nowrap text-ink-muted">作答時間</dt>
              <dd className="whitespace-nowrap text-display font-bold text-ink">{usedMinutes} 分</dd>
            </div>
          </dl>
        </div>
        <p className="mt-4 text-xs text-muted">
          分數依本站題庫答案計算（送分題一律給分），僅供練習參考。
          {simplified && "未作答題目不會加入錯題管理；已作答題目會計入歷年完成進度。"}
        </p>
        {previewMode ? (
          <p
            role="status"
            className="mt-2 border-t border-card-border pt-2.5 text-xs font-medium text-warning-ink"
          >
            {PREVIEW_MODE_NO_RECORD_COPY}
          </p>
        ) : (
          saveStatus !== "idle" && !(adoptedSaved && saveStatus === "saved") && (
            <div
              role={
                saveStatus === "failed" || saveStatus === "account_changed" || saveStatus === "discarded"
                  ? "status"
                  : undefined
              }
              className={`mt-2 flex flex-wrap items-center gap-3 border-t border-card-border pt-2.5 text-xs ${
                saveStatus === "failed"
                  ? "text-incorrect-ink"
                  : saveStatus === "queued" || saveStatus === "account_changed" || saveStatus === "discarded"
                    ? "text-warning-ink"
                    : "text-muted"
              }`}
            >
              <span>
                {saveMessage ??
                  (saveStatus === "saved" && !hasWrong
                    ? "作答已記錄。"
                    : ANSWER_SAVE_STATUS_COPY[saveStatus])}
              </span>
              {saveStatus === "failed" && onRetrySave && (
                <button
                  type="button"
                  onClick={onRetrySave}
                  className="inline-flex min-h-8 items-center gap-1 rounded-full border border-incorrect/40 bg-incorrect-bg px-3 py-1 font-medium text-incorrect-ink transition-opacity hover:opacity-85"
                >
                  <RotateCcw size={13} aria-hidden />
                  重試儲存這次成績
                </button>
              )}
            </div>
          )
        )}
      </section>

      <section ref={sheetSectionRef} className="scroll-mt-20">
        <h2 className="mb-2 text-base font-bold text-deep">作答結果</h2>
        <p className="mb-3 text-xs text-muted">
          題號格的作答與正解依作答時的畫面字母顯示；點題號可依作答順序展開，並同時標示原卷字母。
        </p>
        <div role="group" aria-label="檢討題目篩選" className="mb-3 flex flex-wrap gap-2">
          {(
            [
              { key: "all", label: "全部", count: filterCounts.all },
              { key: "wrong", label: "錯題", count: filterCounts.wrong },
              { key: "marked", label: "註記", count: filterCounts.marked },
              { key: "unanswered", label: "未作答", count: filterCounts.unanswered },
            ] as const
          ).map((opt) => {
            const active = filter === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setFilter(opt.key);
                  setOpenId(null);
                }}
                className={`inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors ${
                  active
                    ? "bg-deep text-on-accent"
                    : "border border-card-border bg-card text-ink hover:bg-page"
                }`}
              >
                <span>{opt.label}</span>
                <span className="tabular-nums opacity-80">{opt.count}</span>
              </button>
            );
          })}
        </div>
        {visibleCells.length === 0 ? (
          <p className="rounded-card border border-card-border bg-card px-4 py-6 text-center text-sm text-muted">
            這個篩選條件下沒有題目。
          </p>
        ) : (
          <AnswerSheet
            activeId={openId ?? undefined}
            onSelect={(id) => setOpenId(id)}
            cells={visibleCells}
          />
        )}
      </section>

      {openQuestion && openCorrectInfo && (
        <section
          ref={detailRef}
          id="mock-review-detail"
          className="scroll-mt-20 rounded-card border border-card-border bg-card p-5"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm text-strong">
            <p>
              第 <span className="font-bold text-incorrect">{openIndex + 1}</span> 題
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-xs text-muted">
                {openMyDisplay && openMyOrig ? (
                  <>
                    你的答案：
                    <span
                      className={
                        isAnswerCorrect(openQuestion.answer, openMyOrig)
                          ? "font-semibold text-correct-ink"
                          : "font-semibold text-incorrect-ink"
                      }
                    >
                      {openMyDisplay}
                    </span>
                    {openIsShuffled && `（原卷 ${openMyOrig}）`}
                  </>
                ) : (
                  "未作答"
                )}
                {" ・ "}
                正解：<span className="font-semibold text-correct-ink">{openCorrectInfo.display}</span>
                {!openCorrectInfo.isBonus && openIsShuffled && `（原卷 ${openCorrectInfo.original}）`}
              </p>
              <button
                type="button"
                onClick={() => {
                  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
                  sheetSectionRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
                }}
                className="inline-flex items-center gap-1 rounded-btn border border-card-border px-2 py-1 text-xs font-medium text-muted hover:bg-page hover:text-strong"
              >
                回到答案表 <ArrowUp size={12} aria-hidden />
              </button>
            </div>
          </div>
          <QuestionStem question={openQuestion} />
          <ul className="mt-3 space-y-2">
            {openOrder.map((origKey, idx) => {
              const displayKey = OPTION_KEYS[idx];
              const isCorrect = openBonus || openAccepted.includes(origKey);
              const isMine = openMyOrig === origKey;
              const text = optionText(openQuestion, origKey);
              return (
                <li
                  key={origKey}
                  className={`flex items-start gap-3 rounded-btn border px-3 py-2.5 ${
                    isCorrect
                      ? "border-correct bg-correct-bg text-correct-text"
                      : isMine
                        ? "border-incorrect bg-incorrect-bg text-incorrect-text"
                        : "border-card-border text-ink"
                  }`}
                >
                  <span className="shrink-0 font-medium">
                    ({displayKey})
                    {openIsShuffled && (
                      <span
                        className={`ml-1 text-xs font-normal ${
                          isCorrect
                            ? "text-correct-ink"
                            : isMine
                              ? "text-incorrect-ink"
                              : "text-ink"
                        }`}
                      >
                        原卷 {origKey}
                      </span>
                    )}
                  </span>
                  <span className="flex-1">{text ? <RichText text={text} /> : null}</span>
                  {isMine && (
                    <span className="shrink-0 text-xs font-medium">你的答案</span>
                  )}
                  {isCorrect ? (
                    <CheckCircle2 size={18} className="shrink-0 text-correct" />
                  ) : isMine ? (
                    <XCircle size={18} className="shrink-0 text-incorrect" />
                  ) : null}
                </li>
              );
            })}
          </ul>
          {!openBonus && openAccepted.length === 0 && (
            <p className="mt-3 text-xs text-muted">
              題庫答案：{openQuestion.answer.trim() || "（未填）"}
            </p>
          )}
          {!openMyOrig && (
            <p className="mt-3 text-xs text-muted">這題沒有作答。</p>
          )}
          <div className="mt-4 border-t border-card-border pt-4">
            <div className="mb-2 flex items-center gap-2 font-bold text-deep">
              <BookOpenCheck size={18} aria-hidden />
              <span>詳解</span>
            </div>
            {openIsShuffled && (
              <p className="mb-2 text-meta text-ink-muted">詳解中的字母以原卷為準</p>
            )}
            {openExplanationParts.length > 0 ? (
              <div className="space-y-2.5">
                {openExplanationParts.map((part) => (
                  <section key={part.label}>
                    <h3 className="mb-1 text-ui font-bold text-deep">【{part.label}】</h3>
                    <p className="whitespace-pre-wrap text-body leading-[1.7] text-strong [overflow-wrap:anywhere]">
                      <RichText text={part.text} />
                    </p>
                  </section>
                ))}
              </div>
            ) : (
              <p className="text-ui text-ink-muted">本題目前暫無詳解</p>
            )}
          </div>
        </section>
      )}

      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-3">
            <Link
              href="/mock-exam/select"
              className="rounded-btn border border-card-border bg-card px-5 py-2.5 text-sm font-medium text-ink hover:bg-page"
            >
              選擇其他考卷
            </Link>
            <button
              type="button"
              onClick={onRestart}
              className={
                browseHref
                  ? "flex items-center gap-2 rounded-btn border border-card-border bg-card px-5 py-2.5 text-sm font-medium text-ink hover:bg-page"
                  : "flex items-center gap-2 rounded-btn bg-deep px-5 py-2.5 text-sm font-medium text-on-accent hover:opacity-90"
              }
            >
              <RotateCcw size={16} />
              重新考這份
            </button>
            {simplified && isLoggedIn && (
              <Link
                href="/mistakes"
                className="rounded-btn border border-card-border bg-card px-5 py-2.5 text-sm font-medium text-ink hover:bg-page"
              >
                查看錯題管理
              </Link>
            )}
          </div>
          {browseHref && (
            <Link
              href={browseHref}
              className="flex items-center gap-2 rounded-btn bg-deep px-5 py-2.5 text-sm font-medium text-on-accent hover:opacity-90"
            >
              <BookOpen size={16} />
              查看本卷詳解
            </Link>
          )}
        </div>
        {browseHref && (
          <p className="text-xs text-muted">
            「查看本卷詳解」會前往歷年考題頁（預設收合答案，可在上方開啟「直接顯示答案」或逐題展開），不會啟動新作答或重新計次。
          </p>
        )}
      </div>
    </div>
  );
}
