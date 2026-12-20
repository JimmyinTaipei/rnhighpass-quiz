"use client";

import { COMMENTS_PUBLIC } from "@/lib/comments/config";
import { isMockOnly } from "@/lib/site-mode";
import { Explanation, ExplanationAskAIButton } from "@/components/notes/NotesProvider";
import { useContext, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, BookOpenCheck, BookOpenText, ChevronRight, Eye, EyeOff, RotateCcw } from "lucide-react";
import { Badge, Button, OptionRow, buttonClass, type OptionState } from "@/components/ui/primitives";
import { ExamImage } from "@/components/ui/ExamImage";
import { DiseaseTagPopover } from "@/components/quiz/DiseaseTagPopover";
import { submitAnswers } from "@/lib/actions";
import {
  ANSWER_OUTBOX_FLUSHED_EVENT,
  ANSWER_SAVE_STATUS_COPY,
  PREVIEW_MODE_NO_RECORD_COPY,
  readFailedOutbox,
  readOutbox,
  submitAnswersChunked,
} from "@/lib/answer-outbox";
import { LOGIN_HINT_COPY, claimFirstWrongHintForScope } from "@/lib/login-hints";
import { markAnswersDirty } from "@/lib/answer-refresh";
import {
  OPTION_KEYS,
  formatDisplayCorrectAnswer,
  isAnswerCorrect,
  isBonusAnswer,
  isOptionOrderShuffled,
  parseAcceptedAnswers,
  shuffledOptionOrder,
  type OptionKey,
} from "@/lib/quiz-utils";
import { useIsClient } from "@/lib/use-is-client";
import { RestoredQuestionsContext } from "@/lib/use-restore-on-back";
import { LINK_PILL } from "@/lib/ui";
import { useViewer } from "@/components/viewer/ViewerProvider";
import { TableModalLink } from "@/components/tables/TableModalLink";
import {
  RichText,
  examImageSrc,
  retryOptionInlineImages,
  updateFailedInlineImages,
  type FailedInlineImage,
} from "@/components/mock-exam/RichText";
import { ChainOriginContext } from "@/components/chain/ChainLink";
import {
  chainRestoreFor,
  noteChainBrowse,
  noteChainSelection,
  orderSeedForVisit,
  registerChainQuestions,
  toChainQuestion,
} from "@/lib/chain-store";
import { QuestionEditForm } from "@/components/admin/QuestionEditForm";
import { FavoriteButton } from "@/components/favorites/FavoriteButton";
import { ReportButton } from "@/components/report/ReportButton";
import type { ChapterRef } from "@/lib/data";
import type { ComparisonTable, Question } from "@/lib/types";
import type { KnowledgeRef } from "@/lib/knowledge/exam";

export type AnswerPersistOutcome =
  | "saved"
  | "saved_late"
  | "queued"
  | "failed"
  | "account_changed"
  | "discarded";

