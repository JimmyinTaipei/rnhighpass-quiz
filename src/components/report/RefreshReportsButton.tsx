"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { IconButton } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

/** 「我的回報」重新整理：重抓伺服器資料（剛送出的回報會出現），轉圈到完成（批次 D 42-3） */
export function RefreshReportsButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <IconButton
      label="重新整理我的回報"
      disabled={pending}
      aria-busy={pending}
      onClick={() => startTransition(() => router.refresh())}
    >
      <RefreshCw size={16} aria-hidden className={cn(pending && "animate-spin motion-reduce:animate-none")} />
    </IconButton>
  );
}
