"use client";

import { permissions } from "@/lib/notes/permissions";
import {
  createContext,
  useContext,
  useEffect,
  useId,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import dynamic from "next/dynamic";
import { useViewer } from "@/components/viewer/ViewerProvider";
import { Tabs } from "@/components/ui/controls";
import { getMyNotedQuestionIds, getQuestionNotes } from "@/lib/notes/actions";
import type { Question } from "@/lib/types";
import type { Note } from "@/lib/notes/repo";
import type { Usage } from "@/lib/notes/quota";

const QuestionNotes = dynamic(() => import("./QuestionNotes"), { loading: () => <p>讀取筆記中…</p> });

type Preview = { state: string; notes: Note[]; usage: Usage };
function makeStore(owner: string, preview?: Preview) {
  const listeners = new Set<() => void>();
  const bodies = new Map<string, Promise<Note[]>>();
  let ids = new Set(preview?.notes.map((n) => n.target_id));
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
    has: (id: string) => ids.has(id),
    start() {
      if (preview) return summary ?? Promise.resolve(preview.usage);
      return (summary ??= getMyNotedQuestionIds()
        .then((result) => {
          if (!result.ok) throw Error(result.reason);
          ids = new Set(result.ids);
          notify();
          return result.usage;
        })
        .catch((error) => {
          summary = undefined;
          throw error;
        }));
    },
    load(id: string) {
      let request = bodies.get(id);
      if (!request) {
        request = preview
          ? Promise.resolve(preview.notes.filter((n) => n.target_id === id))
          : getQuestionNotes(id)
              .then((r) => {
                if (!r.ok) throw Error(r.reason);
                return r.notes;
              })
              .catch((error) => {
                bodies.delete(id);
                throw error;
              });
        bodies.set(id, request);
      }
      return request;
    },
    syncBook(id: string, notes: Note[], usage: Usage) {
      // 收藏本切換分頁不換路徑。已有題號快取才更新，不能用單題取代整份索引。
      if (summary) this.update(id, notes, usage);
    },
    update(id: string, notes: Note[], usage: Usage) {
      bodies.set(id, Promise.resolve(notes));
      if (notes.length) ids.add(id);
      else ids.delete(id);
      summary = Promise.resolve(usage);
      notify();
    },
  };
}

export type Store = ReturnType<typeof makeStore>;
const Context = createContext<Store | null>(null);

export function useNotesStore() {
  return useContext(Context);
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
  return <Context.Provider value={store}>{children}</Context.Provider>;
}

export function Explanation({
  questionId,
  question,
  children,
}: {
  questionId: string;
  question?: Question;
  children: ReactNode;
}) {
  const store = useContext(Context);
  if (!store) return children;
  return (
    <Panels key={store.owner + questionId} store={store} id={questionId} question={question}>
      {children}
    </Panels>
  );
}

function Panels({
  store,
  id,
  question,
  children,
}: {
  store: Store;
  question?: Question;
  id: string;
  children: ReactNode;
}) {
  const prefix = useId();
  const [tab, setTab] = useState(store.preview?.state && store.preview.state !== "quiz" ? "notes" : "answer");
  const [opened, setOpened] = useState(tab === "notes");
  useSyncExternalStore(store.subscribe, store.snapshot, store.snapshot);
  useEffect(() => {
    if (store.owner !== "guest") void store.start().catch(() => {});
  }, [store]);
  return (
    <>
      <Tabs
        label="題目內容"
        idPrefix={prefix}
        value={tab}
        onChange={(value) => {
          setTab(value);
          if (value === "notes") setOpened(true);
        }}
        tabs={[
          { value: "answer", label: "詳解" },
          {
            value: "notes",
            label: (
              <>
                筆記
                {store.has(id) && (
                  <span className="ml-1 text-blue-accent" aria-label="已有筆記">
                    •
                  </span>
                )}
              </>
            ),
          },
        ]}
      />
      <div role="tabpanel" aria-labelledby={prefix + "-answer"} hidden={tab !== "answer"}>
        {children}
      </div>
      {opened && (
        <div role="tabpanel" aria-labelledby={prefix + "-notes"} hidden={tab !== "notes"}>
          <QuestionNotes store={store} id={id} question={question} />
        </div>
      )}
    </>
  );
}
