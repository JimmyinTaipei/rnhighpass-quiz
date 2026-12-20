"use client";

import { createContext, useContext, useLayoutEffect, useMemo, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { useViewer } from "@/components/viewer/ViewerProvider";
import { QuestionCard, type QuestionCardProps } from "@/components/quiz/QuestionCard";
import { submitAnswers } from "@/lib/actions";
import { ANSWER_OUTBOX_CHANGED_EVENT, ANSWER_OUTBOX_ENQUEUED_EVENT, ANSWER_OUTBOX_FLUSHED_EVENT } from "@/lib/answer-outbox";
import { chapterAnswers } from "@/lib/chapter-reading/answers";
import { markAnswersDirty } from "@/lib/answer-refresh";
import { forgetChainSelection, noteChainSelection } from "@/lib/chain-store";
import { claimFirstWrongHintForScope } from "@/lib/login-hints";
import { LOCAL_ACTIVITY_CLEARED_EVENT } from "@/lib/logout-cleanup";
import { isBackToCurrentPage } from "@/lib/use-restore-on-back";
import { isAnswerCorrect } from "@/lib/quiz-utils";
import { useChapterPaused } from "./ChapterBoundary";

type Store = ReturnType<typeof chapterAnswers>;
// 只在瀏覽器上一頁復用同次瀏覽的物件。快照只供顯示，沒有第二個提交來源。
const visits = new Map<string, Store>();
if (typeof window !== "undefined") window.addEventListener(LOCAL_ACTIVITY_CLEARED_EVENT, () => {
  visits.forEach(store => store.reset());
  visits.clear();
});
const snapshotKey = "reading:chapter-back:v1";
const Context = createContext<Store | null>(null);
export const useChapterAnswers = () => useContext(Context);

export function ChapterAnswerProvider({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const current = /^\/chapters\/(\d+)\/?$/.exec(path)?.[1];
  // 攔截式知識面板只換 pathname，底下的章頁仍是同一次瀏覽。
  const [last, setLast] = useState(current);
  if (current && current !== last) setLast(current);
  const chapter = path.startsWith("/chapters/") ? current : last;
  const viewer = useViewer();
  const paused = useChapterPaused();
  const uid = viewer.userId;
  const key = chapter ? (uid ?? "guest") + ":" + chapter : null;
  const [back] = useState(isBackToCurrentPage);
  const store = useMemo(() => {
    if (!key) return null;
    const previous = isBackToCurrentPage() ? visits.get(key) : null;
    return previous ?? chapterAnswers(uid, submitAnswers, markAnswersDirty);
  }, [key, uid]);
  const waiting = paused || viewer.loading || viewer.authStatus === "unavailable";
  useLayoutEffect(() => {
    if (!key || !store || waiting) return;
    visits.delete(key);
    visits.set(key, store);
    if (visits.size > 5) visits.delete(visits.keys().next().value!);
    store.activate();
    if (back) {
      try {
        const saved = JSON.parse(sessionStorage.getItem(snapshotKey) ?? "null");
        if (saved?.key === key && saved.url === location.href && saved.token === history.state?.chapterVisit) {
          sessionStorage.removeItem(snapshotKey);
          store.restore(saved.view);
        }
      } catch { /* 內容損壞或禁止儲存時只用本頁狀態 */ }
    }
    function save() {
      try {
        const token = crypto.randomUUID();
        history.replaceState({ ...history.state, chapterVisit: token }, "");
        sessionStorage.setItem(snapshotKey, JSON.stringify({ key, url: location.href, token, view: store!.snapshot() }));
      } catch { /* 不影響待送紀錄 */ }
    }
    window.addEventListener("pagehide", save);
    const refresh = (e: Event) => store.sync(e.type === ANSWER_OUTBOX_FLUSHED_EVENT && e instanceof CustomEvent ? e.detail : undefined);
    const events = [ANSWER_OUTBOX_FLUSHED_EVENT, ANSWER_OUTBOX_ENQUEUED_EVENT, ANSWER_OUTBOX_CHANGED_EVENT, "storage", "pageshow"];
    events.forEach(name => window.addEventListener(name, refresh));
    return () => {
      window.removeEventListener("pagehide", save);
      store.pause();
      events.forEach(name => window.removeEventListener(name, refresh));
    };
  }, [key, store, waiting, back]);
  return <Context.Provider value={store}>{children}</Context.Provider>;
}

export function ChapterCard(props: QuestionCardProps) {
  const store = useChapterAnswers();
  if (!store) return null;
  return <BoundCard store={store} {...props} />;
}

function BoundCard({ store, ...props }: QuestionCardProps & { store: Store }) {
  const viewer = useViewer();
  const pathname = usePathname();
  const waiting = useChapterPaused() || viewer.loading || viewer.authStatus === "unavailable";
  const { id, answer, preview_edit } = props.question;
  const state = useSyncExternalStore(store.subscribe, () => store.get(id), () => store.get(id));
  const blocked = useSyncExternalStore(store.subscribe, store.blocked, () => false);
  const preview = Boolean(preview_edit || props.previewMode);
  return <QuestionCard {...props} mode="chapter" userId={viewer.userId} isLoggedIn={viewer.loggedIn}
    selected={state.selected} onSelect={key => {
      if (waiting || props.browseMode || !store.select(id, key, preview)) return;
      noteChainSelection(id, key);
      if (!preview && !viewer.loggedIn && !isAnswerCorrect(answer, key))
        store.display(id, { wrongHint: claimFirstWrongHintForScope(pathname, { ready: true }) });
    }}
    chapterControl={{
      state, waiting, blocked,
      peek: peek => store.display(id, { peek }),
      explain: explanation => store.display(id, { explanation }),
      retry: () => void store.retry(id),
      restart: () => { if (!waiting && store.restart(id)) forgetChainSelection(id); },
    }} />;
}
