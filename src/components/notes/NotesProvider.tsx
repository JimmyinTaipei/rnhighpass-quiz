"use client";

import { CommentCounts, useCommentCount } from "@/components/comments/CommentCounts";
import { takeNoteReturn } from "./login-return";
import { permissions } from "@/lib/notes/permissions";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { Sparkles } from "lucide-react";
import { usePathname } from "next/navigation";
import { useViewer } from "@/components/viewer/ViewerProvider";
import { Tabs } from "@/components/ui/controls";
import { Button, Notice } from "@/components/ui/primitives";
import { lazyPart } from "@/components/ui/lazy-part";
import { keyStatus, subscribeKey } from "@/lib/ai/key-store";
import { getChapterKbNoteTargets, getMyNotedQuestionIds, getPageNoteTargets, getTargetNotes } from "@/lib/notes/actions";
import type { Question } from "@/lib/types";
import { noteSourceKey as keyOf, type NoteType } from "@/lib/notes/sources";
import type { Note } from "@/lib/notes/repo";
import type { Usage } from "@/lib/notes/quota";

const QuestionNotes = lazyPart(() => import("./QuestionNotes").then((m) => m.default), <p>讀取筆記中…</p>);

const QuestionComments = lazyPart(() => import("@/components/comments/QuestionComments").then(m => m.QuestionComments),
  <p>讀取留言中…</p>);
const noSubscription = () => () => {};
const emptySnapshot = () => 0;

type Preview = { state: string; notes: Note[]; usage: Usage };
type Page = { type: "kb" | "table"; id: string } | { type: "chapter-kb" };

