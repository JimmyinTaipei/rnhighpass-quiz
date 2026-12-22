"use client";

import Link from "next/link";
import { ArrowUpRight, BookOpen } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { PreviewFavoritesProvider } from "@/components/favorites/FavoritesProvider";
import { KnowledgeHeaderToolbar, KnowledgeSectionActions } from "@/components/learn/KnowledgeToolbars";
import { DiscardDraftDialog } from "@/components/notes/DraftGuards";
import { takeNoteReturn } from "@/components/notes/login-return";
import { NotesProvider, useChapterKbNotes, type Store } from "@/components/notes/NotesProvider";
import { NoteIcon, TableNotesProvider } from "@/components/notes/TargetNotesDrawer";
import { ReportPreviewProvider } from "@/components/report/ReportButton";
import { Sheet } from "@/components/ui/overlays";
import { Button, ListCard, ListRow, Notice } from "@/components/ui/primitives";
import { lazyPart } from "@/components/ui/lazy-part";
import { useViewer } from "@/components/viewer/ViewerProvider";
import type { KbPromptInput } from "@/lib/ai/kb-prompt";
import { chapterFavoriteTarget, parseChapterSectionTarget } from "@/lib/knowledge-favorites";
import { permissions } from "@/lib/notes/permissions";

const TargetNotes = lazyPart(
  () => import("@/components/notes/QuestionNotes").then((m) => m.default),
  <p className="py-4 text-ui text-ink-muted">讀取筆記中…</p>,
);

const EXCLUDED_AI_SELECTOR =
  "table,figure,.kb-table-block,.kb-questions,.kb-embed,[data-hl-exclude],dialog,button,summary,textarea,input,[contenteditable]";

const PREVIEW_NOTES_DEMO = {
  state: "quiz",
  notes: [],
  usage: { quota: 1_048_576, max: 8_192, bytes: 0, count: 0 },
};

const zero = () => 0;
const noopSubscribe = () => () => {};

function sourceLearnHref(source: string) {
  const [slug, anchor] = source.split("#");
  return "/learn/" + encodeURIComponent(slug) + (anchor ? "#" + encodeURIComponent(anchor) : "");
}

function extractPassageText(source: string): string {
  const host = document.querySelector<HTMLElement>(`[data-source-target="${CSS.escape(source)}"]`);
  if (!host) return "";
  const parts: string[] = [];
  for (const prose of host.querySelectorAll<HTMLElement>(".kb-prose")) {
    if (prose.closest(EXCLUDED_AI_SELECTOR)) continue;
    const copy = prose.cloneNode(true) as HTMLElement;
    copy.querySelectorAll(EXCLUDED_AI_SELECTOR).forEach((el) => el.remove());
    const text = copy.textContent.replace(/\s+/g, " ").trim();
    if (text) parts.push(text);
  }
  return parts.join("\n");
}

export interface ChapterPassageRef {
  source: string;
  title: string;
  articleTitle?: string;
}

interface ActiveNote extends ChapterPassageRef {
  aiInput?: KbPromptInput;
}

type DrawerState =
  | { kind: "overview" }
  | { kind: "target"; target: ActiveNote };

type PendingAction =
  | { kind: "close" }
  | { kind: "overview" }
  | ({ kind: "switch" } & ActiveNote);

interface ChapterToolsContextValue {
  preview: boolean;
  store: Store | null;
  passages: ChapterPassageRef[];
  openNote: (source: string, title: string, articleTitle?: string) => void;
}

const ChapterToolsContext = createContext<ChapterToolsContextValue | null>(null);

