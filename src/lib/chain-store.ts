// 承上題（題組）預覽與跳轉的共用狀態（批次 25）。只在瀏覽器端用，模組層級的變數，不查資料庫。
//
// 題幹裡的 `[承上題（106-2-補考-基護行政-2）](#106-2_makeup_FA_002)` 由 RichText 轉成 ChainLink 小標籤，
// 點開預覽上一題、可以「跳到這題」，跳過去後一定能跳回來：
//   · 同頁：捲到那題（或切到那題）、推一筆瀏覽歷史（#q-<題號>）、右下出現「↩ 回到第 N 題」膠囊
//   · 不在這頁：開歷年考題頁那一卷（#q-…），瀏覽器返回鍵回原頁並捲回原題
// 各頁（分頁題目清單、做題、模擬考）用 registerAdapter 告訴這裡「哪些題在我這裡、怎麼跳」。

import { isBonusAnswer, parseAcceptedAnswers, OPTION_KEYS, type OptionKey } from "@/lib/quiz-utils";
import { examPaperBrowseHref, parseQuestionIdMeta } from "@/lib/plans";

/** 預覽用的一題（只留預覽要的欄位） */
export interface ChainQuestion {
  id: string;
  source: string;
  stem: string;
  options: Record<OptionKey, string>;
  answer: string;
  images: string[];
}

interface RawQuestion {
  id: string;
  source_text?: string;
  stem: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  answer: string;
  images?: string[];
}

export function toChainQuestion(q: RawQuestion, images?: string[]): ChainQuestion {
  return {
    id: q.id,
    source: q.source_text ?? "",
    stem: q.stem,
    options: { A: q.option_a, B: q.option_b, C: q.option_c, D: q.option_d },
    answer: q.answer,
    images: images ?? q.images ?? [],
  };
}

/** 預覽時這題的狀態：選了哪個（原始字母）、要不要標出正解 */
export interface ChainQuestionState {
  selected: OptionKey | null;
  revealed: boolean;
  /** 之前作答過但不知道選了哪個（只知道對或錯） */
  knownOnly: "correct" | "wrong" | null;
}

export interface ChainAdapter {
  /** browse：章節、疾病、歷年考題頁；quiz：做題；mock：模擬考 */
  kind: "browse" | "quiz" | "mock";
  has(id: string): boolean;
  go(id: string): void;
  /** 這題在這頁／這次是第幾題（1 起算） */
  numberOf(id: string): number | null;
  /** 不給就用共用的作答紀錄 */
  state?(id: string): { selected: OptionKey | null; revealed: boolean } | null;
  /** 這題顯示的選項順序（位置 → 原始字母） */
  orderOf?(id: string): readonly OptionKey[] | null;
}

// ---------- 題目、作答紀錄 ----------

const questions = new Map<string, ChainQuestion>();
const selections = new Map<string, OptionKey>();
const browseIds = new Set<string>();
const knownStatus = new Map<string, "correct" | "wrong">();

export function registerChainQuestions(list: ChainQuestion[]) {
  for (const q of list) questions.set(q.id, q);
}
export function noteChainSelection(id: string, key: OptionKey) {
  selections.set(id, key);
}
export function noteChainBrowse(id: string, browse: boolean) {
  if (browse) browseIds.add(id);
  else browseIds.delete(id);
}
export function noteChainKnownStatuses(map: Record<string, "correct" | "wrong" | "none"> | undefined) {
  if (!map) return;
  for (const [id, s] of Object.entries(map)) {
    if (s === "none") knownStatus.delete(id);
    else knownStatus.set(id, s);
  }
}

// ---------- 跨頁返回時還原作答 ----------
// 從這頁跳去別的路由再按返回，頁面會重新掛載、元件內的選擇會不見；
// 跳走前把這個工作階段的選擇留一份，回來的同一個路徑 15 分鐘內還原（不重送、不重算）。

const RESTORE_MS = 15 * 60_000;
let restore: { path: string; at: number; map: Map<string, OptionKey> } | null = null;

export function chainRestoreFor(id: string): OptionKey | null {
  if (typeof window === "undefined" || !restore) return null;
  if (Date.now() - restore.at > RESTORE_MS || restore.path !== window.location.pathname) return null;
  return restore.map.get(id) ?? null;
}

