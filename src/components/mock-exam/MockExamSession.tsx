"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookmarkCheck,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Eraser,
  FileCheck2,
  Flag,
  Pencil,
} from "lucide-react";
import { isAnswerCorrect, OPTION_KEYS, type OptionKey } from "@/lib/quiz-utils";
import { clampAnswerSecondsFromMs } from "@/lib/answer-marks";
import { ACCOUNT_CHANGED_REASON } from "@/lib/account-guard";
import { submitAnswers } from "@/lib/actions";
import { subscribeAuthSync } from "@/lib/auth-sync";
import {
  ANSWER_OUTBOX_FLUSHED_EVENT,
  ANSWER_SAVE_STATUS_COPY,
  PREVIEW_MODE_NO_RECORD_COPY,
  enqueueOutbox,
  flushOutbox,
  readFailedOutbox,
  readOutbox,
  readOutboxBackoff,
  submitAnswersChunked,
  type AnswerSaveStatus,
} from "@/lib/answer-outbox";
import { markAnswersDirty } from "@/lib/answer-refresh";
import { flashCard, registerChainAdapter, registerChainQuestions, toChainQuestion } from "@/lib/chain-store";
import type { MockQuestion } from "@/lib/mock-exam/data";
import { EXAM_DURATION_MS, MOCK_CANDIDATE, TIME_WARNING_MS } from "@/lib/mock-exam/labels";
import { hasSeenMockLoginPrompt, markMockLoginPromptSeen } from "@/lib/mock-exam/login-prompt";
import {
  canPersistSessionStorage,
  clearAdoptIntent,
  clearMatchingGuestSession,
  clearSession,
  createAdoptNonce,
  createSession,
  gradeSession,
  GUEST_STORAGE_SCOPE,
  loadSession,
  mockExamRecordedFlagKey,
  persistAndVerifyFinishedSession,
  remainingMs,
  resolveSessionForUser,
  saveAdoptIntent,
  saveSession,
  type ExamSession,
  type Mark,
} from "@/lib/mock-exam/session";
import { clearAbandonedPaper, markAbandonedPaper } from "@/lib/recent-quiz";
import { mockSlugToSittingKey } from "@/lib/plans";
import { useIsClient } from "@/lib/use-is-client";
import { PageLoader } from "@/components/ui/PageLoader";
import { Button } from "@/components/ui/primitives";
import { AnswerSheet } from "./AnswerSheet";
import { ConfirmDialog } from "./ConfirmDialog";
import { GuestLoginPrompt } from "./GuestLoginPrompt";
import { MARK_OPTIONS } from "./marks";
import { useSetMockExamSiteTheme } from "./MockExamThemeShell";
import { NoteBox } from "./NoteBox";
import { QuestionView } from "./QuestionView";
import { useMockExamLock } from "@/lib/mock-exam/use-session-lock";
import { setLeaveGuard } from "@/lib/mock-exam/leave-guard";
import { ResultView } from "./ResultView";
import { ScoreOptionsScreen } from "./ScoreOptionsScreen";
import { WaitingScreen } from "./WaitingScreen";

interface MockExamSessionProps {
  paperSlug: string;
  groupId: string;
  title: string;
  subjectName: string;
  questions: MockQuestion[];
  /**
   * 主站的「歷年考題模擬」：已用網站帳號登入，確認後直接開始作答(跳過成績選項與考前等候)，
   * 交卷後直接看成績，並把作答寫進作答狀態(錯題自動進題本)。
   * 模擬考站(exam.rnhighpass.com)不傳，維持完整的考場流程、只存在瀏覽器。
   */
  simplified?: boolean;
  /** 主站模擬考登入使用者 id，用於區隔共用電腦的 localStorage 存檔；未登入時退回 "guest" */
  userId?: string;
  /** 網址 query 的一次性承接代碼（?adopt=<nonce>），由 server page 讀入 */
  adoptNonce?: string;
  /** 管理者預覽待發布修訂模式：畫面照預覽答案批改，不呼叫 submitAnswers、不進 outbox（18b #10） */
  previewMode?: boolean;
}

const SESSION_SAVE_FAILED_COPY = "瀏覽器無法儲存進度，重新整理或關閉頁面會遺失作答";

type Phase = "confirm" | "scoreOptions" | "waiting" | "exam" | "overview" | "ended" | "result";
type Dialog = "submit" | "submitAgain" | "early" | "restart" | "abandon" | null;

