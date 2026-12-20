"use client";

import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import type { Components } from "hast-util-to-jsx-runtime";
import { ArrowUpRight, ChevronRight, Maximize2, X } from "lucide-react";
import { renderContent } from "@/components/learn/HastRenderer";
import { FOCUS } from "@/components/ui/primitives";
import type { Manuscript, Passage } from "@/lib/chapter-reading/types";
import { canonicalTableHref } from "@/lib/table-pairs";
import { cn } from "@/lib/utils";
import { ChapterPassageActions } from "./ChapterTools";

type Anchors = Manuscript["anchors"];
type TableProps = ComponentProps<"table"> & { "data-table-id": string; "data-table-title": string };

// 同一時刻只渲染一份 table，放大不複製任何列 id 或表格工具。
function ReadingTable(props: TableProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [large, setLarge] = useState(false);
  const title = props["data-table-title"];
  const table = <div className="kb-table-wrap max-w-full overflow-x-auto" tabIndex={0}>
    <table {...props} aria-label={title} />
  </div>;
  const link = <a href={canonicalTableHref(props["data-table-id"])} className="hover:underline">開啟原表 ↗</a>;
  return <div className="kb-table-block my-3 min-w-0">
    <div className="mb-1 flex items-center justify-end gap-4 text-meta text-subj-deep">
      {link}
      <button type="button" className="inline-flex min-h-9 items-center gap-1 font-semibold hover:underline"
        aria-haspopup="dialog" onClick={() => { setLarge(true); dialog.current?.showModal(); }}>
        <Maximize2 size={14} aria-hidden />放大閱讀
      </button>
    </div>
    {!large && table}
    <dialog ref={dialog} aria-label={title} onClose={() => setLarge(false)}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[94vw] max-w-6xl overflow-auto rounded-card bg-card p-4 text-ink shadow-pop backdrop:bg-overlay">
      <div className="mb-3 flex flex-wrap items-center gap-3 text-ui">
        <strong className="mr-auto">{title}</strong>{link}
        <button type="button" onClick={() => dialog.current?.close()} className="inline-flex items-center gap-1 rounded-btn bg-hover px-3 py-2">
          <X size={16} aria-hidden />關閉
        </button>
      </div>
      {large && table}
    </dialog>
  </div>;
}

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
  const [collapsed, setCollapsed] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const expand = () => setCollapsed(false);
    el.addEventListener("cr:expand", expand);
    return () => el.removeEventListener("cr:expand", expand);
  }, []);

  if (block.back) return <a id={block.wrapper} href={"#" + block.back}
    className="inline-flex items-center gap-1 py-1 text-ui font-medium text-subj-deep hover:underline">
    <ArrowUpRight size={16} aria-hidden />回看{block.title}
  </a>;
  if (!block.content) return null;
  if (!block.content.children.length && !block.parts?.length)
    return <span id={block.wrapper}><span id={block.id} /></span>;
  const [slug, anchor] = block.source.split("#");
  const components = {
    "k-link": ({ target, children }: { target: string; children: ReactNode }) => {
      const local = anchors[target];
      const [article, section] = target.split("#");
      return <a href={local ? "#" + local.id : "/k/" + article + (section ? "?s=" + encodeURIComponent(section) : "")}>{children}</a>;
    },
    "k-embed": ({ index }: { index: number }) => (
      <div data-hl-exclude="">
        <ChapterPassage block={block.embeds![index]} anchors={anchors} preview={preview} embedded />
      </div>
    ),
    "k-callout": ({ title, children }: { title: string; children: ReactNode }) =>
      <aside className="rounded-btn bg-subj-light p-3"><strong>{title}</strong>{children}</aside>,
    "k-figure": ({ src, alt }: { src: string; alt: string }) => <a href={src}>{alt || "查看原圖"}</a>,
    table: ReadingTable,
    th: (props: ComponentProps<"th">) => <th scope="col" {...props} />,
  } as unknown as Components;
  const body = <>
    <div className="kb-prose min-w-0">{renderContent(block.content, components)}</div>
    {block.parts?.map(part => <ChapterPassage key={part.source} block={part} anchors={anchors} preview={preview} embedded={embedded} />)}
    <a href={sourceUrl(block.source)} className="my-1 inline-flex items-center gap-1 text-meta text-ink-muted hover:text-subj-deep hover:underline">
      回原篇 · {block.title}<ArrowUpRight size={14} aria-hidden />
    </a>
  </>;
  return <div
    id={block.wrapper}
    data-cr-item={block.wrapper}
    data-source-slug={slug}
    data-source-anchor={anchor}
    data-source-target={block.source}
    data-source-title={block.title}
    data-source-article={block.articleTitle}
  >
    {inline ? (
      <div id={block.id} tabIndex={-1} className="scroll-mt-24">{body}</div>
    ) : (
      <section
        ref={sectionRef}
        id={block.id}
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
                "mt-[0.2em] shrink-0 text-subj-deep transition-transform duration-(--dur-fast) motion-reduce:transition-none",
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
              preview={preview}
            />
          )}
        </div>
        <div hidden={collapsed} className="min-w-0 sm:pl-5">{body}</div>
      </section>
    )}
  </div>;
}