// ---------- 選項順序的種子（批次 27e）----------
// 選項順序用「題號＋這次造訪頁面的種子」洗出來，跨頁跳走再按返回時用同一顆種子，選項位置才不會重洗
// （否則選的還是同一個選項、位置卻變了，學生會以為答案被改）。
// 種子只存 sessionStorage（關分頁就清），以路徑為鍵、15 分鐘內有效；返回時用掉就刪，不碰資料庫。
// 之後從別的頁面用連結重新進同一頁，是新的造訪、新的種子（重新洗牌）。

const SEED_KEY = "chain:order-seeds";
let visit: { path: string; seed: number } | null = null;

type SavedSeeds = Record<string, { seed: number; at: number }>;

function readSeeds(): SavedSeeds {
  try {
    const raw = JSON.parse(window.sessionStorage.getItem(SEED_KEY) ?? "{}");
    return raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as SavedSeeds) : {};
  } catch {
    return {};
  }
}

function writeSeeds(seeds: SavedSeeds) {
  try {
    window.sessionStorage.setItem(SEED_KEY, JSON.stringify(seeds));
  } catch {
    // 存不了就當作沒有：返回後重新洗牌（和 27e 之前一樣）
  }
}

/** 這次造訪目前這一頁的種子；伺服器端沒有瀏覽器，回傳 0（結果在 hydration 完成前不會被使用） */
export function orderSeedForVisit(): number {
  if (typeof window === "undefined") return 0;
  const path = window.location.pathname;
  if (visit && visit.path === path) return visit.seed;
  const seeds = readSeeds();
  const saved = seeds[path];
  let seed: number;
  if (saved && Date.now() - saved.at <= RESTORE_MS && Number.isFinite(saved.seed)) {
    // 跨頁跳走後返回：沿用跳走前的種子，用掉就刪
    seed = saved.seed;
    delete seeds[path];
    writeSeeds(seeds);
  } else {
    seed = Math.floor(Math.random() * 0x100000000);
  }
  visit = { path, seed };
  return seed;
}

/** 跨頁跳走之前呼叫：把這一頁的種子留下，返回時還原 */
function saveOrderSeed() {
  const path = window.location.pathname;
  const seeds = readSeeds();
  const now = Date.now();
  for (const [p, v] of Object.entries(seeds)) if (now - v.at > RESTORE_MS) delete seeds[p];
  seeds[path] = { seed: orderSeedForVisit(), at: now };
  writeSeeds(seeds);
}

// ---------- 轉接器 ----------

const adapters = new Set<ChainAdapter>();

export function registerChainAdapter(adapter: ChainAdapter): () => void {
  adapters.add(adapter);
  return () => {
    adapters.delete(adapter);
  };
}

