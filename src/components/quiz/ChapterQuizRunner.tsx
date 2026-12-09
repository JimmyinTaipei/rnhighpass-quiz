"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flashCard, handleChainPop, registerChainAdapter, registerChainQuestions, toChainQuestion } from "@/lib/chain-store";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Eraser,
  Ellipsis,
  Timer,
  X,
} from "lucide-react";
import { QuestionCard } from "./QuestionCard";
import { WrongQuestionList } from "./WrongQuestionList";
import { AnswerSheet, type AnswerSheetCell } from "@/components/mock-exam/AnswerSheet";
import { ACCOUNT_CHANGED_REASON } from "@/lib/account-guard";
import { submitAnswers, type AnswerRow } from "@/lib/actions";
import { BEFORE_AUTH_RELOAD_EVENT } from "@/lib/auth-sync";
import {
  ANSWER_OUTBOX_FLUSHED_EVENT,
  ANSWER_OUTBOX_IN_FLIGHT_TTL_MS,
  ANSWER_SAVE_STATUS_COPY,
  PREVIEW_MODE_NO_RECORD_COPY,
  clearOutboxInFlight,
  enqueueOutbox,
  readOutbox,
  submitAnswersChunked,
  type AnswerSaveStatus,
} from "@/lib/answer-outbox";
import { LOGIN_HINT_COPY, claimLoginHint } from "@/lib/login-hints";
import { markAnswersDirty } from "@/lib/answer-refresh";
import { writeRecentChapterQuiz, writeRecentPaperQuiz } from "@/lib/recent-quiz";
import { useViewer } from "@/components/viewer/ViewerProvider";
import { setPreference, usePreferences, type Preferences } from "@/lib/preferences";
import { useIsClient } from "@/lib/use-is-client";
import {
  isAnswerCorrect,
  OPTION_KEYS,
  shuffledOptionOrder,
  type OptionKey,
} from "@/lib/quiz-utils";
import { EASE_OUT } from "@/lib/motion";
import { Button, Card, Checkbox, EmptyState, IconButton, LinkButton, Stat, Switch, buttonClass } from "@/components/ui/primitives";
import { Dialog, Sheet } from "@/components/ui/overlays";
import type { KnowledgeRef } from "@/lib/knowledge/exam";
import type { Question } from "@/lib/types";

const AUTO_ADVANCE_DELAY_MS = 700;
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
  { keys: "1–4 / A–D", label: "作答" },
  { keys: "← →", label: "換題" },
  { keys: "Backspace", label: "取消作答" },
  { keys: "Enter", label: "下一題（最後一題交卷）" },
  { keys: "?", label: "開啟快捷鍵表" },
];

interface ChapterQuizRunnerProps {
  /**
   * 麵包屑顯示的範圍描述，例如「生解 / Ch09 消化系統」或「生解 / 3 章・50 題」。
   * 跨章節測驗(沒有單一章節可言)也能沿用同一個 runner。
   */
  scopeLabel: string;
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
    | { kind: "chapter"; label: string; href?: string }
    | { kind: "paper"; paper: string };
  /** 管理者預覽待發布修訂模式：畫面照預覽答案批改，不呼叫 submitAnswers、不進 outbox（18b #10） */
  previewMode?: boolean;
}

interface AnswerState {
  /** 目前選的選項(可取消、可改) */
  selected: OptionKey | null;
  /** 第一次選的選項：立即對答模式以它為紀錄(看過詳解再改答不算數) */
  first: OptionKey | null;
}

type Dialog = null | "leave" | "submit" | "sheet" | "settings" | "shortcuts";

