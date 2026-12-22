"use client";

import { takeNoteReturn } from "./login-return";
import { NotebookPen, Plus } from "lucide-react";
import { useEffect, createContext, useCallback, useContext, useMemo, useId, useState, useSyncExternalStore, type ReactNode } from "react";
import { useViewer } from "@/components/viewer/ViewerProvider";
import { permissions } from "@/lib/notes/permissions";
import type { KbPromptInput, KbSelectionInput } from "@/lib/ai/kb-prompt";
import { sectionPromptInput } from "./highlight-dom";
import { serializeNote } from "@/lib/notes/format";
import { tablePairKey } from "@/lib/table-pairs";
import type { TocNode } from "@/components/learn/toc";
import { Sheet } from "@/components/ui/overlays";
import { Segmented } from "@/components/ui/controls";
import { Button, IconButton, ListCard, ListRow, Notice } from "@/components/ui/primitives";
import { lazyPart } from "@/components/ui/lazy-part";
import { DiscardDraftDialog } from "./DraftGuards";
import { usePageNotes, type Store } from "./NotesProvider";

const TargetNotes = lazyPart(() => import("./QuestionNotes").then((m) => m.default), <p>讀取筆記中…</p>);

function NoteButton({ label, count, open }: { label: string; count: number; open: (button: HTMLButtonElement) => void }) {
  return (
    <Button
      variant="plain" icon={NotebookPen} aria-haspopup="dialog"
      aria-label={label + (count ? "，已有筆記" : "")}
      onClick={event => { event.currentTarget.focus({ preventScroll: true }); open(event.currentTarget); }}
    >
      筆記{count > 0 && <span className="size-2.5 shrink-0 rounded-full bg-blue-deep" aria-hidden />}
    </Button>
  );
}

type Section = { id: string; title: string };
function flatten(toc: TocNode[]): Section[] {
  return toc.flatMap(node => [{ id: node.id, title: node.title }, ...flatten(node.children)]);
}

type SelectedText = Pick<KbSelectionInput, "selection" | "context">;
type ArticleActions = {
  store: Store;
  slug: string;
  open: (id: string, draft?: string, selected?: SelectedText) => void;
  noteTarget: (section: string) => string;
  total: number;
};
const ArticleContext = createContext<ArticleActions | null>(null);

export function useHighlightNotes() {
  const ctx = useContext(ArticleContext);
  if (!ctx || ctx.store.owner === "guest") return null;
  const quote = (section: string, text: string) => {
    const draft = serializeNote([{ prefix: "> ", runs: [{ text }] }]) + "\n";
    ctx.open(ctx.noteTarget(section), draft);
  };
  const askFor = (section: string) => {
    const target = ctx.noteTarget(section);
    if (target === ctx.slug) return;
    return (selected: SelectedText) => ctx.open(target, undefined, selected);
  };
  return { quote, askFor, adjustUsage: ctx.store.adjustUsage };
}

export function ArticleNoteButton() {
  const ctx = useContext(ArticleContext);
  if (!ctx) return null;
  return <NoteIcon label="文章筆記" count={ctx.total} open={() => ctx.open(ctx.slug)} />;
}

export function SectionNoteButton({ id, title }: Section) {
  const ctx = useContext(ArticleContext);
  if (!ctx) return null;
  const target = ctx.slug + "#" + id;
  const count = ctx.store.count("kb", target);
  return (
    <NoteIcon
      label={title + "的段落筆記" + (count ? "，" + count + " 則" : "")}
      count={count}
      open={() => ctx.open(target)}
      className="-m-1.5"
    />
  );
}

export function NoteIcon({
  label,
  count,
  open,
  className,
  tone = "blue",
  dataNoteTarget,
}: {
  label: string;
  count: number;
  open: () => void;
  className?: string;
  tone?: "blue" | "subject";
  dataNoteTarget?: string;
}) {
  const activeText = tone === "subject" ? "text-subj-deep" : "text-blue-deep";
  const dotBg = tone === "subject" ? "bg-subj-deep" : "bg-blue-deep";
  return (
    <IconButton
      aria-haspopup="dialog"
      label={label}
      data-note-target={dataNoteTarget}
      className={`${className ?? ""} ${count ? activeText : "text-ink-muted"}`}
      onClick={event => {
        event.currentTarget.focus({ preventScroll: true });
        open();
      }}
    >
      <NotebookPen size={17} aria-hidden />
      {count > 0 && <span className={`absolute top-1.5 right-1.5 size-2.5 rounded-full ${dotBg} ring-2 ring-card`} aria-hidden />}
    </IconButton>
  );
}

type DrawerTarget = { id: string; draft?: string; aiInput?: KbPromptInput };
type PendingDrawerAction = { kind: "close" } | ({ kind: "switch" } & DrawerTarget);

