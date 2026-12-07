"use client";

import { Printer } from "lucide-react";
import { Button, Chip } from "@/components/ui/primitives";

export interface PrintOption {
  label: string;
  choices: { label: string; href: string; active: boolean }[];
}

/** 列印頁頂端工具列。列印時整條隱藏(print:hidden)。 */
export function PrintToolbar({ title, options = [] }: { title: string; options?: PrintOption[] }) {
  return (
    <div className="sticky top-0 z-10 border-b border-line bg-card px-4 py-3 pt-[calc(0.75rem+var(--chrome-top))] print:hidden">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-x-6 gap-y-2">
        <span className="text-ui font-bold text-blue-deep">{title}</span>
        {options.map((o) => (
          <div key={o.label} className="flex flex-wrap items-center gap-1.5">
            <span className="text-meta text-ink-muted">{o.label}</span>
            {o.choices.map((c) => (
              <Chip key={c.label} selected={c.active} href={c.href}>
                {c.label}
              </Chip>
            ))}
          </div>
        ))}
        <Button variant="primary" icon={Printer} onClick={() => window.print()} className="ml-auto">
          列印 / 另存 PDF
        </Button>
      </div>
      <p className="mx-auto mt-1 max-w-4xl text-meta text-ink-muted">
        在列印視窗的「目的地」選「另存為 PDF」即可下載。建議勾選「背景圖形」以保留表格底色。
      </p>
    </div>
  );
}
