// 模擬考作答狀態：純資料 + 純函式，client 元件與測試都可以直接用。
import { isAnswerCorrect, isBonusAnswer, OPTION_KEYS, shuffledOptionOrder, type OptionKey } from "../quiz-utils";
import { EXAM_DURATION_MS } from "./labels";
import type { MockQuestion } from "./data";

export type Mark = "triangle" | "circle" | "square";

export interface ExamSession {
  version: 1;
  startedAt: number;
  /** 交卷時間；null = 作答中 */
  finishedAt: number | null;
  /** 每題的顯示順序：陣列位置 = 畫面上的 (A)(B)(C)(D)，內容 = 原始選項字母 */
  orders: Record<string, OptionKey[]>;
  /** 使用者的答案，一律存「原始」字母，計分與成績頁都不用再轉換 */
  answers: Record<string, OptionKey>;
  /** 每題最後一次選取的時間（舊存檔可省略） */
  answeredAt?: Record<string, number>;
  marks: Record<string, Mark>;
  index: number;
  /** 顯示比例(%)，比照考選部的放大/還原/縮小 */
  zoom: number;
  /**
   * 考前「是否顯示成績」的選擇。舊存檔沒有這個欄位，一律視為要顯示
   * (用 session.showScore !== false 判斷)。
   */
  showScore?: boolean;
  /** W1：每題累計停留毫秒數（背景記錄，不顯示；舊存檔沒有時視為空物件） */
  spentMs?: Record<string, number>;
}

export function createSession(questions: MockQuestion[], showScore = true): ExamSession {
  return {
    version: 1,
    startedAt: Date.now(),
    finishedAt: null,
    orders: Object.fromEntries(questions.map((q) => [q.id, shuffledOptionOrder(q)])),
    answers: {},
    answeredAt: {},
    marks: {},
    index: 0,
    zoom: 100,
    showScore,
    spentMs: {},
  };
}

export function remainingMs(session: ExamSession, now: number): number {
  return Math.max(0, session.startedAt + EXAM_DURATION_MS - now);
}

// ===== localStorage =====
// 所有讀寫都包 try/catch：無痕視窗、封鎖網站資料時 localStorage 可能直接丟錯，
// 此時退化成「重新整理就重來」，考試本身照常進行。

export const MIN_SESSION_ZOOM = 70;
export const MAX_SESSION_ZOOM = 200;
export const GUEST_STORAGE_SCOPE = "guest";
/** 未登入已交卷存檔允許登入後承接的最長時效（24 小時） */
export const GUEST_ADOPT_MAX_AGE_MS = 24 * 60 * 60 * 1000;
/** 容許裝置時鐘微小回撥（1 分鐘），避免剛交卷就因時鐘微調被拒 */
export const GUEST_ADOPT_FUTURE_SKEW_MS = 60 * 1000;
/** 成績頁按下登入按鈕後寫入的承接意圖標記 key */
export const ADOPT_INTENT_STORAGE_KEY = "mock-exam:adopt-intent:v1";
/** 承接意圖標記的有效期限（30 分鐘） */
export const ADOPT_INTENT_MAX_AGE_MS = 30 * 60 * 1000;

export interface AdoptIntent {
  paperSlug: string;
  groupId: string;
  startedAt: number;
  finishedAt: number;
  createdAt: number;
  /** 本次成功登入回跳的一次性核銷代碼，避免取消登入後被下一位使用者沿用（16a #3） */
  nonce: string;
}