export function ArticleNotes({ slug, toc, children }: { slug: string; toc: TocNode[]; children: ReactNode }) {
  const contentId = useId();
  const canAsk = permissions(useViewer()).canUseAiScope("kb");
  const { kb, table, store } = usePageNotes("kb", slug);
  const sections = useMemo(() => flatten(toc), [toc]);
  const [selection, select] = useState<DrawerTarget & { store: Store }>();
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingDrawerAction | null>(null);
  const active = store && kb && selection?.store === store ? selection.id : undefined;
  // 保持下方文章樹穩定，身分確認後不重掛題卡。
  useSyncExternalStore(store?.subscribe ?? noopSubscribe, store?.snapshot ?? zero, zero);
  const ready = store?.summaryState() === "success";
  const marked = store && kb && ready ? sections.filter(s => store.count("kb", slug + "#" + s.id)) : [];
  const unmarked = store && kb && ready ? sections.filter(s => !store.count("kb", slug + "#" + s.id)) : [];
  const total = store ? marked.reduce((sum, s) => sum + store.count("kb", slug + "#" + s.id), store.count("kb", slug)) : 0;

  const requestSwitch = useCallback((id: string, draft?: string, selected?: SelectedText) => {
    if (!store || busy) return;
    if (active === id) return;
    const section = canAsk && sections.find(s => slug + "#" + s.id === id);
    const article = section && document.getElementById(contentId)?.querySelector("article");
    let aiInput: KbPromptInput | undefined;
    if (section && article) {
      aiInput = selected
        ? { kind: "kb_selection", articleTitle: article.querySelector("header h1")?.textContent ?? "", sectionTitle: section.title, ...selected }
        : sectionPromptInput(article, section.id, section.title);
    }
    if (active !== undefined && dirty) {
      setPendingAction({ kind: "switch", id, draft, aiInput });
      return;
    }
    select({ store, id, draft, aiInput });
  }, [store, busy, active, dirty, canAsk, sections, slug, contentId]);

  useEffect(() => {
    if (!kb || !store || store.owner === "guest") return;
    const frame = requestAnimationFrame(() => {
      const id = takeNoteReturn("kb", value => value === slug || sections.some(s => slug + "#" + s.id === value));
      if (!id) return;
      const section = id.split("#")[1];
      if (section) document.getElementById(section)?.scrollIntoView();
      requestSwitch(id);
    });
    return () => cancelAnimationFrame(frame);
  }, [kb, store, slug, sections, requestSwitch]);

  const requestClose = useCallback(() => {
    if (busy) return;
    if (dirty) {
      setPendingAction({ kind: "close" });
      return;
    }
    select(undefined);
  }, [busy, dirty]);

  function noteTarget(section: string) {
    if (sections.some(s => s.id === section)) return slug + "#" + section;
    // 合併進重點摘要的常考點不在目錄。頁首與已刪段落則回整篇。
    return section === "exam-points" && sections.some(s => s.id === "summary") ? slug + "#summary" : slug;
  }
  const actions = kb && store ? { store, slug, total, open: requestSwitch, noteTarget } : null;
  const current = sections.find(s => slug + "#" + s.id === active);

  return (
    <ArticleContext.Provider value={actions}>
      <TableContext.Provider value={table ? store : null}>
        <div id={contentId} className="contents">{children}</div>
      </TableContext.Provider>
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
                  key={actions.store.owner + ":" + active}
                  type="kb"
                  store={actions.store}
                  id={active}
                  initialQuote={selection?.draft}
                  aiInput={selection?.aiInput}
                  openAiSignal={selection?.aiInput?.kind === "kb_selection" ? 1 : 0}
                  onDirtyChange={setDirty}
                  onBusyChange={setBusy}
                />
              ) : !ready ? (
                actions.store.summaryState() === "error" ? (
                  <div role="alert">
                    無法讀取段落筆記摘要，請確認網路連線
                    <Button onClick={() => actions.store.retrySummary()}>重新讀取</Button>
                  </div>
                ) : <p role="status">讀取段落筆記中…</p>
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
          <DiscardDraftDialog
            open={pendingAction !== null}
            description={
              pendingAction?.kind === "close"
                ? "關閉後，剛才編輯的內容將會遺失"
                : "切換後，剛才編輯的內容將會遺失"
            }
            onKeep={() => setPendingAction(null)}
            onDiscard={() => {
              const action = pendingAction;
              setPendingAction(null);
              setDirty(false);
              if (action?.kind === "close") select(undefined);
              else if (action?.kind === "switch") select({ store: actions.store, id: action.id, draft: action.draft, aiInput: action.aiInput });
            }}
          />
        </>
      )}
    </ArticleContext.Provider>
  );
}

