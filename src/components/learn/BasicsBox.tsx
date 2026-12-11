"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronRight, Sprout } from "lucide-react";
import { useBasicsMode } from "@/lib/basics-mode";

/**
 * 第二層「想打好基礎」:預設收合(/me 可改成全部展開或隱藏),淡色底與固定圖示,國考生一眼知道可以略過。
 * 不是段落,所以不進左側目錄。fullHref 有值時底部加「看完整頁面 →」(第三層)。
 */
/** 收合時預覽的字數上限（畫面再用 line-clamp-2 收成兩行） */
const BASICS_PREVIEW_CHARS = 90;

export function BasicsBox({
  title,
  fullHref,
  children,
}: {
  title: string;
  fullHref?: string;
  children: React.ReactNode;
}) {
  const mode = useBasicsMode();
  // 批次 D 42-6：收合時在標題下面顯示內容的前一兩行（小預覽），展開後收起。
  // 預覽文字直接從展開區的 DOM 取（段落引用與整頁引用都適用），不另外傳資料
  const bodyRef = useRef<HTMLDivElement>(null);
  const [preview, setPreview] = useState("");
  useEffect(() => {
    const text = bodyRef.current?.textContent?.replace(/\s+/g, " ").trim() ?? "";
    setPreview(text.length > BASICS_PREVIEW_CHARS ? `${text.slice(0, BASICS_PREVIEW_CHARS)}…` : text);
  }, [mode]);
  if (mode === "hidden") return null;
  return (
    // key 讓切換模式時重設展開狀態;展開後仍可自己收起
    <details key={mode} open={mode === "expanded"} className="kb-basics group my-4 rounded-btn border border-card-border bg-page/70">
      <summary className="cursor-pointer list-none px-3 py-2 text-ui text-ink [&::-webkit-details-marker]:hidden">
        <span className="flex items-center gap-1.5">
          <ChevronRight size={15} className="shrink-0 text-muted transition-transform group-open:rotate-90 motion-reduce:transition-none" />
          <Sprout size={15} className="shrink-0 text-correct" aria-hidden />
          <span className="font-medium text-muted">想打好基礎：</span>
          <span className="min-w-0 font-semibold text-strong">{title}</span>
        </span>
        {preview && (
          <span className="mt-0.5 line-clamp-2 block pl-[1.875rem] text-meta text-ink-muted group-open:hidden">{preview}</span>
        )}
      </summary>
      <div ref={bodyRef} className="kb-callout-body border-t border-card-border px-4 py-3 text-[0.95em]">
        {children}
        {fullHref && (
          <p className="mt-2 text-ui">
            <Link href={fullHref} className="font-medium text-blue-deep hover:text-blue-ink hover:underline">
              看完整頁面 →
            </Link>
          </p>
        )}
      </div>
    </details>
  );
}
