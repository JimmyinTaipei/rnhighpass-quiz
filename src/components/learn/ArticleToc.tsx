"use client";

import { useTocNavigation } from "@/components/shell/TocDrawer";
import { FOCUS } from "@/components/ui/primitives";
import { useArticle } from "./ArticleShell";
import type { TocNode } from "./toc";

export interface TocTreeItem {
  id: string;
  href?: string;
  number?: string;
  title: string;
  children: TocTreeItem[];
}

function containsId(node: TocTreeItem, id: string | null): boolean {
  if (!id) return false;
  return node.id === id || node.children.some((c) => containsId(c, id));
}

/**
 * 知識頁與章節頁「讀本章」共用的左側目錄樹模板：
 * 巢狀清單＋左側導引線、圓角 chip 反白、父層路徑強調、不顯示題數。
 * tone="blue"（知識頁）與 tone="subject"（章節頁，保留考科色）。
 */
export function TocTreeList({
  nodes,
  activeId,
  onSelect,
  tone = "blue",
  level = 0,
}: {
  nodes: TocTreeItem[];
  activeId: string | null;
  onSelect?: (node: TocTreeItem, event: React.MouseEvent<HTMLAnchorElement>) => void;
  tone?: "blue" | "subject";
  level?: number;
}) {
  const activeClass =
    tone === "subject"
      ? "bg-subj-light font-semibold text-subj-ink"
      : "bg-light font-semibold text-deep";
  const pathClass = tone === "subject" ? "font-medium text-subj-deep" : "font-medium text-deep";

  return (
    <ul className={level > 0 ? "ml-3 border-l border-card-border pl-2" : ""}>
      {nodes.map((n) => {
        const active = activeId === n.id;
        const onPath = !active && containsId(n, activeId);
        return (
          <li key={n.id}>
            <a
              href={n.href ?? `#${n.id}`}
              aria-current={active ? "location" : undefined}
              onClick={onSelect ? (e) => onSelect(n, e) : undefined}
              className={`flex min-h-(--tap) items-center gap-1 rounded-chip px-2 py-1 text-ui leading-snug transition-colors duration-150 hover:bg-surface-hover motion-reduce:transition-none ${FOCUS} ${
                active ? activeClass : onPath ? pathClass : "text-ink"
              }`}
            >
              {n.number && (
                <span className={`shrink-0 tabular-nums ${active ? "" : "text-muted"}`}>
                  {n.number}
                </span>
              )}
              <span className="min-w-0">{n.title}</span>
            </a>
            {/* 深層(1. 以下)只在閱讀到附近時展開,避免目錄比文章還長 */}
            {n.children.length > 0 && (level < 1 || onPath || active) && (
              <TocTreeList
                nodes={n.children}
                activeId={activeId}
                onSelect={onSelect}
                tone={tone}
                level={level + 1}
              />
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function ArticleToc({ toc }: { toc: TocNode[] }) {
  const navigate = useTocNavigation();
  const ctx = useArticle();
  return (
    <nav aria-label="目錄">
      {ctx && (
        <TocTreeList
          nodes={toc}
          activeId={ctx.activeId}
          onSelect={(n, e) => {
            e.preventDefault();
            navigate(() => ctx.reveal(n.id, { push: true }));
          }}
        />
      )}
    </nav>
  );
}
