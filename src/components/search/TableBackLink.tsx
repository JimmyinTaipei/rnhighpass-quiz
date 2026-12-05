"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FOCUS } from "@/components/ui/primitives";
import { searchReturnHref } from "@/lib/search";
import { cn } from "@/lib/utils";

export function TableBackLink() {
  const params = useSearchParams();
  const returnTo = params.get("returnTo");
  if (!returnTo) return null;
  return (
    <Link
      href={searchReturnHref(returnTo)}
      scroll={false}
      className={cn(
        "mb-4 inline-flex min-h-(--tap) md:hidden items-center gap-1 rounded-btn px-2 text-ui font-medium text-blue-deep transition-colors duration-(--dur-fast) hover:bg-hover",
        FOCUS,
      )}
    >
      ← 返回搜尋結果
    </Link>
  );
}
