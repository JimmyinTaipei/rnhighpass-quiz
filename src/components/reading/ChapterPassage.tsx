"use client";

import { createContext, useContext, useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import type { Components } from "hast-util-to-jsx-runtime";
import { ArrowUpRight, ChevronRight } from "lucide-react";
import { renderContent } from "@/components/learn/HastRenderer";
import { ScrollableTable } from "@/components/learn/ScrollableTable";
import { FOCUS } from "@/components/ui/primitives";
import type { Manuscript, Passage } from "@/lib/chapter-reading/types";
import { canonicalTableHref } from "@/lib/table-pairs";
import { cn } from "@/lib/utils";
import { ChapterPassageActions } from "./ChapterTools";

export const PassageExpansion = createContext({ open: true });

type Anchors = Manuscript["anchors"];

function sourceUrl(target: string) {
  const [slug, id] = target.split("#");
  return "/learn/" + slug + (id ? "#" + encodeURIComponent(id) : "");
}

export function ChapterPassage({
  block,
  anchors,
  preview,
  inline = false,
  embedded = false,
}: {
  block: Passage;
  anchors: Anchors;
  preview: boolean;
  inline?: boolean;
  embedded?: boolean;
}) {
  // 每次批次指令都有新物件，後續懶載引用段同樣採用最近一次指令。
  const expansion = useContext(PassageExpansion);
  const [last, setLast] = useState(expansion);
  const [collapsed, setCollapsed] = useState(!expansion.open);
  if (last !== expansion) {
    setLast(expansion);
    setCollapsed(!expansion.open);
  }
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const expand = () => setCollapsed(false);
    el.addEventListener("cr:expand", expand);
    return () => el.removeEventListener("cr:expand", expand);
  }, []);

  if (block.back) {
    return (
      <a
        id={block.wrapper}
        href={"#" + block.back}
        className="inline-flex items-center gap-1 py-1 text-ui font-medium text-subj-deep hover:underline"
      >
        <ArrowUpRight size={16} aria-hidden />
        回看{block.title}
      </a>
    );
  }
  if (!block.content) return null;
  if (!block.content.children.length && !block.parts?.length) {
    return (
      <span id={block.wrapper}>
        <span id={block.id} />
      </span>
    );
  }
  const [slug, anchor] = block.source.split("#");
  const components = {
    "k-link": ({ target, children }: { target: string; children: ReactNode }) => {
      const local = anchors[target];
      const [article, section] = target.split("#");
      return (
        <a
          href={
            local
              ? "#" + local.id
              : "/k/" + article + (section ? "?s=" + encodeURIComponent(section) : "")
          }
        >
          {children}
        </a>
      );
    },
    "k-embed": ({ index }: { index: number }) => (
      <div data-hl-exclude="">
        <ChapterPassage
          block={block.embeds![index]}
          anchors={anchors}
          preview={preview}
          embedded
        />
      </div>
    ),
    "k-callout": ({ title, children }: { title: string; children: ReactNode }) => (
      <aside className="rounded-btn bg-subj-light p-3">
        <strong>{title}</strong>
        {children}
      </aside>
    ),
    "k-figure": ({ src, alt }: { src: string; alt: string }) => (
      <a href={src}>{alt || "查看原圖"}</a>
    ),
    // 直接使用知識頁的 ScrollableTable（含左右外框線、放大閱讀、表格筆記與星星），不再另加原表外連
    table: (
      props: ComponentProps<"table"> & {
        "data-table-id"?: string;
        "data-table-title"?: string;
      },
    ) => {
      const tableId = props["data-table-id"];
      return (
        <ScrollableTable
          {...props}
          data-source-article={block.articleTitle}
          standaloneHref={tableId ? canonicalTableHref(tableId) : undefined}
        />
      );
    },
    th: (props: ComponentProps<"th">) => <th scope="col" {...props} />,
  } as unknown as Components;

  const body = (
    <>
      <div className="kb-prose min-w-0">{renderContent(block.content, components)}</div>
      {block.parts?.map((part) => (
        <ChapterPassage
          key={part.source}
          block={part}
          anchors={anchors}
          preview={preview}
          embedded={embedded}
        />
      ))}
      <div className="group/heading flex items-center justify-between gap-1">
        <a
          href={sourceUrl(block.source)}
          className="relative after:absolute after:-inset-y-1.5 after:inset-x-0 after:content-[''] my-1 inline-flex items-center gap-1 text-meta text-ink-muted hover:text-subj-deep hover:underline"
        >
          回原篇 · {block.title}
          <ArrowUpRight size={14} aria-hidden />
        </a>
        {inline && !embedded && (
          <ChapterPassageActions source={block.source} title={block.title} articleTitle={block.articleTitle} />
        )}
      </div>
    </>
  );

  return (
    <div
      id={block.wrapper}
      data-cr-item={block.wrapper}
      data-source-slug={slug}
      data-source-anchor={anchor}
      data-source-target={block.source}
      data-source-title={block.title}
      data-source-article={block.articleTitle}
    >
      {inline ? (
        <div id={block.id} tabIndex={-1} className="scroll-mt-24">
          {body}
        </div>
      ) : (
        <section
          ref={sectionRef}
          id={block.id}
          data-cr-toggle=""
          data-cr-collapsed={collapsed ? "1" : undefined}
          className="my-2 scroll-mt-24"
        >
          <div className="group/heading flex items-start gap-1">
            <button
              type="button"
              onClick={() => setCollapsed((v) => !v)}
              aria-expanded={!collapsed}
              className={cn(
                "-ml-1 flex min-w-0 flex-1 items-start gap-1.5 rounded-chip px-1 py-1.5 text-left text-ui font-semibold text-strong hover:bg-hover hover:text-subj-deep",
                FOCUS,
              )}
            >
              <ChevronRight
                size={16}
                className={cn(
                  "mt-[0.2em] shrink-0 text-muted transition-transform duration-(--dur-fast) motion-reduce:transition-none",
                  !collapsed && "rotate-90",
                )}
                aria-hidden
              />
              <span className="min-w-0">{block.title}</span>
            </button>
            {!embedded && (
              <ChapterPassageActions
                source={block.source}
                title={block.title}
                articleTitle={block.articleTitle}
              />
            )}
          </div>
          <div hidden={collapsed} className="min-w-0 sm:pl-5">
            {body}
          </div>
        </section>
      )}
    </div>
  );
}
