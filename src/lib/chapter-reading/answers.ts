import {
  ANSWER_OUTBOX_IN_FLIGHT_TTL_MS, ANSWER_SAVE_STATUS_COPY,
  answerOutboxItemKey, enqueueOutbox, flushOutbox, formatOutboxErrorReason,
  readFailedOutbox, readOutbox, retryFailedOutboxEntries, submitAnswersChunked,
  type AnswerOption, type AnswerSaveStatus, type SubmitAnswersFn,
} from "../answer-outbox";

export interface ChapterAnswer {
  selected: AnswerOption | null;
  at: number;
  status: AnswerSaveStatus;
  message?: string;
  peek?: boolean;
  explanation?: boolean;
  wrongHint?: boolean;
}
const empty: ChapterAnswer = { selected: null, at: 0, status: "idle" };
type Receipt = { questionId: string; at: number };
type Flush = { userId: string; accepted?: Receipt[]; discarded?: Receipt[] };

// 一次瀏覽中只由此處送答。同步更新 Map，連按、切頁和元件重掛都讀同一把鎖。
export function chapterAnswers(uid: string | null, send: SubmitAnswersFn, dirty: () => void) {
  const answers = new Map<string, ChapterAnswer>();
  const listeners = new Set<() => void>();
  const expanded = new Set<string>();
  let blocked = false;
  let active = false;
  const notify = () => listeners.forEach(fn => fn());
  const get = (id: string) => answers.get(id) ?? empty;
  function update(id: string, patch: Partial<ChapterAnswer>) {
    answers.set(id, { ...get(id), ...patch });
    notify();
  }

  function sync(receipt?: Flush) {
    if (!uid || !active) return;
    const failed = readFailedOutbox(uid);
    blocked = failed.some(e => e.reason === "events_unavailable");
    const queued = readOutbox(uid);
    for (const row of [...failed, ...queued]) {
      const prior = get(row.questionId);
      if (prior.at > row.at || (prior.at === row.at && prior.status === "saving")) continue;
      const reason = "reason" in row ? row.reason : null;
      if (prior.at === row.at && !reason && ["queued", "account_changed"].includes(prior.status)) continue;
      answers.set(row.questionId, {
        ...prior, selected: row.selectedOption, at: row.at, peek: false,
        status: reason ? "failed" : "queued",
        message: reason ? formatOutboxErrorReason(reason) : ANSWER_SAVE_STATUS_COPY.queued,
      });
    }
    if (receipt?.userId === uid) {
      for (const row of [...receipt.accepted ?? [], ...receipt.discarded ?? []]) {
        const prior = get(row.questionId);
        if (prior.at !== row.at) continue;
        const discarded = receipt.discarded?.some(r => r.questionId === row.questionId && r.at === row.at);
        answers.set(row.questionId, { ...prior, status: discarded ? "discarded" : "saved", message: undefined });
      }
    }
    notify();
  }

  async function persist(id: string) {
    const { selected, at } = get(id);
    if (!uid || selected === null) return;
    const row = { questionId: id, selectedOption: selected, at };
    const { written } = enqueueOutbox(uid, [{ ...row, inFlightUntil: Date.now() + ANSWER_OUTBOX_IN_FLIGHT_TTL_MS }]);
    const result = await submitAnswersChunked({
      userId: uid, rows: [row], quizMode: "chapter", submitFn: send, preEnqueuedInFlight: written,
      onBatchSuccess: () => { if (active) dirty(); },
    });
    if (get(id).at !== at || get(id).status !== "saving") return;
    update(id, { status: result.status, message: result.ok ? undefined : result.message });
    if (result.status === "queued") sync();
  }

  return {
    get, expanded, sync,
    toggle(key: string) {
      if (expanded.has(key)) expanded.delete(key);
      else expanded.add(key);
      notify();
    },
    // 完整文件返回時只還原已確認的顯示資料。未確認事件一律從 outbox 取得。
    snapshot() {
      return {
        expanded: [...expanded],
        rows: [...answers].filter(([, row]) =>
          row.status === "saved" || row.status === "discarded" || (row.status === "idle" && (!uid || !row.selected))),
      };
    },
    restore(value: { expanded: string[]; rows: [string, ChapterAnswer][] }) {
      for (const key of value.expanded) if (typeof key === "string") expanded.add(key);
      for (const [id, row] of value.rows) {
        if (answers.has(id) || typeof id !== "string" || !Number.isSafeInteger(row?.at)) continue;
        if (row.status !== "saved" && row.status !== "discarded" && row.status !== "idle") continue;
        if (row.selected !== null && !["A", "B", "C", "D", ""].includes(row.selected)) continue;
        answers.set(id, { ...row, message: undefined });
      }
      sync();
      notify();
    },
    subscribe(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; },
    blocked: () => blocked,
    activate() { active = true; sync(); },
    pause() { active = false; },
    reset() { answers.clear(); expanded.clear(); blocked = false; notify(); },
    display(id: string, patch: Pick<ChapterAnswer, "peek" | "explanation" | "wrongHint">) {
      update(id, patch);
    },
    select(id: string, selected: AnswerOption, preview: boolean) {
      if (!active) return false;
      sync();
      const prior = get(id);
      if (blocked || prior.selected !== null || prior.peek) return false;
      const saving = uid && !preview;
      update(id, { selected, at: Date.now(), status: saving ? "saving" : "idle" });
      if (saving) void persist(id);
      return true;
    },
    restart(id: string) {
      if (!active) return false;
      sync();
      const prior = get(id);
      if (blocked || !["idle", "saved", "discarded"].includes(prior.status)) return false;
      if (uid && [...readFailedOutbox(uid), ...readOutbox(uid)].some(e => e.questionId === id)) return false;
      // 卷狀態以秒判重，不能在同一秒產生第二次練習。
      if (uid && prior.status === "saved" && Math.floor(Date.now() / 1000) <= Math.floor(prior.at / 1000)) return false;
      answers.delete(id);
      notify();
      return true;
    },
    async retry(id: string) {
      if (!active || !uid || get(id).status !== "failed") return;
      const { at } = get(id);
      const key = answerOutboxItemKey(uid, id, at);
      const matches = (e: Receipt) => e.questionId === id && e.at === at;
      if (readFailedOutbox(uid).some(matches) && !retryFailedOutboxEntries(uid, [key]).retried) return;
      if (readOutbox(uid).some(matches)) {
        update(id, { status: "queued", message: ANSWER_SAVE_STATUS_COPY.queued });
        await flushOutbox(uid, send, { onBatchSuccess: () => { if (active) dirty(); } });
        sync();
      } else {
        // 儲存空間被拒時只能由記憶體重送原事件。
        update(id, { status: "saving" });
        await persist(id);
      }
    },
  };
}
