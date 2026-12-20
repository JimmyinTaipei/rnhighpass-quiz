"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useViewer } from "@/components/viewer/ViewerProvider";
import { addHighlight, changeHighlightColor, deleteHighlight, getArticleHighlights } from "@/lib/notes/highlights-actions";
import type { ArticleHighlight as Mark, HighlightColor as Color } from "@/lib/notes/highlights-repo";
import { Dialog, useToast } from "@/components/ui/overlays";
import { Button, IconButton, Switch } from "@/components/ui/primitives";
import { selectionContext } from "@/lib/ai/kb-prompt";
import { permissions } from "@/lib/notes/permissions";
import { createAnchor, type Anchor } from "@/lib/notes/highlights-anchor";
import { useHighlightNotes } from "./TargetNotesDrawer";
import { indexArticle, locateRange, selectionAnchor } from "./highlight-dom";

const palette = {
  cream: ["奶黃", "bg-hl-cream"],
  mint: ["薄荷綠", "bg-hl-mint"],
  mist: ["霧藍", "bg-hl-mist"],
  blush: ["淡粉紅", "bg-hl-blush"],
};
const colors = Object.keys(palette) as Color[];
type Menu = { selection: Anchor | string; rect: DOMRect; editing?: Mark };
type Sections = ReturnType<typeof indexArticle>;

export function HighlightLayer({ slug }: { slug: string }) {
  const viewer = useViewer();
  const notes = useHighlightNotes();
  const rights = permissions(viewer);
  const highlight = rights.canUseNotesScope("highlight");
  const canAsk = rights.canUseAiScope("kb");
  if (viewer.loading || !viewer.userId || (!highlight && !canAsk)) return null;
  return (
    <Layer
      key={[viewer.userId, slug, highlight, canAsk].join(":")}
      slug={slug}
      owner={viewer.userId}
      highlight={highlight}
      selectionAction={canAsk ? (anchor, text, close) => {
        const ask = notes?.askFor(anchor.section_id);
        if (!ask) return null;
        return (
          <Button variant="plain" className="px-2" aria-haspopup="dialog" onClick={() => {
            close();
            ask({ selection: anchor.quote, context: selectionContext(text, anchor.start_offset, anchor.end_offset) });
          }}>問 AI</Button>
        );
      } : undefined}
    />
  );
}