export function ChapterToolsProvider({
  preview,
  passages,
  chapterId,
  title,
  children,
}: {
  preview: boolean;
  passages: ChapterPassageRef[];
  chapterId: number;
  title: string;
  children: ReactNode;
}) {
  const viewer = useViewer();
  const canAsk = !preview && permissions(viewer).canUseAiScope("kb");
  const chapterTarget = chapterFavoriteTarget(chapterId);
  // 看考題不預取段落摘要，第一次開啟筆記才使用原本的筆記服務。
  const { store, kb, table } = useChapterKbNotes(preview, passages.length > 0);
  const [active, setActive] = useState<{ store: Store; state: DrawerState } | null>(null);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);

  useSyncExternalStore(store?.subscribe ?? noopSubscribe, store?.snapshot ?? zero, zero);

  const current = store && kb && active?.store === store ? active.state : null;

  const openNote = useCallback(
    (source: string, title: string, articleTitle?: string) => {
      if (!store || !kb || busy) return;
      if (current?.kind === "target" && current.target.source === source) return;
      let aiInput: KbPromptInput | undefined;
      if (canAsk && source.includes("#") && !parseChapterSectionTarget(source)) {
        const sectionText = extractPassageText(source);
        if (sectionText) {
          aiInput = {
            kind: "kb_section",
            articleTitle: articleTitle ?? "",
            sectionTitle: title,
            sectionText,
          };
        }
      }
      const next: ActiveNote = { source, title, articleTitle, aiInput };
      if (current && dirty) {
        setPendingAction({ kind: "switch", ...next });
        return;
      }
      setActive({ store, state: { kind: "target", target: next } });
    },
    [store, kb, busy, current, canAsk, dirty],
  );

  const openOverview = useCallback(() => {
    if (!store || !kb || busy) return;
    if (current?.kind === "overview") return;
    if (current && dirty) {
      setPendingAction({ kind: "overview" });
      return;
    }
    setActive({ store, state: { kind: "overview" } });
  }, [store, kb, busy, current, dirty]);

  // 訪客在章節頁點筆記並登入返回後，自動重新打開同一個知識庫原段落筆記抽屜
  useEffect(() => {
    if (preview || !kb || !store || store.owner === "guest") return;
    const frame = requestAnimationFrame(() => {
      const id = takeNoteReturn("kb", (value) =>
        value === chapterTarget || (parseChapterSectionTarget(value)
          ? passages.some(p => p.source === value) : value.includes("#")));
      if (!id) return;
      if (id === chapterTarget) return openNote(id, title);
      const section = passages.find(p => p.source === id);
      if (section && parseChapterSectionTarget(id)) return openNote(id, section.title);
      const host = document.querySelector<HTMLElement>(`[data-source-target="${CSS.escape(id)}"]`);
      const passageTitle = host?.dataset.sourceTitle ?? id.split("#")[1] ?? id;
      const articleTitle = host?.dataset.sourceArticle;
      if (host) host.scrollIntoView({ block: "start" });
      openNote(id, passageTitle, articleTitle);
    });
    return () => cancelAnimationFrame(frame);
  }, [preview, kb, store, openNote, chapterTarget, title, passages]);

  const requestClose = useCallback(() => {
    if (busy) return;
    if (dirty) {
      setPendingAction({ kind: "close" });
      return;
    }
    setActive(null);
  }, [busy, dirty]);

  const ready = store?.summaryState() === "success";
  const marked = store && kb && ready ? passages.filter((p) => store.count("kb", p.source) > 0) : [];
  const unmarked = store && kb && ready ? passages.filter((p) => !store.count("kb", p.source)) : [];

  const inner = (
    <TableNotesProvider store={table ? store : null}>
      <ChapterToolsContext.Provider
        value={{
          preview,
          store: kb ? store : null,
          passages,
          openNote,
        }}
      >
        {children}
        {store && kb && (
          <>
            <Sheet open={current !== null} title={current?.kind === "target" && current.target.source === chapterTarget ? "本章筆記" : "本章段落筆記"} onClose={requestClose}>
              {current?.kind === "target" ? (
                <div className="space-y-3 p-4">
                  {preview && (
                    <Notice tone="warning">
                      DEV 預覽：筆記僅留於本頁，不會寫入帳號；正式版的引用段落筆記與原篇共用
                    </Notice>
                  )}
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 space-y-1">
                      <h3 className="text-body font-semibold text-ink-strong">{current.target.title}</h3>
                      {current.target.source !== chapterTarget && !parseChapterSectionTarget(current.target.source) && <a
                        href={sourceLearnHref(current.target.source)}
                        className="inline-flex items-center gap-1 text-meta text-blue-deep hover:underline"
                      >
                        原段落{current.target.articleTitle ? ` · 〈${current.target.articleTitle}〉` : ""}
                        <ArrowUpRight size={14} aria-hidden />
                      </a>}
                    </div>
                    {passages.length > 0 && (
                      <Button variant="plain" disabled={busy} onClick={openOverview}>
                        段落筆記總覽
                      </Button>
                    )}
                  </div>
                  <TargetNotes
                    key={store.owner + ":" + current.target.source}
                    type="kb"
                    store={store}
                    id={current.target.source}
                    aiInput={current.target.aiInput}
                    onDirtyChange={setDirty}
                    onBusyChange={setBusy}
                  />
                </div>
              ) : current?.kind === "overview" ? (
                <div className="space-y-3 p-4">
                  {preview && (
                    <Notice tone="warning">
                      DEV 預覽：筆記僅留於本頁，不會寫入帳號；正式版的引用段落筆記與原篇共用
                    </Notice>
                  )}
                  {!ready ? (
                    store.summaryState() === "error" ? (
                      <div role="alert" className="space-y-2 text-ui text-ink">
                        <p>無法讀取段落筆記摘要，請確認網路連線</p>
                        <Button onClick={() => store.retrySummary()}>重新讀取</Button>
                      </div>
                    ) : (
                      <p role="status" className="text-ui text-ink-muted">讀取段落筆記中…</p>
                    )
                  ) : (
                    <div className="space-y-3">
                      <Button variant="plain" onClick={() => openNote(chapterTarget, title)}>回本章筆記</Button>
                      <p className="text-ui text-ink-muted">
                        和知識頁原文共用同一份筆記
                      </p>
                      {marked.length > 0 && (
                        <ListCard label="有筆記的段落">
                          {marked.map((p) => (
                            <ListRow
                              key={p.source}
                              title={parseChapterSectionTarget(p.source) ? "本節 · " + p.title : p.title}
                              meta={`${store.count("kb", p.source)} 則`}
                              onClick={() => openNote(p.source, p.title, p.articleTitle)}
                            />
                          ))}
                        </ListCard>
                      )}
                      {unmarked.length > 0 && (
                        <ListCard label={marked.length ? "其他段落" : "所有段落"}>
                          {unmarked.map((p) => (
                            <ListRow
                              key={p.source}
                              title={parseChapterSectionTarget(p.source) ? "本節 · " + p.title : p.title}
                              meta="新增筆記"
                              onClick={() => openNote(p.source, p.title, p.articleTitle)}
                            />
                          ))}
                        </ListCard>
                      )}
                    </div>
                  )}
                </div>
              ) : null}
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
                if (action?.kind === "close") setActive(null);
                else if (action?.kind === "overview") setActive({ store, state: { kind: "overview" } });
                else if (action?.kind === "switch") {
                  setActive({
                    store,
                    state: {
                      kind: "target",
                      target: {
                        source: action.source,
                        title: action.title,
                        articleTitle: action.articleTitle,
                        aiInput: action.aiInput,
                      },
                    },
                  });
                }
              }}
            />
          </>
        )}
      </ChapterToolsContext.Provider>
    </TableNotesProvider>
  );

  if (!preview) return inner;

  // DEV 預覽隔離層：沿用正式元件（FavoriteButton、ReportButton、QuestionCard、Explanation、ScrollableTable），
  // 但全部鎖在記憶體內，不打 Supabase／D1／留言 API，也不寫入瀏覽器儲存區（DATA-2）。
  return (
    <ReportPreviewProvider>
      <PreviewFavoritesProvider>
        <NotesProvider demo={PREVIEW_NOTES_DEMO}>{inner}</NotesProvider>
      </PreviewFavoritesProvider>
    </ReportPreviewProvider>
  );
}

