"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flashCard, handleChainPop, registerChainAdapter, registerChainQuestions, toChainQuestion } from "@/lib/chain-store";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Eraser,
  Ellipsis,
  Eye,
  HelpCircle,
  Timer,
  X,
} from "lucide-react";
import { ErrorMarkBar } from "./ErrorMarkBar";
import { QuestionCard } from "./QuestionCard";
import { WrongQuestionList } from "./WrongQuestionList";
import { DiscardDraftDialog } from "@/components/notes/DraftGuards";
import { AnswerSheet, type AnswerSheetCell } from "@/components/mock-exam/AnswerSheet";
import { ACCOUNT_CHANGED_REASON } from "@/lib/account-guard";
import { setAnswerMarks, submitAnswers, type AnswerRow } from "@/lib/actions";
import { BEFORE_AUTH_RELOAD_EVENT } from "@/lib/auth-sync";
import {
  DONT_KNOW_OPTION,
  hasUnsureMark,
  hasSlipMark,
  MARK_UNSURE,
  toggleUnsureMark,
} from "@/lib/answer-marks";
import {
  ANSWER_OUTBOX_FLUSHED_EVENT,
  ANSWER_OUTBOX_CHANGED_EVENT,
  readFailedOutbox,
  ANSWER_OUTBOX_IN_FLIGHT_TTL_MS,
  ANSWER_SAVE_STATUS_COPY,
  PREVIEW_MODE_NO_RECORD_COPY,
  clearOutboxInFlight,
  enqueueMarkOutbox,
  enqueueOutbox,
  readOutbox,
  removeMarkOutboxEntries,
  submitAnswersChunked,
  type AnswerSaveStatus,
} from "@/lib/answer-outbox";
import { createDebouncedMarkSender, type DebouncedMarkSender } from "@/lib/mark-queue";
import { QuestionTimer } from "@/lib/question-timer";
import { CurrentPageLogin } from "@/components/auth/CurrentPageLogin";
import { hasQuizSource, markNextVisitReplace } from "@/lib/nav-history";
import { useBackLink } from "@/lib/use-back-link";
import { registerQuizGuard } from "@/lib/quiz-history";
import { markAnswersDirty } from "@/lib/answer-refresh";
import { writeRecentChapterQuiz, writeRecentPaperQuiz } from "@/lib/recent-quiz";
import {
  buildOptionOrdersMap,
  clearResumableQuiz,
  encodeOptionOrder,
  generateRoundId,
  readResumableQuizSnapshot,
  stripResumeParam,
  withResumeParam,
  writeResumableQuiz,
  ownsResumeSnapshot,
  type QuizResumeScopeConfig,
  type ResumableQuizSession,
  type SavedAnswerSaveStatus,
  type SavedQuizAnswer,
} from "@/lib/quiz-resume";
import { useViewer } from "@/components/viewer/ViewerProvider";
import { setPreference, usePreferences, type Preferences } from "@/lib/preferences";
import { useIsClient } from "@/lib/use-is-client";
import {
  computeRemovedMistakeCount,
  mistakesForRetry,
  formatDisplayCorrectAnswer,
  isAnswerCorrect,
  OPTION_KEYS,
  shuffledOptionOrder,
  toDisplayOptionLetter,
  type OptionKey,
} from "@/lib/quiz-utils";
import { EASE_OUT } from "@/lib/motion";
import { Button, Card, EmptyState, FOCUS, IconButton, LinkButton, Notice, Stat, Switch, buttonClass } from "@/components/ui/primitives";
import { Dialog, Sheet, useToast } from "@/components/ui/overlays";
import { useHideMobileTopBar, useRegisterBackOverride } from "@/components/shell/BackOverride";
import type { KnowledgeRef } from "@/lib/knowledge/exam";
import type { Question } from "@/lib/types";
import { cn } from "@/lib/utils";

/** 作答列按鈕：手機三顆平分寬度、44px 高、15px 字；md 以上回到一般膠囊大小 */
// 2026-12-03 元件對照：作答頁的按鈕一律 44px 高(--tap，觸控螢幕 48)、15px 字，iPad 與電腦也不再縮小
const answerBarLayout = "min-w-0 flex-1 px-4 max-md:gap-1 max-md:px-2 md:flex-none";
const grayBtn = buttonClass({ variant: "gray", size: "lg", className: "px-4" });
const primaryBtn = buttonClass({ variant: "primary", size: "lg", className: "px-5" });
const grayBarBtn = buttonClass({ variant: "gray", size: "lg", className: answerBarLayout });
const primaryBarBtn = buttonClass({ variant: "primary", size: "lg", className: answerBarLayout });
/** 左右滑動換題：水平位移至少這麼多，而且要比垂直位移大(避免跟上下捲動衝突) */
const SWIPE_MIN_PX = 60;
const QUIZ_TIP_STORAGE_KEY = "quiz:tip-dismissed:v1";

const SHORTCUT_ITEMS: { keys: string; label: string }[] = [
  { keys: "1–4 / A–D", label: "選擇選項" },
  { keys: "U", label: "標記／取消不確定" },
  { keys: "Enter", label: "下一題（最後一題交卷）" },
  { keys: "← →", label: "換題" },
  { keys: "Backspace", label: "取消選取" },
  { keys: "?", label: "開啟快捷鍵表" },
];

interface ChapterQuizRunnerProps {
  /**
   * 麵包屑顯示的範圍描述，例如「生解 / Ch09 消化系統」或「生解 / 3 章・50 題」。
   * 跨章節測驗(沒有單一章節可言)也能沿用同一個 runner。
   */
  scopeLabel: string;
  /** 整卷一般作答隱藏計時介面；每題作答紀錄沿用既有欄位 */
  hideTimer?: boolean;
  /** D1：歷年考題整卷一般作答強制維持原卷選項順序，不更動也不回寫全站偏好 */
  forceOriginalOptionOrder?: boolean;
  questions: Question[];
  isLoggedIn: boolean;
  /** 登入使用者 id（用於分帳號的 outbox 暫存鍵；未傳時退回 useViewer().userId） */
  userId?: string | null;
  /** 由 server 端 getDevMode() 決定，只影響是否顯示編輯工具 */
  devMode?: boolean;
  /** 來源頁：結束頁的按鈕與「離開」都回這裡 */
  reviewHref?: string;
  /** 上面那顆按鈕的文字，要跟 reviewHref 指的地方一致 */
  reviewLabel?: string;
  /** 作答模式(重做錯題時是 "mistakes")；D1 起不存進資料庫，保留給日後統計 */
  mode?: string;
  /** 題目 id -> 相關知識頁，看詳解時可以直接打開知識面板 */
  knowledgeByQuestion?: Record<string, KnowledgeRef[]>;
  /** 供首頁「繼續」按鈕記錄最近測驗活動 */
  recentActivity?:
    | { kind: "chapter"; label: string; href?: string; /** 記錄這次練習的進度，首頁「繼續」會跳到第一題未答（批次 32b #4） */ resumable?: boolean }
    | { kind: "paper"; paper: string };
  /** 同組續答設定（D2 / UT-0）：僅章節與自選刷題登入後啟用 */
  resumeSession?: QuizResumeScopeConfig;
  /** 明確續答（?resume=<roundId>）已驗證的本機快照：先還原再啟動寫入與計時 */
  initialResume?: ResumableQuizSession;
  /** 管理者預覽待發布修訂模式：畫面照預覽答案批改，不呼叫 submitAnswers、不進 outbox（18b #10） */
  previewMode?: boolean;
  /** 從第幾題開始（0 起算）；首頁「繼續」帶 ?q= 進來時由頁面傳入（批次 32b #4） */
  initialIndex?: number;
  /** W1：各題先前的累計答錯次數（供手滑點錯顯示「複習排程保留」提示） */
  priorWrongCounts?: Record<string, number>;
  /** D3：本輪開始前已屬於「目前錯題」的題目 ID（僅作移出回饋統計，不新增資料庫查詢） */
  priorMistakeIds?: readonly string[];
}

interface AnswerState {
  /** 目前選的選項("A"–"D"；"" 表示按了「不會，看答案」；null 表示未選) */
  selected: OptionKey | "" | null;
  /** 立即對答模式下是否已選答案（點選項即對答）或按「不會，看答案」揭曉 */
  submitted: boolean;
  /** 第一次送出的選項：立即對答模式以它為紀錄(看過詳解再改答不算數) */
  first: OptionKey | "" | null;
  at: number;
  /** W1 標記位元旗標（1=不確定、2..16=錯因、128=手滑） */
  marks: number;
  /** 本題累計作答秒數（0–300；立即對答於送出當下鎖定） */
  seconds: number;
  /** 只給畫面用（批次 30）：送出前標過「不確定」、答錯時位元被清掉，但題號旁仍顯示灰色「不確定」小標；不寫入資料庫、不影響排程 */
  unsureShown?: boolean;
}

const EMPTY_ANSWER_STATE: AnswerState = {
  selected: null,
  submitted: false,
  first: null,
  at: 0,
  marks: 0,
  seconds: 0,
};

type Dialog = null | "leave" | "submit" | "sheet" | "settings" | "shortcuts";
type PendingNoteAction = { kind: "goto"; index: number; animate: boolean } | { kind: "submit" };