function usePainting(slug: string, sections: Sections | undefined, marks: Mark[], hidden: boolean) {
  const [menu, setMenu] = useState<Menu>();
  const [orphans, setOrphans] = useState<Mark[]>([]);
  useEffect(() => {
    if (!sections) return;
    const groups = new Map((hidden ? [] : colors).map(color => [color, new Highlight()]));
    const missing: Mark[] = [];
    const placed: { range: Range; mark: Mark; anchor: Anchor }[] = [];
    for (const mark of marks) {
      const located = locateRange(slug, sections, mark);
      if (!located) { missing.push(mark); continue; }
      const { range, part, hit } = located;
      const anchor = createAnchor(slug, part, hit.start_offset, hit.end_offset, part.id);
      if (!anchor) { missing.push(mark); continue; }
      placed.push({ range, mark, anchor });
      groups.get(mark.color)?.add(range);
    }
    const frame = requestAnimationFrame(() => setOrphans(missing));
    if (!hidden) groups.forEach((value, key) => CSS.highlights.set("kb-" + key, value));

    function select() {
      const sel = document.getSelection();
      const range = sel?.rangeCount === 1 && !sel.isCollapsed ? sel.getRangeAt(0) : null;
      const selection = range && sections && selectionAnchor(slug, sections, range);
      if (selection && range) setMenu({ selection, rect: range.getBoundingClientRect() });
      else setMenu(prev => prev?.editing && !range ? prev : undefined);
    }
    function edit(event: MouseEvent) {
      if (hidden || !document.getSelection()?.isCollapsed || !(event.target instanceof Element) ||
        !event.target.closest(".kb-prose[data-hl-section]")) return;
      for (const { range, mark, anchor } of placed) {
        if (!range.intersectsNode(event.target)) continue;
        const rect = Array.from(range.getClientRects()).find(r => event.clientX >= r.left && event.clientX <= r.right &&
          event.clientY >= r.top && event.clientY <= r.bottom);
        if (!rect) continue;
        event.preventDefault();
        event.stopPropagation();
        setMenu({ selection: anchor, editing: mark, rect });
        return;
      }
    }
    const close = () => setMenu(undefined);
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") close(); };
    const outside = (event: PointerEvent) => {
      if (!(event.target instanceof Element && event.target.closest("[data-hl-menu]"))) close();
    };
    document.addEventListener("click", edit, true);
    document.addEventListener("selectionchange", select);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      cancelAnimationFrame(frame);
      groups.forEach((value, key) => {
        if (CSS.highlights.get("kb-" + key) === value) CSS.highlights.delete("kb-" + key);
      });
      document.removeEventListener("click", edit, true);
      document.removeEventListener("selectionchange", select);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [marks, sections, slug, hidden]);
  return { menu, setMenu, orphans };
}

function Layer({ slug, owner, highlight, selectionAction }: {
  slug: string;
  owner: string;
  highlight: boolean;
  selectionAction?: (anchor: Anchor, text: string, close: () => void) => ReactNode;
}) {
  const notes = useHighlightNotes();
  const quote = highlight ? notes?.quote : undefined;
  const host = useRef<HTMLDivElement>(null);
  const [sections, setSections] = useState<Sections>();
  const [paintable, setPaintable] = useState(false);
  const [marks, setMarks] = useState<Mark[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [hidden, setHidden] = useState(false);
  const [removing, setRemoving] = useState<Mark>();
  const { menu, setMenu, orphans } = usePainting(slug, sections, marks, hidden || !paintable);
  const toast = useToast();
  const request = useRef<ReturnType<typeof getArticleHighlights> | null>(null);
  useEffect(() => {
    const article = host.current?.closest("article");
    if (!article) return;
    // 選字 AI 獨立於螢光權限、CSS Highlight 支援和標記載入結果。
    const frame = requestAnimationFrame(() => setSections(indexArticle(article)));
    if (!highlight || !CSS.highlights || typeof Highlight === "undefined") return () => cancelAnimationFrame(frame);
    let live = true;
    // 同一篇同一身分共用一次請求，包含 Strict Mode 重跑 effect。
    const result = request.current ??= getArticleHighlights(slug, owner);
    result.then(data => {
      if (!live) return;
      if (data.ok && data.owner === owner) {
        setPaintable(true);
        setMarks(data.marks);
      } else if (!data.ok && data.reason !== "not_allowed") setError("帳號已變更，請重新整理");
    }).catch(() => { if (live) setError("讀不到螢光標記，請重新整理"); });
    return () => { live = false; cancelAnimationFrame(frame); };
  }, [slug, owner, highlight]);

  function close() {
    setMenu(undefined);
    document.getSelection()?.removeAllRanges();
  }

  async function write(anchor: Anchor, color: Color, editing?: Mark, restore = false) {
    const showFailure = (message: string) => toast(message, { tone: "error", durationMs: 5000 });
    setBusy(true);
    try {
      const result = editing ? await changeHighlightColor(editing, color, owner) : await addHighlight({ ...anchor, color }, owner);
      if (!result.ok) {
        showFailure(result.reason === "bad_target" ? "無法標記這段文字，請重新選取" :
          result.reason === "quota" ? "筆記空間已滿，請先清理空間" :
          result.reason === "quota_or_conflict" ? "空間不足或標記已變更，請重新整理" : "無法儲存螢光，請重新整理再試");
        return;
      }
      notes?.adjustUsage(result.mark.body_bytes - (editing?.body_bytes ?? 0), editing ? 0 : 1);
      setMarks(prev => editing ? prev.map(m => m.id === editing.id ? result.mark : m) : [...prev, result.mark]);
      if (restore) toast("已復原螢光");
      else { setHidden(false); close(); }
    } catch {
      showFailure("螢光儲存失敗，請確認網路連線");
    } finally { setBusy(false); }
  }

  async function clear(mark: Mark, anchor?: Anchor) {
    setBusy(true);
    try {
      const result = await deleteHighlight(mark, owner);
      if (!result.ok) {
        toast("無法清除，請重新整理再試", { tone: "error" });
        return;
      }
      notes?.adjustUsage(-result.mark.body_bytes, -1);
      setMarks(prev => prev.filter(m => m.id !== mark.id));
      close();
      if (anchor) {
        // 已改名的段落以目前確認的錨點重建，仍走本人及額度檢查。
        const until = Date.now() + 5000;
        toast("已清除螢光", { durationMs: 5000, action: { label: "復原", run: () => {
          if (Date.now() <= until) void write(anchor, result.mark.color, undefined, true);
        } } });
      } else toast("已刪除無法定位的標記");
    } catch {
      toast("清除失敗，請確認網路連線", { tone: "error" });
    } finally {
      setRemoving(undefined);
      setBusy(false);
    }
  }

  const rect = menu?.rect;
  const editing = menu?.editing;
  const anchor = typeof menu?.selection === "object" ? menu.selection : undefined;
  const part = anchor && sections?.find(s => s.id === anchor.section_id && s.hash === anchor.content_hash);
  const action = anchor && !editing && part && !busy ? selectionAction?.(anchor, part.text, close) : null;
  return (
    <div ref={host} className="contents">
      {paintable && (
        <Switch className="min-h-(--tap) w-fit shrink-0" label="隱藏螢光" checked={hidden}
          onChange={event => { close(); setHidden(event.target.checked); }} />
      )}
      {error && <p role="alert" className="order-last basis-full min-w-0 w-full text-ui text-incorrect-ink">{error}</p>}
      {orphans.length > 0 && (
        <details className="order-last basis-full min-w-0 w-full rounded-btn bg-inset px-3 text-ui text-ink">
          <summary className="min-h-(--tap) cursor-pointer py-3">{orphans.length} 筆標記因文章更新無法定位</summary>
          <ul className="divide-y divide-line">
            {orphans.map(mark => (
              <li key={mark.id} className="py-2">
                <blockquote className="border-l-4 border-line-strong pl-3 wrap-anywhere">{mark.quote}</blockquote>
                <div className="mt-2 flex flex-wrap justify-end gap-2">
                  <Button variant="plain" onClick={async () => {
                    try { await navigator.clipboard.writeText(mark.quote); toast("已複製原文，可貼到筆記"); }
                    catch { toast("請選取原文後手動複製", { tone: "error" }); }
                  }}>複製原文</Button>
                  {quote && <Button variant="gray" onClick={() => quote(mark.section_id, mark.quote)}>加入筆記</Button>}
                  <Button variant="danger" disabled={busy} onClick={() => setRemoving(mark)}>刪除</Button>
                </div>
              </li>
            ))}
          </ul>
        </details>
      )}
      <Dialog open={!!removing} title="刪除無法定位的標記？" onClose={() => { if (!busy) setRemoving(undefined); }}
        actions={<>
          <Button variant="plain" disabled={busy} onClick={() => setRemoving(undefined)}>取消</Button>
          <Button variant="danger" loading={busy} onClick={() => removing && clear(removing)}>刪除</Button>
        </>}>
        原文將從清單移除，刪除後無法復原
      </Dialog>
      {menu && rect && (paintable || action || (highlight && quote && anchor)) && (
        <div role="group" data-hl-menu="" aria-label={editing ? "螢光換色與清除" : "選字工具列"}
          className="fixed z-50 flex w-max max-w-[calc(100vw-1rem)] flex-wrap items-center justify-center rounded-card border border-line bg-card p-1 text-ui text-ink shadow-pop"
          style={{
            left: "clamp(min(50vw, 12rem), " + (rect.left + rect.width / 2) + "px, max(50vw, 100vw - 12rem))",
            transform: "translateX(-50%)",
            top: "clamp(calc(var(--chrome-top) + 3.5rem), " + (rect.top > 140 ? rect.top - 70 : rect.bottom + 10) + "px, calc(100dvh - var(--chrome-bottom) - 5rem))",
          }}
          onMouseDown={e => e.preventDefault()}
        >
          {!anchor ? <p className="p-2">{menu.selection as string}</p> : <>
            {editing && <span className="pl-2 text-meta">換色</span>}
            {paintable && colors.map(color => (
              <IconButton disabled={busy} key={color} label={palette[color][0]}
                pressed={editing && editing.color === color} onClick={() => write(anchor, color, editing)}>
                <span className={"size-6 rounded-full border border-line-strong " + palette[color][1]} />
              </IconButton>
            ))}
            {editing ? <Button variant="danger" disabled={busy} onClick={() => clear(editing, anchor)}>清除</Button>
              : <>
                {quote && <Button variant="plain" disabled={busy} onClick={() => {
                  close();
                  quote(anchor.section_id, anchor.quote);
                }}>加入筆記</Button>}
                {action}
              </>}
          </>}
        </div>
      )}
    </div>
  );
}