/** 章首整行工具列：與知識頁頁首共用 KnowledgeHeaderToolbar（建議改進＋本章筆記＋整章星星） */
export function ChapterHeaderToolbar({
  chapterId,
  title,
  className = "mt-1 mb-3",
}: {
  chapterId: number;
  title: string;
  className?: string;
}) {
  const ctx = useContext(ChapterToolsContext);
  useSyncExternalStore(ctx?.store?.subscribe ?? noopSubscribe, ctx?.store?.snapshot ?? zero, zero);
  const target = chapterFavoriteTarget(chapterId);
  const totalNotes = ctx?.store?.count("kb", target) ?? 0;

  return (
    <KnowledgeHeaderToolbar
      reportTargetLabel={`章節頁「${title}」`}
      reportPagePath={`/chapters/${chapterId}`}
      noteButton={
        ctx?.store ? (
          <NoteIcon
            dataNoteTarget={target}
            label="本章筆記"
            count={totalNotes}
            tone="subject"
            open={() => ctx.openNote(target, title)}
          />
        ) : null
      }
      favoriteTarget={target}
      favoriteLabel="這一章"
      className={className}
    />
  );
}

/** 標題用本章節點，引用段落沿用知識頁原鍵。 */
export function ChapterPassageActions({
  sectionId,
  source,
  title,
  articleTitle,
}: {
  sectionId?: string;
  source: string;
  title: string;
  articleTitle?: string;
}) {
  const ctx = useContext(ChapterToolsContext);
  useSyncExternalStore(ctx?.store?.subscribe ?? noopSubscribe, ctx?.store?.snapshot ?? zero, zero);
  const section = parseChapterSectionTarget(source);
  const count = ctx?.store?.count("kb", source) ?? 0;

  return (
    <KnowledgeSectionActions
      canFavorite
      reportTargetLabel={`段落「${title}」`}
      reportPagePath={section && sectionId ? `/chapters/${section.chapterId}#${sectionId}` : sourceLearnHref(source)}
      noteButton={
        ctx?.store ? (
          <NoteIcon
            label={title + "的段落筆記" + (count ? "，" + count + " 則" : "")}
            count={count}
            tone="subject"
            dataNoteTarget={source}
            className="-m-1.5"
            open={() => ctx.openNote(source, title, articleTitle)}
          />
        ) : null
      }
      favoriteTarget={source}
      favoriteLabel={section ? "這一節" : "這一段"}
    />
  );
}