function formatClock(ms: number) {
  const total = Math.floor(Math.max(0, ms) / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/**
 * 做題頁。操作參考模擬考(上一題、下一題、取消作答、瀏覽作答情形、跳題)，外觀維持主站樣式。
 *
 * 作答先留在畫面上，交卷或離開時才寫入作答狀態(錯題本由它算出)：
 * - 立即對答：選了馬上看詳解，紀錄以「第一次」作答為準。
 * - 交卷後對答：像模擬考，交卷前可以自由改答，紀錄最後的答案。
 * 離開時詢問要不要記錄(預設要)；從側邊欄等攔不到的連結離開時，卸載時照預設記錄。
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
  const questionsKey = props.questions.map((q) => q.id).join(",");
  return <ChapterQuizRunnerInner key={questionsKey} {...props} />;
}

function ChapterQuizRunnerInner({
  scopeLabel,
  questions,
  isLoggedIn,
  userId: userIdProp,
  devMode = false,
  reviewHref = "/mistakes",
  reviewLabel = "回錯題管理複習",
  mode = "quiz",
  knowledgeByQuestion,
  recentActivity,
  previewMode = false,
}: ChapterQuizRunnerProps) {
  const router = useRouter();
  const viewer = useViewer();
  const viewerReady = !viewer.loading;
  const effectiveUserId = userIdProp ?? viewer.userId;
  const isPreviewMode = previewMode || questions.some((q) => Boolean(q.preview_edit));
  const prefs = usePreferences();
  const [answers, setAnswers] = useState<Record<string, AnswerState>>({});
  const [index, setIndex] = useState(0);
  // 換題的方向與要不要播動畫：點按鈕、滑動才播(很輕的 8px 淡入)，鍵盤換題一天上百次，直接換
  const [nav, setNav] = useState<{ dir: 1 | -1; animate: boolean }>({ dir: 1, animate: false });
  const reduceMotion = useReducedMotion();
  const isClient = useIsClient();
  const [finished, setFinished] = useState(false);
  const [saveStatus, setSaveStatus] = useState<AnswerSaveStatus>("idle");
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [showResultLoginHint, setShowResultLoginHint] = useState(false);
  const [wrongHintQuestionId, setWrongHintQuestionId] = useState<string | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [tipDismissed, setTipDismissed] = useState(false);
  const [recordOnLeave, setRecordOnLeave] = useState(true);
  // 開始作答後固定這一輪的對答時機（只存在這一輪的前端狀態，不寫偏好、不碰資料庫）。
  // 21c：可以在「作答設定」切換，但要先經過確認視窗（switchFeedback）
  const [lockedFeedback, setLockedFeedback] = useState<Preferences["feedback"] | null>(null);
  // 「立即顯示 → 交卷後顯示」之前已經看過答案的題目：不受影響，維持已揭曉、以第一次作答為準
  const [seenIds, setSeenIds] = useState<ReadonlySet<string>>(() => new Set());
  // 「交卷後顯示 → 立即顯示」之後不能再改回（計分方式已經變了）
  const [feedbackSwitchedToImmediate, setFeedbackSwitchedToImmediate] = useState(false);
  const [pendingFeedback, setPendingFeedback] = useState<Preferences["feedback"] | null>(null);
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());
  const [finishedAt, setFinishedAt] = useState<number | null>(null);
  const [round, setRound] = useState(0);
  // 每題的選項順序在開始時決定一次，快捷鍵才能對到畫面上的位置
  const [orders, setOrders] = useState(() =>
    Object.fromEntries(questions.map((q) => [q.id, shuffledOptionOrder(q)])),
  );

  const feedback = lockedFeedback ?? prefs.feedback;
  const question = questions[index];
  /** 這一題是不是「立即對答」：整輪設定為立即，或切換前已經看過答案 */
  const isImmediate = useCallback(
    (id: string) => feedback === "immediate" || seenIds.has(id),
    [feedback, seenIds],
  );
  const immediate = question ? isImmediate(question.id) : feedback === "immediate";
  const current = answers[question?.id] ?? { selected: null, first: null };
  const revealed = immediate && current.selected !== null;

  /** 要記錄的答案：立即對答用第一次，交卷後對答用最後一次 */
  const recordedChoice = useCallback(
    (a: AnswerState | undefined, id: string) => (a ? (isImmediate(id) ? a.first : a.selected) : null),
    [isImmediate],
  );
  const answeredCount = questions.filter((q) => recordedChoice(answers[q.id], q.id) !== null).length;

  useEffect(() => {
    if (!recentActivity || answeredCount < 1) return;
    if (recentActivity.kind === "chapter") {
      const href = recentActivity.href ?? `${window.location.pathname}${window.location.search}`;
      writeRecentChapterQuiz({ label: recentActivity.label, href });
    } else {
      writeRecentPaperQuiz(recentActivity.paper);
    }
  }, [recentActivity, answeredCount]);

  // ---- 記錄 ----
  const recordedRef = useRef<Set<string>>(new Set());
  const mountedRef = useRef(true);
  const roundRef = useRef(0);
  // 鎖定這輪作答開始時的預期帳號，避免其他分頁換帳號後把舊作答掛到新帳號
  const boundUserIdRef = useRef<string | null>(effectiveUserId ?? null);
  const skipBeforeUnloadRef = useRef(false);
  /** 正在送出中且已安全寫入 outbox 的批次（pagehide 關頁時立刻解除送出中標記，讓下次進站立刻補送） */
  const inFlightOutboxRef = useRef<Array<{ uid: string; items: Array<{ questionId: string; at: number }> }>>([]);
  /** 無法寫入 localStorage（如無痕滿載）且尚在送出中的批次數；> 0 時維持 beforeunload 關頁提醒 */
  const inFlightMemoryOnlyRef = useRef(0);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);
  // 事件處理與卸載時要讀「最新」的狀態，所以每次 render 後同步到 ref
  const latest = useRef({
    answers,
    recordedChoice,
    isLoggedIn,
    userId: effectiveUserId,
    mode,
    finished,
    recordOnLeave,
  });
  useLayoutEffect(() => {
    if (!boundUserIdRef.current && effectiveUserId) {
      boundUserIdRef.current = effectiveUserId;
    }
    latest.current = {
      answers,
      recordedChoice,
      isLoggedIn,
      userId: boundUserIdRef.current ?? effectiveUserId,
      mode,
      finished,
      recordOnLeave,
    };
  });

  const pendingRows = useCallback((): AnswerRow[] => {
    const { answers: a, recordedChoice: pick } = latest.current;
    return questions.flatMap((q) => {
      const choice = pick(a[q.id], q.id);
      if (choice === null || recordedRef.current.has(q.id)) return [];
      return [{ questionId: q.id, selectedOption: choice, isCorrect: isAnswerCorrect(q.answer, choice) }];
    });
  }, [questions]);

  const flush = useCallback(() => {
    if (isPreviewMode) return;
    const rows = pendingRows();
    const uid = latest.current.userId;
    if (!latest.current.isLoggedIn || !uid || rows.length === 0) return;
    const currentRound = roundRef.current;
    const submittedAt = Date.now();
    const batchItems = rows.map((r) => ({ questionId: r.questionId, at: submittedAt }));
    // 16c #16：按交卷時先同步將答案寫進該帳號 outbox（標成「送出中」），送出成功才移除；
    // 只有寫入 outbox 成功（答案已安全落盤）才能在送出完成前解除 beforeunload 關頁提醒
    const preEnqueued = enqueueOutbox(
      uid,
      rows.map((r) => ({
        questionId: r.questionId,
        selectedOption: r.selectedOption,
        at: submittedAt,
        inFlightUntil: submittedAt + ANSWER_OUTBOX_IN_FLIGHT_TTL_MS,
      })),
    );
    const inFlightRecord = preEnqueued.written ? { uid, items: batchItems } : null;
    if (inFlightRecord) {
      inFlightOutboxRef.current.push(inFlightRecord);
    } else {
      inFlightMemoryOnlyRef.current += 1;
    }
    rows.forEach((r) => recordedRef.current.add(r.questionId));
    if (mountedRef.current) {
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
          at: submittedAt,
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
      if (res.ok) {
        if (mountedRef.current && roundRef.current === currentRound) {
          setSaveStatus("saved");
          setSaveMessage(null);
        }
        return;
      }
      // 僅把未被伺服器確認收下的題目移出 recordedRef（account_changed 保留在原帳號 outbox，本輪不再重試）
      if (roundRef.current === currentRound && res.reason !== ACCOUNT_CHANGED_REASON) {
        const acceptedSet = new Set(res.acceptedIds);
        for (const r of rows) {
          if (!acceptedSet.has(r.questionId)) {
            recordedRef.current.delete(r.questionId);
          }
        }
      }
      if (mountedRef.current && roundRef.current === currentRound) {
        setSaveStatus(res.status);
        setSaveMessage(res.message);
      }
    })();
  }, [isPreviewMode, pendingRows]);

  // 跨分頁登出／換帳號強制重載前，先把未送出的答案存進原帳號 outbox（並解除送出中標記），再放行重載
  useEffect(() => {
    const onBeforeAuthReload = () => {
      for (const rec of inFlightOutboxRef.current) {
        clearOutboxInFlight(rec.uid, rec.items);
      }
      inFlightOutboxRef.current = [];
      const rows = pendingRows();
      const uid = latest.current.userId;
      if (!isPreviewMode && latest.current.isLoggedIn && uid && rows.length > 0) {
        const nowTs = Date.now();
        enqueueOutbox(
          uid,
          rows.map((r) => ({ questionId: r.questionId, selectedOption: r.selectedOption, at: nowTs })),
        );
        rows.forEach((r) => recordedRef.current.add(r.questionId));
      }
      skipBeforeUnloadRef.current = true;
    };
    const onPageHide = () => {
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
  }, [isPreviewMode, pendingRows]);

  // 若結果頁停在「先存在這台裝置」，之後恢復連線由 AnswerOutboxSync 補送成功時即時更新狀態
  useEffect(() => {
    if (saveStatus !== "queued") return;
    const onFlushed = () => {
      const remainingIds = new Set(readOutbox(latest.current.userId).map((e) => e.questionId));
      const { answers: a, recordedChoice: pick } = latest.current;
      const stillPending = questions.some((q) => pick(a[q.id], q.id) !== null && remainingIds.has(q.id));
      if (!stillPending) {
        questions.forEach((q) => {
          if (pick(a[q.id], q.id) !== null) recordedRef.current.add(q.id);
        });
        setSaveStatus("saved");
        setSaveMessage(null);
      }
    };
    window.addEventListener(ANSWER_OUTBOX_FLUSHED_EVENT, onFlushed);
    return () => window.removeEventListener(ANSWER_OUTBOX_FLUSHED_EVENT, onFlushed);
  }, [saveStatus, questions]);

  // 從側邊欄、頁籤等攔不到的連結離開：未交卷前照預設(記錄)寫入；已交卷者交由交卷時的送出／outbox 處理
  useEffect(
    () => () => {
      if (latest.current.recordOnLeave && !latest.current.finished) flush();
    },
    [flush],
  );

  // 關閉分頁或重新整理前提醒(瀏覽器只會顯示它自己的通用訊息)：
  // 答案已安全寫進 outbox 後才解除；若無法寫入 outbox 且請求仍在送出中，維持關頁提醒（16c #16）
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (skipBeforeUnloadRef.current) return;
      if (inFlightMemoryOnlyRef.current > 0) {
        e.preventDefault();
        return;
      }
      if (!latest.current.finished && pendingRows().length > 0) e.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [pendingRows]);

  // ---- 返回鍵攔截：多推一筆 history，按返回時先跳出確認 ----
  // 保留 Next router 自己的 history.state(只多一個標記)，否則它在返回時會整頁重新載入。
  // 已經在 guard 上就不再推(開發模式 Strict Mode 會讓 effect 跑兩次)。
  useEffect(() => {
    const pushGuard = () => {
      if (!history.state?.quizGuard) history.pushState({ ...history.state, quizGuard: true }, "");
    };
    pushGuard();
    const onPop = (e: PopStateEvent) => {
      // 承上題跳轉推的那一筆歷史：返回／前進由共用模組處理，不要當成離開做題
      if (handleChainPop(e)) return;
      if (latest.current.finished || pendingRows().length === 0) {
        history.back();
        return;
      }
      pushGuard();
      setRecordOnLeave(true);
      setDialog("leave");
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [pendingRows]);

  const leave = (record: boolean) => {
    setRecordOnLeave(record);
    latest.current.recordOnLeave = record;
    if (record) flush();
    else questions.forEach((q) => recordedRef.current.add(q.id)); // 不記錄：卸載時也不要補寫
    setDialog(null);
    // 回到來源頁：前面還有頁面就退兩步(跳過我們推的那一筆 guard)，
    // 直接開這一頁(新分頁、書籤)時前面沒有東西，改去 reviewHref
    if (history.state?.quizGuard && history.length > 2) history.go(-2);
    else router.replace(reviewHref);
  };

  // ---- 計時 ----
  useEffect(() => {
    if (!prefs.timer || finished) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [prefs.timer, finished]);

  // ---- 作答 ----
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
  }, []);

  const goTo = useCallback(
    (i: number, animate = true) => {
      if (advanceTimer.current) clearTimeout(advanceTimer.current);
      const next = Math.max(0, Math.min(questions.length - 1, i));
      setNav({ dir: next < index ? -1 : 1, animate });
      setIndex(next);
    },
    [questions.length, index],
  );

  // 承上題（批次 25）：這次題目裡有上一題就直接切過去，不算作答、不動計時；
  // 預覽只在「立即對答且已作答」時標出正解，交卷後才對答的不劇透
  const chainRef = useRef({ questions, answers, orders, isImmediate, goTo });
  useLayoutEffect(() => {
    chainRef.current = { questions, answers, orders, isImmediate, goTo };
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
        window.scrollTo(0, 0);
        flashCard(id);
      },
      numberOf: (id) => {
        const i = chainRef.current.questions.findIndex((q) => q.id === id);
        return i >= 0 ? i + 1 : null;
      },
      state: (id) => {
        const selected = chainRef.current.answers[id]?.selected ?? null;
        return { selected, revealed: selected !== null && chainRef.current.isImmediate(id) };
      },
      orderOf: (id) => chainRef.current.orders[id] ?? null,
    });
  }, [questions]);

  const select = (key: OptionKey, viaKeyboard = false) => {
    if (!question) return;
    if (lockedFeedback === null) setLockedFeedback(feedback);
    setAnswers((prev) => {
      const a = prev[question.id] ?? { selected: null, first: null };
      return { ...prev, [question.id]: { selected: key, first: a.first ?? key } };
    });
    // 立即對答：答對自動下一題，答錯停下來看詳解
    const correct = isAnswerCorrect(question.answer, key);
    if (immediate && viewerReady && !isLoggedIn && !viewer.loggedIn && !correct && wrongHintQuestionId === null) {
      if (claimLoginHint("wrong", { ready: viewerReady })) {
        setWrongHintQuestionId(question.id);
      }
    }
    if (immediate && correct && index < questions.length - 1) {
      advanceTimer.current = setTimeout(() => goTo(index + 1, !viaKeyboard), AUTO_ADVANCE_DELAY_MS);
    }
  };

  const clearAnswer = useCallback(() => {
    if (!question) return;
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
    setAnswers((prev) => {
      const a = prev[question.id];
      if (!a?.selected) return prev;
      return { ...prev, [question.id]: { ...a, selected: null } };
    });
  }, [question]);

  const submit = () => {
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
    flush();
    if (viewerReady && !isLoggedIn && !viewer.loggedIn) {
      setShowResultLoginHint(claimLoginHint("result", { ready: viewerReady }));
    }
    setFinishedAt(Date.now());
    setFinished(true);
    setDialog(null);
    window.scrollTo({ top: 0 });
  };

  const requestSubmit = () => {
    if (answeredCount < questions.length) setDialog("submit");
    else submit();
  };

  const retry = () => {
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
    roundRef.current += 1;
    recordedRef.current = new Set();
    setSaveStatus("idle");
    setSaveMessage(null);
    setShowResultLoginHint(false);
    setWrongHintQuestionId(null);
    setAnswers({});
    setIndex(0);
    setFinished(false);
    setFinishedAt(null);
    setLockedFeedback(null);
    setSeenIds(new Set());
    setFeedbackSwitchedToImmediate(false);
    setPendingFeedback(null);
    setStartedAt(Date.now());
    setNow(Date.now());
    setOrders(Object.fromEntries(questions.map((q) => [q.id, shuffledOptionOrder(q)])));
    setRound((r) => r + 1);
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
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
    if (target === "immediate") {
      // 已作答的題目從現在起算「立即對答」：紀錄以第一次作答為準，所以把第一次對齊目前的答案，
      // 避免交卷前改過答案的題目，紀錄突然跳回舊答案
      setAnswers((prev) =>
        Object.fromEntries(
          Object.entries(prev).map(([id, a]) => [id, a.selected === null ? a : { ...a, first: a.selected }]),
        ),
      );
      setFeedbackSwitchedToImmediate(true);
    } else {
      // 已經看過答案的題目不受影響：維持已揭曉、不能改答
      setSeenIds((prev) => {
        const next = new Set(prev);
        for (const q of questions) if (answers[q.id]?.selected != null) next.add(q.id);
        return next;
      });
    }
    setLockedFeedback(target);
  };

  // 畫面上的選項順序(與 QuestionCard 的顯示規則一致)，快捷鍵 1–4 / A–D 依此對應
  const displayOrder = useMemo<readonly OptionKey[]>(
    () => (question && prefs.shuffleOptions && !revealed ? (orders[question.id] ?? OPTION_KEYS) : OPTION_KEYS),
    [question, prefs.shuffleOptions, revealed, orders],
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
  useEffect(() => {
    if (finished) return;
    const onKey = (e: KeyboardEvent) => {
      if (dialog || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName))) return;
      // 焦點在互動元素上時，Enter 與 Space 一律交給元素本身執行，不可跳題或誤交卷（F-1）
      if (
        (e.key === "Enter" || e.key === " ") &&
        t?.closest("button, a, summary, [role='button'], [role='radio'], [role='checkbox'], [role='tab']")
      ) {
        return;
      }
      const k = e.key.toLowerCase();
      const pos = "1234".indexOf(k) >= 0 ? "1234".indexOf(k) : "abcd".indexOf(k);
      if (k.length === 1 && pos >= 0) {
        const key = displayOrder[pos];
        const opt = question && key ? question[`option_${key.toLowerCase()}` as "option_a"] : "";
        if (key && opt && !revealed) {
          e.preventDefault();
          select(key, true);
        }
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goTo(index - 1, false);
      } else if (e.key === "ArrowRight" || e.key === "Enter") {
        e.preventDefault();
        if (index === questions.length - 1 && e.key === "Enter") requestSubmit();
        else goTo(index + 1, false);
      } else if (e.key === "Backspace" || e.key === "Delete") {
        e.preventDefault();
        clearAnswer();
      } else if (e.key === "?" || (e.key === "/" && e.shiftKey)) {
        e.preventDefault();
        setDialog("shortcuts");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // ---- 手勢 ----
  const touch = useRef<{ x: number; y: number } | null>(null);
  const onTouchStart = (e: React.TouchEvent) => {
    const p = e.touches[0];
    touch.current = { x: p.clientX, y: p.clientY };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touch.current;
    touch.current = null;
    if (!start) return;
    const p = e.changedTouches[0];
    const dx = p.clientX - start.x;
    const dy = p.clientY - start.y;
    if (Math.abs(dx) < SWIPE_MIN_PX || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    goTo(dx < 0 ? index + 1 : index - 1);
  };

  // ---- 結果頁 ----
  if (finished) {
    const total = questions.length;
    const results = questions.map((q) => {
      const choice = recordedChoice(answers[q.id], q.id);
      return { q, choice, correct: choice !== null && isAnswerCorrect(q.answer, choice) };
    });
    const correctCount = results.filter((r) => r.correct).length;
    const unanswered = results.filter((r) => r.choice === null).length;
    const wrong = results.filter((r) => r.choice !== null && !r.correct);
    const accuracy = total === 0 ? 0 : Math.round((correctCount / total) * 100);
    // 交卷時一定會設定 finishedAt；系統時鐘回撥時不顯示負數
    const spent = Math.max(0, (finishedAt ?? startedAt) - startedAt);

    return (
      <div>
        {/* 回到開始這輪測驗的頁面（21c）；位置同全站返回鍵：左上角 */}
        <div className="mb-2">
          <LinkButton href={reviewHref} variant="plain" icon={ArrowLeft} className="-ml-2">
            返回
          </LinkButton>
        </div>
        <h1 className="mb-4 text-display font-bold text-ink-strong">測驗結束</h1>
        {/* 2026-12-04 B2 第 4 組(使用者選 A)：成績放大成一張卡，數字用統計頁同一個 Stat */}
        <Card className="mb-6">
          <div className="flex flex-wrap items-end gap-x-10 gap-y-4">
            <div>
              <div className="text-hero font-bold leading-none text-blue-deep tabular-nums">{accuracy}%</div>
              <div className="mt-1.5 text-meta text-ink-muted">正確率（{correctCount} / {total} 題）</div>
            </div>
            <div className="flex flex-wrap gap-x-8 gap-y-3">
              <Stat value={correctCount} label="答對" />
              <Stat value={wrong.length} label="答錯" />
              {unanswered > 0 && <Stat value={unanswered} label="未答" />}
              {prefs.timer && (
                <Stat
                  value={formatClock(spent)}
                  label="用時"
                  hint={total - unanswered > 0 ? `每題平均 ${Math.round(spent / 1000 / (total - unanswered))} 秒` : undefined}
                />
              )}
            </div>
          </div>
          {(isPreviewMode || isLoggedIn || (viewerReady && !viewer.loggedIn && showResultLoginHint)) && (
            <p
              className={`mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3 text-meta ${
                isPreviewMode
                  ? "text-warning-ink"
                  : saveStatus === "failed"
                    ? "text-incorrect-ink"
                    : saveStatus === "queued" || saveStatus === "account_changed"
                      ? "text-warning-ink"
                      : "text-ink-muted"
              }`}
            >
              <span>
                {isPreviewMode
                  ? PREVIEW_MODE_NO_RECORD_COPY
                  : !isLoggedIn
                    ? LOGIN_HINT_COPY.result
                    : saveStatus !== "idle"
                      ? (saveMessage ?? ANSWER_SAVE_STATUS_COPY[saveStatus])
                      : "本次沒有作答，未寫入紀錄。"}
              </span>
              {!isPreviewMode && isLoggedIn && saveStatus === "failed" && (
                <button
                  type="button"
                  onClick={flush}
                  className="relative font-medium underline hover:opacity-80 after:absolute after:-inset-x-2 after:-inset-y-2.5 after:content-['']"
                >
                  再試一次
                </button>
              )}
            </p>
          )}
        </Card>

        <WrongQuestionList
          sheetCells={results.map((r, i) => ({
            id: r.q.id,
            number: i + 1,
            answer: r.choice ?? "",
            outcome: r.choice === null ? "unanswered" : r.correct ? "correct" : "wrong",
            correctAnswer: r.q.answer,
          }))}
          wrong={wrong.map(({ q, choice }) => ({
            q,
            choice,
            number: questions.indexOf(q) + 1,
          }))}
          knowledgeByQuestion={knowledgeByQuestion}
          devMode={devMode}
          previewMode={isPreviewMode}
        />
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={retry} className={grayBtn}>
            重測一次
          </button>
          <Link href={reviewHref} className={primaryBtn}>
            {reviewLabel}
          </Link>
        </div>
      </div>
    );
  }

  if (!question) return null;

  const isLast = index === questions.length - 1;
  const sheetCells: AnswerSheetCell[] = questions.map((q, i) => {
    const a = answers[q.id];
    const choice = recordedChoice(a, q.id);
    const qImmediate = isImmediate(q.id);
    // 交卷後對答：顯示畫面上的字母(選項可能打亂)；立即對答已揭曉，顯示原始字母並標對錯
    const order = prefs.shuffleOptions ? (orders[q.id] ?? OPTION_KEYS) : OPTION_KEYS;
    const shown = choice === null ? "" : qImmediate ? choice : OPTION_KEYS[order.indexOf(choice)];
    return {
      id: q.id,
      number: i + 1,
      answer: shown,
      outcome: qImmediate && choice !== null ? (isAnswerCorrect(q.answer, choice) ? "correct" : "wrong") : undefined,
    };
  });

  return (
    <div>
      {/* 工具列：離開｜範圍｜計時｜作答情形｜設定。手機上黏在標題列下方 */}
      <div className="sticky top-[calc(3rem+var(--chrome-top))] z-20 -mx-4 mb-2 flex items-center gap-2 bg-page px-4 py-2 md:top-(--desk-bar)">
        <button type="button" onClick={() => setDialog("leave")} className={grayBtn}>
          <ChevronLeft size={15} /> 離開
        </button>
        <p className="min-w-0 flex-1 truncate text-ui text-ink-muted">{scopeLabel}</p>
        {prefs.timer && (
          <span className="flex items-center gap-1 text-ui font-medium tabular-nums text-ink-strong">
            <Timer size={15} className="text-muted" />
            {formatClock(now - startedAt)}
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

      <div className="mb-3 h-1 w-full overflow-hidden rounded-full bg-fill">
        {/* 用 scaleX 而不是 width：不觸發重排；外框 overflow-hidden 圓角會裁掉兩端 */}
        <div
          className="h-full origin-left bg-accent transition-transform duration-300 ease-[var(--ease-out)]"
          style={{ transform: `scaleX(${answeredCount / questions.length})` }}
        />
      </div>

      {showTip && (
        <Card padding="sm" className="mb-3 flex items-center justify-between gap-2">
          <p className="min-w-0 text-meta text-ink-muted">
            <span className="md:hidden">點下方「1 / N」可跳題</span>
            <span className="hidden md:inline">
              1–4／A–D 作答・← → 換題・Backspace 取消・Enter 下一題・點「第 N 題」可跳題
            </span>
          </p>
          <IconButton label="關閉操作提示" onClick={dismissTip}>
            <X size={16} aria-hidden />
          </IconButton>
        </Card>
      )}

      <motion.div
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
          shuffleOptions={prefs.shuffleOptions}
          optionOrder={orders[question.id]}
          selected={current.selected}
          onSelect={select}
          reveal={immediate}
          showWrongLoginHint={wrongHintQuestionId === question.id}
        />
      </motion.div>

      {immediate && current.first !== null && current.selected !== current.first && (
        <p className="-mt-2 mb-3 text-meta text-ink-muted">
          已看過答案，紀錄以第一次作答（{current.first}）為準。
        </p>
      )}

      {/* 作答列。手機固定在螢幕底部(取代底部頁籤的位置，見 globals.css 的 .quiz-answer-bar)，
          三顆一樣大、至少 44px 高，詳解再長都按得到；md 以上接在題卡下方，
          題卡＋詳解比視窗長時黏在視窗底部(2026-12-04，原本要捲到最下面才按得到) */}
      <div className="quiz-answer-bar fixed inset-x-0 bottom-0 z-30 flex items-center gap-2 border-t border-card-border/70 bg-card/85 px-4 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] backdrop-blur-xl backdrop-saturate-150 md:sticky md:-mx-4 md:mt-1 md:z-20 md:border-line md:bg-page/85 md:py-3">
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
          disabled={current.selected === null}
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
              <span className="text-ink-muted">
                <span className="md:hidden"> / {questions.length}</span>
                <span className="hidden md:inline"> 題・共 {questions.length} 題</span>
              </span>
              {recordedChoice(current, question.id) === null && <span className="ml-1 hidden text-meta text-ink-muted md:inline">未答</span>}
            </span>
            <ChevronDown size={16} aria-hidden className="text-ink-muted" />
            <select
              aria-label={`跳到第幾題，目前第 ${index + 1} 題，共 ${questions.length} 題`}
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
              goTo(questions.findIndex((q) => q.id === id));
              setDialog(null);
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
        <div className="-mx-2 border-b border-card-border py-1 last:border-0">
          <Switch
            label="計時"
            hint="在上方顯示已用時間，結果頁會列出每題平均"
            checked={prefs.timer}
            onChange={(e) => setPreference("timer", e.currentTarget.checked)}
          />
        </div>
        <div className="-mx-2 border-b border-card-border py-1">
          <Switch
            label="選項打亂"
            hint="作答前打亂 A–D 的順序，避免記位置"
            checked={prefs.shuffleOptions}
            onChange={(e) => setPreference("shuffleOptions", e.currentTarget.checked)}
          />
        </div>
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
        onClose={() => setDialog(null)}
        actions={
          <>
            <Button variant="plain" size="lg" onClick={() => setDialog(null)}>
              繼續作答
            </Button>
            <Button variant="primary" size="lg" onClick={() => leave(recordOnLeave)}>
              離開
            </Button>
          </>
        }
      >
        {answeredCount === 0 ? (
          "還沒有作答，離開後不會留下紀錄。"
        ) : (
          <Checkbox
            className="-mx-2"
            label={`記錄已作答的 ${answeredCount} 題${isLoggedIn ? "（答錯的會收進錯題管理）" : "（需登入）"}`}
            checked={recordOnLeave}
            onChange={(e) => setRecordOnLeave(e.currentTarget.checked)}
          />
        )}
      </Dialog>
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