function formatClock(ms: number) {
  const total = Math.floor(Math.max(0, ms) / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function ElapsedClock({ startedAt }: { startedAt: number }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return formatClock(now - startedAt);
}

/**
 * 做題頁。操作參考模擬考(上一題、下一題、取消作答、瀏覽作答情形、跳題)，外觀維持主站樣式。
 *
 * 寫入作答狀態(錯題本由它算出)的時機：
 * - 立即對答：每題送出(含「不會，看答案」)就先寫進本機 outbox、再在背景送出(批次 32a)，
 *   重新整理、關分頁、手機切 App 都不會掉；紀錄以「第一次」作答為準，之後改錯因／不確定照標記同步補送。
 * - 交卷後對答：像模擬考，交卷前可以自由改答，交卷或離開時才記錄最後的答案。
 *   離開時提供記錄與不記錄兩個選項；從側邊欄等攔不到的連結離開時，卸載時照預設記錄。
 */
export function ChapterQuizRunner(props: ChapterQuizRunnerProps) {
  if (props.questions.length === 0) {
    const reviewHref = props.reviewHref ?? "/mistakes";
    const reviewLabel = props.reviewLabel ?? "回錯題管理複習";
    return (
      <Card padding="none">
        <EmptyState
          title="目前沒有題目"
          action={
            <LinkButton href={reviewHref} variant="primary" size="lg">
              {reviewLabel}
            </LinkButton>
          }
        >
          這個範圍目前沒有可作答的題目。
        </EmptyState>
      </Card>
    );
  }
  // 同一路由只換 searchParams（例如 ?topic=、?unanswered=1、/dev/quiz?chapter=）時
  // Next.js App Router 不會卸載元件；以題目集合為 key 強制重置所有作答狀態並觸發舊輪卸載寫入。
  // 同題目重新取得登入身分時也要開新一輪，訪客答案不能補存到帳號。
  const owner = props.isLoggedIn ? props.userId ?? "member" : "guest";
  const resumeKey = props.initialResume ? `:resume=${props.initialResume.roundId}` : "";
  const questionsKey = owner + resumeKey + ":" + props.questions.map((q) => q.id).join(",");
  return <ChapterQuizRunnerInner key={questionsKey} {...props} />;
}

// 進入完整知識頁會卸載面板底下的測驗。只在本分頁記憶體保留最近一次面板的
// 作答狀態，history 只帶輪次識別，不把訪客或疾病測驗寫成可跨頁續答的存檔。
type PanelRound = Omit<ResumableQuizSession, keyof QuizResumeScopeConfig | "v" | "complete" | "updatedAt" | "userId"> & {
  userId: string | null;
  updatedAt?: number;
};
let panelRound: PanelRound | undefined;

function buildRestoredBootstrap(
  initialResume: PanelRound | undefined,
  uid: string | null,
): {
  answers: Record<string, AnswerState>;
  recorded: Set<string>;
  answerSaves: Record<string, { at: number; status: SavedAnswerSaveStatus }>;
  saveStatus: AnswerSaveStatus;
  saveMessage: string | null;
} {
  if (!initialResume) {
    return {
      answers: {},
      recorded: new Set(),
      answerSaves: {},
      saveStatus: "idle",
      saveMessage: null,
    };
  }
  const answers: Record<string, AnswerState> = {};
  const recorded = new Set<string>();
  const answerSaves: Record<string, { at: number; status: SavedAnswerSaveStatus }> = {};
  const liveQueued = uid ? readOutbox(uid) : [];
  const liveFailed = uid ? readFailedOutbox(uid) : [];

  for (const [id, saved] of Object.entries(initialResume.answers)) {
    answers[id] = {
      selected: saved.s,
      submitted: saved.sub,
      first: saved.f,
      at: saved.at,
      marks: saved.m,
      seconds: saved.sec,
      ...(saved.us ? { unsureShown: true } : {}),
    };
    const matches = (entry: { questionId: string; at: number }) =>
      entry.questionId === id && entry.at === saved.at;
    const inFailed = saved.at > 0 && liveFailed.some(matches);
    const inQueued = saved.at > 0 && liveQueued.some(matches);
    if (saved.rec || inQueued || inFailed) {
      recorded.add(id);
      const status: SavedAnswerSaveStatus = inFailed
        ? "failed"
        : inQueued
          ? "queued"
          : saved.st === "discarded"
            ? "discarded"
            : saved.st === "saved_late"
              ? "saved_late"
              : "saved";
      answerSaves[id] = { at: saved.at, status };
    }
  }

  const statuses = Object.values(answerSaves).map((r) => r.status);
  let saveStatus: AnswerSaveStatus = "idle";
  let saveMessage: string | null = null;
  if (statuses.includes("failed")) {
    saveStatus = "failed";
    saveMessage = ANSWER_SAVE_STATUS_COPY.failed;
  } else if (statuses.includes("queued")) {
    saveStatus = "queued";
    saveMessage = ANSWER_SAVE_STATUS_COPY.queued;
  } else if (statuses.includes("saved") || statuses.includes("saved_late")) {
    saveStatus = "saved";
  } else if (statuses.includes("discarded")) {
    saveStatus = "discarded";
    saveMessage = ANSWER_SAVE_STATUS_COPY.discarded;
  }

  return { answers, recorded, answerSaves, saveStatus, saveMessage };
}

function ChapterQuizRunnerInner({
  scopeLabel,
  hideTimer = false,
  forceOriginalOptionOrder = false,
  questions,
  isLoggedIn,
  userId: userIdProp,
  devMode = false,
  reviewHref = "/mistakes",
  reviewLabel = "回錯題管理複習",
  mode = "quiz",
  knowledgeByQuestion,
  recentActivity,
  resumeSession,
  initialResume: savedResume,
  previewMode = false,
  priorWrongCounts,
  priorMistakeIds,
  initialIndex = 0,
}: ChapterQuizRunnerProps) {
  const router = useRouter();
  const toast = useToast();
  const [retryMistakes, setRetryMistakes] = useState<Set<string> | null>(null);
  const priorMistakeSet = useMemo(() => retryMistakes ?? new Set(priorMistakeIds), [priorMistakeIds, retryMistakes]);
  const viewer = useViewer();
  const effectiveUserId = isLoggedIn ? userIdProp ?? viewer.userId : null;
  const inPanel = usePathname().startsWith("/k/");
  const [initialResume] = useState(() => {
    const saved = panelRound;
    if (inPanel && saved && saved.userId === effectiveUserId &&
        history.state?.quizPanelRound === saved.roundId &&
        saved.questionIds.length === questions.length &&
        questions.every((q, i) => q.id === saved.questionIds[i])) return saved;
    return savedResume;
  });
  const isPreviewMode = previewMode || questions.some((q) => Boolean(q.preview_edit));
  const canSave = isLoggedIn && !isPreviewMode;
  const guestQuiz = !isLoggedIn && !isPreviewMode;
  const showMarkControls = !isPreviewMode;
  const resumableActive = canSave && Boolean(resumeSession);
  const prefs = usePreferences();
  // 新快照記錄本輪開關。舊 v2 無法還原當時的開關，沿用原偏好直到第一次選答。
  const [roundShuffle, setRoundShuffle] = useState(initialResume?.shuffleOptions);
  const effectiveShuffleOptions = !forceOriginalOptionOrder && (roundShuffle ?? prefs.shuffleOptions);
  const showTimer = !hideTimer && prefs.timer;
  const [bootstrap] = useState(() => buildRestoredBootstrap(initialResume, effectiveUserId));
  const [answers, setAnswers] = useState<Record<string, AnswerState>>(() => bootstrap.answers);
  const [index, setIndex] = useState(() => {
    const startAt = initialResume ? initialResume.currentIndex : initialIndex;
    return Number.isInteger(startAt) ? Math.min(Math.max(startAt, 0), questions.length - 1) : 0;
  });
  // 換題的方向與要不要播動畫：點按鈕、滑動才播(很輕的 8px 淡入)，鍵盤換題一天上百次，直接換
  const [nav, setNav] = useState<{ dir: 1 | -1; animate: boolean }>({ dir: 1, animate: false });
  const reduceMotion = useReducedMotion();
  const isClient = useIsClient();
  const [finished, setFinished] = useState(false);
  // 作答中手機不顯示網站頂欄（結果頁恢復）：作答列有「‹ 離開」
  useHideMobileTopBar(!finished);
  useRegisterBackOverride(finished ? { href: reviewHref, label: reviewLabel } : null);
  const { onClick: returnFromResult } = useBackLink();
  const [saveStatus, setSaveStatus] = useState<AnswerSaveStatus>(() => bootstrap.saveStatus);
  const [saveMessage, setSaveMessage] = useState<string | null>(() => bootstrap.saveMessage);
  const [guestMark, setGuestMark] = useState<"不確定" | "錯因" | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [noteDirty, setNoteDirty] = useState(false);
  const noteDirtyRef = useRef(false);
  const [pendingNoteAction, setPendingNoteAction] = useState<PendingNoteAction | null>(null);
  const handleNotesDirtyChange = useCallback((dirty: boolean) => {
    noteDirtyRef.current = dirty;
    setNoteDirty(dirty);
  }, []);
  const [tipDismissed, setTipDismissed] = useState(false);
  const [resumeStorageFailed, setResumeStorageFailed] = useState(false);
  const [hasPersistedResume, setHasPersistedResume] = useState(Boolean(initialResume?.updatedAt));
  const [answerSaves, setAnswerSaves] = useState<
    Record<string, { at: number; status: SavedAnswerSaveStatus }>
  >(() => bootstrap.answerSaves);
  // 開始作答後固定這一輪的對答時機（只存在這一輪的前端狀態，不寫偏好、不碰資料庫）。
  // 21c：可以在「作答設定」切換，但要先經過確認視窗（switchFeedback）
  const [lockedFeedback, setLockedFeedback] = useState<Preferences["feedback"] | null>(
    () => initialResume?.lockedFeedback ?? (initialResume ? initialResume.feedback : null),
  );
  // 「立即顯示 → 交卷後顯示」之前已經看過答案的題目：不受影響，維持已揭曉、以第一次作答為準
  const [seenIds, setSeenIds] = useState<ReadonlySet<string>>(
    () => new Set(initialResume?.seenIds ?? []),
  );
  // 「交卷後顯示 → 立即顯示」之後不能再改回（計分方式已經變了）
  const [feedbackSwitchedToImmediate, setFeedbackSwitchedToImmediate] = useState(
    () => initialResume?.feedbackSwitchedToImmediate ?? false,
  );
  const [pendingFeedback, setPendingFeedback] = useState<Preferences["feedback"] | null>(null);
  const [startedAt, setStartedAt] = useState(() => Date.now() - (initialResume?.elapsedMs ?? 0));
  const [finishedAt, setFinishedAt] = useState<number | null>(null);
  const [round, setRound] = useState(0);
  // 每題的選項順序在開始時決定一次，快捷鍵才能對到畫面上的位置
  const [orders, setOrders] = useState(() =>
    initialResume
      ? buildOptionOrdersMap(initialResume)
      : Object.fromEntries(questions.map((q) => [q.id, shuffledOptionOrder(q)])),
  );
  const roundIdRef = useRef<string>(initialResume?.roundId ?? generateRoundId());
  const lastWriteRef = useRef(initialResume?.updatedAt);
  const roundPersistedRef = useRef<boolean>(Boolean(initialResume?.updatedAt));
  const abandonedRef = useRef<boolean>(false);
  const leavingRef = useRef(false);
  const guardHref = useRef("");

  const feedback = lockedFeedback ?? prefs.feedback;
  const question = questions[index];
  /** 這一題是不是「立即對答」：整輪設定為立即，或切換前已經看過答案 */
  const isImmediate = useCallback(
    (id: string) => feedback === "immediate" || seenIds.has(id),
    [feedback, seenIds],
  );
  const immediate = question ? isImmediate(question.id) : feedback === "immediate";
  const current = answers[question?.id] ?? EMPTY_ANSWER_STATE;
  const revealed = immediate && current.submitted && current.selected !== null;

  /** 要記錄的答案：立即對答以送出後的第一次為準，交卷後對答用最後一次 */
  const recordedChoice = useCallback(
    (a: AnswerState | undefined, id: string): OptionKey | "" | null => {
      if (!a) return null;
      if (isImmediate(id)) return a.submitted ? (a.first ?? a.selected) : null;
      return a.selected;
    },
    [isImmediate],
  );
  const answeredIdList = questions.filter((q) => recordedChoice(answers[q.id], q.id) !== null).map((q) => q.id);
  const answeredCount = answeredIdList.length;
  const answeredKey = answeredIdList.join("|");
  /** 立即對答＋登入（非預覽）：每題送出就自動寫入，離開時不用再問要不要記錄（批次 32a） */
  const autoSaveMode = canSave && feedback === "immediate";

  useEffect(() => {
    if (!canSave || !recentActivity || !answeredKey) return;
    // 啟用 D2 同組續答的章節／自選刷題改寫 quiz:resume:v2:<uid>，不再寫舊版未隔離的 quiz:last-chapter:v1
    if (resumeSession && recentActivity.kind === "chapter") return;
    if (recentActivity.kind === "chapter") {
      const href = recentActivity.href ?? `${window.location.pathname}${window.location.search}`;
      writeRecentChapterQuiz({
        label: recentActivity.label,
        href,
        ...(recentActivity.resumable
          ? { questionIds: questions.map((q) => q.id), answeredIds: answeredKey.split("|") }
          : {}),
      });
    } else {
      writeRecentPaperQuiz(recentActivity.paper);
    }
  }, [canSave, recentActivity, resumeSession, answeredKey, questions]);

  // ---- W1 單題計時器（從題目出現到送出，visibilitychange 暫停，上限 300 秒） ----
  const questionTimerRef = useRef<QuestionTimer | null>(null);
  const timerRestoredRef = useRef(false);
  const getQuestionTimer = useCallback(() => {
    if (!canSave) return null;
    if (!questionTimerRef.current) {
      const timer = new QuestionTimer();
      if (!timerRestoredRef.current && initialResume) {
        const frozenIds: string[] = [];
        const accMs: Record<string, number> = { ...(initialResume.questionMs ?? {}) };
        for (const [id, saved] of Object.entries(initialResume.answers)) {
          if (saved.sub) {
            frozenIds.push(id);
            if (saved.sec > 0) accMs[id] = saved.sec * 1000;
          }
        }
        timer.restore(accMs, frozenIds);
      }
      timerRestoredRef.current = true;
      questionTimerRef.current = timer;
    }
    return questionTimerRef.current;
  }, [canSave, initialResume]);

  // ---- 記錄（先由 bootstrap 還原已記錄與 outbox 待補送題，再啟動寫入與計時） ----
  const recordedRef = useRef<Set<string>>(bootstrap.recorded);
  const discardedAnswersRef = useRef(new Map<string, number>());
  const removedToastShownRef = useRef<Set<string>>(new Set());
  const mountedRef = useRef(true);
  const roundRef = useRef(0);
  // 鎖定這輪作答開始時的預期帳號，避免其他分頁換帳號後把舊作答掛到新帳號
  const boundUserIdRef = useRef<string | null>(effectiveUserId ?? null);
  const skipBeforeUnloadRef = useRef(false);
  /** 正在送出中且已安全寫入 outbox 的批次（pagehide 關頁時立刻解除送出中標記，讓下次進站立刻補送） */
  const inFlightOutboxRef = useRef<Array<{ uid: string; items: Array<{ questionId: string; at: number }> }>>([]);
  /** 無法寫入 localStorage（如無痕滿載）且尚在送出中的批次數；> 0 時維持 beforeunload 關頁提醒 */
  const inFlightMemoryOnlyRef = useRef(0);
  /** 結果頁改錯因用的 500 ms 防抖動送出器 */
  const resultMarkSenderRef = useRef<DebouncedMarkSender | null>(null);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);
  // 事件處理與卸載時要讀「最新」的狀態，所以每次 render 後同步到 ref
  const latest = useRef({
    answers,
    answerSaves,
    orders,
    effectiveShuffleOptions,
    index,
    feedback,
    lockedFeedback,
    seenIds,
    feedbackSwitchedToImmediate,
    startedAt,
    finishedAt,
    answeredCount,
    recordedChoice,
    isLoggedIn,
    userId: effectiveUserId,
    mode,
    finished,
    recordOnLeave: true,
    autoSave: false,
    resumableActive,
    resumeStorageFailed,
    abandoned: false,
  });
  useLayoutEffect(() => {
    if (!boundUserIdRef.current && effectiveUserId) {
      boundUserIdRef.current = effectiveUserId;
    }
    latest.current = {
      answers,
      answerSaves,
      orders,
      effectiveShuffleOptions,
      index,
      feedback,
      lockedFeedback,
      seenIds,
      feedbackSwitchedToImmediate,
      startedAt,
      finishedAt,
      answeredCount,
      recordedChoice,
      isLoggedIn,
      userId: boundUserIdRef.current ?? effectiveUserId,
      mode,
      finished,
      recordOnLeave: latest.current.recordOnLeave,
      autoSave: autoSaveMode && answeredCount > 0,
      resumableActive,
      resumeStorageFailed,
      abandoned: abandonedRef.current,
    };
  });

  const captureRound = useCallback((nowTs: number, elapsedMs: number): PanelRound => {
    const serializedAnswers: Record<string, SavedQuizAnswer> = {};
    for (const q of questions) {
      const a = latest.current.answers[q.id];
      if (!a) continue;
      const hasAny =
        a.selected !== null || a.submitted || a.first !== null || a.marks !== 0 || a.unsureShown;
      if (!hasAny) continue;
      const saveInfo = latest.current.answerSaves[q.id];
      serializedAnswers[q.id] = {
        s: a.selected,
        sub: a.submitted,
        f: a.first,
        at: a.at,
        m: a.marks,
        sec: a.seconds,
        ...(a.unsureShown ? { us: true } : {}),
        ...(recordedRef.current.has(q.id) ? { rec: true } : {}),
        ...(saveInfo ? { st: saveInfo.status } : {}),
      };
    }

    const qMs = questionTimerRef.current?.snapshot(nowTs);
    return {
      userId: latest.current.userId,
      roundId: roundIdRef.current,
      updatedAt: lastWriteRef.current,
      questionIds: questions.map((q) => q.id),
      currentIndex: latest.current.index,
      shuffleOptions: latest.current.effectiveShuffleOptions,
      optionOrders: questions.map((q) => encodeOptionOrder(latest.current.orders[q.id])),
      feedback: latest.current.feedback,
      lockedFeedback: latest.current.lockedFeedback,
      seenIds: [...latest.current.seenIds],
      feedbackSwitchedToImmediate: latest.current.feedbackSwitchedToImmediate,
      answers: serializedAnswers,
      elapsedMs,
      ...(qMs && Object.keys(qMs).length > 0 ? { questionMs: qMs } : {}),
    };
  }, [questions]);

  /** 將目前這輪寫入本機同組續答暫存（依帳號與輪次區分；不存題目全文、筆記或金鑰） */
  const persistResumeSnapshot = useCallback(
    (overrides?: { forceFinished?: boolean; finishedAtMs?: number }) => {
      if (!resumableActive || !resumeSession || abandonedRef.current) return false;
      const uid = latest.current.userId;
      if (!uid) return false;
      const isFinished = overrides?.forceFinished ?? latest.current.finished;
      if (!roundPersistedRef.current && latest.current.answeredCount === 0 && !isFinished) {
        return false;
      }

      const nowTs = Date.now();
      const elapsedMs = isFinished
        ? Math.max(0, (overrides?.finishedAtMs ?? latest.current.finishedAt ?? nowTs) - latest.current.startedAt)
        : Math.max(0, nowTs - latest.current.startedAt);
      const isComplete =
        isFinished ||
        (latest.current.feedback === "immediate" && latest.current.answeredCount === questions.length);

      const snapshot = captureRound(nowTs, elapsedMs);
      const serializedAnswers = snapshot.answers;
      // 舊頁面重返同一輪時，不能用缺題或新的時間戳覆蓋已送出的事件。
      const saved = roundPersistedRef.current ? readResumableQuizSnapshot(uid) : null;
      if (!ownsResumeSnapshot(saved, roundIdRef.current, lastWriteRef.current)) {
        if (mountedRef.current) setResumeStorageFailed(true);
        return false;
      }
      // 同一毫秒內也可能先存答案再切題，每次成功寫入都要有不同版本。
      const updatedAt = Math.max(nowTs, (lastWriteRef.current ?? 0) + 1);
      if (saved?.roundId === roundIdRef.current && saved.scopeKey === resumeSession.scopeKey) {
        for (const [id, prior] of Object.entries(saved.answers)) {
          const answer = serializedAnswers[id];
          if (prior.rec && (!answer || prior.at !== answer.at || (!answer.rec && !answer.st))) {
            recordedRef.current.add(id);
            serializedAnswers[id] = prior;
          }
        }
      }

      const res = writeResumableQuiz({
        ...snapshot,
        ...resumeSession,
        v: 2,
        userId: uid,
        complete: isComplete,
        updatedAt,
      });

      if (!res.ok) {
        if (mountedRef.current) setResumeStorageFailed(true);
        return false;
      }

      lastWriteRef.current = updatedAt;
      roundPersistedRef.current = true;
      if (mountedRef.current) {
        setHasPersistedResume(true);
        if (latest.current.resumeStorageFailed) {
          setResumeStorageFailed(false);
        }
      }

      // 讓重新整理（F5）自動帶 ?resume=<roundId> 回到同一組；保留 history.state 含 quizGuard
      if (!isFinished && mountedRef.current && !leavingRef.current && window.history.state?.quizGuard) {
        try {
          const curUrl = new URL(window.location.href);
          if (curUrl.searchParams.get("resume") !== roundIdRef.current) {
            const nextHref = withResumeParam(`${curUrl.pathname}${curUrl.search}${curUrl.hash}`, roundIdRef.current);
            window.history.replaceState(window.history.state, "", nextHref);
            guardHref.current = window.location.href;
          }
        } catch {
          // ignore
        }
      }
      return true;
    },
    [captureRound, questions, resumableActive, resumeSession],
  );

  const persistResumeRef = useRef(persistResumeSnapshot);
  useLayoutEffect(() => {
    persistResumeRef.current = persistResumeSnapshot;
  });

  // 每次作答、切題、註記、切換模式、寫入狀態更新或交卷，同步刷新續答快照
  useEffect(() => {
    if (!resumableActive || !resumeSession) return;
    persistResumeSnapshot();
  }, [
    resumableActive,
    resumeSession,
    persistResumeSnapshot,
    index,
    answers,
    answerSaves,
    orders,
    effectiveShuffleOptions,
    feedback,
    lockedFeedback,
    seenIds,
    feedbackSwitchedToImmediate,
    finished,
    answeredCount,
  ]);

  // 頁籤隱藏時同步刷新 elapsedMs／單題計時快照，避免背景久放或系統回收丟失進度
  useEffect(() => {
    if (!resumableActive) return;
    const onVis = () => {
      if (document.visibilityState === "hidden") persistResumeRef.current();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [resumableActive]);

  useEffect(() => {
    const timer = getQuestionTimer();
    if (!timer) return;
    if (finished || !question) {
      timer.pause(Date.now());
      return;
    }
    if (document.visibilityState === "hidden") {
      timer.pause(Date.now());
    } else {
      timer.resume(Date.now());
    }
    timer.enter(question.id, Date.now());
  }, [getQuestionTimer, question, finished, round]);

  useEffect(() => {
    const timer = getQuestionTimer();
    if (!timer) return;
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        timer.pause(Date.now());
      } else if (!latest.current.finished) {
        timer.resume(Date.now());
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }, [getQuestionTimer]);

  // 結果頁修改錯因／手滑點錯：500 ms 防抖動，離開頁面時立即送出（答案還在 outbox 時先排進 mark outbox）
  useEffect(() => {
    if (!canSave) return;
    const sender = createDebouncedMarkSender((questionId, marks) => {
      const uid = latest.current.userId;
      if (isPreviewMode || !latest.current.isLoggedIn || !uid) return;
      const nowTs = Date.now();
      const answerAt = latest.current.answers[questionId]?.at;
      if (answerAt !== undefined && discardedAnswersRef.current.get(questionId) === answerAt) return;
      const mark = { questionId, marks, at: nowTs, answerAt };
      const pendingAnswer = readOutbox(uid, undefined, nowTs).some((e) => e.questionId === questionId);
      if (pendingAnswer || (typeof navigator !== "undefined" && navigator.onLine === false)) {
        enqueueMarkOutbox(uid, [mark]);
        return;
      }
      void setAnswerMarks(questionId, marks, uid)
        .then((res) => {
          if (res.ok) {
            markAnswersDirty();
          } else if (res.retryable || (typeof navigator !== "undefined" && navigator.onLine === false)) {
            enqueueMarkOutbox(uid, [mark]);
          }
        })
        .catch(() => {
          enqueueMarkOutbox(uid, [mark]);
        });
    });
    resultMarkSenderRef.current = sender;
    const flushNow = () => sender.flushAll();
    const onVis = () => {
      if (document.visibilityState === "hidden") sender.flushAll();
    };
    window.addEventListener("pagehide", flushNow);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      sender.flushAll();
      resultMarkSenderRef.current = null;
      window.removeEventListener("pagehide", flushNow);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [canSave, isPreviewMode]);

  const pendingRows = useCallback((only?: (id: string) => boolean): (AnswerRow & { at: number; errorMarks: number })[] => {
    if (!canSave) return [];
    const { answers: a, recordedChoice: pick } = latest.current;
    const nowTs = Date.now();
    const timer = questionTimerRef.current;
    return questions.flatMap((q) => {
      if (only && !only(q.id)) return [];
      const state = a[q.id];
      const choice = pick(state, q.id);
      if (!state || choice === null || recordedRef.current.has(q.id)) return [];
      const correct = choice !== DONT_KNOW_OPTION && isAnswerCorrect(q.answer, choice);
      const seconds = state?.submitted ? state.seconds : (timer?.getSeconds(q.id, nowTs) ?? 0);
      const rawMarks = state?.marks ?? 0;
      const unsure = correct && hasUnsureMark(rawMarks);
      const errorMarks = !correct ? (rawMarks & ~MARK_UNSURE) : 0;
      return [
        {
          questionId: q.id,
          selectedOption: choice,
          at: state.at,
          isCorrect: correct,
          ...(seconds > 0 ? { seconds } : {}),
          ...(unsure ? { unsure: true } : {}),
          errorMarks,
        },
      ];
    });
  }, [questions, canSave]);

  /** 寫入還沒記錄的作答；only 只挑部分題目(立即對答每題送出後只寫那些已送出的題) */
  const flush = useCallback((only?: (id: string) => boolean) => {
    const uid = latest.current.userId;
    if (!canSave || !uid) return;
    const rows = pendingRows(only);
    if (rows.length === 0) return;
    const currentRound = roundRef.current;
    const submittedAt = Date.now();
    const batchItems = rows.map((r) => ({ questionId: r.questionId, at: r.at }));
    // 16c #16：按交卷時先同步將答案寫進該帳號 outbox（標成「送出中」），送出成功才移除；
    // 只有寫入 outbox 成功（答案已安全落盤）才能在送出完成前解除 beforeunload 關頁提醒
    const preEnqueued = enqueueOutbox(
      uid,
      rows.map((r) => ({
        questionId: r.questionId,
        selectedOption: r.selectedOption,
        ...(r.seconds !== undefined ? { seconds: r.seconds } : {}),
        ...(r.unsure ? { unsure: true } : {}),
        at: r.at,
        inFlightUntil: submittedAt + ANSWER_OUTBOX_IN_FLIGHT_TTL_MS,
      })),
    );
    // W1：有勾選錯因／手滑的題目同步放進 mark outbox（at = submittedAt + 1，排在這批作答之後）
    const marksToSync = rows
      .filter((r) => r.errorMarks !== 0)
      .map((r) => ({ questionId: r.questionId, marks: r.errorMarks, answerAt: r.at, at: submittedAt + 1 }));
    if (marksToSync.length > 0) {
      enqueueMarkOutbox(uid, marksToSync, undefined, undefined, submittedAt + 1, {
        notifyEnqueued: false,
      });
    }
    const inFlightRecord = preEnqueued.written ? { uid, items: batchItems } : null;
    if (inFlightRecord) {
      inFlightOutboxRef.current.push(inFlightRecord);
    } else {
      inFlightMemoryOnlyRef.current += 1;
    }
    rows.forEach((r) => recordedRef.current.add(r.questionId));
    // outbox 已落盤就同步保存 rec，避免成功回應清掉佇列、React 尚未回寫前重整。
    if (preEnqueued.written && latest.current.resumableActive) persistResumeRef.current();
    if (mountedRef.current) {
      setAnswerSaves((prev) => {
        const next = { ...prev };
        const status = preEnqueued.written ? "saving" : "saving_unqueued";
        for (const row of batchItems) next[row.questionId] = { at: row.at, status };
        return next;
      });
      setSaveStatus("saving");
      setSaveMessage(null);
    }
    void (async () => {
      const res = await submitAnswersChunked({
        userId: uid,
        rows: rows.map((r) => ({
          questionId: r.questionId,
          selectedOption: r.selectedOption,
          isCorrect: r.isCorrect,
          ...(r.seconds !== undefined ? { seconds: r.seconds } : {}),
          ...(r.unsure ? { unsure: true } : {}),
          at: r.at,
        })),
        quizMode: latest.current.mode,
        submitFn: submitAnswers,
        now: submittedAt,
        preEnqueuedInFlight: preEnqueued.written,
        onBatchSuccess: () => markAnswersDirty(),
      });
      if (inFlightRecord) {
        inFlightOutboxRef.current = inFlightOutboxRef.current.filter((x) => x !== inFlightRecord);
      } else {
        inFlightMemoryOnlyRef.current = Math.max(0, inFlightMemoryOnlyRef.current - 1);
      }

      const acceptedSet = new Set(res.acceptedIds);
      const ignored = new Set(res.resetRejectedIds);
      const expired = new Set(res.expiredIds);
      const late = new Set(res.lateIds);
      const applied = new Set(res.appliedIds);
      const queued = new Set(res.queuedIds);
      const ignoredMarks = marksToSync.filter((mark) => ignored.has(mark.questionId) || late.has(mark.questionId));
      if (ignoredMarks.length > 0) removeMarkOutboxEntries(uid, ignoredMarks);
      if (mountedRef.current && currentRound === roundRef.current) {
        for (const row of batchItems) {
          if (ignored.has(row.questionId) || expired.has(row.questionId) || late.has(row.questionId)) {
            discardedAnswersRef.current.set(row.questionId, row.at);
          }
        }
        setAnswerSaves((prev) => {
          const next = { ...prev };
          for (const row of batchItems) {
            const id = row.questionId;
            const status: SavedAnswerSaveStatus =
              ignored.has(id) || expired.has(id)
                ? "discarded"
                : acceptedSet.has(id)
                  ? !applied.has(id)
                    ? "saved_late"
                    : "saved"
                  : res.status !== "failed" && queued.has(id)
                    ? "queued"
                    : "failed";
            next[id] = { at: row.at, status };
          }
          return next;
        });

        // A07／B18：錯題重做／今日複習立即對答時，僅於確認寫入且非 late 舊事件後才宣告「已移出錯題」
        if (
          !latest.current.finished &&
          (latest.current.mode === "mistakes" || latest.current.mode === "review")
        ) {
          const correctMistakeRows = rows.filter(
            (r) => r.isCorrect && priorMistakeSet.has(r.questionId),
          );
          if (correctMistakeRows.length === 1) {
            const target = correctMistakeRows[0];
            if (applied.has(target.questionId)) {
              if (!removedToastShownRef.current.has(target.questionId)) {
                removedToastShownRef.current.add(target.questionId);
                toast("答對了，這題已移出錯題");
              }
            } else if (acceptedSet.has(target.questionId)) {
              toast("答對了（這題已有較新的作答紀錄，錯題狀態以最新為準）");
            } else if (res.status !== "failed" && queued.has(target.questionId)) {
              toast("答對了，紀錄待同步");
            } else {
              toast("答對了，但紀錄尚未寫入，這題仍留在錯題管理", { tone: "error" });
            }
          }
        }
      }

      // W1：作答確認寫入後，立刻依序送出對應題目的錯因／手滑標記
      if (marksToSync.length > 0 && res.acceptedIds.length > 0) {
        for (const m of marksToSync) {
          if (!acceptedSet.has(m.questionId) || late.has(m.questionId)) continue;
          try {
            const markRes = await setAnswerMarks(m.questionId, m.marks, uid);
            if (markRes.ok) {
              removeMarkOutboxEntries(uid, [{ questionId: m.questionId, at: m.at }]);
              markAnswersDirty();
            }
          } catch {
            // 失敗時仍留在 mark outbox，交由 AnswerOutboxSync 恢復連線後補送
          }
        }
      }

      if (res.ok) {
        if (mountedRef.current && roundRef.current === currentRound) {
          setSaveStatus(res.acceptedIds.length > 0 ? "saved" : "idle");
          const hasMixedNote = (res.expiredIds?.length ?? 0) > 0 || (res.resetRejectedIds?.length ?? 0) > 0;
          setSaveMessage(hasMixedNote ? res.message : null);
        }
        return;
      }
      // 僅把沒被伺服器收下、也沒留在 outbox 等補送的題目移出 recordedRef（account_changed 與 discarded 本輪不再重試）；
      // 已留在 outbox 的交給 AnswerOutboxSync 補送，這裡再送一次會重複計次（批次 32a）
      if (
        roundRef.current === currentRound &&
        res.reason !== ACCOUNT_CHANGED_REASON &&
        res.status !== "discarded"
      ) {
        const keptSet = new Set([
          ...res.acceptedIds,
          ...res.queuedIds,
          ...(res.resetRejectedIds ?? []),
          ...(res.expiredIds ?? []),
        ]);
        for (const r of rows) {
          if (!keptSet.has(r.questionId)) {
            recordedRef.current.delete(r.questionId);
          }
        }
      }
      if (mountedRef.current && roundRef.current === currentRound) {
        setSaveStatus(res.status);
        setSaveMessage(res.message);
      }
    })();
  }, [canSave, pendingRows, priorMistakeSet, toast]);

  // 跨分頁登出／換帳號強制重載前，先把未送出的答案存進原帳號 outbox（並解除送出中標記），再放行重載
  useEffect(() => {
    if (!canSave) return;
    const onBeforeAuthReload = () => {
      resultMarkSenderRef.current?.flushAll();
      for (const rec of inFlightOutboxRef.current) {
        clearOutboxInFlight(rec.uid, rec.items);
      }
      inFlightOutboxRef.current = [];
      if (latest.current.resumableActive && !latest.current.abandoned && !latest.current.finished) {
        // 可續答模式：以原帳號分鍵保存本輪暫存，交卷後顯示未交卷的答案保留未交卷語意
        persistResumeRef.current();
      }
      const rows = latest.current.resumableActive ? pendingRows(isImmediate) : pendingRows();
      const uid = latest.current.userId;
      if (!isPreviewMode && latest.current.isLoggedIn && uid && rows.length > 0) {
        const nowTs = Date.now();
        enqueueOutbox(
          uid,
          rows.map((r) => ({
            questionId: r.questionId,
            selectedOption: r.selectedOption,
            ...(r.seconds !== undefined ? { seconds: r.seconds } : {}),
            ...(r.unsure ? { unsure: true } : {}),
            at: r.at,
          })),
        );
        const marksToSync = rows
          .filter((r) => r.errorMarks !== 0)
          .map((r) => ({ questionId: r.questionId, marks: r.errorMarks, answerAt: r.at, at: nowTs + 1 }));
        if (marksToSync.length > 0) {
          enqueueMarkOutbox(uid, marksToSync, undefined, undefined, nowTs + 1, {
            notifyEnqueued: false,
          });
        }
        rows.forEach((r) => recordedRef.current.add(r.questionId));
      }
      skipBeforeUnloadRef.current = true;
    };
    const onPageHide = () => {
      if (latest.current.resumableActive && !latest.current.abandoned && !latest.current.finished) {
        persistResumeRef.current();
      }
      // 交卷後立即關頁：把剛暫存的「送出中」標記立即清掉，讓下次開頁立刻補送而不必等 TTL
      for (const rec of inFlightOutboxRef.current) {
        clearOutboxInFlight(rec.uid, rec.items);
      }
      inFlightOutboxRef.current = [];
    };
    window.addEventListener(BEFORE_AUTH_RELOAD_EVENT, onBeforeAuthReload);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.removeEventListener(BEFORE_AUTH_RELOAD_EVENT, onBeforeAuthReload);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, [canSave, isPreviewMode, pendingRows, isImmediate]);

  // 補送與失敗清單用作答時間配對，避免其他輪次的同題影響離開提示。
  useEffect(() => {
    if (!canSave) return;
    const sync = (event: Event) => {
      const uid = latest.current.userId;
      const queued = readOutbox(uid);
      const failed = readFailedOutbox(uid);
      const detail = event instanceof CustomEvent && event.detail?.userId === uid ? event.detail : null;
      const accepted: Array<{ questionId: string; at: number }> = detail?.accepted ?? [];
      const applied: Array<{ questionId: string; at: number }> = detail?.applied ?? [];
      const discarded: Array<{ questionId: string; at: number }> = detail?.discarded ?? [];
      const outdated: Array<{ questionId: string; at: number }> = detail?.outdated ?? [];
      for (const row of outdated) {
        if (latest.current.answers[row.questionId]?.at === row.at) {
          discardedAnswersRef.current.set(row.questionId, row.at);
        }
      }
      const newlyConfirmedRemovedIds = applied.filter(({ questionId, at }) => {
        const saved = latest.current.answerSaves[questionId];
        return saved?.at === at && (saved.status === "queued" || saved.status === "failed");
      }).map(row => row.questionId);
      setAnswerSaves((prev) => {
        let next = prev;
        for (const [id, row] of Object.entries(prev)) {
          if (row.status !== "queued" && row.status !== "failed") continue;
          const matches = (entry: { questionId: string; at: number }) => entry.questionId === id && entry.at === row.at;
          const status: SavedAnswerSaveStatus = discarded.some(matches)
            ? "discarded"
            : applied.some(matches)
              ? "saved"
              : accepted.some(matches) || outdated.some(matches)
                ? "saved_late"
                : failed.some(matches)
                  ? "failed"
                  : queued.some(matches)
                    ? "queued"
                    : row.status === "queued"
                      ? detail
                        ? "discarded"
                        : "saved_late"
                      : row.status;
          if (status !== row.status) {
            if (next === prev) next = { ...prev };
            next[id] = { ...row, status };
          }
        }
        return next;
      });
      if (
        newlyConfirmedRemovedIds.length > 0 &&
        !latest.current.finished &&
        (latest.current.mode === "mistakes" || latest.current.mode === "review")
      ) {
        const confirmedMistakes = newlyConfirmedRemovedIds.filter((id) => {
          if (!priorMistakeSet.has(id) || removedToastShownRef.current.has(id)) return false;
          const q = questions.find((item) => item.id === id);
          const choice = latest.current.recordedChoice(latest.current.answers[id], id);
          return Boolean(q && choice !== null && choice !== DONT_KNOW_OPTION && isAnswerCorrect(q.answer, choice));
        });
        if (confirmedMistakes.length > 0) {
          for (const id of confirmedMistakes) removedToastShownRef.current.add(id);
          toast(
            confirmedMistakes.length === 1
              ? "已同步，這題已移出錯題"
              : `已同步，共 ${confirmedMistakes.length} 題已移出錯題`,
          );
        }
      }
      if (saveStatus === "queued" && event.type === ANSWER_OUTBOX_FLUSHED_EVENT) {
        const { answers: a, recordedChoice: pick } = latest.current;
        const belongsToRound = (entry: { questionId: string; at: number }) =>
          a[entry.questionId]?.at === entry.at && pick(a[entry.questionId], entry.questionId) !== null;
        if (failed.some(belongsToRound)) {
          setSaveStatus("failed");
          setSaveMessage(ANSWER_SAVE_STATUS_COPY.failed);
        } else if (!queued.some(belongsToRound)) {
          const hadAnyAccepted = accepted.some(belongsToRound) || applied.some(belongsToRound) || outdated.some(belongsToRound);
          if (hadAnyAccepted) {
            setSaveStatus("saved");
            setSaveMessage(null);
          } else if (discarded.some(belongsToRound)) {
            setSaveStatus("discarded");
            setSaveMessage(ANSWER_SAVE_STATUS_COPY.discarded);
          }
        }
      }
    };
    window.addEventListener(ANSWER_OUTBOX_FLUSHED_EVENT, sync);
    window.addEventListener(ANSWER_OUTBOX_CHANGED_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(ANSWER_OUTBOX_FLUSHED_EVENT, sync);
      window.removeEventListener(ANSWER_OUTBOX_CHANGED_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [canSave, saveStatus, priorMistakeSet, questions, toast]);

  // 從側邊欄、頁籤等攔不到的連結離開：
  // - 可續答模式：保存本機續答快照，交卷後顯示未交卷的答案不提前送出（保留續答後改答語意）
  // - 其他模式：未交卷前照預設(記錄)寫入；已交卷者交由交卷時的送出／outbox 處理
  useEffect(
    () => () => {
      if (latest.current.resumableActive && !latest.current.abandoned && !latest.current.finished) {
        persistResumeRef.current();
        return;
      }
      if (canSave && latest.current.recordOnLeave && !latest.current.finished) flush();
    },
    [canSave, flush],
  );

  // 批次 32a：立即對答的題目一送出(含「不會，看答案」、交卷後顯示改成立即顯示時一併揭曉的題)就寫入，
  // 不等離開。pendingRows 會跳過 recordedRef 裡已記錄的題，同一輪同一題只記第一次送出
  useEffect(() => {
    if (!canSave || finished) return;
    flush(isImmediate);
  }, [answers, canSave, finished, flush, isImmediate]);

  // 訪客離開也要確認，但不組作答事件或讀取單題秒數。
  const hasPending = useCallback(() => {
    if (canSave) return pendingRows().length > 0;
    const { answers: a, recordedChoice: pick } = latest.current;
    return questions.some((q) => pick(a[q.id], q.id) !== null);
  }, [canSave, pendingRows, questions]);

  // 關閉分頁或重新整理前提醒(瀏覽器只會顯示它自己的通用訊息)：
  // 答案已安全寫進 outbox 後才解除；可續答且已安全寫入本機暫存時允許直接重整還原；
  // 若無法寫入暫存／outbox 且請求仍在送出中，維持關頁提醒（16c #16）
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (skipBeforeUnloadRef.current) return;
      if (inFlightMemoryOnlyRef.current > 0) {
        e.preventDefault();
        return;
      }
      if (
        latest.current.resumableActive &&
        !latest.current.abandoned &&
        roundPersistedRef.current &&
        !latest.current.resumeStorageFailed
      ) {
        persistResumeRef.current();
        return;
      }
      if (!latest.current.finished && hasPending()) e.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [hasPending]);

  const replaceWithSource = useCallback(() => {
    markNextVisitReplace();
    router.replace(reviewHref);
  }, [router, reviewHref]);

  const navigateOut = useCallback(() => {
    if (leavingRef.current) return;
    leavingRef.current = true;
    setDialog(null);
    // 先退掉攔截項，再由 onPop 決定回上一頁或取代底下的作答項。
    if (history.state?.quizGuard) history.back();
    else replaceWithSource();
  }, [replaceWithSource]);

  // ---- 返回鍵攔截：多推一筆 history，按返回時先跳出確認 ----
  // 保留 Next router 自己的 history.state(只多一個標記)，否則它在返回時會整頁重新載入。
  // 從完整頁退回面板時，等關閉面板回到真正的作答網址才啟用 guard。
  useEffect(() => {
    if (inPanel) {
      history.replaceState({ ...history.state, quizPanelRound: roundIdRef.current }, "");
      return () => {
        if (latest.current.finished || latest.current.abandoned) return;
        const now = Date.now();
        panelRound = captureRound(now, Math.max(0, now - latest.current.startedAt));
      };
    }
    panelRound = undefined;
    if (!history.state?.quizGuard) {
      history.pushState({ ...history.state, quizGuard: true, quizHasSource: hasQuizSource() }, "");
    }
    const guardState = history.state;
    const path = window.location.pathname;
    guardHref.current = window.location.href;
    leavingRef.current = false;
    const onPop = (e: PopStateEvent) => {
      // 主動離開略過承上題的同頁紀錄，避免重播跳題或再次要求確認。
      if (leavingRef.current && window.location.pathname === path) {
        e.stopImmediatePropagation();
        if (e.state?.quizGuard || guardState.quizHasSource) history.back();
        else replaceWithSource();
        return;
      }
      // 承上題跳轉推的那一筆歷史：返回／前進由共用模組處理，不要當成離開做題
      if (handleChainPop(e)) return;
      // 關閉知識面板（/k/<slug> → router.back()）會退回我們自己的 quizGuard 歷史項目，
      // 或在兩個知識面板間返回仍停在 /k/：只收面板，不觸發離開確認（R2-02 / UT-2 #1）
      if (e.state?.quizGuard || window.location.pathname.startsWith("/k/")) return;
      if (leavingRef.current || window.location.pathname !== path) return;
      // 底下那筆是尚未加 ?resume 的舊路由。先於 App Router 攔住，
      // 否則它會還原舊樹、卸載本輪和剛開啟的離開確認框。
      e.stopImmediatePropagation();
      if (
        latest.current.finished ||
        (!noteDirtyRef.current && !hasPending() && !latest.current.autoSave && !(latest.current.resumableActive && roundPersistedRef.current))
      ) {
        leavingRef.current = true;
        if (guardState.quizHasSource) history.back();
        else replaceWithSource();
        return;
      }
      history.pushState(guardState, "", guardHref.current);
      latest.current.recordOnLeave = true;
      setDialog("leave");
    };
    return registerQuizGuard(onPop, navigateOut);
  }, [inPanel, captureRound, hasPending, navigateOut, replaceWithSource]);

  const leave = (record: boolean) => {
    latest.current.recordOnLeave = record;
    if (guestQuiz) {
      skipBeforeUnloadRef.current = true;
    } else if (resumableActive) {
      persistResumeRef.current();
      if (record) flush(isImmediate);
    } else if (record) {
      flush();
    } else {
      questions.forEach((q) => recordedRef.current.add(q.id)); // 不記錄：卸載時也不要補寫
    }
    navigateOut();
  };

  /** 明確放棄本輪：只清除本機續答暫存，絕不刪除已寫入的作答紀錄或 outbox 待補送事件 */
  const abandonAndLeave = () => {
    abandonedRef.current = true;
    latest.current.abandoned = true;
    latest.current.recordOnLeave = false;
    skipBeforeUnloadRef.current = true;
    const uid = latest.current.userId;
    if (uid) {
      clearResumableQuiz(uid, { roundId: roundIdRef.current });
    }
    navigateOut();
  };

  // ---- 作答 ----
  const applyGoTo = useCallback((next: number, animate = true) => {
    setNav({ dir: next < latest.current.index ? -1 : 1, animate });
    setIndex(next);
  }, []);

  const goTo = useCallback(
    (i: number, animate = true) => {
      const next = Math.max(0, Math.min(questions.length - 1, i));
      if (next === latest.current.index) return;
      if (noteDirtyRef.current) {
        setDialog(null);
        setPendingNoteAction({ kind: "goto", index: next, animate });
        return;
      }
      applyGoTo(next, animate);
    },
    [questions.length, applyGoTo],
  );

  // 換題後把題目卡留在頂列正下方（批次 sA-2 #2）：捲到詳解深處再按下一題時，
  // 題幹要在頂列下面第一眼看到，不是停在新題中間或被頂列蓋住。
  // 題目卡上緣已經在頂列下方（例如還在頁面最上面）就不動，所以不會跳動
  const toolbarRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const scrollToQuestion = useCallback(() => {
    const card = cardRef.current;
    const bar = toolbarRef.current;
    if (!card || !bar) return;
    const barBottom = bar.getBoundingClientRect().bottom;
    const cardTop = card.getBoundingClientRect().top;
    if (cardTop >= barBottom) return;
    window.scrollTo({ top: Math.max(0, window.scrollY + cardTop - barBottom - 8) });
  }, []);
  const sheetJump = useRef<number | null>(null);
  const restoreJumpTarget = useCallback(() => {
    if (sheetJump.current === null || sheetJump.current !== latest.current.index) return null;
    sheetJump.current = null;
    scrollToQuestion();
    return cardRef.current?.querySelector<HTMLElement>("[data-question-stem]") ?? null;
  }, [scrollToQuestion]);
  const scrollToQuestionRef = useRef(scrollToQuestion);
  useLayoutEffect(() => {
    scrollToQuestionRef.current = scrollToQuestion;
  });
  const prevIndexRef = useRef(index);
  useLayoutEffect(() => {
    if (prevIndexRef.current === index) return;
    prevIndexRef.current = index;
    scrollToQuestion();
  }, [index, scrollToQuestion]);

  // 承上題（批次 25）：這次題目裡有上一題就直接切過去，不算作答、不動計時；
  // 預覽只在「立即對答且已送出」時標出正解，交卷後才對答的不劇透
  const chainRef = useRef({ questions, answers, orders, effectiveShuffleOptions, isImmediate, goTo });
  useLayoutEffect(() => {
    chainRef.current = { questions, answers, orders, effectiveShuffleOptions, isImmediate, goTo };
  });
  useEffect(() => {
    registerChainQuestions(questions.map((q) => toChainQuestion(q)));
    return registerChainAdapter({
      kind: "quiz",
      has: (id) => chainRef.current.questions.some((q) => q.id === id),
      go: (id) => {
        const i = chainRef.current.questions.findIndex((q) => q.id === id);
        if (i < 0) return;
        chainRef.current.goTo(i, true);
        if (!noteDirtyRef.current) {
          // 換了題由上面的 index effect 捲；同一題（已經在這題）就直接對齊一次
          requestAnimationFrame(() => scrollToQuestionRef.current());
          flashCard(id);
        }
      },
      numberOf: (id) => {
        const i = chainRef.current.questions.findIndex((q) => q.id === id);
        return i >= 0 ? i + 1 : null;
      },
      state: (id) => {
        const a = chainRef.current.answers[id];
        const rawSelected = a?.selected ?? null;
        const selected = rawSelected === DONT_KNOW_OPTION ? null : rawSelected;
        return {
          selected,
          revealed: Boolean(a?.submitted) && rawSelected !== null && chainRef.current.isImmediate(id),
        };
      },
      orderOf: (id) =>
        chainRef.current.effectiveShuffleOptions ? (chainRef.current.orders[id] ?? null) : null,
    });
  }, [questions]);

  /**
   * 選取選項。立即顯示模式：點了就直接對答（36-1，12-10 拿掉「送出」鈕）；交卷後顯示：可直接改答
   */
  const select = (key: OptionKey, at: number) => {
    if (!question) return;
    if (immediate) {
      if (!current.submitted) submitPicked(key, at);
      return;
    }
    if (roundShuffle === undefined) setRoundShuffle(effectiveShuffleOptions);
    if (lockedFeedback === null) setLockedFeedback(feedback);
    setAnswers((prev) => {
      const a = prev[question.id] ?? EMPTY_ANSWER_STATE;
      return { ...prev, [question.id]: { ...a, selected: key, at } };
    });
  };

  /** 立即顯示模式：選了答案就揭曉並凍結單題計時 */
  const submitPicked = (picked: OptionKey, at: number) => {
    if (!question || !immediate || current.submitted) return;
    if (roundShuffle === undefined) setRoundShuffle(effectiveShuffleOptions);
    if (lockedFeedback === null) setLockedFeedback(feedback);
    const secs = getQuestionTimer()?.freeze(question.id, at) ?? 0;
    const correct = isAnswerCorrect(question.answer, picked);
    // A07／B18：立即顯示下方已呈現「答對了」回饋；「這題已移出錯題」改於 flush 確認伺服器寫入且非 late 後再顯示 toast
    setAnswers((prev) => {
      const a = prev[question.id] ?? EMPTY_ANSWER_STATE;
      if (a.submitted) return prev;
      return {
        ...prev,
        [question.id]: {
          ...a,
          selected: picked,
          submitted: true,
          at,
          first: a.first ?? picked,
          seconds: secs,
          // 答錯就不留不確定位元（答錯本來就進錯題本；36-1 後作答前已不能標，這裡只防舊狀態）
          marks: correct ? a.marks : a.marks & ~MARK_UNSURE,
          unsureShown: !correct && (a.unsureShown || hasUnsureMark(a.marks)) ? true : a.unsureShown,
        },
      };
    });
  };

  /** 立即顯示模式：按「不會，看答案」——直接看詳解，這題記為答錯且無選項，可選錯因（不含手滑） */
  const giveUpCurrent = () => {
    if (!question || !immediate || current.submitted) return;
    if (roundShuffle === undefined) setRoundShuffle(effectiveShuffleOptions);
    if (lockedFeedback === null) setLockedFeedback(feedback);
    const at = canSave ? Date.now() : 0;
    const secs = getQuestionTimer()?.freeze(question.id, at) ?? 0;
    setAnswers((prev) => {
      const a = prev[question.id] ?? EMPTY_ANSWER_STATE;
      if (a.submitted) return prev;
      return {
        ...prev,
        [question.id]: {
          ...a,
          selected: DONT_KNOW_OPTION,
          submitted: true,
          at,
          first: a.first ?? DONT_KNOW_OPTION,
          seconds: secs,
          marks: a.marks & ~MARK_UNSURE,
          unsureShown: a.unsureShown || hasUnsureMark(a.marks) ? true : a.unsureShown,
        },
      };
    });
  };

  const isCurrentCorrect =
    question !== undefined &&
    current.selected !== null &&
    current.selected !== DONT_KNOW_OPTION &&
    isAnswerCorrect(question.answer, current.selected);
  // 36-1：立即顯示模式只在對答後、答對時可標；交卷後顯示模式作答中隨時可標
  const canToggleCurrentUnsure = showMarkControls && (immediate ? revealed && isCurrentCorrect : true);

  /** 切換本題「不確定」（立即顯示：答對後才可切換；答錯後不顯示） */
  const toggleCurrentUnsure = () => {
    if (!question || !canToggleCurrentUnsure) return;
    if (!canSave) return setGuestMark("不確定");
    if (recordedRef.current.has(question.id)) {
      // 已寫入(答對送出後)：只改不確定位元，照標記同步方式補送
      handleResultMarksChange(question.id, toggleUnsureMark(current.marks));
      return;
    }
    setAnswers((prev) => {
      const a = prev[question.id] ?? EMPTY_ANSWER_STATE;
      return { ...prev, [question.id]: { ...a, marks: toggleUnsureMark(a.marks) } };
    });
  };

  /** 做題中設定本題錯因／手滑標記（存在本輪狀態，交卷／離開時隨作答後寫入） */
  const setQuestionMarks = (questionId: string, nextMarks: number) => {
    if (!canSave) return;
    setAnswers((prev) => {
      const a = prev[questionId] ?? EMPTY_ANSWER_STATE;
      return { ...prev, [questionId]: { ...a, marks: nextMarks } };
    });
  };

  /** 做題中改標記：這題已經寫入（立即對答送出後）就照結果頁的方式補送，還沒寫入就留在狀態裡隨作答一起寫 */
  const changeQuestionMarks = (questionId: string, nextMarks: number) => {
    if (recordedRef.current.has(questionId)) handleResultMarksChange(questionId, nextMarks);
    else setQuestionMarks(questionId, nextMarks);
  };

  /** 結果頁修改錯因／手滑標記（500 ms 防抖動後直接呼叫 setAnswerMarks 或進 mark outbox） */
  const handleResultMarksChange = (questionId: string, nextMarks: number) => {
    setQuestionMarks(questionId, nextMarks);
    if (canSave) {
      resultMarkSenderRef.current?.schedule(questionId, nextMarks);
    }
  };

  const clearAnswer = useCallback(() => {
    if (!question) return;
    setAnswers((prev) => {
      const a = prev[question.id];
      if (!a || a.selected === null) return prev;
      // 立即顯示模式送出後即鎖定，不可取消作答；送出前與交卷後顯示模式皆可取消選取
      if (isImmediate(question.id) && a.submitted) return prev;
      return { ...prev, [question.id]: { ...a, selected: null } };
    });
  }, [question, isImmediate]);

  const submittedRef = useRef(false);
  const submit = () => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    const doneAt = Date.now();
    if (canSave) flush();
    if (resumableActive) {
      persistResumeSnapshot({ forceFinished: true, finishedAtMs: doneAt });
    }
    setFinishedAt(doneAt);
    setFinished(true);
    setDialog(null);
    window.scrollTo({ top: 0 });
  };

  const proceedSubmit = () => {
    if (answeredCount < questions.length) setDialog("submit");
    else submit();
  };

  const requestSubmit = () => {
    if (noteDirtyRef.current) {
      setDialog(null);
      setPendingNoteAction({ kind: "submit" });
      return;
    }
    proceedSubmit();
  };

  const retry = () => {
    resultMarkSenderRef.current?.flushAll();
    if (priorMistakeIds) {
      setRetryMistakes(mistakesForRetry(priorMistakeSet, questions.flatMap((q) => {
        const choice = recordedChoice(answers[q.id], q.id);
        if (choice === null) return [];
        return [{
          questionId: q.id,
          isCorrect: choice !== DONT_KNOW_OPTION && isAnswerCorrect(q.answer, choice),
          saveStatus: answerSaves[q.id]?.status,
          slip: hasSlipMark(answers[q.id]?.marks ?? 0),
        }];
      })));
    }
    submittedRef.current = false;
    roundRef.current += 1;
    roundIdRef.current = generateRoundId();
    lastWriteRef.current = undefined;
    roundPersistedRef.current = false;
    abandonedRef.current = false;
    latest.current.abandoned = false;
    recordedRef.current = new Set();
    discardedAnswersRef.current.clear();
    removedToastShownRef.current.clear();
    latest.current.recordOnLeave = true;
    setResumeStorageFailed(false);
    setHasPersistedResume(false);
    setAnswerSaves({});
    getQuestionTimer()?.reset(questions[0]?.id ?? null, Date.now());
    setSaveStatus("idle");
    setSaveMessage(null);
    setAnswers({});
    setIndex(0);
    setFinished(false);
    setFinishedAt(null);
    setLockedFeedback(null);
    setRoundShuffle(undefined);
    setSeenIds(new Set());
    setFeedbackSwitchedToImmediate(false);
    setPendingFeedback(null);
    noteDirtyRef.current = false;
    setNoteDirty(false);
    setPendingNoteAction(null);
    setStartedAt(Date.now());
    setOrders(Object.fromEntries(questions.map((q) => [q.id, shuffledOptionOrder(q)])));
    setRound((r) => r + 1);
    if (resumableActive && typeof window !== "undefined") {
      try {
        const cleanHref = stripResumeParam(`${window.location.pathname}${window.location.search}${window.location.hash}`);
        window.history.replaceState(window.history.state, "", cleanHref);
        guardHref.current = window.location.href;
      } catch {
        // ignore
      }
    }
  };

  /**
   * 作答中切換「答案顯示」（21c）：只改這一輪的前端狀態。
   * 還沒作答時沒有東西會變，直接改偏好；已有作答時要先過確認視窗（requestFeedbackSwitch → confirmFeedbackSwitch）。
   */
  const requestFeedbackSwitch = (target: Preferences["feedback"]) => {
    if (target === feedback) return;
    if (lockedFeedback === null) {
      setPreference("feedback", target);
      return;
    }
    setPendingFeedback(target);
  };
  const confirmFeedbackSwitch = () => {
    const target = pendingFeedback;
    setPendingFeedback(null);
    if (!target || target === feedback) return;
    const nowTs = Date.now();
    if (target === "immediate") {
      // 已作答的題目從現在起算「立即對答」：直接視為已送出揭曉並凍結秒數
      const timer = getQuestionTimer();
      setAnswers((prev) =>
        Object.fromEntries(
          Object.entries(prev).map(([id, a]) => {
            if (a.selected === null) return [id, a];
            const secs = a.submitted ? a.seconds : (timer?.freeze(id, nowTs) ?? 0);
            return [id, { ...a, submitted: true, first: a.selected, seconds: secs }];
          }),
        ),
      );
      setFeedbackSwitchedToImmediate(true);
    } else {
      // 已經看過答案（已送出）的題目不受影響：維持已揭曉、不能改答
      setSeenIds((prev) => {
        const next = new Set(prev);
        for (const q of questions) if (answers[q.id]?.submitted && answers[q.id]?.selected !== null) next.add(q.id);
        return next;
      });
    }
    setLockedFeedback(target);
  };

  // D1：畫面上的選項順序(作答前後一致，與 QuestionCard 規則一致)，快捷鍵 1–4 / A–D 依此對應
  const displayOrder = useMemo<readonly OptionKey[]>(
    () => (question && effectiveShuffleOptions ? (orders[question.id] ?? OPTION_KEYS) : OPTION_KEYS),
    [question, effectiveShuffleOptions, orders],
  );

  // 第一次進作答頁顯示可關閉的操作提示小卡（關掉記在 localStorage，只出現一次）
  const showTip =
    isClient &&
    !tipDismissed &&
    (() => {
      try {
        return window.localStorage.getItem(QUIZ_TIP_STORAGE_KEY) !== "1";
      } catch {
        return false;
      }
    })();

  const dismissTip = () => {
    setTipDismissed(true);
    try {
      window.localStorage.setItem(QUIZ_TIP_STORAGE_KEY, "1");
    } catch {
      // ignore
    }
  };

  // ---- 快捷鍵 ----
  const keyHandler = useRef<((e: KeyboardEvent) => void) | null>(null);
  useLayoutEffect(() => {
    keyHandler.current = (e: KeyboardEvent) => {
      if (e.defaultPrevented || dialog || pendingNoteAction || e.metaKey || e.ctrlKey || e.altKey) return;
      // 對話框或知識面板開啟時不讓作答快捷鍵穿透。
      if (guestMark || document.querySelector("dialog[open], [data-panel-scroll]")) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName))) return;
      // 焦點在互動元素上時，Enter 與 Space 一律交給元素本身執行，不可跳題或誤交卷（F-1）
      if (
        (e.key === "Enter" || e.key === " ") &&
        t?.closest("button, a, summary, [role='button'], [role='radio'], [role='checkbox'], [role='tab']")
      ) {
        return;
      }
      // B02：頁籤列與選單內的左右鍵交給元件自身切換，不可冒泡觸發換題
      if (
        (e.key === "ArrowLeft" || e.key === "ArrowRight") &&
        t?.closest("[role='tab'], [role='tablist'], [role='menu']")
      ) {
        return;
      }
      const k = e.key.toLowerCase();
      const pos = "1234".indexOf(k) >= 0 ? "1234".indexOf(k) : "abcd".indexOf(k);
      if (k.length === 1 && pos >= 0) {
        const key = displayOrder[pos];
        const opt = question && key ? question[`option_${key.toLowerCase()}` as "option_a"] : "";
        const imageOnly = question?.images?.length && OPTION_KEYS.every(
          (k) => !question[`option_${k.toLowerCase()}` as "option_a"]?.trim(),
        );
        if (key && (opt?.trim() || imageOnly) && !revealed) {
          e.preventDefault();
          select(key, canSave ? Date.now() : 0);
        }
      } else if (k === "u" && canToggleCurrentUnsure) {
        e.preventDefault();
        toggleCurrentUnsure();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goTo(index - 1, false);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        goTo(index + 1, false);
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (index === questions.length - 1) {
          requestSubmit();
        } else {
          goTo(index + 1, false);
        }
      } else if (e.key === "Backspace" || e.key === "Delete") {
        e.preventDefault();
        clearAnswer();
      } else if (e.key === "?" || (e.key === "/" && e.shiftKey)) {
        e.preventDefault();
        setDialog("shortcuts");
      }
    };
  });
  useEffect(() => {
    if (finished) return;
    const onKey = (e: KeyboardEvent) => keyHandler.current?.(e);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [finished]);

  // ---- 手勢 ----
  const touch = useRef<{ x: number; y: number } | null>(null);
  const onTouchStart = (e: React.TouchEvent) => {
    const p = e.touches[0];
    touch.current = { x: p.clientX, y: p.clientY };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touch.current;
    touch.current = null;
    if (!start || dialog || pendingNoteAction) return;
    const p = e.changedTouches[0];
    const dx = p.clientX - start.x;
    const dy = p.clientY - start.y;
    if (Math.abs(dx) < SWIPE_MIN_PX || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    goTo(dx < 0 ? index + 1 : index - 1);
  };

  const promptForReason = guestQuiz ? () => setGuestMark("錯因") : undefined;
  const guestMarkDialog = guestMark && (
    <Dialog
      open
      title={guestMark === "錯因" ? "登入後才能標記錯因" : "登入後才能標記不確定"}
      onClose={() => setGuestMark(null)}
      actions={
        <>
          <Button variant="plain" onClick={() => setGuestMark(null)}>取消</Button>
          <CurrentPageLogin />
        </>
      }
    >
      離開後這輪不會保存。登入後可以把之後的作答存下來
    </Dialog>
  );

  const sheetCells = useMemo<AnswerSheetCell[]>(() => questions.map((q, i) => {
    const a = answers[q.id];
    const choice = recordedChoice(a, q.id);
    const qImmediate = isImmediate(q.id);
    // D1：立即對答與交卷後對答一律顯示畫面上的字母，不於揭曉時跳換
    const order = effectiveShuffleOptions ? (orders[q.id] ?? OPTION_KEYS) : OPTION_KEYS;
    const shown =
      choice === null || choice === DONT_KNOW_OPTION
        ? ""
        : toDisplayOptionLetter(choice, order);
    return {
      id: q.id,
      number: i + 1,
      answer: shown,
      outcome:
        qImmediate && choice !== null
          ? choice !== DONT_KNOW_OPTION && isAnswerCorrect(q.answer, choice)
            ? "correct"
            : "wrong"
          : undefined,
    };
  }), [questions, answers, recordedChoice, isImmediate, effectiveShuffleOptions, orders]);

  // ---- 結果頁 ----
  if (finished) {
    const total = questions.length;
    const results = questions.map((q) => {
      const choice = recordedChoice(answers[q.id], q.id);
      return {
        q,
        choice,
        correct: choice !== null && choice !== DONT_KNOW_OPTION && isAnswerCorrect(q.answer, choice),
      };
    });
    const correctCount = results.filter((r) => r.correct).length;
    const unanswered = results.filter((r) => r.choice === null).length;
    const answeredTotal = total - unanswered;
    const wrong = results.filter((r) => r.choice !== null && !r.correct);
    const accuracy = total === 0 ? 0 : Math.round((correctCount / total) * 100);
    const answeredAccuracy = answeredTotal === 0 ? 0 : Math.round((correctCount / answeredTotal) * 100);
    // 交卷時一定會設定 finishedAt；系統時鐘回撥時不顯示負數
    const spent = Math.max(0, (finishedAt ?? startedAt) - startedAt);
    const removedMistakeCount = canSave
      ? computeRemovedMistakeCount(
          priorMistakeSet,
          results.map((r) => ({
            questionId: r.q.id,
            isCorrect: r.correct,
            saveStatus: answerSaves[r.q.id]?.status,
          })),
        )
      : 0;

    return (
      <div>
        {/* 回到開始這輪測驗的頁面（21c）；手機由 MobileTopBar 提供單一返回鍵，電腦版顯示於左上角（Muse #12） */}
        <div className="mb-2 hidden lg:block">
          <LinkButton href={reviewHref} onClick={returnFromResult} variant="plain" icon={ArrowLeft} className="-ml-2">
            返回
          </LinkButton>
        </div>
        <h1 className="mb-4 text-display font-bold text-ink-strong">測驗結束</h1>
        {/* 2026-12-04 B2 第 4 組(使用者選 A)：成績放大成一張卡，數字用統計頁同一個 Stat */}
        <Card className="mb-6">
          <div className="flex flex-wrap items-end gap-x-10 gap-y-4">
            {unanswered > 0 ? (
              <div className="flex flex-wrap items-end gap-x-8 gap-y-3">
                <div>
                  <div className="text-hero font-bold leading-none text-blue-deep tabular-nums">
                    {answeredTotal === 0 ? "—" : `${answeredAccuracy}%`}
                  </div>
                  <div className="mt-1.5 text-meta text-ink-muted tabular-nums">
                    已答正確率（{correctCount} / {answeredTotal} 題）
                  </div>
                </div>
                <div>
                  <div className="text-display font-bold leading-none text-ink-strong tabular-nums">
                    {answeredTotal} / {total}
                  </div>
                  <div className="mt-1.5 text-meta text-ink-muted">作答進度（已答／總題數）</div>
                </div>
              </div>
            ) : (
              <div>
                <div className="text-hero font-bold leading-none text-blue-deep tabular-nums">{accuracy}%</div>
                <div className="mt-1.5 text-meta text-ink-muted">正確率（{correctCount} / {total} 題）</div>
              </div>
            )}
            <div className="flex flex-wrap gap-x-8 gap-y-3">
              <Stat value={correctCount} label="答對" />
              <Stat value={wrong.length} label="答錯" />
              {unanswered > 0 && <Stat value={unanswered} label="未答" />}
              {showTimer && (
                <Stat
                  value={formatClock(spent)}
                  label="用時"
                  hint={answeredTotal > 0 ? `每題平均 ${Math.round(spent / 1000 / answeredTotal)} 秒` : undefined}
                />
              )}
            </div>
          </div>
          {guestQuiz ? (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
              <p className="text-ui text-ink">這輪不會補存。登入後可以把之後的作答存下來</p>
              <CurrentPageLogin />
            </div>
          ) : (
            <p
              className={`mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3 text-meta ${
                isPreviewMode
                  ? "text-warning-ink"
                  : saveStatus === "failed"
                    ? "text-incorrect-ink"
                    : saveStatus === "queued" || saveStatus === "account_changed" || saveStatus === "discarded"
                      ? "text-warning-ink"
                      : "text-ink-muted"
              }`}
            >
              <span>
                {isPreviewMode
                  ? PREVIEW_MODE_NO_RECORD_COPY
                  : saveStatus !== "idle"
                    ? (saveMessage ?? (saveStatus === "saved" && !wrong.length ? "作答已記錄。" : ANSWER_SAVE_STATUS_COPY[saveStatus]))
                    : "本次沒有作答，未寫入紀錄。"}
              </span>
              {!isPreviewMode && isLoggedIn && saveStatus === "failed" && (
                <button
                  type="button"
                  onClick={() => flush()}
                  className="relative font-medium underline hover:opacity-80 after:absolute after:-inset-x-2 after:-inset-y-2.5 after:content-['']"
                >
                  再試一次
                </button>
              )}
            </p>
          )}
          {canSave && removedMistakeCount > 0 && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-btn border border-line bg-inset px-3.5 py-2.5">
              <p role="status" className="text-ui font-medium text-correct-ink">
                已移出錯題 {removedMistakeCount} 題
              </p>
              <LinkButton
                href="/mistakes"
                variant="soft" size="md"
              >
                查看錯題管理
              </LinkButton>
            </div>
          )}
        </Card>

        {guestMarkDialog}
        <WrongQuestionList
          sheetCells={results.map((r, i) => {
            const order = effectiveShuffleOptions ? (orders[r.q.id] ?? OPTION_KEYS) : OPTION_KEYS;
            const shownChoice =
              r.choice === null || r.choice === DONT_KNOW_OPTION
                ? ""
                : toDisplayOptionLetter(r.choice, order);
            const correctInfo = formatDisplayCorrectAnswer(r.q.answer, order);
            return {
              id: r.q.id,
              number: i + 1,
              answer: shownChoice,
              outcome: r.choice === null ? "unanswered" : r.correct ? "correct" : "wrong",
              correctAnswer: correctInfo.display,
            };
          })}
          items={results.map(({ q, choice, correct }, i) => ({
            q,
            choice,
            number: i + 1,
            outcome: choice === null ? "unanswered" : correct ? "correct" : "wrong",
            marked: Boolean(answers[q.id]?.marks),
            optionOrder: effectiveShuffleOptions ? (orders[q.id] ?? OPTION_KEYS) : undefined,
          }))}
          knowledgeByQuestion={knowledgeByQuestion}
          devMode={devMode}
          previewMode={isPreviewMode}
          canMark={canSave}
          guestQuiz={guestQuiz}
          marksById={Object.fromEntries(
            results.map(({ q }) => [q.id, answers[q.id]?.marks ?? 0]),
          )}
          priorWrongCounts={priorWrongCounts}
          onChangeMarks={promptForReason ?? handleResultMarksChange}
        />
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={retry} className={grayBtn}>
            重測一次
          </button>
          <Link href={reviewHref} onClick={returnFromResult} className={primaryBtn}>
            {reviewLabel}
          </Link>
        </div>
      </div>
    );
  }

  if (!question) return null;

  const isLast = index === questions.length - 1;

  const isCurrentUnsure = canSave && hasUnsureMark(current.marks);
  // 不確定小標一律顯示在題號旁（批次 30）；答錯後改灰色、不能切換，讓使用者知道標記有存
  const muteCurrentUnsureBadge = revealed && !isCurrentCorrect;
  const showCurrentUnsureBadge = isCurrentUnsure || (muteCurrentUnsureBadge && canSave && Boolean(current.unsureShown));

  const unsureButton = showMarkControls ? (
    <button
      type="button"
      aria-pressed={isCurrentUnsure}
      onClick={toggleCurrentUnsure}
      title="不確定（快捷鍵 U）"
      className={cn(
        "relative inline-flex min-h-8 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-meta whitespace-nowrap transition-colors duration-(--dur-fast) after:absolute after:inset-x-0 after:-inset-y-1.5 after:content-['']",
        FOCUS,
        isCurrentUnsure
          ? "border border-warning bg-warning-bg font-medium text-warning-ink"
          : "border border-line bg-card text-ink hover:bg-hover",
      )}
    >
      <HelpCircle size={14} aria-hidden />
      不確定
    </button>
  ) : null;

  const unsavedOnLeave = answeredIdList.filter((id) => !answerSaves[id]).length;
  const canRecordOnLeave = !autoSaveMode && canSave && unsavedOnLeave > 0;
  const savingCount = Object.values(answerSaves).filter((row) => row.status === "saving").length + unsavedOnLeave;
  const savingUnqueuedCount = Object.values(answerSaves).filter((row) => row.status === "saving_unqueued").length;
  const queuedCount = Object.values(answerSaves).filter((row) => row.status === "queued").length;
  const failedCount = Object.values(answerSaves).filter((row) => row.status === "failed").length;
  const leaveMessages = [
    ...(failedCount > 0 ? [saveStatus === "failed" && saveMessage ? saveMessage : ANSWER_SAVE_STATUS_COPY.failed] : []),
    ...(savingCount > 0 ? [`還有 ${savingCount} 題正在儲存，離開後會在背景自動完成`] : []),
    ...(savingUnqueuedCount > 0 ? [`還有 ${savingUnqueuedCount} 題正在儲存，建議稍等幾秒再離開`] : []),
    ...(queuedCount > 0 ? [`有 ${queuedCount} 題已先記在這台裝置，恢復連線後會自動同步`] : []),
  ];
  if (leaveMessages.length === 0) {
    leaveMessages.push(
      Object.values(answerSaves).some((row) => row.status === "saved" || row.status === "saved_late")
        ? "作答已自動儲存"
        : "沒有待儲存的作答",
    );
  }

  const belowOptionsNode = (() => {
    if (immediate) {
      if (!revealed) {
        return (
          <div className="mb-3 flex items-center">
            <button
              type="button"
              onClick={giveUpCurrent}
              className={buttonClass({
                variant: "plain",
                size: "md",
                className: "-ml-2 text-ink-muted hover:text-ink-strong",
              })}
            >
              <Eye size={15} aria-hidden />
              不會，看答案
            </button>
          </div>
        );
      }
      if (isCurrentCorrect) {
        return (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-btn border border-line bg-inset px-3.5 py-2.5">
            <p role="status" className="text-ui">
              {isCurrentUnsure ? (
                <>
                  <span className="font-semibold text-correct-ink">答對了。</span>
                  <span className="text-warning-ink">你標了不確定，明天會再出一次</span>{" "}
                  <Link
                    href="/mistakes?tab=unsure"
                    className="font-medium text-blue-deep underline underline-offset-2 hover:opacity-80"
                  >
                    查看不確定但答對
                  </Link>
                </>
              ) : (
                <span className="font-semibold text-correct-ink">答對了</span>
              )}
            </p>
            {unsureButton}
          </div>
        );
      }
      const isDontKnow = current.selected === DONT_KNOW_OPTION;
      const correctInfo = formatDisplayCorrectAnswer(question.answer, displayOrder);
      const correctSummary = correctInfo.isBonus
        ? "本題送分"
        : correctInfo.isShuffled && correctInfo.displayLetters.length > 0
          ? `正確答案是 ${correctInfo.display}（原卷 ${correctInfo.original}）`
          : `正確答案是 ${correctInfo.display}`;
      return (
        <div className="mb-3 space-y-2.5">
          <p role="status" className="text-ui font-semibold text-incorrect-ink">
            {isDontKnow ? `不會：這題記為答錯，${correctSummary}` : `答錯了，${correctSummary}`}
          </p>
          {showMarkControls && (
            <ErrorMarkBar
              key={question.id}
              marks={current.marks}
              onChange={promptForReason ?? ((nextMarks) => changeQuestionMarks(question.id, nextMarks))}
              allowSlip={!isDontKnow}
              isOldMistake={(priorWrongCounts?.[question.id] ?? 0) >= 1}
            />
          )}
        </div>
      );
    }
    // 交卷後顯示模式：不顯示「不會，看答案」與單題送出，僅提供「不確定」切換
    if (!unsureButton) return null;
    return <div className="mb-3 flex justify-end">{unsureButton}</div>;
  })();

  return (
    <div>
      {/* 工具列：離開｜範圍｜計時｜作答情形｜設定。手機隱藏網站頂欄後黏在最上方（批次 30） */}
      {/* 頂列（含上方的安全區域與進度條）整塊實底不透明、貼在視窗最上緣（top-0＋pt-(--chrome-top)），
          捲動的詳解不會從狀態列或霧化帶透出來；進度條放在裡面，不跟內容捲走（批次 sA-2 #3） */}
      <div ref={toolbarRef} className="sticky top-0 z-20 -mx-4 mb-1 bg-page pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))] pt-(--chrome-top) pb-2">
        <div className="flex items-center gap-2 py-2">
          <button type="button" onClick={() => setDialog("leave")} className={grayBtn}>
            <ChevronLeft size={15} /> 離開
          </button>
          <p className="min-w-0 flex-1 truncate text-ui text-ink-muted">{scopeLabel}</p>
          {showTimer && (
            <span className="flex items-center gap-1 text-ui font-medium tabular-nums text-ink-strong">
              <Timer size={15} className="text-muted" />
              <ElapsedClock startedAt={startedAt} />
            </span>
          )}
          <button type="button" onClick={() => setDialog("sheet")} className={grayBtn} aria-label="瀏覽作答情形">
            <ClipboardList size={15} />
            <span className="hidden sm:inline">瀏覽作答情形</span>
          </button>
          <button type="button" onClick={() => setDialog("settings")} className={grayBtn} aria-label="更多：作答設定" title="作答設定">
            <Ellipsis size={18} />
          </button>
        </div>

        <div className="h-1 w-full overflow-hidden rounded-full bg-fill">
          {/* 用 scaleX 而不是 width：不觸發重排；外框 overflow-hidden 圓角會裁掉兩端 */}
          <div
            className="h-full origin-left bg-accent transition-transform duration-300 ease-[var(--ease-out)]"
            style={{ transform: `scaleX(${answeredCount / questions.length})` }}
          />
        </div>
      </div>

      {guestQuiz && lockedFeedback === null && (
        <div className="mb-3 flex items-center justify-between gap-3 rounded-card border border-line bg-card p-3">
          <p className="min-w-0 flex-1 text-ui text-ink">
            沒登入：可以完整作答與看詳解，但<strong className="whitespace-nowrap">離開後不會保存</strong>。登入後才會記錄進度與錯題
          </p>
          <CurrentPageLogin compact />
        </div>
      )}
      {resumableActive && resumeStorageFailed && (
        <Notice tone="warning" className="mb-3">
          本機儲存失敗或其他頁面已更新進度，首頁可能無法續接目前位置；已送出的作答紀錄不受影響
        </Notice>
      )}
      {guestMarkDialog}
      {showTip && (
        <>
          {/* 手機：一行小字（批次 30，不佔整張卡）；電腦：快捷鍵說明小卡。× 之後記在這台裝置，不再出現 */}
          <div className="mb-2 flex items-center justify-between gap-2 md:hidden">
            <p className="min-w-0 text-meta text-ink-muted">點下方「1 / N」可跳題</p>
            <IconButton label="關閉操作提示" onClick={dismissTip}>
              <X size={16} aria-hidden />
            </IconButton>
          </div>
          <Card padding="sm" className="mb-3 hidden items-center justify-between gap-2 md:flex">
            <p className="min-w-0 text-meta text-ink-muted">
              1–4／A–D 選選項・{canSave ? "答對後 U 標不確定・" : ""}Enter 下一題・← → 換題・點「第 N 題」可跳題
            </p>
            <IconButton label="關閉操作提示" onClick={dismissTip}>
              <X size={16} aria-hidden />
            </IconButton>
          </Card>
        </>
      )}

      <motion.div
        ref={cardRef}
        key={`${round}-${question.id}`}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        // 舊題直接換掉、新題從換題方向淡入 8px，150ms；減少動態時只淡入
        initial={
          nav.animate
            ? { opacity: 0, transform: reduceMotion ? "none" : `translateX(${nav.dir * 8}px)` }
            : false
        }
        animate={{ opacity: 1, transform: "translateX(0px)" }}
        transition={{ duration: 0.15, ease: EASE_OUT }}
      >
        <QuestionCard
          question={question}
          mode={mode}
          isLoggedIn={isLoggedIn}
          hideExplanationWhenCorrect
          knowledge={knowledgeByQuestion?.[question.id]}
          devMode={devMode}
          previewMode={isPreviewMode}
          shuffleOptions={effectiveShuffleOptions}
          optionOrder={effectiveShuffleOptions ? orders[question.id] : OPTION_KEYS}
          selected={current.selected}
          onSelect={(key) => select(key, canSave ? Date.now() : 0)}
          reveal={revealed}
          unsureBadge={showCurrentUnsureBadge}
          unsureMuted={muteCurrentUnsureBadge}
          belowOptions={belowOptionsNode}
          onNotesDirtyChange={handleNotesDirtyChange}
          guestQuiz={guestQuiz}
        />
      </motion.div>

      {immediate && current.first !== null && current.selected !== current.first && (
        <p className="-mt-2 mb-3 text-meta text-ink-muted">
          已看過答案，紀錄以第一次作答（
          {current.first === DONT_KNOW_OPTION
            ? "不會"
            : toDisplayOptionLetter(current.first, displayOrder)}
          ）為準。
        </p>
      )}

      {/* 作答列（Muse #11 實底不透明，避免深色模式文字透出疊影）。手機固定在螢幕底部(取代底部頁籤的位置，見 globals.css 的 .quiz-answer-bar)，
          三顆一樣大、至少 44px 高，詳解再長都按得到；md 以上接在題卡下方，
          題卡＋詳解比視窗長時黏在視窗底部(2026-12-04，原本要捲到最下面才按得到) */}
      <div className="quiz-answer-bar fixed inset-x-0 bottom-0 z-30 flex items-center gap-2 border-t border-line bg-card pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))] pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] md:sticky md:-mx-4 md:mt-1 md:z-20 md:border-line md:bg-page md:pt-3 md:pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
        <button
          type="button"
          onClick={() => goTo(index - 1)}
          disabled={index === 0}
          className={grayBarBtn}
        >
          <ChevronLeft size={16} /> 上一題
        </button>
        <button
          type="button"
          onClick={clearAnswer}
          disabled={current.selected === null || (immediate && current.submitted)}
          aria-label="取消作答"
          className={`${grayBarBtn} max-md:flex-none max-md:px-3.5`}
        >
          {/* 手機上加了題號後放不下四個字，只留圖示(aria-label 念「取消作答」) */}
          <Eraser size={15} aria-hidden /> <span className="max-md:hidden">取消作答</span>
        </button>
        {/* 2026-12-04：「目前在第 N 題」嵌進作答列中間。外觀是一顆膠囊，上面疊一個透明的原生 select，
            點下去開系統的選單(手機是滾輪)；未答的題號在選單裡標「未答」。快捷鍵說明的小字拿掉，之後放進導覽／小提示 */}
        <div className="flex shrink-0 justify-center md:flex-1">
          <label className="relative inline-flex min-h-(--tap) items-center gap-1 rounded-full px-2 text-ui text-ink hover:bg-hover has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-blue-deep md:px-3.5">
            <span className="tabular-nums">
              <span className="hidden md:inline">第 </span>
              <span className="font-semibold text-ink-strong">{index + 1}</span>
              <span className="text-ink-muted">/{questions.length}</span>
              <span className="hidden text-ink-muted md:inline">
                {" "}題 · {questions.length - answeredCount > 0 ? `尚有 ${questions.length - answeredCount} 題未答` : "已全答"}
              </span>
            </span>
            <ChevronDown size={16} aria-hidden className="text-ink-muted" />
            <select
              aria-label={`跳到第幾題，目前第 ${index + 1}/${questions.length} 題，${
                questions.length - answeredCount > 0 ? `尚有 ${questions.length - answeredCount} 題未答` : "已全答"
              }`}
              value={index}
              onChange={(e) => goTo(Number(e.target.value))}
              className="absolute inset-0 cursor-pointer appearance-none text-base opacity-0"
            >
              {questions.map((q, i) => (
                <option key={q.id} value={i}>
                  第 {i + 1} 題{recordedChoice(answers[q.id], q.id) === null ? "（未答）" : ""}
                </option>
              ))}
            </select>
          </label>
        </div>
        {isLast ? (
          <button type="button" onClick={requestSubmit} className={primaryBarBtn}>
            交卷
          </button>
        ) : (
          <button type="button" onClick={() => goTo(index + 1)} className={primaryBarBtn}>
            下一題 <ChevronRight size={16} />
          </button>
        )}
      </div>


      {/* 2026-12-04 元件對照：面板與確認框改用全站的 Sheet／Dialog(原生 dialog：Esc、焦點鎖定、關閉後焦點回到按鈕) */}
      <Sheet
        open={dialog === "sheet"}
        restoreTarget={restoreJumpTarget}
        title="瀏覽作答情形"
        onClose={() => setDialog(null)}
        footer={
          <>
            <Button size="lg" onClick={() => setDialog(null)}>
              繼續作答
            </Button>
            <Button variant="primary" size="lg" onClick={requestSubmit}>
              交卷
            </Button>
          </>
        }
      >
        <div className="p-4">
          <p className="mb-3 text-meta text-ink-muted">
            已作答 {answeredCount} 題・未作答 {questions.length - answeredCount} 題（粉紅色格子）。點題號可以跳到該題。
          </p>
          <AnswerSheet
            cells={sheetCells}
            activeId={question.id}
            onSelect={(id) => {
              const targetIdx = questions.findIndex((q) => q.id === id);
              setDialog(null);
              if (targetIdx >= 0) {
                sheetJump.current = targetIdx;
                goTo(targetIdx);
              }
            }}
          />
        </div>
      </Sheet>

      <Sheet open={dialog === "settings"} title="作答設定" onClose={() => setDialog(null)}>
        <div className="px-4 pb-4">
        <SettingRow
          label="答案顯示"
          hint={
            feedbackSwitchedToImmediate
              ? "這一輪已改成立即顯示，不能再改回交卷後顯示"
              : lockedFeedback
                ? "已開始作答，切換前會先確認"
                : "立即顯示：選了馬上看答案與詳解；交卷後顯示：像模擬考，交卷前可以改答"
          }
        >
          <div className="segmented">
            {(["immediate", "end"] as const).map((f) => (
              <button
                key={f}
                type="button"
                disabled={feedbackSwitchedToImmediate}
                aria-pressed={feedback === f}
                onClick={() => requestFeedbackSwitch(f)}
                className="disabled:opacity-50"
              >
                {f === "immediate" ? "立即顯示" : "交卷後顯示"}
              </button>
            ))}
          </div>
        </SettingRow>
        {/* 2026-12-03：開關改用全站共用的 Switch(原本是這個檔自己畫的 iOS 綠色開關) */}
        {!hideTimer && (
          <div className="-mx-2 border-b border-card-border py-1 last:border-0">
            <Switch
              label="計時"
              hint="在上方顯示已用時間，結果頁會列出每題平均"
              checked={prefs.timer}
              onChange={(e) => setPreference("timer", e.currentTarget.checked)}
            />
          </div>
        )}
        {forceOriginalOptionOrder ? (
          <SettingRow
            label="選項順序"
            hint="歷年整卷一般作答固定維持原卷順序，不會更動你的全站刷題偏好"
          >
            <span className="text-meta font-medium text-ink-muted">原卷順序</span>
          </SettingRow>
        ) : (
          <div className="-mx-2 border-b border-card-border py-1">
            <Switch
              label="選項打亂"
              hint={roundShuffle === undefined ? "作答前打亂 A–D，歷年考題整卷作答維持原卷順序" : "變更在下一輪生效，歷年考題整卷作答維持原卷順序"}
              checked={prefs.shuffleOptions}
              onChange={(e) => setPreference("shuffleOptions", e.currentTarget.checked)}
            />
          </div>
        )}
        <SettingRow label="操作說明" hint="快捷鍵與跳題方式">
          <Button size="md" onClick={() => setDialog("shortcuts")}>
            查看
          </Button>
        </SettingRow>
        <p className="mt-3 text-meta text-ink-muted">設定會記在這台裝置上，下次練習沿用。</p>
        </div>
      </Sheet>

      {/* 切換答案顯示：確定在右、取消在左（21a 規則）。關閉動畫期間文字不能消失，所以文案依 pendingFeedback 或目前設定 */}
      <Dialog
        open={pendingFeedback !== null}
        title="切換答案顯示方式？"
        onClose={() => setPendingFeedback(null)}
        actions={
          <>
            <Button variant="plain" size="lg" onClick={() => setPendingFeedback(null)}>
              取消
            </Button>
            <Button variant="primary" size="lg" onClick={confirmFeedbackSwitch}>
              確定切換
            </Button>
          </>
        }
      >
        {(pendingFeedback ?? (feedback === "immediate" ? "end" : "immediate")) === "immediate"
          ? `切換後，已作答的 ${answeredCount} 題會馬上顯示對錯，這一輪不能再改回「交卷後顯示」的計分方式。確定切換？`
          : "切換後，接下來的題目要交卷才會顯示對錯，已看過答案的題目不受影響。確定切換？"}
      </Dialog>

      <Dialog
        open={dialog === "shortcuts"}
        title="操作說明"
        onClose={() => setDialog(null)}
        actions={
          <Button variant="primary" size="lg" onClick={() => setDialog(null)}>
            我知道了
          </Button>
        }
      >
        <ul className="divide-y divide-line">
          {SHORTCUT_ITEMS.map((item) => (
            <li key={item.keys} className="flex items-center justify-between gap-4 py-2">
              <span className="text-ui text-ink">{item.label}</span>
              <kbd className="rounded-chip border border-line bg-inset px-2 py-0.5 font-mono text-meta text-ink-strong">
                {item.keys}
              </kbd>
            </li>
          ))}
          <li className="flex items-center justify-between gap-4 py-2">
            <span className="text-ui text-ink">跳到指定題號</span>
            <span className="text-meta text-ink-muted">點下方「第 N 題」</span>
          </li>
        </ul>
      </Dialog>

      <Dialog
        open={dialog === "submit"}
        title="確定要交卷嗎？"
        onClose={() => setDialog(null)}
        actions={
          <>
            <Button variant="plain" size="lg" onClick={() => setDialog(null)}>
              繼續作答
            </Button>
            <Button variant="primary" size="lg" onClick={submit}>
              交卷
            </Button>
          </>
        }
      >
        還有 {questions.length - answeredCount} 題沒有作答，未答的題目不會記錄。
      </Dialog>

      <Dialog
        open={dialog === "leave"}
        title="要離開這次練習嗎？"
        size="lg"
        onClose={() => setDialog(null)}
        actions={
          <div className="flex w-full flex-col gap-2 md:flex-row md:justify-end">
            <Button variant="plain" size="lg" onClick={() => setDialog(null)}>
              繼續作答
            </Button>
            {resumableActive && (answeredCount > 0 || hasPersistedResume) ? (
              <>
                <Button variant="gray" size="lg" onClick={abandonAndLeave}>
                  放棄本輪
                </Button>
                <Button variant="primary" size="lg" onClick={() => leave(autoSaveMode)}>
                  保留進度並離開
                </Button>
              </>
            ) : canRecordOnLeave ? (
              <>
                <Button variant="gray" size="lg" onClick={() => leave(false)}>
                  離開，不記錄
                </Button>
                <Button variant="primary" size="lg" onClick={() => leave(true)}>
                  離開並記錄已做的 {unsavedOnLeave} 題
                </Button>
              </>
            ) : (
              <Button variant="primary" size="lg" onClick={() => leave(autoSaveMode)}>
                離開
              </Button>
            )}
          </div>
        }
      >
        {guestQuiz ? (
          "離開後這輪不會保存"
        ) : resumableActive && (answeredCount > 0 || hasPersistedResume) ? (
          <div className="space-y-1.5">
            {autoSaveMode ? (
              leaveMessages.map((message) => (
                <p key={message} className="text-meta text-ink-muted">
                  {message}
                </p>
              ))
            ) : (
              <p className="text-ui text-ink">
                已作答 {answeredCount} 題，離開後這場進度會保留，下次可從首頁繼續
              </p>
            )}
            <p className="text-meta text-ink-muted">
              {resumeStorageFailed
                ? "目前無法保留這場進度，離開後下次需重新開始"
                : "離開後這場進度會保留，下次可繼續；選擇「放棄本輪」會結束這場進度，不會影響已記錄的成績"}
            </p>
          </div>
        ) : answeredCount === 0 ? (
          "還沒有作答，離開後不會留下紀錄。"
        ) : autoSaveMode ? (
          leaveMessages.map((message) => <p key={message} className="text-meta text-ink-muted">{message}</p>)
        ) : canRecordOnLeave ? (
          "選擇是否記錄這次尚未儲存的作答。"
        ) : isPreviewMode ? (
          PREVIEW_MODE_NO_RECORD_COPY
        ) : null}
        {noteDirty && (
          <p className="mt-2 text-meta text-warning-ink">
            目前這題還有尚未儲存的筆記草稿，離開後草稿將會遺失
          </p>
        )}
      </Dialog>

      <DiscardDraftDialog
        open={pendingNoteAction !== null}
        description={
          pendingNoteAction?.kind === "submit"
            ? "目前這題還有尚未儲存的筆記草稿，交卷後草稿將會遺失。確定要捨棄草稿並交卷嗎？"
            : "目前這題還有尚未儲存的筆記草稿，切換題目後草稿將會遺失。確定要捨棄草稿並換題嗎？"
        }
        restoreTarget={restoreJumpTarget}
        onKeep={() => {
          sheetJump.current = null;
          setPendingNoteAction(null);
        }}
        onDiscard={() => {
          const action = pendingNoteAction;
          setPendingNoteAction(null);
          if (!action) return;
          if (action.kind === "goto") {
            noteDirtyRef.current = false;
            setNoteDirty(false);
            applyGoTo(action.index, action.animate);
          } else {
            proceedSubmit();
          }
        }}
      />
    </div>
  );
}


function SettingRow({ label, hint, children }: { label: string; hint: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-card-border py-3 last:border-0">
      <div className="min-w-0">
        <p className="text-ui font-medium text-ink-strong">{label}</p>
        <p className="text-meta text-ink-muted">{hint}</p>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

