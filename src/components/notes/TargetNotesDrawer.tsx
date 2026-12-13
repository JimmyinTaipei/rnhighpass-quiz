"use client";

import dynamic from "next/dynamic";
import { NotebookPen, Plus } from "lucide-react";
import { createContext, useCallback, useContext, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { tablePairKey } from "@/lib/table-pairs";
import type { TocNode } from "@/components/learn/toc";
import { Dialog, Sheet } from "@/components/ui/overlays";
import { Segmented } from "@/components/ui/controls";
import { Button, IconButton, ListCard, ListRow } from "@/components/ui/primitives";
import { usePageNotes, type Store } from "./NotesProvider";

const TargetNotes = dynamic(() => import("./QuestionNotes"), { loading: () => <p>讀取筆記中…</p> });

function NoteButton({ label, count, open }: { label: string; count: number; open: (button: HTMLButtonElement) => void }) {
  return (
    <Button
      variant="plain" icon={NotebookPen} aria-haspopup="dialog"
      aria-label={label + (count ? "，已有筆記" : "")}
      onClick={event => { event.currentTarget.focus({ preventScroll: true }); open(event.currentTarget); }}
    >
      筆記{count > 0 && <span className="size-2 rounded-full bg-blue-accent" aria-hidden />}
    </Button>
  );
}

type Section = { id: string; title: string };
function flatten(toc: TocNode[]): Section[] {
  return toc.flatMap(node => [{ id: node.id, title: node.title }, ...flatten(node.children)]);
}

type ArticleActions = { store: Store; slug: string; open: (id: string) => void; total: number };
const ArticleContext = createContext<ArticleActions | null>(null);

export function ArticleNoteButton() {
  const ctx = useContext(ArticleContext);
  if (!ctx) return null;
  return <NoteButton label="文章筆記" count={ctx.total} open={() => ctx.open(ctx.slug)} />;
}

export function SectionNoteButton({ id, title }: Section) {
  const ctx = useContext(ArticleContext);
  if (!ctx) return null;
  const target = ctx.slug + "#" + id;
  const count = ctx.store.count("kb", target);
  return (
    <IconButton
      aria-haspopup="dialog"
      label={title + "的段落筆記" + (count ? "，" + count + " 則" : "")}
      className={"-m-1.5 " + (count ? "text-blue-deep" :
        "text-ink-muted [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/heading:opacity-100 focus-visible:opacity-100")}
      onClick={event => {
        event.currentTarget.focus({ preventScroll: true });
        ctx.open(target);
      }}
    >
      <NotebookPen size={17} aria-hidden />
      {count > 0 && <span className="absolute top-1 right-1 size-1.5 rounded-full bg-blue-accent" aria-hidden />}
    </IconButton>
  );
}

type PendingDrawerAction = { kind: "close" } | { kind: "switch"; id: string };

export function ArticleNotes({ slug, toc, children }: { slug: string; toc: TocNode[]; children: ReactNode }) {
  const { kb, table, store } = usePageNotes("kb", slug);
  const sections = useMemo(() => flatten(toc), [toc]);
  const [selection, select] = useState<{ store: Store; id: string }>();
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingDrawerAction | null>(null);
  const active = store && kb && selection?.store === store ? selection.id : undefined;
  // 保持下方文章樹穩定，身分確認後不重掛題卡。
  useSyncExternalStore(store?.subscribe ?? noopSubscribe, store?.snapshot ?? zero, zero);
  const marked = store && kb ? sections.filter(s => store.count("kb", slug + "#" + s.id)) : [];
  const unmarked = store && kb ? sections.filter(s => !store.count("kb", slug + "#" + s.id)) : [];
  const total = store ? marked.reduce((sum, s) => sum + store.count("kb", slug + "#" + s.id), store.count("kb", slug)) : 0;

  const requestSwitch = useCallback((id: string) => {
    if (!store || busy) return;
    if (active !== undefined && active !== id && dirty) {
      setPendingAction({ kind: "switch", id });
      return;
    }
    setDirty(false);
    select({ store, id });
  }, [store, busy, active, dirty]);

  const requestClose = useCallback(() => {
    if (busy) return;
    if (dirty) {
      setPendingAction({ kind: "close" });
      return;
    }
    select(undefined);
  }, [busy, dirty]);

  const actions = kb && store ? { store, slug, total, open: requestSwitch } : null;
  const current = sections.find(s => slug + "#" + s.id === active);

  return (
    <ArticleContext.Provider value={actions}>
      <TableContext.Provider value={table ? store : null}>{children}</TableContext.Provider>
      {actions && (
        <>
          <Sheet open={active !== undefined} title="知識庫筆記" onClose={requestClose}>
            <div className="space-y-3 p-4">
              <Segmented
                label="筆記範圍" value={active === slug ? "article" : "sections"}
                options={[{ value: "article", label: "整篇筆記" }, { value: "sections", label: "段落總覽" }]}
                onChange={value => requestSwitch(value === "article" ? slug : "")}
              />
              {current && (
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <h3 className="text-body font-semibold">{current.title}</h3>
                  <Button variant="plain" disabled={busy} onClick={() => requestSwitch("")}>回段落總覽</Button>
                </div>
              )}
              {active ? (
                <TargetNotes
                  key={active}
                  type="kb"
                  store={actions.store}
                  id={active}
                  onDirtyChange={setDirty}
                  onBusyChange={setBusy}
                />
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-ui text-ink-muted">
                      {sections.length
                        ? "點任一段落查看或新增該段筆記"
                        : "這篇文章沒有子段落，可直接新增整篇筆記"}
                    </p>
                    <Button variant="gray" size="md" icon={Plus} disabled={busy} onClick={() => requestSwitch(slug)}>
                      新增整篇筆記
                    </Button>
                  </div>
                  {marked.length > 0 && (
                    <ListCard label="有筆記的段落">
                      {marked.map(s => {
                        const id = slug + "#" + s.id;
                        return <ListRow key={id} title={s.title} meta={actions.store.count("kb", id) + " 則"} onClick={() => requestSwitch(id)} />;
                      })}
                    </ListCard>
                  )}
                  {unmarked.length > 0 && (
                    <ListCard label={marked.length ? "其他段落" : "所有段落"}>
                      {unmarked.map(s => {
                        const id = slug + "#" + s.id;
                        return <ListRow key={id} title={s.title} meta="新增筆記" onClick={() => requestSwitch(id)} />;
                      })}
                    </ListCard>
                  )}
                </div>
              )}
            </div>
          </Sheet>
          <Dialog
            open={pendingAction !== null}
            onClose={() => setPendingAction(null)}
            title="尚未儲存筆記"
            actions={
              <>
                <Button variant="plain" autoFocus onClick={() => setPendingAction(null)}>
                  繼續編輯
                </Button>
                <Button
                  variant="danger"
                  onClick={() => {
                    const action = pendingAction;
                    setPendingAction(null);
                    setDirty(false);
                    if (action?.kind === "close") select(undefined);
                    else if (action?.kind === "switch") select({ store: actions.store, id: action.id });
                  }}
                >
                  捨棄草稿
                </Button>
              </>
            }
          >
            {pendingAction?.kind === "close"
              ? "關閉後，剛才編輯的內容將會遺失"
              : "切換後，剛才編輯的內容將會遺失"}
          </Dialog>
        </>
      )}
    </ArticleContext.Provider>
  );
}

const zero = () => 0;
const noopSubscribe = () => () => {};

const TableContext = createContext<Store | null>(null);

export function useTableNotesEnabled() {
  return !!useContext(TableContext);
}

export function TableNoteButton({ id, title }: Section) {
  const store = useContext(TableContext);
  return store ? <TableDrawer key={store.owner} store={store} id={tablePairKey(id)} title={title} /> : null;
}

function TableDrawer({ store, id, title }: Section & { store: Store }) {
  useSyncExternalStore(store.subscribe, store.snapshot, zero);
  const [open, setOpen] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  const [container, setContainer] = useState<HTMLDialogElement | null>(null);

  const requestClose = useCallback(() => {
    if (busy) return;
    if (dirty) {
      setConfirmClose(true);
      return;
    }
    setOpen(false);
  }, [busy, dirty]);

  return (
    <>
      <NoteButton label={"表格筆記｜" + title} count={store.count("table", id)} open={button => {
        setContainer(button.closest("dialog"));
        setOpen(true);
      }} />
      <Sheet
        open={open}
        title="表格筆記"
        container={container}
        onClose={requestClose}
      >
        <div className="p-4">
          <h3 className="text-body font-semibold">{title}</h3>
          <TargetNotes
            key={id}
            type="table"
            store={store}
            id={id}
            onDirtyChange={setDirty}
            onBusyChange={setBusy}
          />
        </div>
      </Sheet>
      <Dialog
        open={confirmClose}
        onClose={() => setConfirmClose(false)}
        title="尚未儲存筆記"
        actions={
          <>
            <Button variant="plain" autoFocus onClick={() => setConfirmClose(false)}>
              繼續編輯
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                setConfirmClose(false);
                setDirty(false);
                setOpen(false);
              }}
            >
              捨棄草稿
            </Button>
          </>
        }
      >
        關閉後，剛才編輯的內容將會遺失
      </Dialog>
    </>
  );
}

export function StandaloneTableNotes({ id, title }: Section) {
  const target = tablePairKey(id);
  const { store } = usePageNotes("table", target);
  return store ? <TableDrawer key={store.owner + ":" + target} store={store} id={target} title={title} /> : null;
}
