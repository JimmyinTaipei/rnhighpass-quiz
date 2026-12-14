"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useViewer } from "@/components/viewer/ViewerProvider";
import { addHighlight, getArticleHighlights } from "@/lib/notes/highlights-actions";
import type { ArticleHighlight as Mark, HighlightColor as Color } from "@/lib/notes/highlights-repo";
import { useToast } from "@/components/ui/overlays";
import { IconButton } from "@/components/ui/primitives";
import { permissions } from "@/lib/notes/permissions";
import type { Anchor } from "@/lib/notes/highlights-anchor";
import { indexArticle, locateRange, selectionAnchor } from "./highlight-dom";

const palette = {
  cream: ["奶黃", "bg-hl-cream"],
  mint: ["薄荷綠", "bg-hl-mint"],
  mist: ["霧藍", "bg-hl-mist"],
  blush: ["淡粉紅", "bg-hl-blush"],
};
const colors = Object.keys(palette) as Color[];
type Menu = { selection: Anchor | string; rect: DOMRect };

export function HighlightLayer({ slug }: { slug: string }) {
  const viewer = useViewer();
  if (viewer.loading || !viewer.userId || !permissions(viewer).canUseNotesScope("highlight")) return null;
  return <Layer key={viewer.userId + ":" + slug} slug={slug} owner={viewer.userId} />;
}

// U2-c3 日後可傳入選字問 AI 動作。
function Layer({ slug, owner, selectionAction }: { slug: string; owner: string; selectionAction?: (anchor: Anchor) => ReactNode }) {
  const host = useRef<HTMLDivElement>(null);
  const [marks, setMarks] = useState<Mark[]>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const toast = useToast();
  const request = useRef<ReturnType<typeof getArticleHighlights> | null>(null);
  useEffect(() => {
    let live = true;
    // 同一篇同一身分共用一次請求，包含 Strict Mode 重跑 effect。
    const result = request.current ??= getArticleHighlights(slug, owner);
    result.then(data => {
      if (!live) return;
      if (data.ok && data.owner === owner) setMarks(data.marks);
      else if (!data.ok && data.reason !== "not_allowed") setError("帳號已變更，請重新整理");
    }).catch(() => { if (live) setError("讀不到螢光標記，請重新整理"); });
    return () => { live = false; };
  }, [slug, owner]);
  const [menu, setMenu] = useState<Menu>();
  useEffect(() => {
    const article = host.current?.closest("article");
    if (!marks || !article || !CSS.highlights) return;
    const sections = indexArticle(article);
    const groups = new Map(colors.map(color => [color, new Highlight()]));
    for (const mark of marks) {
      const located = locateRange(slug, sections, mark);
      if (located) groups.get(mark.color)?.add(located.range);
    }
    groups.forEach((value, key) => CSS.highlights.set("kb-" + key, value));
    function select() {
      const sel = document.getSelection();
      const range = sel?.rangeCount === 1 && !sel.isCollapsed ? sel.getRangeAt(0) : null;
      const selection = range && selectionAnchor(slug, sections, range);
      setMenu(selection && range ? { selection, rect: range.getBoundingClientRect() } : undefined);
    }
    const close = () => setMenu(undefined);
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") close(); };
    const outside = (event: PointerEvent) => { if (!host.current?.contains(event.target as Node)) close(); };
    document.addEventListener("selectionchange", select);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      groups.forEach((value, key) => {
        if (CSS.highlights.get("kb-" + key) === value) CSS.highlights.delete("kb-" + key);
      });
      document.removeEventListener("selectionchange", select);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [marks, slug]);

  async function add(color: Color) {
    if (!menu || typeof menu.selection === "string") return;
    const anchor = menu.selection;
    if (busy) return;
    setBusy(true);
    try {
      const result = await addHighlight({ ...anchor, color }, owner);
      if (!result.ok) {
        toast(result.reason === "quota" ? "筆記空間已滿，請先清理空間" : "無法儲存，請重新整理再試", { tone: "error" });
        return;
      }
      setMarks(prev => [...(prev ?? []), result.mark]);
    } catch {
      toast("儲存失敗，請確認網路連線", { tone: "error" });
      return;
    } finally {
      setBusy(false);
    }
    setMenu(undefined);
    document.getSelection()?.removeAllRanges();
  }

  const rect = menu?.rect;
  return (
    <div ref={host}>
      {error && <p role="alert" className="text-ui text-incorrect-ink">{error}</p>}
      {menu && rect && (
        <div role="group" aria-label="選字工具列"
          className="fixed z-50 flex w-fit max-w-[calc(100vw-1rem)] flex-wrap items-center justify-center rounded-card border border-line bg-card p-1 text-ui text-ink shadow-pop"
          style={{
            left: "clamp(min(50vw, 10rem), " + (rect.left + rect.width / 2) + "px, max(50vw, 100vw - 10rem))",
            transform: "translateX(-50%)",
            top: "clamp(calc(var(--chrome-top) + 3.5rem), " + (rect.top > 140 ? rect.top - 70 : rect.bottom + 10) + "px, calc(100dvh - var(--chrome-bottom) - 5rem))",
          }}
          onMouseDown={e => e.preventDefault()}
        >
          {typeof menu.selection === "string" ? <p className="p-2">{menu.selection}</p> : <>
            {colors.map(color => (
              <IconButton disabled={busy} key={color} label={palette[color][0]} onClick={() => add(color)}>
                <span className={"size-6 rounded-full border border-line-strong " + palette[color][1]} />
              </IconButton>
            ))}
            {selectionAction?.(menu.selection)}
          </>}
        </div>
      )}
    </div>
  );
}