export function createAdoptNonce(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}-${Math.random().toString(36).slice(2, 12)}`;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function defaultStorage(): StorageLike | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function sessionStorageKey(
  paperSlug: string,
  groupId: string,
  storageScope?: string,
): string {
  return storageScope
    ? `mock-exam:v1:${storageScope}:${paperSlug}:${groupId}`
    : `mock-exam:v1:${paperSlug}:${groupId}`;
}

/** 模擬考已寫入帳號的本機防重送旗標鍵（供 MockExamSession 與 answer-outbox 補送共用） */
export function mockExamRecordedFlagKey(
  storageScope: string | undefined,
  paperSlug: string,
  groupId: string,
  startedAt: number,
): string {
  return `mock-exam:recorded:${storageScope ?? GUEST_STORAGE_SCOPE}:${paperSlug}:${groupId}:${startedAt}`;
}

const OPTION_KEY_SET: ReadonlySet<string> = new Set(OPTION_KEYS);
const MARK_SET: ReadonlySet<string> = new Set<Mark>(["triangle", "circle", "square"]);

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isOptionKey(value: unknown): value is OptionKey {
  return typeof value === "string" && OPTION_KEY_SET.has(value);
}

function isMark(value: unknown): value is Mark {
  return typeof value === "string" && MARK_SET.has(value);
}

/**
 * 驗證並正規化從 localStorage 讀出的模擬考存檔；任何欄位型別或內容不合回傳 null。
 * 抽成純函式方便單元測試，也避免壞存檔讓作答畫面讀到 undefined。
 */
export function validateSession(
  raw: unknown,
  questions: MockQuestion[],
): ExamSession | null {
  if (questions.length === 0 || !isPlainRecord(raw)) return null;
  if (raw.version !== 1) return null;
  if (typeof raw.startedAt !== "number" || !Number.isFinite(raw.startedAt)) return null;
  if (
    raw.finishedAt !== null &&
    (typeof raw.finishedAt !== "number" || !Number.isFinite(raw.finishedAt))
  ) {
    return null;
  }
  if (typeof raw.index !== "number" || !Number.isInteger(raw.index)) return null;
  if (typeof raw.zoom !== "number" || !Number.isFinite(raw.zoom)) return null;
  if (raw.showScore !== undefined && typeof raw.showScore !== "boolean") return null;

  if (!isPlainRecord(raw.orders) || !isPlainRecord(raw.answers) || !isPlainRecord(raw.marks)) {
    return null;
  }

  // 題目在存檔之後有增減(資料更新)時，舊的作答無法對應，視為無效
  const orderKeys = Object.keys(raw.orders);
  if (orderKeys.length !== questions.length) return null;
  const questionIds = new Set<string>();
  const orders: Record<string, OptionKey[]> = {};
  for (const q of questions) {
    questionIds.add(q.id);
    const order = raw.orders[q.id];
    if (
      !Array.isArray(order) ||
      order.length !== OPTION_KEYS.length ||
      !order.every(isOptionKey) ||
      new Set(order).size !== OPTION_KEYS.length
    ) {
      return null;
    }
    orders[q.id] = [...order];
  }

  const answers: Record<string, OptionKey> = {};
  for (const [k, v] of Object.entries(raw.answers)) {
    if (!isOptionKey(v)) return null;
    if (!questionIds.has(k)) continue;
    answers[k] = v;
  }

  const answeredAt: Record<string, number> = {};
  if (isPlainRecord(raw.answeredAt)) {
    for (const [id, at] of Object.entries(raw.answeredAt)) {
      if (answers[id] && typeof at === "number" && Number.isSafeInteger(at)) answeredAt[id] = at;
    }
  }

  const marks: Record<string, Mark> = {};
  for (const [k, v] of Object.entries(raw.marks)) {
    if (!isMark(v)) return null;
    if (!questionIds.has(k)) continue;
    marks[k] = v;
  }

  let spentMs: Record<string, number> | undefined;
  if (raw.spentMs !== undefined) {
    if (!isPlainRecord(raw.spentMs)) return null;
    spentMs = {};
    for (const [k, v] of Object.entries(raw.spentMs)) {
      if (typeof v !== "number" || !Number.isFinite(v) || v < 0) return null;
      if (!questionIds.has(k)) continue;
      spentMs[k] = Math.min(v, 3_600_000);
    }
  }

  const clampedIndex = Math.max(0, Math.min(questions.length - 1, raw.index));
  const clampedZoom = Math.max(MIN_SESSION_ZOOM, Math.min(MAX_SESSION_ZOOM, raw.zoom));
  const session: ExamSession = {
    version: 1,
    startedAt: raw.startedAt,
    finishedAt: raw.finishedAt,
    orders,
    answers,
    marks,
    index: clampedIndex,
    zoom: clampedZoom,
  };
  if (Object.keys(answeredAt).length > 0) session.answeredAt = answeredAt;
  if (raw.showScore !== undefined) session.showScore = raw.showScore;
  if (spentMs !== undefined) session.spentMs = spentMs;
  return session;
}

export function loadSession(
  paperSlug: string,
  groupId: string,
  questions: MockQuestion[],
  storageScope?: string,
  storage?: StorageLike | null,
): ExamSession | null {
  const store = storage === undefined ? defaultStorage() : storage;
  if (!store) return null;
  try {
    const raw = store.getItem(sessionStorageKey(paperSlug, groupId, storageScope));
    if (!raw) return null;
    return validateSession(JSON.parse(raw), questions);
  } catch {
    return null;
  }
}

const STORAGE_PROBE_KEY = "mock-exam:storage-probe:v1";

/** 檢查瀏覽器目前是否可寫入模擬考存檔（無痕封鎖或空間滿時回傳 false，18b #9） */
export function canPersistSessionStorage(storage?: StorageLike | null): boolean {
  const store = storage === undefined ? defaultStorage() : storage;
  if (!store) return false;
  try {
    store.setItem(STORAGE_PROBE_KEY, "1");
    store.removeItem(STORAGE_PROBE_KEY);
    return true;
  } catch {
    return false;
  }
}

export function saveSession(
  paperSlug: string,
  groupId: string,
  session: ExamSession,
  storageScope?: string,
  storage?: StorageLike | null,
): boolean {
  const store = storage === undefined ? defaultStorage() : storage;
  if (!store) return false;
  try {
    store.setItem(sessionStorageKey(paperSlug, groupId, storageScope), JSON.stringify(session));
    return true;
  } catch {
    return false;
  }
}

/** 核對讀回的快照是否與剛交卷的場次、交卷時間與各題答案完全一致（B05） */
export function isSameFinishedSnapshotWithAnswers(
  expected: ExamSession,
  actual: ExamSession | null,
  questions: readonly MockQuestion[],
): boolean {
  if (!actual) return false;
  if (actual.startedAt !== expected.startedAt) return false;
  if (expected.finishedAt === null || actual.finishedAt !== expected.finishedAt) return false;
  for (const q of questions) {
    if ((actual.answers[q.id] ?? undefined) !== (expected.answers[q.id] ?? undefined)) {
      return false;
    }
  }
  return true;
}

/**
 * B05：登入承接或保留離開前，重寫並立即回讀核對同場交卷快照。
 * 僅在寫入成功且回讀的 startedAt、finishedAt 與所有答案一致時回傳 true。
 */
export function persistAndVerifyFinishedSession(
  paperSlug: string,
  groupId: string,
  session: ExamSession,
  questions: MockQuestion[],
  storageScope?: string,
  storage?: StorageLike | null,
): boolean {
  if (session.finishedAt === null) return false;
  const written = saveSession(paperSlug, groupId, session, storageScope, storage);
  if (!written) return false;
  const readBack = loadSession(paperSlug, groupId, questions, storageScope, storage);
  return isSameFinishedSnapshotWithAnswers(session, readBack, questions);
}

export interface InProgressMockExamSummary {
  paperSlug: string;
  groupId: string;
  startedAt: number;
  answeredCount: number;
  totalCount: number;
}

const VALID_MOCK_GROUPS = new Set(["BM", "FA", "MS", "OP", "PC"]);

/**
 * 列出目前範圍內尚未交卷且仍在倒數中的模擬考（R4 P1-2 / UT-1 選卷頁顯示用）。
 * 嚴格比對 storageScope，避免不同帳號或考場站存檔互相露出。
 */
export function listInProgressSessions(
  storageScope?: string,
  now = Date.now(),
  storage?: (StorageLike & KeyedStorageLike) | null,
): InProgressMockExamSummary[] {
  let store: (StorageLike & KeyedStorageLike) | null = null;
  if (storage !== undefined) {
    store = storage;
  } else if (typeof window !== "undefined") {
    try {
      store = window.localStorage;
    } catch {
      store = null;
    }
  }
  if (!store) return [];

  const prefix = storageScope ? `mock-exam:v1:${storageScope}:` : "mock-exam:v1:";
  const results: InProgressMockExamSummary[] = [];

  try {
    for (let i = 0; i < store.length; i++) {
      const key = store.key(i);
      if (!key || !key.startsWith(prefix)) continue;
      const rest = key.slice(prefix.length);
      const parts = rest.split(":");
      // 有 storageScope 時 rest = "<paperSlug>:<groupId>"（2 段）；無 storageScope（獨立考場站）時同樣只收 2 段，避免撈到含 scope 的 3 段鍵
      if (parts.length !== 2) continue;
      const [paperSlug, groupId] = parts;
      if (!paperSlug || !VALID_MOCK_GROUPS.has(groupId)) continue;

      const raw = store.getItem(key);
      if (!raw) continue;
      let parsed: unknown;
      try {
        parsed = JSON.parse(raw);
      } catch {
        continue;
      }
      if (!isPlainRecord(parsed)) continue;
      if (parsed.version !== 1) continue;
      if (parsed.finishedAt !== null) continue;
      if (typeof parsed.startedAt !== "number" || !Number.isFinite(parsed.startedAt)) continue;
      if (Math.max(0, parsed.startedAt + EXAM_DURATION_MS - now) <= 0) continue;
      if (!isPlainRecord(parsed.orders) || !isPlainRecord(parsed.answers)) continue;

      const totalCount = Object.keys(parsed.orders).length;
      if (totalCount === 0) continue;
      const answeredCount = Object.keys(parsed.answers).length;

      results.push({
        paperSlug,
        groupId,
        startedAt: parsed.startedAt,
        answeredCount,
        totalCount,
      });
    }
  } catch {
    return [];
  }

  results.sort((a, b) => b.startedAt - a.startedAt);
  return results;
}

export function clearSession(
  paperSlug: string,
  groupId: string,
  storageScope?: string,
  storage?: StorageLike | null,
) {
  const store = storage === undefined ? defaultStorage() : storage;
  if (!store) return;
  try {
    store.removeItem(sessionStorageKey(paperSlug, groupId, storageScope));
  } catch {
    // 同上
  }
}

/**
 * 判斷某筆 guest 存檔是否可被登入後承接：
 * - 必須已交卷（finishedAt != null）
 * - 交卷時間在合理範圍內（預設 24 小時內，不承接過期或異常未來時間的存檔）
 */
export function isAdoptableGuestSession(
  session: ExamSession | null,
  now = Date.now(),
  maxAgeMs = GUEST_ADOPT_MAX_AGE_MS,
): session is ExamSession {
  if (!session || session.finishedAt === null) return false;
  const age = now - session.finishedAt;
  return age >= -GUEST_ADOPT_FUTURE_SKEW_MS && age <= maxAgeMs;
}

/** 兩份存檔是否對應同一場已交卷作答（用於確認 guest 存檔就是剛承接的那一場） */
export function isSameSessionSnapshot(a: ExamSession | null, b: ExamSession | null): boolean {
  return Boolean(
    a &&
      b &&
      a.startedAt === b.startedAt &&
      a.finishedAt !== null &&
      a.finishedAt === b.finishedAt,
  );
}

export function saveAdoptIntent(intent: AdoptIntent, storage?: StorageLike | null): void {
  const store = storage === undefined ? defaultStorage() : storage;
  if (!store) return;
  try {
    store.setItem(ADOPT_INTENT_STORAGE_KEY, JSON.stringify(intent));
  } catch {
    // 寫不進去就算了，登入後會改由確認卡片詢問
  }
}

export function loadAdoptIntent(storage?: StorageLike | null): AdoptIntent | null {
  const store = storage === undefined ? defaultStorage() : storage;
  if (!store) return null;
  try {
    const raw = store.getItem(ADOPT_INTENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isPlainRecord(parsed)) return null;
    if (typeof parsed.paperSlug !== "string" || !parsed.paperSlug) return null;
    if (typeof parsed.groupId !== "string" || !parsed.groupId) return null;
    if (typeof parsed.startedAt !== "number" || !Number.isFinite(parsed.startedAt)) return null;
    if (typeof parsed.finishedAt !== "number" || !Number.isFinite(parsed.finishedAt)) return null;
    if (typeof parsed.createdAt !== "number" || !Number.isFinite(parsed.createdAt)) return null;
    if (typeof parsed.nonce !== "string" || !parsed.nonce.trim()) return null;
    return {
      paperSlug: parsed.paperSlug,
      groupId: parsed.groupId,
      startedAt: parsed.startedAt,
      finishedAt: parsed.finishedAt,
      createdAt: parsed.createdAt,
      nonce: parsed.nonce.trim(),
    };
  } catch {
    return null;
  }
}

export function clearAdoptIntent(storage?: StorageLike | null): void {
  const store = storage === undefined ? defaultStorage() : storage;
  if (!store) return;
  try {
    store.removeItem(ADOPT_INTENT_STORAGE_KEY);
  } catch {
    // 無痕或停用 storage 時略過
  }
}

function hasRawAdoptIntent(storage?: StorageLike | null): boolean {
  const store = storage === undefined ? defaultStorage() : storage;
  if (!store) return false;
  try {
    return store.getItem(ADOPT_INTENT_STORAGE_KEY) !== null;
  } catch {
    return false;
  }
}

/**
 * 檢查登入意圖標記是否在有效期限（預設 30 分鐘）內，且與本卷 guest 存檔、網址一次性代碼 adopt 完全一致。
 */
export function isMatchingAdoptIntent(
  intent: AdoptIntent | null,
  paperSlug: string,
  groupId: string,
  guestSession: ExamSession | null,
  adoptNonce: string | null | undefined,
  now = Date.now(),
  maxAgeMs = ADOPT_INTENT_MAX_AGE_MS,
): boolean {
  if (!intent || !guestSession || guestSession.finishedAt === null) return false;
  const normalizedNonce = typeof adoptNonce === "string" ? adoptNonce.trim() : "";
  if (!normalizedNonce || intent.nonce !== normalizedNonce) return false;
  if (intent.paperSlug !== paperSlug || intent.groupId !== groupId) return false;
  if (intent.startedAt !== guestSession.startedAt || intent.finishedAt !== guestSession.finishedAt) {
    return false;
  }
  const age = now - intent.createdAt;
  return age >= -GUEST_ADOPT_FUTURE_SKEW_MS && age <= maxAgeMs;
}

export interface ResolvedMockExamSession {
  adoptionNotice?: string;
  session: ExamSession | null;
  adoptedFromGuest: boolean;
  /** 本機有可承接的 guest 存檔但缺少相符的登入意圖標記，須先在確認頁詢問使用者 */
  pendingGuestAdoption: ExamSession | null;
  /** storage 中存在過期、格式損壞或與本卷 guest 存檔不一致的意圖標記，應於 effect 清除 */
  staleAdoptIntent: boolean;
}

function formatAdoptionTime(timestamp: number) {
  return new Date(timestamp).toLocaleString("zh-TW", { timeZone: "Asia/Taipei" });
}

/**
 * 決定主站模擬考某份考卷的初始存檔（純讀取、不修改 storage，確保 React StrictMode 安全）：
 * - 未登入（userId 為空或 "guest"）：直接讀 guest scope
 * - 已登入：優先讀該帳號自己的存檔（無論進行中或已交卷，絕不覆蓋）；
 *   若該帳號已複製該場 guest 存檔但尚未入帳清除 guest（兩者 startedAt/finishedAt 相同），仍維持 adoptedFromGuest=true。
 * - 若該帳號本卷沒有存檔，且本機存在同一卷 24 小時內已交卷的 guest 存檔：
 *   - 僅當存在 30 分鐘內且 paperSlug/groupId/startedAt/finishedAt 與網址一次性代碼 adopt 皆相符的登入意圖標記時，才自動承接（adoptedFromGuest=true）
 *   - 否則不自動承接，改回傳 pendingGuestAdoption 交由確認頁詢問使用者
 */
export function resolveSessionForUser(
  paperSlug: string,
  groupId: string,
  questions: MockQuestion[],
  userId: string | null | undefined,
  options?: {
    storage?: StorageLike | null;
    now?: number;
    maxAgeMs?: number;
    intentMaxAgeMs?: number;
    adoptNonce?: string | null;
  },
): ResolvedMockExamSession {
  const storage = options?.storage;
  const now = options?.now ?? Date.now();
  const maxAgeMs = options?.maxAgeMs ?? GUEST_ADOPT_MAX_AGE_MS;
  const intentMaxAgeMs = options?.intentMaxAgeMs ?? ADOPT_INTENT_MAX_AGE_MS;
  const adoptNonce = options?.adoptNonce;
  const uid = typeof userId === "string" ? userId.trim() : "";

  if (!uid || uid === GUEST_STORAGE_SCOPE) {
    return {
      session: loadSession(paperSlug, groupId, questions, GUEST_STORAGE_SCOPE, storage),
      adoptedFromGuest: false,
      pendingGuestAdoption: null,
      staleAdoptIntent: false,
    };
  }

  const userSession = loadSession(paperSlug, groupId, questions, uid, storage);
  const guestSession = loadSession(paperSlug, groupId, questions, GUEST_STORAGE_SCOPE, storage);
  const rawIntentPresent = hasRawAdoptIntent(storage);
  const intent = rawIntentPresent ? loadAdoptIntent(storage) : null;

  const requested = adoptNonce && intent?.nonce === adoptNonce && intent.paperSlug === paperSlug &&
    intent.groupId === groupId && guestSession?.startedAt === intent.startedAt && guestSession.finishedAt === intent.finishedAt;
  const guestTime = requested ? formatAdoptionTime(intent.finishedAt) : "";
  if (userSession) {
    const sameAsGuest = isSameSessionSnapshot(userSession, guestSession);
    return {
      session: userSession,
      ...(adoptNonce && !sameAsGuest ? { adoptionNotice:
        `帳號已有同卷存檔（${formatAdoptionTime(userSession.startedAt)} 開始），剛考的那場${guestTime ? "（" + guestTime + " 交卷）" : ""}沒有承接。目前顯示的是帳號存檔，可在這台裝置登出後開啟同卷查看訪客成績` } : {}),
      adoptedFromGuest: sameAsGuest,
      pendingGuestAdoption: null,
      staleAdoptIntent: rawIntentPresent,
    };
  }

  if (isAdoptableGuestSession(guestSession, now, maxAgeMs)) {
    if (isMatchingAdoptIntent(intent, paperSlug, groupId, guestSession, adoptNonce, now, intentMaxAgeMs)) {
      return {
        session: guestSession,
        adoptedFromGuest: true,
        pendingGuestAdoption: null,
        staleAdoptIntent: false,
      };
    }
    return {
      session: null,
      adoptedFromGuest: false,
      pendingGuestAdoption: guestSession,
      staleAdoptIntent: rawIntentPresent,
    };
  }

  return {
    session: null,
    adoptedFromGuest: false,
    pendingGuestAdoption: null,
    ...(adoptNonce ? { adoptionNotice: `剛考的那場${guestTime ? "（" + guestTime + " 交卷）" : ""}沒有承接。找不到這台裝置上 24 小時內的有效交卷存檔` } : {}),
    staleAdoptIntent: rawIntentPresent,
  };
}

/**
 * 僅當同一卷的 guest 存檔仍為剛承接的那一場（startedAt 與 finishedAt 完全相符）時才清除，
 * 避免誤刪其他時段的未登入存檔。
 */
export function clearMatchingGuestSession(
  paperSlug: string,
  groupId: string,
  questions: MockQuestion[],
  expectedStartedAt: number,
  expectedFinishedAt: number | null,
  storage?: StorageLike | null,
): boolean {
  if (expectedFinishedAt === null) return false;
  const guest = loadSession(paperSlug, groupId, questions, GUEST_STORAGE_SCOPE, storage);
  if (!guest || guest.startedAt !== expectedStartedAt || guest.finishedAt !== expectedFinishedAt) {
    return false;
  }
  clearSession(paperSlug, groupId, GUEST_STORAGE_SCOPE, storage);
  return true;
}

export interface KeyedStorageLike {
  readonly length: number;
  key(index: number): string | null;
  removeItem(key: string): void;
}

function readSessionTimestamps(raw: string | null): { startedAt: number; finishedAt: number } | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isPlainRecord(parsed)) return null;
    if (typeof parsed.startedAt !== "number" || !Number.isFinite(parsed.startedAt)) return null;
    if (typeof parsed.finishedAt !== "number" || !Number.isFinite(parsed.finishedAt)) return null;
    return { startedAt: parsed.startedAt, finishedAt: parsed.finishedAt };
  } catch {
    return null;
  }
}

/**
 * 刪除我的所有紀錄成功後（16c #8 本機段），撤銷該帳號曾承接過的訪客模擬考原件：
 * 掃描本機 `mock-exam:v1:<userId>:*`，若同一卷的 `mock-exam:v1:guest:*` 具有完全相同的
 * startedAt 與 finishedAt（代表已由該帳號承接過），就一併刪除那份訪客原件，並清除 adopt intent。
 * 其他人的訪客考卷（未承接或時間戳不符）完整保留不動。
 *
 * 注意：須在 clearUserMockExamStorage(userId) 之前呼叫，才讀得到該帳號鍵下的存檔。
 */
export function revokeAdoptedGuestSessionsForUser(
  userId: string | null | undefined,
  storage?: (StorageLike & KeyedStorageLike) | null,
): number {
  const uid = typeof userId === "string" ? userId.trim() : "";
  if (!uid || uid === GUEST_STORAGE_SCOPE) return 0;

  let store: (StorageLike & KeyedStorageLike) | null = null;
  if (storage !== undefined) {
    store = storage;
  } else if (typeof window !== "undefined") {
    try {
      store = window.localStorage;
    } catch {
      store = null;
    }
  }
  if (!store) return 0;

  const userPrefix = `mock-exam:v1:${uid}:`;
  const guestKeysToRemove: string[] = [];
  try {
    for (let i = 0; i < store.length; i++) {
      const key = store.key(i);
      if (!key || !key.startsWith(userPrefix)) continue;
      const suffix = key.slice(userPrefix.length);
      if (!suffix) continue;
      const guestKey = `mock-exam:v1:${GUEST_STORAGE_SCOPE}:${suffix}`;
      const userTs = readSessionTimestamps(store.getItem(key));
      const guestTs = readSessionTimestamps(store.getItem(guestKey));
      if (
        userTs &&
        guestTs &&
        userTs.startedAt === guestTs.startedAt &&
        userTs.finishedAt === guestTs.finishedAt
      ) {
        guestKeysToRemove.push(guestKey);
      }
    }
    for (const guestKey of guestKeysToRemove) {
      store.removeItem(guestKey);
    }
    clearAdoptIntent(store);
  } catch {
    // 無痕或停用 storage 時略過
  }
  return guestKeysToRemove.length;
}

/**
 * 清除指定帳號在本機的所有模擬考進度（mock-exam:v1:<userId>:*）
 * 與已入帳防重送旗標（mock-exam:recorded:<userId>:*）。
 * 用於「刪除我的所有紀錄」成功後，避免已刪除的模擬考成績日後重新寫回資料庫。
 */
export function clearUserMockExamStorage(
  userId: string | null | undefined,
  storage?: KeyedStorageLike | null,
): number {
  const uid = typeof userId === "string" ? userId.trim() : "";
  if (!uid) return 0;
  let store: KeyedStorageLike | null = null;
  if (storage !== undefined) {
    store = storage;
  } else if (typeof window !== "undefined") {
    try {
      store = window.localStorage;
    } catch {
      store = null;
    }
  }
  if (!store) return 0;

  const sessionPrefix = `mock-exam:v1:${uid}:`;
  const recordedPrefix = `mock-exam:recorded:${uid}:`;
  const toRemove: string[] = [];
  try {
    for (let i = 0; i < store.length; i++) {
      const k = store.key(i);
      if (k && (k.startsWith(sessionPrefix) || k.startsWith(recordedPrefix))) {
        toRemove.push(k);
      }
    }
    for (const k of toRemove) {
      store.removeItem(k);
    }
  } catch {
    // 無痕或停用 storage 時略過
  }
  return toRemove.length;
}

// ===== 計分 =====

export type QuestionOutcome = "correct" | "wrong" | "unanswered";

export interface ExamResult {
  score: number;
  correct: number;
  wrong: number;
  unanswered: number;
  outcomes: Record<string, QuestionOutcome>;
}

/**
 * 每題配分 = 100 / 題數(50 題即每題 2 分)。
 * 送分題不論作答與否都給分——比照國考「該題一律給分」的處理方式。
 */
export function gradeSession(session: ExamSession, questions: MockQuestion[]): ExamResult {
  const outcomes: Record<string, QuestionOutcome> = {};
  let correct = 0;
  let wrong = 0;
  let unanswered = 0;
  for (const q of questions) {
    const selected = session.answers[q.id];
    const isFree = isBonusAnswer(q.answer);
    let outcome: QuestionOutcome;
    if (isFree) outcome = "correct";
    else if (!selected) outcome = "unanswered";
    else outcome = isAnswerCorrect(q.answer, selected) ? "correct" : "wrong";
    outcomes[q.id] = outcome;
    if (outcome === "correct") correct++;
    else if (outcome === "wrong") wrong++;
    else unanswered++;
  }
  const perQuestion = questions.length === 0 ? 0 : 100 / questions.length;
  const score = Math.round(correct * perQuestion * 100) / 100;
  return { score, correct, wrong, unanswered, outcomes };
}