function cssId(id: string) {
  return typeof CSS !== "undefined" && CSS.escape ? CSS.escape(id) : id.replace(/"/g, '\\"');
}

function cardEl(id: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(`[data-chain-id="${cssId(id)}"]`);
}

function isVisible(el: HTMLElement) {
  return el.getClientRects().length > 0;
}

/** 沒有明確轉接器的頁面（章節頁、知識頁題目清單）：直接看畫面上有沒有那張題卡 */
const domAdapter: ChainAdapter = {
  kind: "browse",
  has(id) {
    const el = cardEl(id);
    return !!el && isVisible(el);
  },
  go(id) {
    scrollToCard(id);
  },
  numberOf(id) {
    const all = Array.from(document.querySelectorAll<HTMLElement>("[data-chain-id]")).filter(isVisible);
    const i = all.findIndex((el) => el.dataset.chainId === id);
    return i >= 0 ? i + 1 : null;
  },
};

function findAdapter(id: string): ChainAdapter | null {
  for (const a of adapters) if (a.has(id)) return a;
  return domAdapter.has(id) ? domAdapter : null;
}

/** 捲到題卡並短暫亮框；題卡還沒出現（剛切組）就等一下 */
export function scrollToCard(id: string, tries = 12) {
  const el = cardEl(id);
  if (!el || !isVisible(el)) {
    if (tries > 0) window.setTimeout(() => scrollToCard(id, tries - 1), 80);
    return;
  }
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
  flashCard(id);
}

export function flashCard(id: string, tries = 12) {
  const el = cardEl(id);
  if (!el || !isVisible(el)) {
    if (tries > 0) window.setTimeout(() => flashCard(id, tries - 1), 80);
    return;
  }
  el.removeAttribute("data-flash");
  void el.offsetWidth;
  el.setAttribute("data-flash", "");
  window.setTimeout(() => el.removeAttribute("data-flash"), 2600);
}

// ---------- 預覽用資料 ----------

const paperLoads = new Map<string, Promise<void>>();

/** 目標題不在頁面上時才抓：public/content-data/papers/<考卷>.json（靜態檔，CDN 快取），整卷一起收進來 */
export async function loadChainQuestion(id: string): Promise<ChainQuestion | null> {
  const known = questions.get(id);
  if (known) return known;
  const meta = parseQuestionIdMeta(id);
  if (!meta) return null;
  let job = paperLoads.get(meta.paper);
  if (!job) {
    job = fetch(`/content-data/papers/${encodeURIComponent(meta.paper)}.json`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((data: { questions?: RawQuestion[] }) => {
        registerChainQuestions((data.questions ?? []).map((q) => toChainQuestion(q)));
      })
      .catch(() => {
        paperLoads.delete(meta.paper); // 失敗可以再試
      });
    paperLoads.set(meta.paper, job);
  }
  await job;
  return questions.get(id) ?? null;
}

export function peekChainQuestion(id: string): ChainQuestion | null {
  return questions.get(id) ?? null;
}

/** 預覽要顯示的狀態。模擬考與「交卷後才對答」的做題只回傳選了哪個，不揭曉 */
export function chainStateFor(targetId: string): ChainQuestionState {
  const adapter = findAdapter(targetId);
  const fromAdapter = adapter?.state?.(targetId);
  if (fromAdapter) return { selected: fromAdapter.selected, revealed: fromAdapter.revealed, knownOnly: null };
  const selected = selections.get(targetId) ?? null;
  const known = knownStatus.get(targetId) ?? null;
  const revealed = browseIds.has(targetId) || selected !== null || known !== null;
  return { selected, revealed, knownOnly: selected === null ? known : null };
}

export function chainOrderFor(targetId: string): readonly OptionKey[] | null {
  return findAdapter(targetId)?.orderOf?.(targetId) ?? null;
}

/** 預覽目前在哪種情境：模擬考不揭曉 */
export function chainModeFor(originId: string): ChainAdapter["kind"] {
  return findAdapter(originId)?.kind ?? "browse";
}

/** 這一題的選項哪些是正解（同 QuestionCard 的規則） */
export function chainCorrectKeys(answer: string): OptionKey[] {
  if (isBonusAnswer(answer)) return [...OPTION_KEYS];
  const accepted = parseAcceptedAnswers(answer);
  return OPTION_KEYS.filter((k) => accepted.includes(k));
}

// ---------- 跳轉與返回 ----------

export interface ChainEntry {
  originId: string;
  targetId: string;
  hash: string;
  originLabel: string;
}

export interface ChainPill {
  originId: string;
  targetId: string;
  label: string;
  at: number;
}

let stack: ChainEntry[] = [];
let forward: ChainEntry[] = [];
let pill: ChainPill | null = null;
const listeners = new Set<() => void>();
/** 跨頁跳過去：返回時要捲回原題 */
const crossStack: { pathname: string; originId: string; at: number }[] = [];

function emit() {
  for (const l of listeners) l();
}
export function subscribeChain(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}
export function getChainPill(): ChainPill | null {
  return pill;
}
export function dismissChainPill() {
  if (!pill) return;
  pill = null;
  emit();
}

function entryHash(id: string) {
  return `#q-${id}`;
}

function originLabelFor(originId: string, originAdapter: ChainAdapter | null) {
  const n = originAdapter?.numberOf(originId) ?? null;
  return n ? `第 ${n} 題` : "原本那題";
}

/** 目標題在同一頁／同一次作答裡嗎（是的話預覽才能直接跳） */
export function chainCanJumpInPlace(targetId: string) {
  return findAdapter(targetId) !== null;
}

/** 目標題要去的歷年考題頁網址（#q- 由清單按裝置題數找出所在組） */
export function chainPaperHref(targetId: string): string | null {
  const meta = parseQuestionIdMeta(targetId);
  if (!meta) return null;
  const base = examPaperBrowseHref(meta.sitting, meta.group);
  return `${base}${entryHash(targetId)}`;
}

/**
 * 跳到上一題。回傳實際做了什麼，讓呼叫端知道要不要換頁：
 * - "local"：同頁已處理（捲動、推歷史、出膠囊）
 * - "navigate"：要換頁，呼叫端用 router.push(href)
 * - "newtab"：做題或模擬考不能離開，已另開分頁
 * - "none"：找不到目標
 */
export function chainJump(originId: string, targetId: string): { kind: "local" | "none" } | { kind: "navigate" | "newtab"; href: string } {
  const originAdapter = findAdapter(originId);
  const target = findAdapter(targetId);
  if (target) {
    const entry: ChainEntry = {
      originId,
      targetId,
      hash: entryHash(targetId),
      originLabel: originLabelFor(originId, originAdapter),
    };
    window.history.pushState(window.history.state, "", `${window.location.pathname}${window.location.search}${entry.hash}`);
    stack.push(entry);
    forward = [];
    target.go(targetId);
    pill = { originId, targetId, label: entry.originLabel, at: Date.now() };
    emit();
    return { kind: "local" };
  }
  const href = chainPaperHref(targetId);
  if (!href) return { kind: "none" };
  if (originAdapter && originAdapter.kind !== "browse") {
    // 做題、模擬考中途離開會丟掉進度，改開新分頁，原頁完全不動
    window.open(href, "_blank", "noopener");
    return { kind: "newtab", href };
  }
  restore = { path: window.location.pathname, at: Date.now(), map: new Map(selections) };
  saveOrderSeed();
  crossStack.push({ pathname: window.location.pathname, originId, at: Date.now() });
  pill = null;
  emit();
  return { kind: "navigate", href };
}

/** 回到原題：膠囊按下去；其實就是瀏覽器返回，由 handleChainPop 捲回去 */
export function chainReturn() {
  if (stack.length > 0) window.history.back();
}

const handled = new WeakMap<Event, boolean>();

/**
 * popstate 時呼叫（同一個事件只算一次，做題頁的返回攔截也會先問它）。
 * 回傳 true 代表這次返回／前進是承上題的跳轉，別的處理（例如做題的離開確認）不用管。
 */
export function handleChainPop(e: Event): boolean {
  const cached = handled.get(e);
  if (cached !== undefined) return cached;
  const hash = window.location.hash;
  let result = false;
  const top = stack[stack.length - 1];
  if (top && hash !== top.hash) {
    // 返回：退到推這筆之前
    stack.pop();
    forward.push(top);
    const adapter = findAdapter(top.originId);
    window.setTimeout(() => (adapter ? adapter.go(top.originId) : scrollToCard(top.originId)), 60);
    pill = null;
    emit();
    result = true;
  } else {
    const next = forward[forward.length - 1];
    if (next && hash === next.hash) {
      // 前進：再跳一次
      forward.pop();
      stack.push(next);
      const adapter = findAdapter(next.targetId);
      window.setTimeout(() => (adapter ? adapter.go(next.targetId) : scrollToCard(next.targetId)), 60);
      result = true;
    }
  }
  handled.set(e, result);
  return result;
}

/** 換頁後（返回鍵回到跨頁跳走前的頁面）要不要捲回原題；回傳原題 id 或 null */
export function takeCrossReturn(pathname: string): string | null {
  const e = crossStack[crossStack.length - 1];
  if (!e || e.pathname !== pathname || Date.now() - e.at > RESTORE_MS) return null;
  crossStack.pop();
  return e.originId;
}

export function resetChainUserState() {
  selections.clear();
  knownStatus.clear();
  browseIds.clear();
  restore = null;
  visit = null;
  crossStack.length = 0;
  resetChainStack();
  try { sessionStorage.removeItem(SEED_KEY); } catch { /* 裝置拒存 */ }
}

export function forgetChainSelection(id: string) {
  selections.delete(id);
  restore?.map.delete(id);
}

export function resetChainStack() {
  stack = [];
  forward = [];
  pill = null;
  emit();
}