export interface QuestionCardProps {
  chapterControl?: {
    state: import("@/lib/chapter-reading/answers").ChapterAnswer;
    waiting: boolean;
    blocked: boolean;
    peek: (value: boolean) => void;
    explain: (value: boolean) => void;
    retry: () => void;
    restart: () => void;
  };
  question: Question;
  listNumber?: number;
  mode?: string;
  isLoggedIn: boolean;
  /** 登入使用者 id（由有登入的 SSR 頁面傳入，用於分帳號的 outbox 暫存鍵；未傳時退回 useViewer().userId） */
  userId?: string | null;
  onAnswered?: (selected: string, correct: boolean) => void;
  /** A07／B18：非受控作答完成寫入（或補送結算）後的確認回報，供錯題管理顯示精確移出回饋 */
  onAnswerPersistResult?: (outcome: AnswerPersistOutcome, correct: boolean) => void;
  hideExplanationWhenCorrect?: boolean;
  revealAnswer?: string;
  /**
   * 純瀏覽模式：直接顯示正解與詳解，且點選項「不記錄、不判定對錯」。
   *
   * 刻意不重用 revealAnswer——那個 prop 是塞進 selected state 的，而
   * selected !== null 同時代表「已作答」，正是觸發 submitAnswer 的條件。
   * 若拿它來做瀏覽模式，純瀏覽也會被收錄進錯題本。
   */
  browseMode?: boolean;
  /** 該題對應的比較表(只需要 id 與 title，內容由 modal 按需載入) */
  tables?: Pick<ComparisonTable, "id" | "title">[];
  /** 這題還出現在哪些「其他章節」(已扣掉當前章節) */
  otherChapters?: ChapterRef[];
  /** 疾病標籤(tag_type='dz') */
  diseaseTags?: string[];
  /** 相關知識頁(knowledgeForQuestions)，作答後在詳解底下列「相關知識頁」，點開是知識面板 */
  knowledge?: KnowledgeRef[];
  /** 題幹附帶的考卷掃描圖檔名（public/exam-images/<filename>） */
  images?: string[];
  /**
   * dev mode：由 server 端 getDevMode()(admin 且開關打開)決定；靜態頁傳 false，改看 useViewer()。
   * 只影響要不要渲染編輯工具，實際授權在 updateQuestion action 與 RLS。
   */
  devMode?: boolean;
  /**
   * 作答前是否打亂選項順序（D1：預設關閉，維持原序；開啟或外部傳入打亂順序時，
   * 揭曉後維持畫面位置與畫面字母不跳動，另標「原卷 X」並在詳解前提示字母以原卷為準）。
   */
  shuffleOptions?: boolean;
  /**
   * 受控模式(做題頁)：選擇狀態由外層管理，外層決定何時記錄、何時揭曉。
   * 有傳 onSelect 就是受控；章節頁、知識頁、疾病頁維持原本「點了就對答、立即記錄」。
   * "" 表示按了「不會，看答案」。
   */
  selected?: OptionKey | "" | null;
  onSelect?: (key: OptionKey) => void;
  /** 受控時是否顯示對錯與詳解。交卷後對答模式在交卷前是 false，可以自由改答 */
  reveal?: boolean;
  /** 受控時的選項順序(外層要知道順序，快捷鍵 1–4 才對得到畫面上的位置) */
  optionOrder?: readonly OptionKey[];
  /** 臨時測驗的作答與成績卡固定為訪客，不接手其他分頁的登入。 */
  guestQuiz?: boolean;
  /** 管理者預覽待發布修訂模式：照預覽答案批改但不呼叫 submitAnswers、不進 outbox（18b #10） */
  previewMode?: boolean;
  /** 是否在題卡左上角（題號旁）顯示「不確定」小標；作答前、答對橘色，答錯改灰色（unsureMuted，不能切換） */
  unsureBadge?: boolean;
  /** 「不確定」小標改用中性灰（答錯後：只讓使用者知道剛剛有標，不再是可處理的狀態） */
  unsureMuted?: boolean;
  /** 選項下方、詳解上方的插槽（做題頁的「不會，看答案／不確定／送出」列、結果文字、錯因標記） */
  belowOptions?: ReactNode;
  /** B02：回報題目筆記草稿是否有未儲存變更，供作答頁換題／交卷前提示 */
  onNotesDirtyChange?: (dirty: boolean) => void;
}

/** 確認登入狀態超過此毫秒數才顯示文字提示，避免正常快回應時閃爍（18b #8） */
const AUTH_WAIT_HINT_DELAY_MS = 3_000;

