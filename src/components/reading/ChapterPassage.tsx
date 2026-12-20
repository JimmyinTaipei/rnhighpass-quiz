"use client";

import { useRef, useState, type ComponentProps, type ReactNode } from "react";
import type { Components } from "hast-util-to-jsx-runtime";
import { ArrowUpRight, ChevronRight, Maximize2, X } from "lucide-react";
import { renderContent } from "@/components/learn/HastRenderer";
import type { Manuscript, Passage } from "@/lib/chapter-reading/types";
import { canonicalTableHref } from "@/lib/table-pairs";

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

export function ChapterPassage({ block, anchors, inline = false }: { block: Passage; anchors: Anchors; inline?: boolean }) {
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
    "k-embed": ({ index }: { index: number }) => <ChapterPassage block={block.embeds![index]} anchors={anchors} />,
    "k-callout": ({ title, children }: { title: string; children: ReactNode }) =>
      <aside className="rounded-btn bg-subj-light p-3"><strong>{title}</strong>{children}</aside>,
    "k-figure": ({ src, alt }: { src: string; alt: string }) => <a href={src}>{alt || "查看原圖"}</a>,
    table: ReadingTable,
    th: (props: ComponentProps<"th">) => <th scope="col" {...props} />,
  } as unknown as Components;
  const body = <>
    <div className="kb-prose min-w-0">{renderContent(block.content, components)}</div>
    {block.parts?.map(part => <ChapterPassage key={part.source} block={part} anchors={anchors} />)}
    <a href={sourceUrl(block.source)} className="my-1 inline-flex items-center gap-1 text-meta text-ink-muted hover:text-subj-deep hover:underline">
      回原篇 · {block.title}<ArrowUpRight size={14} aria-hidden />
    </a>
  </>;
  return <div id={block.wrapper} data-cr-item={block.wrapper} data-source-slug={slug} data-source-anchor={anchor}>
    {inline ? <div id={block.id} tabIndex={-1} className="scroll-mt-24">{body}</div> :
      <details open id={block.id} className="my-2 scroll-mt-24 [&[open]>summary>svg]:rotate-90">
        <summary className="flex cursor-pointer list-none items-center gap-1.5 py-2 font-semibold text-strong hover:text-subj-deep">
          <ChevronRight size={16} className="shrink-0 text-subj-deep" aria-hidden />{block.title}
        </summary>
        <div className="min-w-0 sm:pl-5">{body}</div>
      </details>}
  </div>;
}
