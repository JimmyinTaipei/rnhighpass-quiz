"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useViewer } from "@/components/viewer/ViewerProvider";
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
type Color = keyof typeof palette;
const colors = Object.keys(palette) as Color[];
type Mark = Anchor & { color: Color };
type Menu = { selection: Anchor | string; rect: DOMRect };

export function HighlightLayer({ slug }: { slug: string }) {
  const viewer = useViewer();
  if (viewer.loading || !viewer.userId || !permissions(viewer).canUseNotesScope("highlight")) return null;
  return <Layer key={viewer.userId + ":" + slug} slug={slug} />;
}

// U2-c3 日後可傳入選字問 AI 動作。
function Layer({ slug, selectionAction }: { slug: string; selectionAction?: (anchor: Anchor) => ReactNode }) {
  const host = useRef<HTMLDivElement>(null);
  const [marks, setMarks] = useState<Mark[]>([]);
  const [menu, setMenu] = useState<Menu>();
  useEffect(() => {
    const article = host.current?.closest("article");
    if (!article || !CSS.highlights) return;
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

  function add(color: Color) {
    if (!menu || typeof menu.selection === "string") return;
    const anchor = menu.selection;
    setMarks(prev => [...prev, { ...anchor, color }]);
    setMenu(undefined);
    document.getSelection()?.removeAllRanges();
  }

  const rect = menu?.rect;
  return (
    <div ref={host}>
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
              <IconButton key={color} label={palette[color][0]} onClick={() => add(color)}>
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