function makeStore(owner: string, preview?: Preview, page?: Page) {
  const listeners = new Set<() => void>();
  const bodies = new Map<string, Promise<Note[]>>();
  const counts = new Map<string, number>();
  for (const n of preview?.notes ?? []) counts.set(keyOf(n.target_type, n.target_id), 1);
  let state: "loading" | "success" | "error" = preview || owner === "guest" ? "success" : "loading";
  let summary: Promise<Usage> | undefined;
  let version = 0;
  function notify() {
    version++;
    listeners.forEach((fn) => fn());
  }
  return {
    owner,
    preview,
    subscribe(fn: () => void) {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    snapshot: () => version,
    has: (id: string) => counts.has(keyOf("question", id)),
    count: (type: NoteType, id: string) => counts.get(keyOf(type, id)) ?? 0,
    summaryState: () => state,
    retrySummary() {
      if (state !== "error") return;
      summary = undefined;
      state = "loading";
      void this.start().catch(() => {});
      notify();
    },
    start() {
      if (preview) return summary ?? Promise.resolve(preview.usage);
      return (summary ??= (async () => {
        const result = page
          ? page.type === "chapter-kb"
            ? await getChapterKbNoteTargets(owner)
            : await getPageNoteTargets(page.type, page.id, owner)
          : await getMyNotedQuestionIds(owner);
        if (!result.ok || result.owner !== owner) {
          throw Error(result.ok ? "account_changed" : result.reason);
        }
        counts.clear();
        if ("targets" in result) {
          for (const row of result.targets) counts.set(keyOf(row.target_type, row.target_id), row.cnt);
        } else {
          for (const id of result.ids) counts.set(keyOf("question", id), 1);
        }
        state = "success";
        notify();
        return result.usage;
      })().catch((error) => {
        state = "error";
        notify();
        throw error;
      }));
    },
    load(id: string, type: NoteType = "question") {
      const key = keyOf(type, id);
      let request = bodies.get(key);
      if (!request) {
        request = preview
          ? Promise.resolve(preview.notes.filter((n) => n.target_id === id))
          : getTargetNotes(type, id, owner)
              .then((r) => {
                if (!r.ok || r.owner !== owner) {
                  throw Error(r.ok ? "account_changed" : r.reason);
                }
                return r.notes;
              })
              .catch((error) => {
                bodies.delete(key);
                throw error;
              });
        bodies.set(key, request);
      }
      return request;
    },
    reload(id: string, type: NoteType = "question") {
      bodies.delete(keyOf(type, id));
      if (!preview) {
        state = "loading";
        summary = undefined;
      }
      notify();
    },
    // 螢光共用額度。沿用已載入的頁面摘要，不為更新抽屜提示重讀文章。
    adjustUsage(bytes: number, count: number) {
      if (!summary) return;
      summary = summary.then(usage => ({
        ...usage, bytes: Math.max(0, usage.bytes + bytes), count: Math.max(0, usage.count + count),
      }));
      void summary.catch(() => {});
      notify();
    },
    invalidateBook() {
      counts.clear();
      bodies.clear();
      state = "loading";
      summary = undefined;
      notify();
    },
    syncBook(id: string, notes: Note[], usage: Usage) {
      // 收藏本切換分頁不換路徑。已有題號快取才更新，不能用單題取代整份索引。
      if (summary) this.update(id, notes, usage);
    },
    update(id: string, notes: Note[], usage: Usage, type: NoteType = "question") {
      const key = keyOf(type, id);
      bodies.set(key, Promise.resolve(notes));
      if (notes.length) counts.set(key, notes.length);
      else counts.delete(key);
      state = "success";
      summary = Promise.resolve(usage);
      notify();
    },
  };
}

export type Store = ReturnType<typeof makeStore>;
const Context = createContext<Store | null>(null);
const AskAIActionContext = createContext<(() => void) | null>(null);

export function useNotesStore() {
  return useContext(Context);
}

/** 詳解區直達「問 AI」按鈕：僅於已登入＋具題目 AI 權限＋本機已存有金鑰時顯示 */
export function ExplanationAskAIButton() {
  const viewer = useViewer();
  const openAskAI = useContext(AskAIActionContext);
  const status = useSyncExternalStore(
    subscribeKey,
    () => (viewer.userId ? keyStatus(viewer.userId) : ""),
    () => "",
  );
  if (
    !openAskAI ||
    viewer.loading ||
    !viewer.userId ||
    !permissions(viewer).canUseAiScope("question") ||
    !status
  ) {
    return null;
  }
  return (
    <Button variant="soft" icon={Sparkles} onClick={openAskAI} className="ml-auto">
      問 AI
    </Button>
  );
}

// 文章或獨立表各自只有一份摘要 Promise，帳號或可用來源改變立即換快取。
export function usePageNotes(type: Page["type"], id: string) {
  const viewer = useViewer();
  const rights = permissions(viewer);
  const kb = type === "kb" && (rights.canUseNotesScope("kb") || rights.showLogin("kb"));
  const table = rights.canUseNotesScope("table") || rights.showLogin("table");
  const owner = viewer.loading ? null : viewer.userId ?? "guest";
  const store = useMemo(() => owner && (kb || table) ? makeStore(owner, undefined, { type, id }) : null,
    [owner, kb, table, type, id]);
  useEffect(() => {
    if (store && store.owner !== "guest") void store.start().catch(() => {});
  }, [store]);
  return { store, kb, table };
}

const PREVIEW_USAGE: Usage = { quota: 1_048_576, max: 8_192, bytes: 0, count: 0 };

// 章節頁引用多篇知識庫段落與表格，改以單次 D1 查詢取本人 kb／table 目標計數；DEV 預覽維持記憶體快取不打 D1。
export function useChapterKbNotes(preview: boolean, eager = true) {
  const viewer = useViewer();
  const rights = permissions(viewer);
  const kb = !preview && (rights.canUseNotesScope("kb") || rights.showLogin("kb"));
  const table = !preview && (rights.canUseNotesScope("table") || rights.showLogin("table"));
  const owner = preview ? "preview" : viewer.loading ? null : viewer.userId ?? "guest";
  const store = useMemo(
    () =>
      preview
        ? makeStore("preview", { state: "normal", notes: [], usage: PREVIEW_USAGE })
        : owner && (kb || table)
          ? makeStore(owner, undefined, { type: "chapter-kb" })
          : null,
    [preview, owner, kb, table],
  );
  useEffect(() => {
    if (eager && !preview && store && store.owner !== "guest") void store.start().catch(() => {});
  }, [preview, store, eager]);
  return { store, kb: preview || kb, table: preview || table };
}

export function NotesProvider({ children, demo }: { children: ReactNode; demo?: Preview }) {
  const viewer = useViewer();
  const path = usePathname();
  const rights = permissions(viewer);
  const owner = demo
    ? "preview"
    : viewer.loading
      ? null
      : rights.canUseNotesScope("question")
        ? viewer.userId
        : rights.showLogin("question") ? "guest" : null;
  // 切帳號或換頁時丟掉快取，不重掛底下的作答元件
  const key = owner && owner + ":" + path;
  const store = useMemo(() => (owner && key ? makeStore(owner, demo) : null), [owner, key, demo]);
  return <CommentCounts disabled={Boolean(demo)} scope={path + ":" + viewer.userId + ":" + viewer.devMode}>
    <Context.Provider value={store}>{children}</Context.Provider>
  </CommentCounts>;
}

export function Explanation({
  revealed = true,
  questionId,
  question,
  revealFromBook,
  commentUser,
  onDirtyChange,
  children,
}: {
  revealed?: boolean;
  questionId: string;
  question?: Question;
  revealFromBook?: (value: boolean) => void;
  commentUser?: string | null;
  onDirtyChange?: (dirty: boolean) => void;
  children: ReactNode;
}) {
  const notes = useContext(Context);
  // 開放訪客閱讀時只有詳解與留言。未開放時保留原有的筆記登入提示。
  const store = commentUser === null && notes?.owner === "guest" ? null : notes;
  if (!store && commentUser === undefined) return revealed ? children : null;
  return (
    <Panels revealed={revealed} key={(store?.owner ?? "guest") + questionId} revealFromBook={revealFromBook} commentUser={commentUser} store={store} id={questionId} question={question} onDirtyChange={onDirtyChange}>
      {children}
    </Panels>
  );
}

function Panels({
  revealed,
  store,
  id,
  question,
  revealFromBook,
  commentUser,
  onDirtyChange,
  children,
}: {
  revealed: boolean;
  store: Store | null;
  question?: Question;
  id: string;
  revealFromBook?: (value: boolean) => void;
  commentUser?: string | null;
  onDirtyChange?: (dirty: boolean) => void;
  children: ReactNode;
}) {
  const prefix = useId();
  const [tab, setTab] = useState(store?.preview?.state && store.preview.state !== "quiz" ? "notes" : "answer");
  const count = useCommentCount(id, commentUser !== undefined);
  const [commentsOpened, setCommentsOpened] = useState(false);
  const [opened, setOpened] = useState(tab === "notes");
  const [aiOpenSeq, setAiOpenSeq] = useState(0);
  const openAskAI = useCallback(() => {
    setTab("notes");
    setOpened(true);
    setAiOpenSeq((n) => n + 1);
  }, []);
  const canOpenAi = Boolean(question && store && !store.preview && store.owner !== "guest");
  useSyncExternalStore(store?.subscribe ?? noSubscription, store?.snapshot ?? emptySnapshot, emptySnapshot);
  useEffect(() => {
    if (revealed && store && store.owner !== "guest") void store.start().catch(() => {});
  }, [store, revealed]);
  useEffect(() => {
    if (!store || store.preview || store.owner === "guest") return;
    const frame = requestAnimationFrame(() => {
      const from = new URLSearchParams(location.search).get("returnTo");
      const fromBook = location.hash === "#q-" + id && from?.startsWith("/favorites?") &&
        new URL(from, location.origin).searchParams.get("tab") === "notes";
      if (!takeNoteReturn("question", value => value === id) && !fromBook) return;
      if (fromBook) revealFromBook?.(true);
      setTab("notes");
      setOpened(true);
      document.getElementById("q-" + id)?.scrollIntoView();
    });
    return () => cancelAnimationFrame(frame);
  }, [store, id, revealFromBook]);
  const active = tab === "comments" && commentUser === undefined ? "answer" : tab;
  if (!revealed && !opened) return null;
  return (
    <>
      {revealed && <Tabs
        label="題目內容"
        idPrefix={prefix}
        value={active}
        onChange={(value) => {
          setTab(value);
          if (value === "comments") setCommentsOpened(true);
          if (value === "notes") setOpened(true);
        }}
        tabs={[
          { value: "answer", label: "詳解" },
          ...(store ? [{
            value: "notes",
            label: (
              <>
                筆記
                {store.has(id) && (
                  <>
                    <span className="ml-1.5 inline-block size-2.5 shrink-0 rounded-full bg-blue-deep" aria-hidden />
                    <span className="sr-only">（已有筆記）</span>
                  </>
                )}
              </>
            ),
          }] : []),
          ...(commentUser !== undefined ? [{ value: "comments", label: count ? `留言 ${count}` : "留言" }] : []),
        ]}
      />}
      <div role="tabpanel" aria-labelledby={prefix + "-answer"} hidden={active !== "answer"}>
        <AskAIActionContext.Provider value={canOpenAi ? openAskAI : null}>
          {children}
        </AskAIActionContext.Provider>
      </div>
      {opened && store && (
        <div role={revealed ? "tabpanel" : "region"} aria-label={revealed ? undefined : "題目筆記"} aria-labelledby={revealed ? prefix + "-notes" : undefined} hidden={tab !== "notes"}>
          <QuestionNotes
            store={store}
            id={id}
            question={question}
            openAiSignal={aiOpenSeq}
            onDirtyChange={onDirtyChange}
          />
        </div>
      )}
      {revealed && commentsOpened && commentUser !== undefined && (
        <div role="tabpanel" aria-labelledby={prefix + "-comments"} hidden={active !== "comments"}>
          {store?.preview ? (
            <div className="mt-3">
              <Notice tone="warning">
                DEV 預覽：正式開放後顯示本題留言，預覽模式不讀取也不寫入留言
              </Notice>
            </div>
          ) : (
            <QuestionComments key={commentUser ?? "guest"} target={id} source={question?.source_text ?? id} user={commentUser} active={active === "comments"} />
          )}
        </div>
      )}
    </>
  );
}
