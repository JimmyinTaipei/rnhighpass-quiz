"use client";

import { createContext, useContext } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { TreeNode } from "@/lib/reading-nav";
import { topicNumber } from "@/lib/topic-number";
import { questionCountText, chapterCountText } from "@/lib/question-sets";
import { useTocNavigation } from "@/components/shell/TocDrawer";
import { locateReaderAnchor } from "@/lib/reader-anchor";

interface TopicTreeProps {
  nodes: TreeNode[];
  /** 預先以未篩選樹算好的小節編號（topic id → 一、(一)…），套用梯次範圍時編號不跳動 */
  numbers?: Record<number, string>;
  /** 目前讀到的節點(側邊欄的 scroll-spy 提供) */
  activeId?: number | null;
  /** 點了節點之後要做的事，例如窄螢幕把抽屜關掉 */
  onNavigate?: () => void;
}

/** ReadingSidebar 提供：@tree 是平行路由 slot，拿不到 props，讀到哪一節與關抽屜走 context（LOC-6 分模式：舊版數字 topicId，正文 data-cr-section／data-cr-item 字串鍵） */
export const TopicNavContext = createContext<{
  activeId: number | null;
  activeSectionKey: string | null;
  activeItemId: string | null;
  onNavigate?: () => void;
}>({
  activeId: null,
  activeSectionKey: null,
  activeItemId: null,
});

/**
 * 章節頁左側目錄的節點樹(2026-12-04 改成跟知識頁目錄同一個樣子)：
 * 只有目前這一章、全部展開、「一、(一) 1.」編號、子層左側導引線、讀到的那一節反白。
 * 每節後面只留主章題數(使用者決定拿掉筆記數)；只有跨章收錄題的節滑過才看得到數字。
 *
 * 不設寬度、不 sticky、不管捲動，那些都是容器(ReadingSidebar)的事。
 */
export function TopicTree({ nodes, numbers, activeId, onNavigate }: TopicTreeProps) {
  const ctx = useContext(TopicNavContext);
  return (
    <TreeLevel
      nodes={nodes}
      numbers={numbers}
      depth={0}
      activeId={activeId ?? ctx.activeId}
      onNavigate={onNavigate ?? ctx.onNavigate}
    />
  );
}

function contains(node: TreeNode, id: number | null): boolean {
  if (id == null) return false;
  return node.id === id || node.children.some((c) => contains(c, id));
}

function TreeLevel({
  nodes,
  numbers,
  depth,
  activeId,
  onNavigate,
}: {
  nodes: TreeNode[];
  numbers?: Record<number, string>;
  depth: number;
  activeId: number | null;
  onNavigate?: () => void;
}) {
  if (depth > 1 || nodes.length === 0) return null;
  return (
    <TreeBranch
      nodes={nodes}
      numbers={numbers}
      depth={depth}
      activeId={activeId}
      onNavigate={onNavigate}
    />
  );
}

function TreeBranch({
  nodes,
  numbers,
  depth,
  activeId,
  onNavigate,
}: {
  nodes: TreeNode[];
  numbers?: Record<number, string>;
  depth: number;
  activeId: number | null;
  onNavigate?: () => void;
}) {
  const navigate = useTocNavigation();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  return (
    <ul className={depth > 0 ? "ml-3 border-l border-card-border pl-2" : ""}>
      {nodes.map((node, i) => {
        const active = activeId === node.id || (depth === 1 && contains(node, activeId));
        const onPath = !active && contains(node, activeId);
        const hash = `#topic-${node.id}`;
        return (
          <li key={node.id}>
            <a
              href={hash}
              aria-current={active ? "location" : undefined}
              onClick={(e) => {
                e.preventDefault();
                navigate(() => {
                  const inMap = Boolean(document.querySelector("[data-chapter-map]"));
                  if (inMap) {
                    // 考點總覽：點大標題（H2）直接捲到右側考點區塊；點小節（H3）或未收錄大標題自動切換到題目瀏覽並定位
                    const mapTarget = depth === 0 ? document.getElementById(`map-${node.id}`) : null;
                    if (mapTarget) {
                      history.replaceState(null, "", `#map-${node.id}`);
                      locateReaderAnchor(mapTarget);
                      onNavigate?.();
                      return;
                    }
                    const params = new URLSearchParams(searchParams.toString());
                    params.set("view", "quiz");
                    const query = params.toString();
                    router.replace(`${pathname}${query ? `?${query}` : ""}#topic-${node.id}`, { scroll: false });
                    onNavigate?.();
                    return;
                  }
                  // 同一頁的錨點：自己展開目標與祖先再捲過去(重複點同一節也要有反應)
                  history.pushState(null, "", hash);
                  window.dispatchEvent(new Event("hashchange"));
                  onNavigate?.();
                });
              }}
              title={node.questionCount + node.crossCount > 0 ? chapterCountText(node.questionCount, node.crossCount) : undefined}
              className={`flex min-h-(--tap) items-center gap-2 rounded-chip px-2 py-1 text-ui leading-snug transition-colors duration-150 hover:bg-surface-hover motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-subj-accent ${
                active ? "bg-subj-light font-semibold text-subj-ink" : onPath ? "font-medium text-subj-deep" : "text-ink"
              }`}
            >
              <span className="shrink-0 tabular-nums">
                {numbers?.[node.id] ?? topicNumber(depth, i)}
              </span>
              <span className="min-w-0 flex-1">{node.label}</span>
              {node.questionCount > 0 && (
                <span className="shrink-0 whitespace-nowrap text-meta font-normal tabular-nums" aria-label={questionCountText("S2", node.questionCount)}>
                  {node.questionCount} 題
                </span>
              )}
            </a>
            <TreeLevel nodes={node.children} numbers={numbers} depth={depth + 1} activeId={activeId} onNavigate={onNavigate} />
          </li>
        );
      })}
    </ul>
  );
}
