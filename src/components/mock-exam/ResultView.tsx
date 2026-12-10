"use client";

import { useState } from "react";
import Link from "next/link";
import { BookmarkCheck, CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import { isBonusAnswer, OPTION_KEYS, parseAcceptedAnswers } from "@/lib/quiz-utils";
import {
  ANSWER_SAVE_STATUS_COPY,
  PREVIEW_MODE_NO_RECORD_COPY,
  type AnswerSaveStatus,
} from "@/lib/answer-outbox";
import { GoogleLoginButton } from "@/components/ui/GoogleLoginButton";
import type { MockQuestion } from "@/lib/mock-exam/data";
import type { ExamResult, ExamSession } from "@/lib/mock-exam/session";
import { AnswerSheet } from "./AnswerSheet";
import { QuestionStem, optionText } from "./QuestionView";
import { RichText } from "./RichText";

export function correctAnswerLabel(answer: string) {
  if (isBonusAnswer(answer)) return "送分";
  const accepted = parseAcceptedAnswers(answer);
  return accepted.length > 0 ? accepted.join("/") : answer.trim() || "—";
}

/**
 * 交卷後的成績頁：分數 + 每題對錯。依需求不顯示詳解。
 * 答案一律用「原始」選項字母(題本上的 A–D)，方便對照題本。
 */
export function ResultView({
  title,
  subjectName,
  questions,
  session,
  result,
  onRestart,
  saveStatus = "idle",
  saveMessage = null,
  previewMode = false,
  sessionSaveFailed = false,
  loginNextPath,
  onBeforeLogin,
  adoptedSaved = false,
}: {
  title: string;
  subjectName: string;
  questions: MockQuestion[];
  session: ExamSession;
  result: ExamResult;
  onRestart: () => void;
  saveStatus?: AnswerSaveStatus;
  saveMessage?: string | null;
  previewMode?: boolean;
  sessionSaveFailed?: boolean;
  /** 主站未登入者交卷後顯示登入儲存卡片，並指定登入後回跳這張考卷的路徑 */
  loginNextPath?: string;
  /** 按下登入儲存卡片的登入鈕前呼叫（用於寫入本機承接意圖標記並回傳帶 nonce 的 next 路徑） */
  onBeforeLogin?: () => string | void;
  /** 剛從本機 guest 存檔承接並成功入帳時顯示提示 */
  adoptedSaved?: boolean;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const openQuestion = questions.find((q) => q.id === openId);
  const openIndex = questions.findIndex((q) => q.id === openId);
  const openBonus = openQuestion ? isBonusAnswer(openQuestion.answer) : false;
  const openAccepted = openQuestion ? parseAcceptedAnswers(openQuestion.answer) : [];
  const usedMinutes = Math.max(
    1,
    Math.round(Math.max(0, (session.finishedAt ?? session.startedAt) - session.startedAt) / 60000),
  );

  return (
    <div className="space-y-6">
      {sessionSaveFailed && !loginNextPath && saveStatus !== "saved" && (
        <div
          role="alert"
          className="rounded-card border border-warning/40 bg-warning-bg px-4 py-2.5 text-sm font-medium text-warning-ink"
        >
          瀏覽器無法儲存進度，重新整理或關閉頁面會遺失作答
        </div>
      )}
      {loginNextPath && (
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
                {sessionSaveFailed
                  ? "瀏覽器無法儲存進度，重新整理或關閉頁面會遺失作答"
                  : "目前成績暫存在這台裝置；登入後會自動承接這張考卷的作答紀錄，答錯的題目也會收進錯題管理"}
              </p>
            </div>
          </div>
          <div className="shrink-0">
            <GoogleLoginButton next={loginNextPath} onBeforeLogin={onBeforeLogin} />
          </div>
        </section>
      )}

      {adoptedSaved && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-card border border-correct/40 bg-correct-bg px-4 py-3 text-ui font-medium text-correct-ink"
        >
          <CheckCircle2 size={18} className="shrink-0 text-correct" />
          <span>已將這次模擬考作答儲存到你的帳號，答錯的題目已收進錯題管理</span>
        </div>
      )}

      <section className="rounded-card border border-card-border bg-card p-6">
        <p className="mb-1 text-sm text-muted">{title}</p>
        <h1 className="mb-4 text-xl font-bold text-deep">{subjectName}・成績</h1>
        <div className="flex flex-wrap items-end gap-x-8 gap-y-3">
          <div>
            <p className="text-xs text-muted">得分</p>
            <p className="text-5xl font-bold text-deep">{result.score}</p>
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
            <p
              className={`mt-2 border-t border-card-border pt-2.5 text-xs ${
                saveStatus === "failed"
                  ? "text-incorrect-ink"
                  : saveStatus === "queued" || saveStatus === "account_changed"
                    ? "text-warning-ink"
                    : "text-muted"
              }`}
            >
              {saveMessage ?? ANSWER_SAVE_STATUS_COPY[saveStatus]}
            </p>
          )
        )}
      </section>

      <section>
        <h2 className="mb-2 text-base font-bold text-deep">作答結果</h2>
        <p className="mb-3 text-xs text-muted">
          答案以題本原始選項字母顯示（作答時選項順序有打亂）。點題號可查看題目。
        </p>
        <AnswerSheet
          activeId={openId ?? undefined}
          onSelect={(id) => setOpenId((prev) => (prev === id ? null : id))}
          cells={questions.map((q, i) => ({
            id: q.id,
            number: i + 1,
            answer: session.answers[q.id] ?? "",
            mark: session.marks[q.id],
            outcome: result.outcomes[q.id],
            correctAnswer: correctAnswerLabel(q.answer),
          }))}
        />
      </section>

      {openQuestion && (
        <section className="rounded-card border border-card-border bg-card p-5">
          <p className="mb-3 text-sm text-strong">
            第 <span className="font-bold text-incorrect">{openIndex + 1}</span> 題
          </p>
          <QuestionStem question={openQuestion} />
          <ul className="mt-3 space-y-2">
            {OPTION_KEYS.map((key) => {
              const isCorrect = openBonus || openAccepted.includes(key);
              const isMine = session.answers[openQuestion.id] === key;
              const text = optionText(openQuestion, key);
              return (
                <li
                  key={key}
                  className={`flex items-start gap-3 rounded-btn border px-3 py-2.5 ${
                    isCorrect
                      ? "border-correct bg-correct-bg text-correct-text"
                      : isMine
                        ? "border-incorrect bg-incorrect-bg text-incorrect-text"
                        : "border-card-border text-ink"
                  }`}
                >
                  <span className="shrink-0 font-medium">({key})</span>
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
          {!session.answers[openQuestion.id] && (
            <p className="mt-3 text-xs text-muted">這題沒有作答。</p>
          )}
        </section>
      )}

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
          className="flex items-center gap-2 rounded-btn bg-deep px-5 py-2.5 text-sm font-medium text-on-accent hover:opacity-90"
        >
          <RotateCcw size={16} />
          重新考這份
        </button>
      </div>
    </div>
  );
}