export function QuestionCard({
  question,
  listNumber,
  mode = "practice",
  isLoggedIn: isLoggedInProp,
  userId: userIdProp,
  onAnswered,
  onAnswerPersistResult,
  hideExplanationWhenCorrect = false,
  revealAnswer,
  browseMode = false,
  tables,
  otherChapters,
  diseaseTags,
  knowledge,
  images,
  devMode: devModeProp = false,
  shuffleOptions = false,
  chapterControl,
  selected: selectedProp,
  onSelect,
  reveal,
  optionOrder,
  guestQuiz = false,
  previewMode = false,
  unsureBadge = false,
  unsureMuted = false,
  belowOptions,
  onNotesDirtyChange,
}: QuestionCardProps) {
  // 靜態頁(知識頁、搜尋頁)由伺服器傳進來的都是 false，實際狀態以瀏覽器端讀到的使用者為準
  const viewer = useViewer();
  const pathname = usePathname();
  const viewerReady = !viewer.loading;
  const isLoggedIn = !guestQuiz && (isLoggedInProp || viewer.loggedIn);
  const effectiveUserId = guestQuiz ? null : userIdProp ?? viewer.userId;
  const devMode = viewer.loading ? devModeProp : viewer.devMode;
  const isPreviewMode = previewMode || Boolean(question.preview_edit);
  const controlled = onSelect !== undefined;
  const restoredQuestions = useContext(RestoredQuestionsContext);
  const restored = restoredQuestions?.[question.id];
  // 承上題跳去別頁再返回時，還原跳走前這題選的答案（不重送；見 chain-store 的 restore）
  const [innerSelected, setSelected] = useState<OptionKey | "" | null>(
    (revealAnswer as OptionKey | "" | undefined) ?? (controlled || browseMode ? null : chainRestoreFor(question.id)),
  );
  const selected = controlled ? (selectedProp ?? null) : innerSelected ?? restored?.selected ?? null;
  const [innerSaveStatus, setSaveStatus] = useState<"idle" | "queued" | "failed" | "account_changed" | "discarded">("idle");
  const [innerSaveMessage, setSaveMessage] = useState<string | null>(null);
  const saveStatus = chapterControl?.state.status ?? innerSaveStatus;
  const saveMessage = chapterControl?.state.message ?? innerSaveMessage;
  const savedAt = chapterControl?.state.status === "saved" ? chapterControl.state.at : 0;
  const [restartReadyAt, setRestartReadyAt] = useState(0);
  useEffect(() => {
    if (!savedAt) return;
    const delay = (Math.floor(savedAt / 1000) + 1) * 1000 - Date.now();
    const timer = window.setTimeout(() => setRestartReadyAt(savedAt), Math.max(0, delay));
    return () => window.clearTimeout(timer);
  }, [savedAt]);
  const [localWrongLoginHint, setLocalWrongLoginHint] = useState(false);
  const [slowAuthWait, setSlowAuthWait] = useState(false);
  const [optionImageState, setOptionImageState] = useState<{
    questionId: string;
    failedByOption: Record<string, FailedInlineImage[]>;
    retryAttempts: Record<string, number>;
  }>({ questionId: question.id, failedByOption: {}, retryAttempts: {} });
  const failedOptionImages = optionImageState.questionId === question.id ? optionImageState.failedByOption : {};
  const optionImageRetries = optionImageState.questionId === question.id ? optionImageState.retryAttempts : {};
  const handleOptionImageFailedChange = (optionKey: OptionKey, image: FailedInlineImage, failed: boolean) => {
    setOptionImageState((prev) => {
      const base =
        prev.questionId === question.id
          ? prev
          : { questionId: question.id, failedByOption: {}, retryAttempts: {} };
      return {
        ...base,
        failedByOption: updateFailedInlineImages(base.failedByOption, optionKey, image, failed),
      };
    });
  };
  const handleRetryOptionImages = (optionKey: OptionKey) => {
    setOptionImageState((prev) => {
      if (prev.questionId !== question.id) return prev;
      const next = retryOptionInlineImages(prev.failedByOption, prev.retryAttempts, optionKey);
      return { questionId: question.id, ...next };
    });
  };
  const [pending, startTransition] = useTransition();
  const isPending = pending || saveStatus === "saving";
  // 打亂後的順序(位置 -> 原始字母)。亂數在 server 與 client 算出來會不同，
  // 所以 hydration 完成(isClient)前不使用它，先把選項藏起來，避免先看到原順序再跳動。
  const needsShuffle = shuffleOptions && !browseMode && revealAnswer === undefined;
  const isClient = useIsClient();
  // 種子讓「承上題跳去別頁再返回」時選項位置不重洗（見 chain-store 的 orderSeedForVisit）；不亂序或預覽時不觸碰 sessionStorage
  const [shuffledOrder] = useState(() =>
    needsShuffle && !isPreviewMode ? shuffledOptionOrder(question, orderSeedForVisit()) : OPTION_KEYS,
  );

  const options: Record<OptionKey, string> = {
    A: question.option_a,
    B: question.option_b,
    C: question.option_c,
    D: question.option_d,
  };

  // 承上題預覽要看得到這題的內容與作答狀態（登記在共用的 chain-store，不查資料庫；DEV 預覽不登記）
  useEffect(() => {
    if (isPreviewMode) return;
    registerChainQuestions([toChainQuestion(question, images)]);
  }, [question, images, isPreviewMode]);
  useEffect(() => {
    if (isPreviewMode) return;
    noteChainBrowse(question.id, browseMode);
  }, [question.id, browseMode, isPreviewMode]);

  const isAnswered = selected !== null;
  // 章節頁與歷年考題頁瀏覽：「看這一題的答案與詳解」(2026-12-04 仿後醫)。只看這一題、不作答、不記錄，再按一次收起
  const [localPeek, setPeek] = useState<boolean | null>(null);
  const peek = chapterControl ? !!chapterControl.state.peek : localPeek ?? restored?.peek ?? false;
  // 批次 32b #3：答對後詳解預設收合，按「看詳解」才展開
  const [localCorrectExplanationOpen, setCorrectExplanationOpen] = useState<boolean | null>(null);
  const correctExplanationOpen = chapterControl ? !!chapterControl.state.explanation : localCorrectExplanationOpen ?? restored?.correctExplanationOpen ?? false;
  const isBrowsePage = mode === "chapter" || mode === "exam";
  const canPeek = (isBrowsePage || mode === "learn") && !browseMode && (!controlled || !!chapterControl) && !isAnswered;
  const showAll = browseMode || (canPeek && peek);
  const resolvedImages = images ?? question.images ?? [];
  const hasNoOptions = OPTION_KEYS.every((k) => !options[k]?.trim());
  const imageOnly = hasNoOptions && resolvedImages.length > 0;
  // 是否顯示對錯與詳解。非受控時「選了就揭曉」(原本的行為)
  const revealed = showAll || (controlled ? (reveal ?? isAnswered) && isAnswered : isAnswered);
  // 是否不能再改答：揭曉之後就鎖住(受控的交卷後對答模式在交卷前可以一直改)
  const locked = chapterControl?.blocked || showAll || (isAnswered && revealed);
  // 會直接送出作答的非受控題卡，若伺服器未傳入 userId 且 /api/me 仍在等待，先鎖住選項待身分確認（18b #8）
  const waitingAuth = chapterControl ? chapterControl.waiting && !showAll :
    !controlled &&
    !showAll &&
    !isPreviewMode &&
    revealAnswer === undefined &&
    !userIdProp &&
    viewer.loading;

  useEffect(() => {
    if (!waitingAuth) return;
    const timer = setTimeout(() => setSlowAuthWait(true), AUTH_WAIT_HINT_DELAY_MS);
    return () => clearTimeout(timer);
  }, [waitingAuth]);

  const showAuthWaitHint = waitingAuth && slowAuthWait;
  const bonus = isBonusAnswer(question.answer);
  const accepted = parseAcceptedAnswers(question.answer);

  // 詳解四個欄位各自獨立成區塊。用陣列組裝避免同一段 markup 重複四次，
  // 順序固定為「考點 → 為什麼對 → 為什麼錯 → 補充」。
  // 四欄都空(舊題目只有 explanation_text)時走下面的 fallback。
  const explanationSections = [
    { label: "考點", text: question.key_point, emphasis: true },
    { label: "正解原因", text: question.correct_reason, emphasis: false },
    { label: "其他選項為何錯", text: question.wrong_options_reason, emphasis: false },
    { label: "延伸提醒", text: question.extra_notes, emphasis: false },
  ].filter((s): s is { label: string; text: string; emphasis: boolean } => !!s.text);
  const isCorrect =
    selected !== null && selected !== "" && isAnswerCorrect(question.answer, selected);
  // D1：打亂順序時作答前後位置與畫面字母都維持不變；揭曉後另標「原卷 X」並於詳解前提示以原卷為準。
  // 掃描圖固定選項由 shuffledOptionOrder 回傳 OPTION_KEYS，isOptionOrderShuffled 為 false，只顯示一套字母。
  const displayOrder: readonly OptionKey[] = browseMode
    ? OPTION_KEYS
    : optionOrder !== undefined
      ? (shuffleOptions || revealAnswer !== undefined ? optionOrder : OPTION_KEYS)
      : needsShuffle && isClient
        ? (restored?.order ?? shuffledOrder)
        : OPTION_KEYS;
  const isShuffledDisplay = !browseMode && isOptionOrderShuffled(displayOrder);
  const correctInfo = formatDisplayCorrectAnswer(question.answer, displayOrder);
  const optionsHidden = needsShuffle && !revealed && !isClient;
  const viewToSave = restoredQuestions && !controlled && !browseMode && (selected !== null || peek)
    ? JSON.stringify({ selected, peek, correctExplanationOpen, order: displayOrder })
    : undefined;

  const answerAtRef = useRef(0);
  const answerCorrectRef = useRef(false);
  const onAnswerPersistResultRef = useRef(onAnswerPersistResult);
  useEffect(() => {
    onAnswerPersistResultRef.current = onAnswerPersistResult;
  }, [onAnswerPersistResult]);

  useEffect(() => {
    if (innerSaveStatus !== "queued") return;
    const onFlushed = (event: Event) => {
      const targetAt = answerAtRef.current;
      const matches = (entry: { questionId: string; at: number }) =>
        entry.questionId === question.id && (targetAt === 0 || entry.at === targetAt);
      const detail =
        event instanceof CustomEvent && event.detail?.userId === effectiveUserId ? event.detail : null;
      const applied: Array<{ questionId: string; at: number }> = detail?.applied ?? [];
      const discarded: Array<{ questionId: string; at: number }> = detail?.discarded ?? [];
      const outdated: Array<{ questionId: string; at: number }> = detail?.outdated ?? [];

      if (discarded.some(matches)) {
        setSaveStatus("discarded");
        setSaveMessage(ANSWER_SAVE_STATUS_COPY.discarded);
        onAnswerPersistResultRef.current?.("discarded", answerCorrectRef.current);
        return;
      }
      if (outdated.some(matches)) {
        setSaveStatus("idle");
        setSaveMessage(null);
        onAnswerPersistResultRef.current?.("saved_late", answerCorrectRef.current);
        return;
      }
      if (applied.some(matches)) {
        setSaveStatus("idle");
        setSaveMessage(null);
        onAnswerPersistResultRef.current?.("saved", answerCorrectRef.current);
        return;
      }

      const stillQueued = readOutbox(effectiveUserId).some(matches);
      if (!stillQueued) {
        const failed = readFailedOutbox(effectiveUserId).some(matches);
        if (failed) {
          setSaveStatus("failed");
          setSaveMessage(ANSWER_SAVE_STATUS_COPY.failed);
          onAnswerPersistResultRef.current?.("failed", answerCorrectRef.current);
        } else {
          setSaveStatus("idle");
          setSaveMessage(null);
        }
      }
    };
    window.addEventListener(ANSWER_OUTBOX_FLUSHED_EVENT, onFlushed);
    return () => window.removeEventListener(ANSWER_OUTBOX_FLUSHED_EVENT, onFlushed);
  }, [innerSaveStatus, effectiveUserId, question.id]);

  function persistAnswer(key: OptionKey, correct: boolean, submittedAt = answerAtRef.current) {
    answerAtRef.current = submittedAt;
    answerCorrectRef.current = correct;
    // 預覽模式（套用待發布 content_edits）一律不入帳、不進 outbox（18b #10）
    if (isPreviewMode) return;
    const uid = effectiveUserId;
    // expectedUserId 為空（未登入）時維持現行行為：不送出
    if (!uid) return;
    startTransition(async () => {
      const res = await submitAnswersChunked({
        userId: uid,
        rows: [{ questionId: question.id, selectedOption: key, isCorrect: correct, at: submittedAt }],
        quizMode: mode,
        submitFn: submitAnswers,
        now: Date.now(),
        onBatchSuccess: () => markAnswersDirty(),
      });
      const accepted = res.acceptedIds.includes(question.id);
      const applied = res.appliedIds?.includes(question.id);
      if (res.ok && accepted) {
        setSaveStatus("idle");
        setSaveMessage(null);
        onAnswerPersistResultRef.current?.(applied ? "saved" : "saved_late", correct);
      } else {
        const nextStatus = res.status === "saved" ? "idle" : res.status;
        setSaveStatus(nextStatus);
        setSaveMessage(res.message);
        if (nextStatus !== "idle") {
          onAnswerPersistResultRef.current?.(nextStatus, correct);
        }
      }
    });
  }

  function handleSelect(key: OptionKey, at: number) {
    // 瀏覽模式或尚在確認登入狀態時不作答、不記錄（18b #8）
    if (locked || waitingAuth) return;
    if (controlled) {
      onSelect(key);
      return;
    }
    setSelected(key);
    noteChainSelection(question.id, key);
    const correct = isAnswerCorrect(question.answer, key);
    onAnswered?.(key, correct);

    if (isPreviewMode) return;
    if (isLoggedIn && effectiveUserId) {
      persistAnswer(key, correct, at);
    } else if (!isLoggedIn && !correct && viewerReady) {
      setLocalWrongLoginHint(claimFirstWrongHintForScope(pathname, { ready: viewerReady }));
    }
  }

  // 選項狀態(外觀在 OptionRow)。只有送分題才全選項標綠；無法解析的非送分題不全部標綠
  function optionState(key: OptionKey): OptionState {
    const isKey = bonus || accepted.includes(key);
    // 純瀏覽：沒有作答，正解標「正解」(空心字母)，其他選項照常可讀、不淡化
    if (showAll) return isKey ? "missed" : "idle";
    if (!revealed) return selected === key ? "selected" : "idle";
    if (isKey) return selected === key ? "correct" : "missed";
    if (selected !== "" && selected === key) return "incorrect";
    return "dimmed";
  }

  return (
    // 一律白底＋細框線(globals.css 的 .surface-white)，選項與詳解段落是卡裡的灰色列
    <ChainOriginContext.Provider value={question.id}>
    <div
      id={isBrowsePage ? `question-${question.id}` : undefined}
      data-chain-id={question.id}
      data-restore-question={viewToSave}
      className="surface-white mb-4 scroll-mt-[calc(4rem+var(--chrome-top))] rounded-card p-4 sm:p-5"
    >
      <div className="mb-3 flex items-start justify-between gap-2">
        <div
          className="flex min-w-0 flex-wrap items-center gap-2"
          role={listNumber !== undefined ? "group" : undefined}
          aria-label={listNumber !== undefined ? `第 ${listNumber} 題，${question.source_text}` : undefined}
        >
          {listNumber !== undefined && (
            <span aria-hidden className="text-meta font-semibold text-subj-deep tabular-nums">
              第 {listNumber} 題
            </span>
          )}
          <span aria-hidden={listNumber !== undefined ? true : undefined}>
            <Badge className="whitespace-normal">{question.source_text}</Badge>
          </span>
          {unsureBadge && <Badge tone={unsureMuted ? "neutral" : "warning"}>不確定</Badge>}
        </div>
        <div className="flex shrink-0 items-center gap-3 sm:gap-5">
          <ReportButton questionId={question.id} targetLabel={question.source_text} title="回報題目問題" />
          <FavoriteButton questionId={question.id} guestQuiz={guestQuiz} />
        </div>
      </div>

      <p data-question-stem tabIndex={-1} className="mb-4 text-body whitespace-pre-wrap leading-relaxed font-medium text-strong [overflow-wrap:anywhere]">
        <RichText text={question.stem} />
      </p>

      {resolvedImages.length > 0 && (
        <div className="mb-4 space-y-2">
          {resolvedImages.map((filename) => (
            <ExamImage
              key={filename}
              src={examImageSrc(filename)}
              alt="題目附圖"
              className="exam-figure-img max-h-96 max-w-full rounded-btn border border-line bg-figure"
            />
          ))}
        </div>
      )}

      {(!hasNoOptions || imageOnly) && (
        <div
          role="radiogroup"
          aria-label="選項"
          onKeyDown={(e) => {
            if ((e.key !== "ArrowDown" && e.key !== "ArrowUp") || e.altKey || e.ctrlKey || e.metaKey) return;
            const radios = Array.from(
              e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"], [role="checkbox"]'),
            ).filter((el) => !el.disabled);
            if (radios.length === 0) return;
            const currentIdx = radios.indexOf(document.activeElement as HTMLButtonElement);
            if (currentIdx === -1) return;
            e.preventDefault();
            const delta = e.key === "ArrowDown" ? 1 : -1;
            const nextIdx = (currentIdx + delta + radios.length) % radios.length;
            radios[nextIdx]?.focus();
          }}
          className={`mb-4 space-y-2 ${optionsHidden ? "invisible" : ""}`}
        >
          {displayOrder.map((key, position) => {
            if (!imageOnly && !options[key]?.trim()) return null;
            const label = OPTION_KEYS[position];
            const rowState = optionState(key);
            // D1：亂序時揭曉後維持畫面字母，另在右側標「原卷 X」供對照詳解
            const hint = revealed && isShuffledDisplay ? `原卷 ${key}` : undefined;
            const failedImages = failedOptionImages[key] ?? [];
            return (
              <OptionRow
                key={key}
                letter={imageOnly ? `(${label})` : label}
                hint={hint}
                state={rowState}
                locked={locked || waitingAuth}
                onSelect={() => handleSelect(key, Date.now())}
                aside={
                  failedImages.length > 0 ? (
                    <Button
                      type="button"
                      variant="gray"
                      size="md"
                      icon={RotateCcw}
                      aria-label={`重試載入選項 ${label} 圖片（${failedImages.map((img) => img.alt).join("、")}）`}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleRetryOptionImages(key);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.stopPropagation();
                        }
                      }}
                    >
                      重試圖片
                    </Button>
                  ) : undefined
                }
              >
                {!imageOnly && (
                  <RichText
                    text={options[key]}
                    inlineImages={{
                      externalRetry: true,
                      retryAttempts: optionImageRetries,
                      onImageFailedChange: (img, failed) => handleOptionImageFailedChange(key, img, failed),
                    }}
                  />
                )}
              </OptionRow>
            );
          })}
        </div>
      )}

      {belowOptions}

      {showAuthWaitHint && (
        <p role="status" className="mb-3 text-meta text-ink-muted">
          正在確認登入狀態…
        </p>
      )}

      {canPeek && (
        <button
          type="button"
          onClick={() => (chapterControl?.peek ?? setPeek)(!peek)}
          aria-expanded={peek}
          className={buttonClass({ variant: "plain", className: "-ml-2" })}
        >
          {peek ? <EyeOff size={16} aria-hidden /> : <Eye size={16} aria-hidden />}
          {peek ? "收起答案與詳解" : "看這一題的答案與詳解"}
        </button>
      )}

      {(revealed || !controlled || chapterControl) && (
        <Explanation revealed={revealed} questionId={question.id} question={question} onDirtyChange={onNotesDirtyChange}
          revealFromBook={mode === "exam" && !controlled ? setPeek : undefined}
          commentUser={(isPreviewMode || (viewerReady && (COMMENTS_PUBLIC || devMode))) && !isMockOnly() && !pathname.startsWith("/mock-exam")
            ? (guestQuiz || isPreviewMode ? null : viewer.userId) : undefined}>
          {revealed && <>
          {!showAll && hideExplanationWhenCorrect && isCorrect && (
            <button
              type="button"
              onClick={() => (chapterControl?.explain ?? setCorrectExplanationOpen)(!correctExplanationOpen)}
              aria-expanded={correctExplanationOpen}
              className={buttonClass({ variant: "plain", className: "-ml-2" })}
            >
              {correctExplanationOpen ? "收起詳解" : "看詳解"}
              <ChevronRight size={16} aria-hidden className={correctExplanationOpen ? "rotate-90" : undefined} />
            </button>
          )}

          {(showAll || !(hideExplanationWhenCorrect && isCorrect) || correctExplanationOpen) && (
            // 作答後、按「看答案」後詳解淡入(不動高度)；整章直接顯示答案時一開始就在，不需要
            <div className={`mt-5 ${browseMode ? "" : "fade-in"}`}>
              <div className="mb-2 flex flex-wrap items-center gap-2 font-bold text-deep">
                <BookOpenCheck size={18} />
                <span>詳解</span>
                {bonus && <Badge tone="warning">送分題</Badge>}
                {!bonus && accepted.length > 1 && (
                  <Badge tone="warning">
                    爭議題・正解 {correctInfo.displayLetters.join("、")}
                    {isShuffledDisplay ? `（原卷 ${correctInfo.originalLetters.join("、")}）` : ""}
                  </Badge>
                )}
                {!bonus && accepted.length === 0 && (
                  <span className="rounded-chip bg-warning-bg px-1.5 py-0.5 text-meta font-semibold text-warning-ink">
                    答案 {question.answer.trim() || "（未填）"}
                  </span>
                )}
                {!bonus && accepted.length === 1 && ((!showAll && !isCorrect) || (showAll && hasNoOptions)) && (
                  <span className="rounded-chip bg-correct-bg px-1.5 py-0.5 text-meta font-semibold text-correct-text">
                    正解 {correctInfo.display}
                    {isShuffledDisplay ? `（原卷 ${correctInfo.original}）` : ""}
                  </span>
                )}
                <ExplanationAskAIButton />
              </div>
              {isShuffledDisplay && (
                <p className="mb-2 px-3.5 text-meta text-ink-muted">詳解中的字母以原卷為準</p>
              )}
              {explanationSections.length > 0 ? (
                <div className="space-y-2">
                  {explanationSections.map((section) => (
                    // 2026-12-03：四段都不加底框，標題寫成【考點】；內文縮排和原本有框時差不多(px-3.5)
                    <section key={section.label} className="px-3.5 py-1.5">
                      <h4 className="mb-1 text-ui font-bold text-subj-deep">【{section.label}】</h4>
                      <p className="whitespace-pre-wrap text-body leading-[1.7] text-strong [overflow-wrap:anywhere]">
                        {section.text}
                      </p>
                    </section>
                  ))}
                </div>
              ) : question.explanation_text?.trim() ? (
                <p className="whitespace-pre-wrap text-body leading-[1.7] text-strong [overflow-wrap:anywhere]">
                  {question.explanation_text}
                </p>
              ) : (
                <p className="px-3.5 py-1.5 text-ui text-ink-muted">本題目前暫無詳解</p>
              )}
              {tables && tables.length > 0 && (
                // 批次 33a-3：表格跟四段詳解一樣有標題；位置在【延伸提醒】之後、相關知識頁之前（舊題只有 explanation_text 時接在全文後面）
                <section className="mt-2 px-3.5 py-1.5">
                  <h4 className="mb-1.5 text-ui font-bold text-subj-deep">【表格】</h4>
                  <div className="flex flex-wrap gap-2">
                    {tables.map((t) => (
                      <TableModalLink key={t.id} tableId={t.id} title={t.title} />
                    ))}
                  </div>
                </section>
              )}

              {knowledge && knowledge.length > 0 && (
                <div className="mt-3 border-t border-card-border pt-3">
                  <h4 className="mb-2 text-ui font-bold text-subj-deep">相關知識頁</h4>
                  <div className="flex flex-wrap gap-2">
                    {knowledge.map((k) => (
                      <Link
                        key={k.slug}
                        href={`/k/${k.slug}`}
                        scroll={false}
                        className={`${LINK_PILL} bg-(--surface-row) text-deep hover:bg-light`}
                      >
                        <BookOpenText size={14} aria-hidden className="shrink-0 text-accent" />
                        {k.title}
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {otherChapters && otherChapters.length > 0 && (
                <div className="mt-3 border-t border-card-border pt-3">
                  <h4 className="mb-2 text-ui font-bold text-subj-deep">也出現在其他章節</h4>
                  <div className="flex flex-wrap gap-2">
                    {otherChapters.map((c) => (
                      <Link
                        key={c.id}
                        data-group={c.group ?? "none"}
                        href={`/chapters/${c.id}`}
                        className={`${LINK_PILL} bg-(--surface-row) text-ink hover:bg-subj-light hover:text-subj-ink`}
                      >
                        <BookOpen size={14} aria-hidden className="shrink-0 text-subj-accent" />
                        {c.subjectName} {c.chapter_no} {c.title}
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {diseaseTags && diseaseTags.length > 0 && (
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span className="text-meta text-ink-muted">疾病標籤</span>
                  {diseaseTags.map((t) => (
                    <DiseaseTagPopover key={t} tag={t} />
                  ))}
                </div>
              )}

              {viewerReady && !isLoggedIn && !showAll && revealAnswer === undefined && revealed && !isCorrect && (chapterControl?.state.wrongHint ?? localWrongLoginHint) && (
                <p className="mt-3 border-t border-card-border pt-2.5 text-meta text-ink-muted">
                  {LOGIN_HINT_COPY.wrong}
                </p>
              )}
            </div>
          )}
          </>}
        </Explanation>
      )}

      {chapterControl?.blocked && !isAnswered && !showAll && (
        <p role="status" className="text-meta text-warning-ink">作答服務暫時無法使用，請先重試未儲存的作答。</p>
      )}
      {chapterControl && !showAll && revealed && ["idle", "saved", "discarded"].includes(saveStatus) && (
        <button type="button" className={buttonClass({ variant: "plain" })}
          disabled={waitingAuth || chapterControl.blocked || (!!savedAt && savedAt !== restartReadyAt)} onClick={chapterControl.restart}>
          <RotateCcw size={14} />再練一次
        </button>
      )}
      {(!controlled || chapterControl) && !showAll && revealed && (
        <>
          {isPreviewMode && (
            <p role="status" className="mt-2 text-meta text-warning-ink">
              {PREVIEW_MODE_NO_RECORD_COPY}
            </p>
          )}
          {!isPreviewMode && isPending && (
            <p className="mt-2 text-meta text-ink-muted">{ANSWER_SAVE_STATUS_COPY.saving}</p>
          )}
          {!isPreviewMode && !isPending && saveStatus === "queued" && (
            <p role="status" className="mt-2 text-meta text-warning-ink">
              {saveMessage ?? ANSWER_SAVE_STATUS_COPY.queued}
            </p>
          )}
          {!isPreviewMode && !isPending && saveStatus === "account_changed" && (
            <p role="status" className="mt-2 text-meta text-warning-ink">
              {saveMessage ?? ANSWER_SAVE_STATUS_COPY.account_changed}
            </p>
          )}
          {!isPreviewMode && !isPending && saveStatus === "discarded" && (
            <p role="status" className="mt-2 text-meta text-warning-ink">
              {saveMessage ?? ANSWER_SAVE_STATUS_COPY.discarded}
            </p>
          )}
          {!isPreviewMode && !isPending && saveStatus === "failed" && (
            <p role="status" className="mt-2 flex flex-wrap items-center gap-2 text-meta text-incorrect-ink">
              <span>{saveMessage ?? ANSWER_SAVE_STATUS_COPY.failed}</span>
              {selected && (
                <button
                  type="button"
                  onClick={chapterControl?.retry ?? (() => persistAnswer(selected, isCorrect))}
                  className="relative font-medium underline hover:opacity-80 after:absolute after:-inset-x-2 after:-inset-y-2.5 after:content-['']"
                >
                  再試一次
                </button>
              )}
            </p>
          )}
        </>
      )}

      {devMode && (
        <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 border-t border-dashed border-warning/50 pt-2 font-mono text-[0.6875rem] text-muted">
          <span>id={question.id}</span>
          <span>topic={question.topic_id ?? "—"}</span>
          <span>chapter={question.primary_chapter_id ?? "—"}</span>
          {question.edited_fields && question.edited_fields.length > 0 && (
            <span className="text-warning">已手改：{question.edited_fields.join(", ")}</span>
          )}
        </div>
      )}
      {devMode && <QuestionEditForm question={question} />}
    </div>
    </ChainOriginContext.Provider>
  );
}