export function ChapterHeading({ chapterId, title, subjectId, subjectName, badge, readerHref, children }: {
  chapterId: number;
  title: string;
  subjectId: string;
  subjectName: string;
  badge?: ReactNode;
  readerHref?: string;
  children?: ReactNode;
}) {
  const Anchor = useContext(ChapterToolsContext)?.preview ? "a" : Link;
  return (
    <div data-chapter-heading="" className="mb-4 flex flex-col gap-x-3 gap-y-1 md:flex-row md:items-start">
      <div className="min-w-0 flex-1">
        <h1 className="flex items-start gap-2 text-hero font-bold text-subj-deep">
          <BookOpen aria-hidden className="mt-1.5 shrink-0 text-subj-accent" />
          <span className="min-w-0">{title}</span>
        </h1>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-ui text-ink-muted">
          <Anchor href={`/subjects/${encodeURIComponent(subjectId)}`} className="relative after:absolute after:-inset-y-1.5 after:inset-x-0 after:content-[''] hover:text-subj-deep">
            科目・{subjectName}
          </Anchor>
          {readerHref && <Link href={readerHref} className="relative after:absolute after:-inset-y-1.5 after:inset-x-0 after:content-[''] inline-flex items-center gap-1 font-medium text-subj-deep hover:underline">
            <BookOpen size={15} aria-hidden />讀本章
          </Link>}
          {badge}
        </div>
      </div>
      <div className="shrink-0 self-end md:self-start">
        <ChapterHeaderToolbar chapterId={chapterId} title={title} className="" />
        {children}
      </div>
    </div>
  );
}
