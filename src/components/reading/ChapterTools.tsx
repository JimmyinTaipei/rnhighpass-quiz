"use client";

import dynamic from "next/dynamic";
import { ArrowUpRight, NotebookPen, Star } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { FavoriteButton } from "@/components/favorites/FavoriteButton";
import { DiscardDraftDialog } from "@/components/notes/DraftGuards";
import { takeNoteReturn } from "@/components/notes/login-return";
import { useChapterKbNotes, type Store } from "@/components/notes/NotesProvider";
import { Sheet, useToast } from "@/components/ui/overlays";
import { FOCUS, IconButton, Notice } from "@/components/ui/primitives";
import { useViewer } from "@/components/viewer/ViewerProvider";
import type { KbPromptInput } from "@/lib/ai/kb-prompt";
import { chapterFavoriteTarget } from "@/lib/knowledge-favorites";
import { permissions } from "@/lib/notes/permissions";

const TargetNotes = dynamic(() => import("@/components/notes/QuestionNotes"), {
  loading: () => <p className="py-4 text-ui text-ink-muted">讀取筆記中…</p>,
});

const EXCLUDED_AI_SELECTOR =
  "table,figure,.kb-table-block,.kb-questions,.kb-embed,[data-hl-exclude],dialog,button,summary,textarea,input,[contenteditable]";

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

interface ActiveNote {
  source: string;
  title: string;
  articleTitle?: string;
  aiInput?: KbPromptInput;
}

type PendingAction = { kind: "close" } | ({ kind: "switch" } & ActiveNote);

interface ChapterToolsContextValue {
  preview: boolean;
  store: Store | null;
  openNote: (source: string, title: string, articleTitle?: string) => void;
  isPreviewFavorite: (target: string) => boolean;
  togglePreviewFavorite: (target: string, label: string) => void;
}

const ChapterToolsContext = createContext<ChapterToolsContextValue | null>(null);

export function ChapterToolsProvider({
  preview,
  children,
}: {
  preview: boolean;
  children: ReactNode;
}) {
  const viewer = useViewer();
  const toast = useToast();
  const canAsk = !preview && permissions(viewer).canUseAiScope("kb");
  const { store, kb } = useChapterKbNotes(preview);
  const [previewFavs, setPreviewFavs] = useState<Set<string>>(() => new Set());
  const [active, setActive] = useState<{ store: Store; target: ActiveNote } | null>(null);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);

  useSyncExternalStore(store?.subscribe ?? noopSubscribe, store?.snapshot ?? zero, zero);

  const current = store && kb && active?.store === store ? active.target : null;

  const openNote = useCallback(
    (source: string, title: string, articleTitle?: string) => {
      if (!store || !kb || busy) return;
      if (current?.source === source) return;
      let aiInput: KbPromptInput | undefined;
      if (canAsk && source.includes("#")) {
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
      setActive({ store, target: next });
    },
    [store, kb, busy, current, canAsk, dirty],
  );

  // 訪客在章節頁點筆記並登入返回後，自動重新打開同一個知識庫原段落筆記抽屜
  useEffect(() => {
    if (preview || !kb || !store || store.owner === "guest") return;
    const frame = requestAnimationFrame(() => {
      const id = takeNoteReturn("kb", (value) => value.includes("#"));
      if (!id) return;
      const host = document.querySelector<HTMLElement>(`[data-source-target="${CSS.escape(id)}"]`);
      const title = host?.dataset.sourceTitle ?? id.split("#")[1] ?? id;
      const articleTitle = host?.dataset.sourceArticle;
      if (host) host.scrollIntoView({ block: "start" });
      openNote(id, title, articleTitle);
    });
    return () => cancelAnimationFrame(frame);
  }, [preview, kb, store, openNote]);

  const requestClose = useCallback(() => {
    if (busy) return;
    if (dirty) {
      setPendingAction({ kind: "close" });
      return;
    }
    setActive(null);
  }, [busy, dirty]);

  const isPreviewFavorite = useCallback(
    (target: string) => previewFavs.has(target),
    [previewFavs],
  );

  const togglePreviewFavorite = useCallback(
    (target: string, label: string) => {
      let added = false;
      setPreviewFavs((prev) => {
        const next = new Set(prev);
        if (next.has(target)) {
          next.delete(target);
          added = false;
        } else {
          next.add(target);
          added = true;
        }
        return next;
      });
      toast(added ? `已試標${label}（DEV 預覽不寫入帳號）` : `已取消試標${label}`);
    },
    [toast],
  );

  return (
    <ChapterToolsContext.Provider
      value={{
        preview,
        store: kb ? store : null,
        openNote,
        isPreviewFavorite,
        togglePreviewFavorite,
      }}
    >
      {children}
      {store && kb && (
        <>
          <Sheet open={current !== null} title="知識庫筆記" onClose={requestClose}>
            {current && (
              <div className="space-y-3 p-4">
                {preview && (
                  <Notice tone="warning">
                    DEV 預覽：筆記僅留於本頁，不會寫入帳號；正式開放後與知識庫原段落共用同一筆
                  </Notice>
                )}
                <div className="space-y-1">
                  <h3 className="text-body font-semibold text-ink-strong">{current.title}</h3>
                  <a
                    href={sourceLearnHref(current.source)}
                    className="inline-flex items-center gap-1 text-meta text-blue-deep hover:underline"
                  >
                    原段落{current.articleTitle ? ` · 〈${current.articleTitle}〉` : ""}
                    <ArrowUpRight size={14} aria-hidden />
                  </a>
                </div>
                <TargetNotes
                  key={store.owner + ":" + current.source}
                  type="kb"
                  store={store}
                  id={current.source}
                  aiInput={current.aiInput}
                  onDirtyChange={setDirty}
                  onBusyChange={setBusy}
                />
              </div>
            )}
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
              else if (action?.kind === "switch") {
                setActive({
                  store,
                  target: {
                    source: action.source,
                    title: action.title,
                    articleTitle: action.articleTitle,
                    aiInput: action.aiInput,
                  },
                });
              }
            }}
          />
        </>
      )}
    </ChapterToolsContext.Provider>
  );
}