function formatClock(ms: number) {
  const total = Math.ceil(Math.max(0, ms) / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
}

function CountdownClock({ session, live = false }: { session: ExamSession; live?: boolean }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const timer = setInterval(tick, 1000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);
  const remaining = remainingMs(session, now);
  const warning = remaining <= TIME_WARNING_MS;
  return (
    <span
      className={`font-mono text-base font-bold tabular-nums ${warning ? "animate-pulse text-incorrect" : "text-deep"}`}
      aria-live={live ? (warning ? "polite" : "off") : undefined}
    >
      {formatClock(remaining)}
    </span>
  );
}

function formatFinishedAt(ts: number) {
  const d = new Date(ts);
  const month = d.getMonth() + 1;
  const day = d.getDate();
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${month}/${day} ${hh}:${mm}`;
}

function recordedFlagKey(
  storageScope: string | undefined,
  paperSlug: string,
  groupId: string,
  startedAt: number,
): string {
  return mockExamRecordedFlagKey(storageScope, paperSlug, groupId, startedAt);
}

function isRecordedInStorage(flag: string): boolean {
  try {
    return localStorage.getItem(flag) === "1";
  } catch {
    return false;
  }
}

interface InitialState {
  adoptionNotice?: string;
  phase: Phase;
  session: ExamSession | null;
  /** 上次沒考完的存檔(確認頁用來顯示「繼續作答」) */
  saved: ExamSession | null;
  /** 是否剛承接同一卷的未登入已交卷存檔，待成功寫入帳號後清除 guest 存檔 */
  adoptedFromGuest: boolean;
  /** 本機有可承接但未經成績頁登入意圖的 guest 存檔，須在確認頁詢問使用者 */
  pendingGuestAdoption: ExamSession | null;
  /** 是否有過期或不一致的登入意圖標記待清除 */
  staleAdoptIntent: boolean;
  /** 初始偵測或自動交卷存檔時，瀏覽器是否無法寫入 localStorage（18b #9） */
  saveFailed: boolean;
}

/** 從 localStorage 回復上次的狀態(只會在 client 呼叫) */
function restore(
  paperSlug: string,
  groupId: string,
  questions: MockQuestion[],
  simplified: boolean,
  userId?: string,
  storageScope?: string,
  adoptNonce?: string,
  previewMode = false,
): InitialState {
  const resolved =
    simplified && !previewMode
      ? resolveSessionForUser(paperSlug, groupId, questions, userId, { adoptNonce })
      : {
          adoptionNotice: undefined,
          session: loadSession(paperSlug, groupId, questions, storageScope),
          adoptedFromGuest: false,
          pendingGuestAdoption: null,
          staleAdoptIntent: false,
        };
  const existing = resolved.session;
  if (!existing) {
    return {
      phase: "confirm",
      session: null,
      saved: null,
      adoptedFromGuest: false,
      pendingGuestAdoption: resolved.pendingGuestAdoption,
      adoptionNotice: resolved.adoptionNotice,
      staleAdoptIntent: resolved.staleAdoptIntent,
      saveFailed: !canPersistSessionStorage(),
    };
  }
  if (existing.finishedAt) {
    // 已交卷過：直接回到成績頁，重新整理不會把成績弄丟
    // 選了不顯示成績的（獨立考場站），回到「本節考試結束」頁，不直接跳成績
    const phase = !simplified && existing.showScore === false ? "ended" : "result";
    return {
      phase,
      session: existing,
      saved: null,
      adoptedFromGuest: resolved.adoptedFromGuest,
      pendingGuestAdoption: null,
      adoptionNotice: resolved.adoptionNotice,
      staleAdoptIntent: resolved.staleAdoptIntent,
      saveFailed: !canPersistSessionStorage(),
    };
  }
  if (remainingMs(existing, Date.now()) <= 0) {
    // 離開期間時間已到：比照時間到自動交卷（主站 simplified 直接進成績頁，考場模式進結束頁）
    // 先取得分頁鎖，才由作答頁計時器自動交卷。
    return {
      phase: "exam",
      session: existing,
      saved: null,
      adoptedFromGuest: false,
      pendingGuestAdoption: null,
      adoptionNotice: resolved.adoptionNotice,
      staleAdoptIntent: resolved.staleAdoptIntent,
      saveFailed: !canPersistSessionStorage(),
    };
  }
  return {
    phase: "confirm",
    session: null,
    saved: existing,
    adoptedFromGuest: false,
    pendingGuestAdoption: null,
    adoptionNotice: resolved.adoptionNotice,
    staleAdoptIntent: resolved.staleAdoptIntent,
    saveFailed: !canPersistSessionStorage(),
  };
}

/**
 * 作答狀態存在 localStorage、選項排列靠亂數，兩者都只能在瀏覽器決定，
 * 所以 hydration 完成前只顯示佔位，之後才掛上真正的考試元件
 * (讓它可以在 useState 的初始化函式裡直接讀 localStorage)。
 */
export function MockExamSession(props: MockExamSessionProps) {
  const isClient = useIsClient();
  if (props.questions.length === 0) {
    return (
      <div className="mx-auto max-w-xl rounded-card border border-card-border bg-card px-6 py-12 text-center">
        <p className="mb-4 text-base font-medium text-strong">這份考卷目前沒有題目。</p>
        <Link
          href="/mock-exam/select"
          className="inline-block rounded-btn bg-deep px-5 py-2 text-sm font-medium text-on-accent hover:opacity-90"
        >
          選擇其他考卷
        </Link>
      </div>
    );
  }
  if (!isClient) {
    return <PageLoader />;
  }
  const storageScope = props.simplified ? (props.userId || GUEST_STORAGE_SCOPE) : undefined;
  return (
    <ExamRunner
      key={`${props.paperSlug}:${props.groupId}:${storageScope ?? ""}`}
      {...props}
      storageScope={storageScope}
    />
  );
}

function ExamRunner({
  paperSlug,
  groupId,
  title,
  subjectName,
  questions,
  simplified = false,
  userId,
  adoptNonce,
  previewMode = false,
  storageScope,
}: MockExamSessionProps & { storageScope?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const setSiteTheme = useSetMockExamSiteTheme();
  const planPaperKey = `${mockSlugToSittingKey(paperSlug)}_${groupId}`;
  const isPreviewMode = previewMode || questions.some((q) => Boolean(q.preview_edit));
  const canSaveToAccount = simplified && Boolean(userId) && !isPreviewMode;
  const [initial] = useState(() =>
    restore(paperSlug, groupId, questions, simplified, userId, storageScope, adoptNonce, isPreviewMode),
  );
  const [phase, setPhase] = useState<Phase>(initial.phase);
  const [session, setSession] = useState<ExamSession | null>(initial.session);
  const [saved, setSaved] = useState<ExamSession | null>(initial.saved);
  const [adoptedFromGuest, setAdoptedFromGuest] = useState(initial.adoptedFromGuest);
  const [pendingGuest, setPendingGuest] = useState<ExamSession | null>(
    initial.pendingGuestAdoption,
  );
  const [adoptedSaved, setAdoptedSaved] = useState(false);
  const [dialog, setDialog] = useState<Dialog>(null);
  /** 顯示成績選項頁的選擇，開始作答時寫進 session */
  const [showScore, setShowScore] = useState(true);
  /** 最近一次瀏覽器存檔是否失敗（含初始寫入測試；18b #9） */
  const [sessionSaveFailed, setSessionSaveFailed] = useState<boolean>(initial.saveFailed);
  const [saveStatus, setSaveStatus] = useState<AnswerSaveStatus>(() => {
    if (!canSaveToAccount || !initial.session?.finishedAt) return "idle";
    const hasAnswered = questions.some((q) => Boolean(initial.session?.answers[q.id]));
    if (!hasAnswered) return "idle";
    const flag = recordedFlagKey(storageScope, paperSlug, groupId, initial.session.startedAt);
    return isRecordedInStorage(flag) ? "saved" : "saving";
  });
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const sessionRef = useRef<ExamSession | null>(session);
  useLayoutEffect(() => {
    sessionRef.current = session;
  }, [session]);

  const inProgress = phase === "exam" || phase === "overview";
  const startedAt = session?.startedAt;
  const lockKey = inProgress && startedAt !== undefined
    ? `mock-exam:lock:${storageScope ?? "exam"}:${paperSlug}:${groupId}:${startedAt}`
    : null;
  const resumeOwnedSession = useCallback(() => {
    const current = sessionRef.current;
    if (!current) return;
    const persisted = loadSession(paperSlug, groupId, questions, storageScope);
    if (persisted?.startedAt === current.startedAt) {
      sessionRef.current = persisted;
      setSession(persisted);
      if (persisted.finishedAt !== null) setPhase(simplified ? "result" : "ended");
    } else {
      setSessionSaveFailed(!saveSession(paperSlug, groupId, current, storageScope));
    }
    setDialog(null);
  }, [paperSlug, groupId, questions, storageScope, simplified]);
  const { ownsLock, canWrite, blocked, takeOver } = useMockExamLock(lockKey, resumeOwnedSession);

  // W1：模擬考單題停留時間背景累計（不顯示在畫面上），切題／瀏覽總表／鎖屏／交卷時累計進 session.spentMs
  const questionEnteredAtRef = useRef<number | null>(null);
  const addElapsedToSession = useCallback(
    (s: ExamSession, nowTs: number): ExamSession => {
      const enteredAt = questionEnteredAtRef.current;
      if (enteredAt === null) return s;
      const qid = questions[Math.min(s.index, questions.length - 1)]?.id;
      const delta = Math.max(0, nowTs - enteredAt);
      if (!qid || delta <= 0) return s;
      const prevSpent = s.spentMs ?? {};
      return {
        ...s,
        spentMs: {
          ...prevSpent,
          [qid]: Math.min((prevSpent[qid] ?? 0) + delta, 3_600_000),
        },
      };
    },
    [questions],
  );

  const update = useCallback(
    (fn: (s: ExamSession) => ExamSession) => {
      const prev = sessionRef.current;
      if (!prev || !canWrite()) return;
      const next = fn(prev);
      sessionRef.current = next;
      const persisted = saveSession(paperSlug, groupId, next, storageScope);
      setSession(next);
      setSessionSaveFailed(!persisted);
    },
    [paperSlug, groupId, storageScope, canWrite],
  );

  // 監聽 phase（exam <-> overview）與 visibilitychange：只在作答畫面且前景時起算單題停留時間
  useEffect(() => {
    if (phase !== "exam" || !ownsLock) {
      questionEnteredAtRef.current = null;
      return;
    }
    questionEnteredAtRef.current = document.visibilityState === "visible" ? Date.now() : null;
    const onVisibility = () => {
      const nowTs = Date.now();
      if (document.visibilityState === "hidden") {
        if (questionEnteredAtRef.current !== null) {
          update((s) => addElapsedToSession(s, nowTs));
          questionEnteredAtRef.current = null;
        }
      } else {
        questionEnteredAtRef.current = nowTs;
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [phase, ownsLock, update, addElapsedToSession]);

  // 承上題（批次 25）：模擬考裡的上一題用題號方格同樣的方式切過去；預覽只顯示你選了哪個，不顯示對錯
  useEffect(() => {
    registerChainQuestions(questions.map((q) => toChainQuestion(q)));
    return registerChainAdapter({
      kind: "mock",
      has: (id) => questions.some((q) => q.id === id),
      go: (id) => {
        const i = questions.findIndex((q) => q.id === id);
        if (i < 0) return;
        const nowTs = Date.now();
        update((s) => ({ ...addElapsedToSession(s, nowTs), index: i }));
        questionEnteredAtRef.current = document.visibilityState === "visible" ? nowTs : null;
        window.scrollTo(0, 0);
        flashCard(id);
      },
      numberOf: (id) => {
        const i = questions.findIndex((q) => q.id === id);
        return i >= 0 ? i + 1 : null;
      },
      state: (id) => ({ selected: sessionRef.current?.answers[id] ?? null, revealed: false }),
      orderOf: (id) => sessionRef.current?.orders[id] ?? null,
    });
  }, [questions, update, addElapsedToSession]);

  const finish = useCallback(() => {
    const cur = sessionRef.current;
    if (!cur || cur.finishedAt !== null || !canWrite()) return;
    const nowTs = Date.now();
    if (canSaveToAccount) {
      const hasAnswered = questions.some((q) => Boolean(cur.answers[q.id]));
      setSaveStatus(hasAnswered ? "saving" : "idle");
    }
    const finishedSession: ExamSession = {
      ...addElapsedToSession(cur, nowTs),
      finishedAt: Math.min(nowTs, cur.startedAt + EXAM_DURATION_MS),
    };
    sessionRef.current = finishedSession;
    const verified = persistAndVerifyFinishedSession(
      paperSlug,
      groupId,
      finishedSession,
      questions,
      storageScope,
    );
    setSession(finishedSession);
    setSessionSaveFailed(!verified);
    questionEnteredAtRef.current = null;
    setDialog(null);
    setPhase(simplified ? "result" : "ended");
  }, [addElapsedToSession, simplified, canSaveToAccount, questions, canWrite, paperSlug, groupId, storageScope]);

  // 主站已登入歷年考題模擬（含未登入考完後剛登入承接的那場）：交卷後把作答記到帳號。
  // 成功後才寫 localStorage 旗標（並清除對應的 guest 存檔）；送出失敗或網路中斷時寫入 outbox 並移除記憶體防重送旗標，避免誤當成已記錄。
  const recordedSessionsRef = useRef<Set<string>>(new Set());
  const submittingFlagRef = useRef<string | null>(null);
  const acceptedIdsByFlagRef = useRef<Map<string, Set<string>>>(new Map());
  const mountedRef = useRef(true);
  const activeFlagRef = useRef<string | null>(null);
  const skipBeforeUnloadRef = useRef(false);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // 頁面載入後（無論承接成功與否）一次性清除 intent 並拿掉網址上的 adopt 參數；
  // 若為自動承接，先寫入 user scope 再清 intent，確保 StrictMode 與軟導覽安全
  useEffect(() => {
    if (!simplified) return;
    if (canSaveToAccount && initial.adoptedFromGuest && initial.session) {
      saveSession(paperSlug, groupId, initial.session, storageScope);
    }
    const params = new URLSearchParams(window.location.search);
    const hasAdoptParam = params.has("adopt");
    if (hasAdoptParam) {
      params.delete("adopt");
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
      clearAdoptIntent();
    } else if (canSaveToAccount && (initial.adoptedFromGuest || initial.staleAdoptIntent)) {
      clearAdoptIntent();
    }
  }, [simplified, canSaveToAccount, initial.adoptedFromGuest, initial.staleAdoptIntent, initial.session, paperSlug, groupId, storageScope, pathname, router]);

  // 主站模擬考不在 (site)/layout 內：自行監聽跨分頁登出／換帳號與 bfcache pageshow，確保重載清掉前一位畫面
  useEffect(() => {
    if (!canSaveToAccount || !userId) return;
    let reloading = false;
    const triggerReload = () => {
      if (reloading) return;
      reloading = true;
      const cur = sessionRef.current;
      if (cur?.finishedAt) {
        const submittedAt = cur.finishedAt;
        const flag = recordedFlagKey(storageScope, paperSlug, groupId, cur.startedAt);
        if (!isRecordedInStorage(flag)) {
          const rows = questions.flatMap((q) => {
            const selected = cur.answers[q.id];
            if (!selected) return [];
            const seconds = clampAnswerSecondsFromMs(cur.spentMs?.[q.id]);
            return [
              {
                questionId: q.id,
                selectedOption: selected,
                ...(seconds > 0 ? { seconds } : {}),
                at: cur.answeredAt?.[q.id] ?? submittedAt,
                recordedFlag: flag,
              },
            ];
          });
          if (rows.length > 0) enqueueOutbox(userId, rows);
        }
      }
      skipBeforeUnloadRef.current = true;
      window.location.reload();
    };

    const unsubscribe = subscribeAuthSync((msg) => {
      if (msg.type === "uid-changed" && msg.nextUserId !== userId) {
        triggerReload();
      } else if (msg.type === "uid-active" && msg.userId !== userId) {
        triggerReload();
      }
    });

    const onPageShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      void fetch("/api/me", { cache: "no-store" })
        .then((res) => (res.ok ? (res.json() as Promise<{ loggedIn?: boolean; userId?: string | null }>) : null))
        .then((data) => {
          if (!data) return;
          const nextUid = data.loggedIn ? (data.userId ?? null) : null;
          if (nextUid !== userId) triggerReload();
        })
        .catch(() => {});
    };
    window.addEventListener("pageshow", onPageShow);

    return () => {
      unsubscribe();
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [canSaveToAccount, userId, storageScope, paperSlug, groupId, questions]);

  const finishedAt = session?.finishedAt;
  const submitFinishedSession = useCallback(
    async (targetSession: ExamSession, options?: { manualRetry?: boolean }) => {
      if (!canSaveToAccount || !userId || targetSession.finishedAt === null) return;
      const targetFinishedAt = targetSession.finishedAt;
      if (adoptedFromGuest) {
        saveSession(paperSlug, groupId, targetSession, storageScope);
      }
      const flag = recordedFlagKey(storageScope, paperSlug, groupId, targetSession.startedAt);
      activeFlagRef.current = flag;
      if (submittingFlagRef.current === flag) return;
      if (!options?.manualRetry && recordedSessionsRef.current.has(flag)) return;
      if (isRecordedInStorage(flag)) {
        recordedSessionsRef.current.add(flag);
        if (adoptedFromGuest) {
          clearMatchingGuestSession(paperSlug, groupId, questions, targetSession.startedAt, targetFinishedAt);
          clearAdoptIntent();
        }
        if (mountedRef.current && activeFlagRef.current === flag) {
          setSaveStatus("saved");
          setSaveMessage(null);
        }
        return;
      }

      const alreadyAccepted = acceptedIdsByFlagRef.current.get(flag) ?? new Set<string>();
      const rows = questions.flatMap((q) => {
        const selected = targetSession.answers[q.id];
        if (!selected || alreadyAccepted.has(q.id)) return [];
        const seconds = clampAnswerSecondsFromMs(targetSession.spentMs?.[q.id]);
        return [
          {
            questionId: q.id,
            selectedOption: selected,
            isCorrect: isAnswerCorrect(q.answer, selected),
            at: targetSession.answeredAt?.[q.id] ?? targetFinishedAt,
            ...(seconds > 0 ? { seconds } : {}),
          },
        ];
      });
      if (rows.length === 0) {
        recordedSessionsRef.current.add(flag);
        if (alreadyAccepted.size > 0) {
          try {
            localStorage.setItem(flag, "1");
          } catch {
            // 無痕或停用 storage 時略過
          }
          const clearedGuest = clearMatchingGuestSession(
            paperSlug,
            groupId,
            questions,
            targetSession.startedAt,
            targetFinishedAt,
          );
          if (adoptedFromGuest || clearedGuest) clearAdoptIntent();
          if (mountedRef.current && activeFlagRef.current === flag) {
            setSaveStatus("saved");
            setSaveMessage(null);
            if (adoptedFromGuest || clearedGuest) setAdoptedSaved(true);
          }
        } else if (adoptedFromGuest) {
          clearMatchingGuestSession(paperSlug, groupId, questions, targetSession.startedAt, targetFinishedAt);
          clearAdoptIntent();
        }
        return;
      }

      recordedSessionsRef.current.add(flag);
      submittingFlagRef.current = flag;
      if (mountedRef.current && activeFlagRef.current === flag) {
        setSaveStatus("saving");
        setSaveMessage(null);
      }

      try {
        const submittedAt = Date.now();
        const res = await submitAnswersChunked({
          userId,
          rows: rows.map((r) => ({
            questionId: r.questionId,
            selectedOption: r.selectedOption,
            isCorrect: r.isCorrect,
            ...(r.seconds !== undefined ? { seconds: r.seconds } : {}),
            at: r.at,
            recordedFlag: flag,
          })),
          quizMode: "mock",
          submitFn: submitAnswers,
          now: submittedAt,
          onBatchSuccess: () => markAnswersDirty(),
        });

        if (res.acceptedIds.length > 0) {
          const nextAccepted = new Set(alreadyAccepted);
          for (const id of res.acceptedIds) nextAccepted.add(id);
          acceptedIdsByFlagRef.current.set(flag, nextAccepted);
        }

        const totalAccepted = acceptedIdsByFlagRef.current.get(flag)?.size ?? 0;

        if (res.ok && res.status === "saved") {
          try {
            localStorage.setItem(flag, "1");
          } catch {
            // 無痕或停用 storage 時略過
          }
          const clearedGuest = clearMatchingGuestSession(
            paperSlug,
            groupId,
            questions,
            targetSession.startedAt,
            targetFinishedAt,
          );
          if (adoptedFromGuest || clearedGuest) {
            clearAdoptIntent();
          }
          if (mountedRef.current && activeFlagRef.current === flag) {
            setSaveStatus("saved");
            const hasMixedNote = (res.expiredIds?.length ?? 0) > 0 || (res.resetRejectedIds?.length ?? 0) > 0;
            setSaveMessage(hasMixedNote ? res.message : null);
            if (adoptedFromGuest || clearedGuest) {
              setAdoptedSaved(true);
            }
          }
          return;
        }

        // A06：過期或全批遭重置拒收（0 題被伺服器接受）→ 停止重送，不寫 recorded 旗標，不標成「作答已記錄」
        if (res.status === "discarded") {
          if (totalAccepted > 0) {
            try {
              localStorage.setItem(flag, "1");
            } catch {
              // ignore
            }
            const clearedGuest = clearMatchingGuestSession(
              paperSlug,
              groupId,
              questions,
              targetSession.startedAt,
              targetFinishedAt,
            );
            if (adoptedFromGuest || clearedGuest) clearAdoptIntent();
            if (mountedRef.current && activeFlagRef.current === flag) {
              const skippedCount = (res.expiredIds?.length ?? 0) + (res.resetRejectedIds?.length ?? 0);
              setSaveStatus("saved");
              setSaveMessage(
                skippedCount > 0
                  ? `已儲存 ${totalAccepted} 題，另有 ${skippedCount} 題已過期或作廢未寫入紀錄。`
                  : null,
              );
              if (adoptedFromGuest || clearedGuest) setAdoptedSaved(true);
            }
            return;
          }
          if (mountedRef.current && activeFlagRef.current === flag) {
            setSaveStatus("discarded");
            setSaveMessage(res.message);
          }
          return;
        }

        if (res.status === "idle") {
          if (mountedRef.current && activeFlagRef.current === flag) {
            setSaveStatus("idle");
            setSaveMessage(null);
          }
          return;
        }

        if (res.reason !== ACCOUNT_CHANGED_REASON) {
          recordedSessionsRef.current.delete(flag);
        }
        if (mountedRef.current && activeFlagRef.current === flag) {
          setSaveStatus(res.status);
          setSaveMessage(res.message);
        }
      } finally {
        if (submittingFlagRef.current === flag) {
          submittingFlagRef.current = null;
        }
      }
    },
    [canSaveToAccount, adoptedFromGuest, userId, questions, paperSlug, groupId, storageScope],
  );

  useEffect(() => {
    if (!canSaveToAccount || !userId || !session || !finishedAt) return;
    void submitFinishedSession(session);
  }, [canSaveToAccount, userId, session, finishedAt, submitFinishedSession]);

  // 若使用者仍停在成績頁且恢復連線（或由全站補送完成），自動補送 outbox 並更新狀態
  useEffect(() => {
    if (!canSaveToAccount || !userId || saveStatus !== "queued" || !session || !finishedAt) return;
    const flag = recordedFlagKey(storageScope, paperSlug, groupId, session.startedAt);

    const markSyncedIfCleared = () => {
      if (isRecordedInStorage(flag)) {
        try {
          localStorage.setItem(flag, "1");
        } catch {
          // ignore
        }
        const clearedGuest = clearMatchingGuestSession(
          paperSlug,
          groupId,
          questions,
          session.startedAt,
          finishedAt,
        );
        if (adoptedFromGuest || clearedGuest) {
          clearAdoptIntent();
        }
        recordedSessionsRef.current.add(flag);
        if (mountedRef.current && activeFlagRef.current === flag) {
          setSaveStatus("saved");
          setSaveMessage(null);
          if (adoptedFromGuest || clearedGuest) {
            setAdoptedSaved(true);
          }
        }
        return;
      }
      const stillQueued = readOutbox(userId).some((e) => e.recordedFlag === flag);
      if (stillQueued) return;
      const inFailed = readFailedOutbox(userId).some((e) => e.recordedFlag === flag);
      if (mountedRef.current && activeFlagRef.current === flag) {
        if (inFailed) {
          setSaveStatus("failed");
          setSaveMessage(ANSWER_SAVE_STATUS_COPY.failed);
        } else {
          // A06：佇列已清空但未寫入 recorded 旗標（過期或遭重置拒收），不標成「作答已記錄」
          recordedSessionsRef.current.add(flag);
          setSaveStatus("discarded");
          setSaveMessage(ANSWER_SAVE_STATUS_COPY.discarded);
        }
      }
    };

    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    const clearRetryTimer = () => {
      if (retryTimer !== null) {
        clearTimeout(retryTimer);
        retryTimer = null;
      }
    };
    const scheduleRetry = (nextAt?: number) => {
      clearRetryTimer();
      const nowTs = Date.now();
      const backoff = readOutboxBackoff(userId, undefined, nowTs);
      const targetAt = nextAt ?? backoff?.nextRetryAt ?? nowTs + 15_000;
      retryTimer = setTimeout(() => {
        retryTimer = null;
        runRetry(true);
      }, Math.max(1_000, targetAt - nowTs));
    };

    const runRetry = (respectBackoff: boolean) => {
      if (readOutbox(userId).length === 0) {
        markSyncedIfCleared();
        return;
      }
      void flushOutbox(userId, submitAnswers, {
        onBatchSuccess: () => markAnswersDirty(),
        respectBackoff,
      }).then((res) => {
        if (!res.ok) {
          if (
            res.reason === ACCOUNT_CHANGED_REASON &&
            mountedRef.current &&
            activeFlagRef.current === flag
          ) {
            setSaveStatus("account_changed");
            setSaveMessage(null);
            return;
          }
          if (res.nextRetryAt) {
            scheduleRetry(res.nextRetryAt);
          }
          return;
        }
        markSyncedIfCleared();
      });
    };

    const onOnline = () => {
      clearRetryTimer();
      runRetry(false);
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") runRetry(true);
    };

    scheduleRetry();
    window.addEventListener("online", onOnline);
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener(ANSWER_OUTBOX_FLUSHED_EVENT, markSyncedIfCleared);
    return () => {
      clearRetryTimer();
      window.removeEventListener("online", onOnline);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener(ANSWER_OUTBOX_FLUSHED_EVENT, markSyncedIfCleared);
    };
  }, [canSaveToAccount, adoptedFromGuest, userId, saveStatus, session, finishedAt, questions, paperSlug, groupId, storageScope]);

  // 只有持鎖分頁能交卷。背景分頁恢復時按絕對截止時間重排，避免計時器節流。
  // 電腦睡眠時 setTimeout 不走，前景分頁醒來也不一定有 visibilitychange，所以每秒對一次時鐘。
  useEffect(() => {
    if (!inProgress || !ownsLock || startedAt === undefined) return;
    const deadline = startedAt + EXAM_DURATION_MS;
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      clearTimeout(timer);
      const delay = deadline - Date.now();
      if (delay <= 0) finish();
      else timer = setTimeout(schedule, Math.min(delay, 1000));
    };
    schedule();
    document.addEventListener("visibilitychange", schedule);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [inProgress, ownsLock, startedAt, finish]);

  // 作答中離開頁面時提醒(進度有存，但避免誤觸)
  useEffect(() => {
    if (!inProgress) return;
    const handler = (e: BeforeUnloadEvent) => {
      if (skipBeforeUnloadRef.current) return;
      e.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [inProgress]);

  const result = useMemo(
    () => (session?.finishedAt ? gradeSession(session, questions) : null),
    [session, questions],
  );

  // 考試進行中按外框「← 返回／回首頁」：先確認「考試還在計時」，離開時保留進度且不暫停倒數（R4 P1-2）
  useEffect(() => {
    if (!inProgress) return;
    return setLeaveGuard({
      kind: "in_progress",
      shouldAsk: () => true,
      onConfirmLeave: () => {
        skipBeforeUnloadRef.current = true;
      },
    });
  }, [inProgress]);

  // R6-02：成績頁（phase === "result"）跟隨系統／站內深色模式；作答與其他階段維持仿真考場淺色
  useEffect(() => {
    setSiteTheme?.(phase === "result");
    return () => setSiteTheme?.(false);
  }, [phase, setSiteTheme]);

  // 成績頁按外框的「回首頁」時，這次作答還沒存進帳號就先問要不要保留（HomeLink 讀這個 guard）。
  // 還沒存＝未登入的歷年考題模擬（只存在這台裝置，成績頁會顯示登入儲存卡片），或登入了但儲存失敗；
  // 已經存進帳號、排在 outbox 等待重送（queued）、管理者預覽、模擬考站（沒有帳號）都不用問
  const finishedAnswered = Boolean(session?.finishedAt) && questions.some((q) => Boolean(session?.answers[q.id]));
  // 重新完成這張考卷並交卷有作答時，恢復學習計畫的「上次做到」追蹤
  useEffect(() => {
    if (phase === "result" && finishedAnswered) {
      clearAbandonedPaper(planPaperKey);
    }
  }, [phase, finishedAnswered, planPaperKey]);
  const unsavedResult =
    finishedAnswered && !isPreviewMode && ((simplified && !userId) || (canSaveToAccount && saveStatus === "failed"));
  const retryLocalSessionSave = useCallback(() => {
    const cur = sessionRef.current;
    if (!cur || cur.finishedAt === null) return false;
    const verified = persistAndVerifyFinishedSession(paperSlug, groupId, cur, questions, storageScope);
    setSessionSaveFailed(!verified);
    return verified;
  }, [paperSlug, groupId, questions, storageScope]);

  const abandonResultAndLeave = useCallback(() => {
    const cur = sessionRef.current;
    if (adoptedFromGuest && cur) {
      clearMatchingGuestSession(paperSlug, groupId, questions, cur.startedAt, cur.finishedAt);
      clearAdoptIntent();
    }
    clearSession(paperSlug, groupId, storageScope);
    skipBeforeUnloadRef.current = true;
    router.push("/mock-exam/select");
  }, [adoptedFromGuest, paperSlug, groupId, questions, storageScope, router]);

  const retrySaveResult = useCallback(() => {
    const cur = sessionRef.current;
    if (!canSaveToAccount || !cur || cur.finishedAt === null) return;
    void submitFinishedSession(cur, { manualRetry: true });
  }, [canSaveToAccount, submitFinishedSession]);

  useEffect(() => {
    if (phase !== "result" || !unsavedResult) return;
    return setLeaveGuard({
      kind: "unsaved_result",
      shouldAsk: () => true,
      persistBeforeKeep: retryLocalSessionSave,
      discard: () => {
        if (adoptedFromGuest && session) {
          clearMatchingGuestSession(paperSlug, groupId, questions, session.startedAt, session.finishedAt);
          clearAdoptIntent();
        }
        clearSession(paperSlug, groupId, storageScope);
      },
      onConfirmLeave: () => {
        skipBeforeUnloadRef.current = true;
      },
    });
  }, [phase, unsavedResult, adoptedFromGuest, session, paperSlug, groupId, questions, storageScope, retryLocalSessionSave]);

  const pendingGuestSummary = useMemo(() => {
    if (!pendingGuest || pendingGuest.finishedAt === null) return null;
    const graded = gradeSession(pendingGuest, questions);
    return {
      finishedAtLabel: formatFinishedAt(pendingGuest.finishedAt),
      correct: graded.correct,
    };
  }, [pendingGuest, questions]);

  const adoptPendingGuest = useCallback(() => {
    if (!pendingGuest || pendingGuest.finishedAt === null) return;
    const hasAnswered = questions.some((q) => Boolean(pendingGuest.answers[q.id]));
    setSession(pendingGuest);
    setSaved(null);
    setAdoptedFromGuest(true);
    setPendingGuest(null);
    setDialog(null);
    setSaveStatus(canSaveToAccount && hasAnswered ? "saving" : "idle");
    setPhase("result");
    window.scrollTo(0, 0);
  }, [pendingGuest, questions, canSaveToAccount]);

  const discardPendingGuest = useCallback(() => {
    if (!pendingGuest) return;
    clearMatchingGuestSession(
      paperSlug,
      groupId,
      questions,
      pendingGuest.startedAt,
      pendingGuest.finishedAt,
    );
    clearAdoptIntent();
    setPendingGuest(null);
  }, [pendingGuest, paperSlug, groupId, questions]);

  /** 開始作答(60 分鐘從這時起算)；resume 時先檢查剩餘時間，已歸零則直接交卷 */
  const start = useCallback(
    (resume: boolean) => {
      const latestSaved = resume ? loadSession(paperSlug, groupId, questions, storageScope) ?? saved : null;
      const s = latestSaved ?? createSession(questions, showScore);
      sessionRef.current = s;
      setSession(s);
      setSaved(null);
      setDialog(null);
      setSaveStatus("idle");
      setSaveMessage(null);
      if (s.finishedAt !== null) {
        const hasAnswered = questions.some((q) => Boolean(s.answers[q.id]));
        const flag = recordedFlagKey(storageScope, paperSlug, groupId, s.startedAt);
        if (canSaveToAccount && hasAnswered) setSaveStatus(isRecordedInStorage(flag) ? "saved" : "saving");
        setPhase(simplified ? "result" : "ended");
      } else {
        setPhase("exam");
      }
      window.scrollTo(0, 0);
    },
    [saved, questions, showScore, paperSlug, groupId, storageScope, simplified, canSaveToAccount],
  );
  const startFresh = useCallback(() => start(false), [start]);

  /** 從確認頁往下走：顯示成績選項 → 考前等候 → 作答(歷年考題模擬直接作答) */
  function proceedToScoreOptions() {
    clearSession(paperSlug, groupId, storageScope);
    setSaved(null);
    setDialog(null);
    if (simplified) {
      startFresh();
      return;
    }
    setPhase("scoreOptions");
    window.scrollTo(0, 0);
  }

  const abandonExam = useCallback(() => {
    clearSession(paperSlug, groupId, storageScope);
    // R6-10：同步清除／排除學習計畫的「上次做到」紀錄，避免放棄後仍殘留進度
    markAbandonedPaper(planPaperKey);
    skipBeforeUnloadRef.current = true;
    setDialog(null);
    router.push("/mock-exam/select");
  }, [paperSlug, groupId, storageScope, planPaperKey, router]);

  function restart() {
    if (adoptedFromGuest && session) {
      clearMatchingGuestSession(paperSlug, groupId, questions, session.startedAt, session.finishedAt);
      clearAdoptIntent();
    }
    clearSession(paperSlug, groupId, storageScope);
    setSession(null);
    setSaved(null);
    setAdoptedFromGuest(false);
    setPendingGuest(null);
    setAdoptedSaved(false);
    setSaveStatus("idle");
    setSaveMessage(null);
    setPhase("confirm");
    window.scrollTo(0, 0);
  }

  const adoptionNotice = initial.adoptionNotice && (
    <p role="status" className="rounded-card bg-warning-bg p-4 text-ui text-warning-ink">{initial.adoptionNotice}</p>
  );

  // ===== 顯示成績選項(step 3-1) =====
  if (phase === "scoreOptions") {
    return (
      <ScoreOptionsScreen
        onConfirm={(choice) => {
          setShowScore(choice);
          setPhase("waiting");
          window.scrollTo(0, 0);
        }}
      />
    );
  }

  // ===== 考前等候(step 4) =====
  if (phase === "waiting") {
    return <WaitingScreen title={title} subjectName={subjectName} onStart={startFresh} />;
  }

  // ===== 確認頁 =====
  if (phase === "confirm" || !session) {
    return (
      <>
      {adoptionNotice}
      <ConfirmScreen
        title={title}
        subjectName={subjectName}
        count={questions.length}
        saved={saved}
        sessionSaveFailed={sessionSaveFailed}
        previewMode={isPreviewMode}
        showLoginPrompt={simplified && !userId && !isPreviewMode}
        loginNext={pathname}
        pendingGuestSummary={pendingGuestSummary}
        onAdoptGuest={adoptPendingGuest}
        onDiscardGuest={discardPendingGuest}
        onStart={() => (saved ? setDialog("restart") : proceedToScoreOptions())}
        onResume={() => start(true)}
        dialog={dialog === "restart"}
        onConfirmRestart={proceedToScoreOptions}
        onCancelRestart={() => setDialog(null)}
      />
      </>
    );
  }

  // ===== 本節考試結束 =====
  if (phase === "ended") {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center gap-6 rounded-card border border-card-border bg-card px-6 py-16 text-center">
        <FileCheck2 size={40} className="text-deep" />
        <h1 className="text-2xl font-bold text-strong">本節考試結束！</h1>
        <p className="text-sm text-muted">{subjectName}</p>
        {session.showScore !== false ? (
          <button
            type="button"
            onClick={() => setPhase("result")}
            className="rounded-btn bg-deep px-6 py-2.5 text-sm font-medium text-on-accent hover:opacity-90"
          >
            查看成績
          </button>
        ) : (
          <>
            <p className="text-sm text-ink">依你考前的選擇，本節不顯示成績。</p>
            <button
              type="button"
              onClick={() => setPhase("result")}
              className="rounded-btn border border-card-border bg-card px-5 py-2 text-sm text-ink hover:bg-page"
            >
              仍要查看成績
              <span className="block text-xs text-warning">
                （正式考試選「否」將無法查看・僅供練習用）
              </span>
            </button>
          </>
        )}
      </div>
    );
  }

  if (phase === "result" && result) {
    return (
      <>
      {adoptionNotice}
      <ResultView
        paperSlug={paperSlug}
        groupId={groupId}
        title={title}
        subjectName={subjectName}
        questions={questions}
        session={session}
        result={result}
        onRestart={restart}
        simplified={simplified}
        isLoggedIn={Boolean(userId)}
        saveStatus={canSaveToAccount ? saveStatus : "idle"}
        saveMessage={canSaveToAccount ? saveMessage : null}
        previewMode={isPreviewMode}
        sessionSaveFailed={sessionSaveFailed}
        loginNextPath={
          simplified && !userId && !isPreviewMode ? `/mock-exam/${paperSlug}/${groupId}` : undefined
        }
        onBeforeLogin={
          simplified && !userId && !isPreviewMode && session.finishedAt !== null
            ? () => {
                // B05：登入承接前先重寫並回讀同場交卷快照；寫入失敗時留在成績頁不導頁
                if (!retryLocalSessionSave()) return false;
                const nonce = createAdoptNonce();
                saveAdoptIntent({
                  paperSlug,
                  groupId,
                  startedAt: session.startedAt,
                  finishedAt: session.finishedAt!,
                  createdAt: Date.now(),
                  nonce,
                });
                return `/mock-exam/${paperSlug}/${groupId}?adopt=${encodeURIComponent(nonce)}`;
              }
            : undefined
        }
        onRetrySave={canSaveToAccount ? retrySaveResult : undefined}
        onRetryLocalSave={retryLocalSessionSave}
        onAbandonAndLeave={abandonResultAndLeave}
        adoptedSaved={adoptedSaved}
      />
      </>
    );
  }

  if (inProgress && !ownsLock) {
    if (!blocked) return <PageLoader />;
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center gap-4 rounded-card border border-card-border bg-card px-6 py-12 text-center">
        <p className="text-body text-ink-strong" role="status">這份模擬考正在另一個分頁作答</p>
        <Button variant="primary" onClick={takeOver}>在這裡繼續</Button>
      </div>
    );
  }

  // ===== 作答中 =====
  const answeredCount = questions.filter((q) => session.answers[q.id]).length;
  const unansweredCount = questions.length - answeredCount;
  const markedCount = questions.filter((q) => Boolean(session.marks[q.id])).length;
  const allAnswered = unansweredCount === 0;
  const index = Math.min(session.index, questions.length - 1);
  const question = questions[index];
  const order = session.orders[question.id] ?? [...OPTION_KEYS];
  const points = 100 / questions.length;

  const goTo = (i: number) => {
    const nowTs = Date.now();
    const clamped = Math.max(0, Math.min(questions.length - 1, i));
    update((s) => ({ ...addElapsedToSession(s, nowTs), index: clamped }));
    questionEnteredAtRef.current = phase === "exam" && document.visibilityState === "visible" ? nowTs : null;
    window.scrollTo(0, 0);
  };
  const select = (original: OptionKey) => {
    const at = Date.now();
    update((s) => ({
      ...s,
      answers: { ...s.answers, [question.id]: original },
      answeredAt: { ...s.answeredAt, [question.id]: at },
    }));
  };
  const clearAnswer = () =>
    update((s) => {
      const answers = { ...s.answers };
      const answeredAt = { ...s.answeredAt };
      delete answers[question.id];
      delete answeredAt[question.id];
      return { ...s, answers, answeredAt };
    });
  const setMark = (mark: Mark | null) =>
    update((s) => {
      const marks = { ...s.marks };
      if (mark) marks[question.id] = mark;
      else delete marks[question.id];
      return { ...s, marks };
    });

  const navButtons = (
    <div className="flex gap-2">
      <ToolButton onClick={() => goTo(index - 1)} disabled={index === 0}>
        <ChevronLeft size={16} />
        上一題
      </ToolButton>
      <ToolButton onClick={() => goTo(index + 1)} disabled={index === questions.length - 1}>
        下一題
        <ChevronRight size={16} />
      </ToolButton>
      <ToolButton onClick={clearAnswer} disabled={!session.answers[question.id]}>
        <Eraser size={16} />
        取消作答
      </ToolButton>
    </div>
  );

  return (
    <div className="space-y-4">
      {sessionSaveFailed && (
        <div
          role="alert"
          className="rounded-card border border-warning/40 bg-warning-bg px-4 py-2.5 text-sm font-medium text-warning-ink"
        >
          {SESSION_SAVE_FAILED_COPY}
        </div>
      )}
      {isPreviewMode && (
        <div
          role="status"
          className="rounded-card border border-warning/40 bg-warning-bg px-4 py-2.5 text-sm font-medium text-warning-ink"
        >
          {PREVIEW_MODE_NO_RECORD_COPY}
        </div>
      )}
      {/* 固定在上方列的剩餘時間與進度（R4 P2-2；Muse #14 精簡為單一組資訊，不與下方頁首重複） */}
      <div
        role="region"
        aria-label="考試倒數與作答進度"
        className="sticky top-[calc(var(--chrome-top)+3.5rem)] z-20 flex flex-wrap items-center justify-between gap-2 rounded-card border border-card-border bg-card px-4 py-2 text-sm shadow-pop"
      >
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5">
          <span className="truncate font-medium text-strong">{subjectName}</span>
          <span className="shrink-0 text-xs text-muted tabular-nums">
            已答 {answeredCount} / {questions.length} 題
            {unansweredCount > 0 && `・未答 ${unansweredCount} 題`}
            {markedCount > 0 && `・註記 ${markedCount} 題`}
          </span>
        </div>
        <div className="flex shrink-0 items-baseline gap-1.5">
          <span className="text-xs text-muted">剩餘時間</span>
          <CountdownClock session={session} live />
        </div>
      </div>

      {/* 頂部資訊列：保留考場基本資料與操作按鈕，進度與倒數由上方黏性列單一呈現 */}
      <header className="overflow-hidden rounded-card border border-card-border bg-card">
        <div className="bg-light px-4 py-2 text-sm font-bold text-deep">考試名稱：{title}</div>
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <p className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-ink">
            <span>姓名：{MOCK_CANDIDATE.name}</span>
            <span>應試座位：{MOCK_CANDIDATE.seat}</span>
          </p>
          <div className="flex flex-col items-end gap-2">
            <div className="flex flex-wrap justify-end gap-2">
              {phase === "exam" ? (
                <ToolButton
                  onClick={() => {
                    const nowTs = Date.now();
                    update((s) => addElapsedToSession(s, nowTs));
                    questionEnteredAtRef.current = null;
                    setPhase("overview");
                  }}
                >
                  <ClipboardList size={16} />
                  瀏覽作答情形
                </ToolButton>
              ) : (
                <ToolButton onClick={() => setPhase("exam")}>
                  <Pencil size={16} />
                  繼續作答
                </ToolButton>
              )}
              <button
                type="button"
                onClick={() => setDialog("submit")}
                disabled={!allAnswered}
                title={allAnswered ? undefined : `還有 ${unansweredCount} 題未作答`}
                className="flex items-center gap-1.5 rounded-btn bg-deep px-3 py-1.5 text-sm font-medium text-on-accent transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <FileCheck2 size={16} />
                結束作答
              </button>
            </div>
            {!allAnswered && (
              <p className="text-xs text-muted">全部作答完才能結束作答</p>
            )}
            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDialog("abandon")}
                className="group -my-2 inline-flex min-h-(--tap) min-w-(--tap) items-center justify-center text-meta text-ink-strong"
              >
                <span className="flex items-center gap-1 rounded-full border border-dashed border-card-border px-2.5 py-0.5 transition-colors group-hover:border-incorrect group-hover:text-incorrect-ink">
                  放棄本次（不計分）
                </span>
              </button>
              <button
                type="button"
                onClick={() => setDialog("early")}
                className="flex items-center gap-1 rounded-full border border-dashed border-warning px-2.5 py-0.5 text-xs text-ink hover:bg-warning/10"
              >
                <Flag size={12} className="text-warning" />
                提前交卷
                <span className="text-warning">（國考無此選項・僅供練習用）</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {phase === "overview" ? (
        <section className="rounded-card border border-card-border bg-card p-4">
          <AnswerSheet
            activeId={question.id}
            onSelect={(id) => {
              goTo(questions.findIndex((q) => q.id === id));
              setPhase("exam");
            }}
            cells={questions.map((q, i) => {
              const original = session.answers[q.id];
              const pos = original ? (session.orders[q.id] ?? []).indexOf(original) : -1;
              return {
                id: q.id,
                number: i + 1,
                answer: pos >= 0 ? OPTION_KEYS[pos] : "",
                mark: session.marks[q.id],
              };
            })}
          />
          <p className="mt-3 text-xs text-muted">
            注意事項：1. 上方顯示所有題目之題號及作答答案　2. 若為
            <span className="text-incorrect">紅色</span>
            底色代表尚未作答　3. 題號旁的符號是你的輔助作答註記　4. 點題號可直接跳到該題
          </p>
        </section>
      ) : (
        <>
          {/* 工具列 */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            {navButtons}
            <fieldset className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink">
              <legend className="sr-only">輔助作答註記</legend>
              <span className="text-strong">輔助作答註記</span>
              {MARK_OPTIONS.map((m) => (
                <label key={m.value} className="flex cursor-pointer items-center gap-1">
                  <input
                    type="radio"
                    name="mark"
                    checked={session.marks[question.id] === m.value}
                    onChange={() => setMark(m.value)}
                    className="accent-[var(--color-deep)]"
                  />
                  <span className={m.className} aria-label={m.label}>
                    {m.symbol}
                  </span>
                </label>
              ))}
              <label className="flex cursor-pointer items-center gap-1">
                <input
                  type="radio"
                  name="mark"
                  checked={!session.marks[question.id]}
                  onChange={() => setMark(null)}
                  className="accent-[var(--color-deep)]"
                />
                不註記
              </label>
            </fieldset>
            <label className="flex items-center gap-1.5 text-sm text-strong">
              目前在第
              <select
                value={index}
                onChange={(e) => goTo(Number(e.target.value))}
                className="rounded-btn border border-card-border bg-card px-2 py-1 text-sm"
              >
                {questions.map((q, i) => (
                  <option key={q.id} value={i}>
                    {i + 1}
                  </option>
                ))}
              </select>
              題
            </label>
          </div>

          <p className="text-sm text-ink">
            本科目測驗試題為單一選擇題，請就各選項中選出一個正確或最適當的答案，複選作答者，該題不予計分！
          </p>

          <div className="rounded-card border border-card-border bg-card p-5">
            <QuestionView
              question={question}
              number={index + 1}
              points={points}
              order={order}
              selected={session.answers[question.id]}
              zoom={session.zoom}
              onSelect={select}
              onZoom={(zoom) => update((s) => ({ ...s, zoom }))}
            />
          </div>

          {navButtons}
        </>
      )}

      {dialog === "submit" && (
        <ConfirmDialog
          title="注意：結束作答視同繳卷"
          message="是否結束本次應考？"
          onConfirm={() => setDialog("submitAgain")}
          onCancel={() => setDialog(null)}
        />
      )}
      {/* 第二次確認：避免一時手快誤交卷 */}
      {dialog === "submitAgain" && (
        <ConfirmDialog
          title="注意：結束作答視同繳卷"
          message="再次確認是否結束本次應考？"
          onConfirm={finish}
          onCancel={() => setDialog(null)}
        />
      )}
      {dialog === "abandon" && (
        <ConfirmDialog
          title="放棄本次模擬考？"
          message="本次作答將直接清除，不會計分，也不會寫入作答紀錄或錯題管理。確定要放棄嗎？"
          confirmLabel="確定放棄"
          danger
          onConfirm={abandonExam}
          onCancel={() => setDialog(null)}
        />
      )}
      {dialog === "early" && (
        <ConfirmDialog
          title="提前交卷（僅供練習用）"
          message={
            <>
              <p>正式國考沒有這個選項，必須全部作答完才能結束作答。</p>
              <p className="mt-2">
                目前還有 <span className="font-bold text-incorrect">{unansweredCount}</span>{" "}
                題未作答，未作答的題目以 0 分計算
                {markedCount > 0 && (
                  <>
                    ；還有 <span className="font-bold text-warning-ink">{markedCount}</span>{" "}
                    題有註記
                  </>
                )}
                。確定要交卷嗎？
              </p>
            </>
          }
          confirmLabel="確定交卷"
          onConfirm={finish}
          onCancel={() => setDialog(null)}
        />
      )}
    </div>
  );
}

function ToolButton({
  children,
  onClick,
  disabled,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex items-center gap-1 rounded-btn border border-card-border bg-card px-3 py-1.5 text-sm font-medium text-ink transition-colors hover:border-accent hover:text-deep disabled:cursor-not-allowed disabled:opacity-40"
    >
      {children}
    </button>
  );
}

function ConfirmScreen({
  title,
  subjectName,
  count,
  saved,
  sessionSaveFailed,
  previewMode,
  showLoginPrompt,
  loginNext,
  pendingGuestSummary,
  onAdoptGuest,
  onDiscardGuest,
  onStart,
  onResume,
  dialog,
  onConfirmRestart,
  onCancelRestart,
}: {
  title: string;
  subjectName: string;
  count: number;
  saved: ExamSession | null;
  sessionSaveFailed: boolean;
  previewMode: boolean;
  /** 主站未登入作答：開始前提示登入可儲存作答紀錄（每台裝置第一次跳卡，之後只留小字） */
  showLoginPrompt: boolean;
  loginNext: string;
  pendingGuestSummary: { finishedAtLabel: string; correct: number } | null;
  onAdoptGuest: () => void;
  onDiscardGuest: () => void;
  onStart: () => void;
  onResume: () => void;
  dialog: boolean;
  onConfirmRestart: () => void;
  onCancelRestart: () => void;
}) {
  const savedAnswered = saved ? Object.keys(saved.answers).length : 0;
  const [discardGuestOpen, setDiscardGuestOpen] = useState(false);
  const [loginPromptOpen, setLoginPromptOpen] = useState(false);
  const [loginPromptSeen, setLoginPromptSeen] = useState(() => hasSeenMockLoginPrompt());
  const handleStart = () => {
    if (showLoginPrompt && !saved && !loginPromptSeen) {
      setLoginPromptOpen(true);
      return;
    }
    onStart();
  };
  const closeLoginPrompt = () => {
    markMockLoginPromptSeen();
    setLoginPromptSeen(true);
    setLoginPromptOpen(false);
  };
  return (
    <div className="mx-auto max-w-2xl">
      <GuestLoginPrompt
        open={loginPromptOpen}
        next={loginNext}
        onClose={closeLoginPrompt}
        onContinueAsGuest={() => {
          closeLoginPrompt();
          onStart();
        }}
      />
      {discardGuestOpen && (
        <ConfirmDialog
          title="刪除這份作答？"
          message="這份還沒存進帳號的作答會從這台裝置刪掉，成績和答案都不會保留，也無法復原。"
          confirmLabel="刪除"
          danger
          onConfirm={() => {
            setDiscardGuestOpen(false);
            onDiscardGuest();
          }}
          onCancel={() => setDiscardGuestOpen(false)}
        />
      )}
      {pendingGuestSummary && (
        <section
          aria-label="尚未存進帳號的作答"
          className="mb-4 flex flex-col gap-4 rounded-card border border-line bg-card p-5"
        >
          <div className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-btn bg-blue-light text-blue-deep"
            >
              <BookmarkCheck size={18} />
            </span>
            <div className="space-y-1">
              <h2 className="text-ui font-semibold text-ink-strong">
                這台裝置有一份還沒存進帳號的作答
              </h2>
              <p className="text-meta text-ink-muted">
                {pendingGuestSummary.finishedAtLabel} 交卷，{pendingGuestSummary.correct}／{count}{" "}
                題。如果是你本人作答，可以存進目前登入的帳號
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2.5 sm:pl-12">
            <Button variant="danger" size="md" onClick={() => setDiscardGuestOpen(true)}>
              不是我的，刪除
            </Button>
            <Button variant="primary" size="md" onClick={onAdoptGuest}>
              存進我的帳號
            </Button>
          </div>
        </section>
      )}
      {saved && (
        <section
          aria-label="繼續先前的作答"
          className="mb-4 flex flex-col gap-3 rounded-card border border-accent bg-light/60 p-5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="space-y-1 text-sm text-ink">
            <p className="font-bold text-deep">你有一份還沒交卷的作答</p>
            <p className="tabular-nums">
              已作答 {savedAnswered} / {count} 題，剩餘{" "}
              <span className="font-mono font-semibold text-deep">
                <CountdownClock session={saved} />
              </span>
              （離開期間倒數不會暫停）
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <button
              type="button"
              onClick={handleStart}
              className="rounded-btn border border-card-border bg-card px-4 py-2 text-sm font-medium text-ink hover:bg-page"
            >
              重新開始
            </button>
            <button
              type="button"
              onClick={onResume}
              className="rounded-btn bg-deep px-5 py-2 text-sm font-medium text-on-accent hover:opacity-90"
            >
              繼續作答
            </button>
          </div>
        </section>
      )}
      <div className="rounded-card border border-card-border bg-card p-6 sm:p-8">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-3 text-strong">
          <dt className="text-muted">考試名稱</dt>
          <dd className="font-medium">{title}</dd>
          <dt className="text-muted">類科</dt>
          <dd>護理師</dd>
          <dt className="text-muted">科目</dt>
          <dd className="font-medium">{subjectName}</dd>
          <dt className="text-muted">姓名</dt>
          <dd>{MOCK_CANDIDATE.name}</dd>
          <dt className="text-muted">座號</dt>
          <dd>
            {MOCK_CANDIDATE.seatNo}
            <span className="ml-6 text-muted">應試座位：</span>
            {MOCK_CANDIDATE.seat}
          </dd>
          {/* 以下是本站補充的資訊，正式考試的確認頁不一定會顯示，所以做成次要樣式 */}
          <dt className="text-sm text-muted/80">題數</dt>
          <dd className="text-sm text-muted">
            {count} 題（單一選擇題，每題 {Number((100 / count).toFixed(2))} 分）
          </dd>
          <dt className="text-sm text-muted/80">考試時間</dt>
          <dd className="text-sm text-muted">60 分鐘</dd>
        </dl>

        {/* 考選部模擬系統的操作說明(文字稍作改寫，意思不變) */}
        <ol className="mt-6 list-decimal space-y-1 pl-5 text-sm leading-relaxed text-ink">
          <li>
            應試作答時，每位應考人電腦螢幕畫面顯示的題號、選項順序均不相同（即 (A)、(B)、(C)、(D)
            四個選項次序不同）。<span className="text-muted">（選項順序已打亂，與題本不同）</span>
          </li>
          <li>應考人逐題點選試題選項作答。</li>
          <li>試題每次顯示一題，題目較長時可使用螢幕捲軸瀏覽。</li>
          <li>沒把握或想之後再作答的題目，可以點選註記，事後再回來作答。</li>
          <li>全部題目作答完才能按「結束作答」；時間到會自動交卷。</li>
          <li>正式考試時，應試系統將於考試開始後 45 分鐘才顯示「結束作答」按鈕。</li>
        </ol>

        <NoteBox className="mt-4">
          {sessionSaveFailed ? (
            <p role="alert" className="font-medium text-warning-ink">
              {SESSION_SAVE_FAILED_COPY}
            </p>
          ) : (
            <p>作答進度會自動保存在這台裝置的瀏覽器，重新整理不會遺失，但計時不會暫停。</p>
          )}
          {previewMode && (
            <p className="mt-1 font-medium text-warning-ink">{PREVIEW_MODE_NO_RECORD_COPY}</p>
          )}
        </NoteBox>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {/* 20b：取消在左、確定（主要動作）在右 */}
          <Link
            href="/mock-exam/select"
            className="min-w-28 rounded-btn border border-card-border bg-card px-6 py-2.5 text-center text-sm font-medium text-ink hover:bg-page"
          >
            取消
          </Link>
          <button
            type="button"
            onClick={handleStart}
            className={
              saved
                ? "min-w-28 rounded-btn border border-card-border bg-card px-6 py-2.5 text-sm font-medium text-ink hover:bg-page"
                : "min-w-28 rounded-btn bg-deep px-6 py-2.5 text-sm font-medium text-on-accent hover:opacity-90"
            }
          >
            {saved ? "重新開始" : "確定"}
          </button>
          {saved && (
            <button
              type="button"
              onClick={onResume}
              className="min-w-28 rounded-btn bg-deep px-6 py-2.5 text-sm font-medium text-on-accent hover:opacity-90"
            >
              繼續作答
            </button>
          )}
        </div>
        {showLoginPrompt && loginPromptSeen && !saved && (
          <p className="mt-2 text-center text-xs text-muted">登入可儲存作答紀錄</p>
        )}
      </div>

      {dialog && (
        <ConfirmDialog
          title="重新開始？"
          message="上一份還沒交卷的作答會被清除，計時重新開始。"
          confirmLabel="重新開始"
          danger
          onConfirm={onConfirmRestart}
          onCancel={onCancelRestart}
        />
      )}
    </div>
  );
}