const zero = () => 0;
const noopSubscribe = () => () => {};

const TableContext = createContext<Store | null>(null);

export function TableNotesProvider({ store, children }: { store: Store | null; children: ReactNode }) {
  return <TableContext.Provider value={store}>{children}</TableContext.Provider>;
}

export function useTableNotesEnabled() {
  return !!useContext(TableContext);
}

export function TableNoteButton({ id, title }: Section) {
  const store = useContext(TableContext);
  return store ? <TableDrawer key={store.owner} store={store} id={tablePairKey(id)} title={title} iconOnly /> : null;
}

// 限定觸發按鈕所屬的表格，避免把同頁其他表格、DEV 表單或筆記內容帶入。
function tablePromptInput(button: HTMLButtonElement, id: string, tableTitle: string): KbPromptInput | undefined {
  const host = button.closest<HTMLElement>("[data-note-table]");
  const grid = host?.querySelector<HTMLTableElement>("table[data-note-grid]");
  if (!grid || !grid.dataset.noteGrid || tablePairKey(grid.dataset.noteGrid) !== id) return;
  const cells = (row: HTMLTableRowElement) => Array.from(row.cells, cell => {
    const copy = cell.cloneNode(true) as HTMLElement;
    copy.querySelectorAll("button, dialog, input, textarea, [contenteditable]").forEach(el => el.remove());
    copy.querySelectorAll("br").forEach(br => br.replaceWith("\n"));
    return copy.textContent.trim();
  });
  const head = grid.tHead?.rows[0];
  const headers = head ? cells(head) : [];
  const rows = Array.from(grid.rows).filter(row => row !== head).map(cells);
  if (!rows.length) return;
  const articleTitle = grid.dataset.sourceArticle || host?.dataset.noteTable;
  return { kind: "table", tableTitle, articleTitle, table: { headers, rows } };
}

function TableDrawer({ store, id, title, iconOnly = false }: Section & { store: Store; iconOnly?: boolean }) {
  useSyncExternalStore(store.subscribe, store.snapshot, zero);
  const [open, setOpen] = useState(false);
  const canAsk = permissions(useViewer()).canUseAiScope("table");
  const [aiInput, setAiInput] = useState<KbPromptInput>();
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  const [container, setContainer] = useState<HTMLDialogElement | null>(null);
  const count = store.count("table", id);

  const requestClose = useCallback(() => {
    if (busy) return;
    if (dirty) {
      setConfirmClose(true);
      return;
    }
    setOpen(false);
  }, [busy, dirty]);

  const openFrom = (button: HTMLButtonElement) => {
    setContainer(button.closest("dialog"));
    setAiInput(canAsk ? tablePromptInput(button, id, title) : undefined);
    setOpen(true);
  };

  return (
    <>
      {iconOnly ? (
        <IconButton
          aria-haspopup="dialog"
          label={"表格筆記｜" + title + (count ? "，" + count + " 則" : "")}
          className={count ? "text-blue-deep" : "text-ink-muted hover:text-blue-deep"}
          onClick={(event) => {
            event.currentTarget.focus({ preventScroll: true });
            openFrom(event.currentTarget);
          }}
        >
          <NotebookPen size={18} aria-hidden />
          {count > 0 && <span className="absolute top-1.5 right-1.5 size-2.5 rounded-full bg-blue-deep ring-2 ring-card" aria-hidden />}
        </IconButton>
      ) : (
        <NoteButton label={"表格筆記｜" + title} count={count} open={openFrom} />
      )}
      <Sheet
        open={open}
        title="表格筆記"
        container={container}
        onClose={requestClose}
      >
        <div className="space-y-3 p-4">
          {store.preview && (
            <Notice tone="warning">
              DEV 預覽：筆記僅留於本頁，不會寫入帳號；正式開放後與知識庫原表共用同一筆
            </Notice>
          )}
          <h3 className="text-body font-semibold">{title}</h3>
          <TargetNotes
            key={id}
            type="table"
            aiInput={store.preview ? undefined : aiInput}
            store={store}
            id={id}
            onDirtyChange={setDirty}
            onBusyChange={setBusy}
          />
        </div>
      </Sheet>
      <DiscardDraftDialog
        open={confirmClose}
        description="關閉後，剛才編輯的內容將會遺失"
        onKeep={() => setConfirmClose(false)}
        onDiscard={() => {
          setConfirmClose(false);
          setDirty(false);
          setOpen(false);
        }}
      />
    </>
  );
}

export function StandaloneTableNotes({ id, title }: Section) {
  const target = tablePairKey(id);
  const { store } = usePageNotes("table", target);
  return store ? <TableDrawer key={store.owner + ":" + target} store={store} id={target} title={title} /> : null;
}