function PreviewFavoriteButton({
  target,
  label,
  size = 18,
  className = "",
}: {
  target: string;
  label: string;
  size?: number;
  className?: string;
}) {
  const ctx = useContext(ChapterToolsContext);
  if (!ctx) return null;
  const active = ctx.isPreviewFavorite(target);
  const actionLabel = active ? `取消收藏${label}` : `收藏${label}`;
  return (
    <span className="relative inline-flex">
      <button
        type="button"
        onClick={() => ctx.togglePreviewFavorite(target, label)}
        aria-pressed={active}
        aria-label={actionLabel}
        title={actionLabel}
        data-favorite-target={target}
        data-active={active || undefined}
        className={`favorite-button relative -m-2 inline-flex min-h-(--tap) min-w-(--tap) items-center justify-center rounded-btn transition-[color,opacity] duration-(--dur-fast) ${FOCUS} ${
          active ? "text-favorite" : "text-ink-muted hover:text-favorite"
        } ${className}`}
      >
        <Star size={size} fill={active ? "currentColor" : "none"} />
      </button>
    </span>
  );
}

/** 章首整章收藏星號：沿用 user_knowledge_favorites.target = chapter-<id> */
export function ChapterFavoriteButton({
  chapterId,
  preview,
}: {
  chapterId: number;
  preview: boolean;
}) {
  const target = chapterFavoriteTarget(chapterId);
  if (preview) {
    return <PreviewFavoriteButton target={target} label="這一章" size={20} className="m-0" />;
  }
  return (
    <FavoriteButton
      questionId={target}
      kind="knowledge"
      label="這一章"
      size={20}
      className="m-0"
    />
  );
}

/** 章節頁引用段落的工具列（筆記＋星星），與知識頁段落（CollapsibleSection）同順序、同掛在 kb＋slug#anchor */
export function ChapterPassageActions({
  source,
  title,
  articleTitle,
  preview,
}: {
  source: string;
  title: string;
  articleTitle?: string;
  preview: boolean;
}) {
  const ctx = useContext(ChapterToolsContext);
  useSyncExternalStore(ctx?.store?.subscribe ?? noopSubscribe, ctx?.store?.snapshot ?? zero, zero);
  const count = ctx?.store?.count("kb", source) ?? 0;

  return (
    <div className="kb-section-actions flex shrink-0 items-center gap-3 sm:gap-4">
      {ctx?.store && (
        <IconButton
          aria-haspopup="dialog"
          label={title + "的段落筆記" + (count ? "，" + count + " 則" : "")}
          data-note-target={source}
          className={`-m-1.5 ${count ? "text-subj-deep" : "text-ink-muted hover:text-subj-deep"}`}
          onClick={(event) => {
            event.currentTarget.focus({ preventScroll: true });
            ctx.openNote(source, title, articleTitle);
          }}
        >
          <NotebookPen size={17} aria-hidden />
          {count > 0 && (
            <span
              className="absolute top-1.5 right-1.5 size-2.5 rounded-full bg-subj-deep ring-2 ring-card"
              aria-hidden
            />
          )}
        </IconButton>
      )}
      {preview ? (
        <PreviewFavoriteButton
          target={source}
          label="這一段"
          size={18}
          className="kb-content-favorite"
        />
      ) : (
        <FavoriteButton
          questionId={source}
          kind="knowledge"
          label="這一段"
          className="kb-content-favorite"
        />
      )}
    </div>
  );
}
