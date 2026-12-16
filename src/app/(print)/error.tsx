"use client";

import { useEffect } from "react";
import { isChunkError } from "@/lib/chunk-error";
import { RotateCcw } from "lucide-react";
import { Button, EmptyState, LinkButton } from "@/components/ui/primitives";

export default function PrintError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const chunkError = isChunkError(error);

  useEffect(() => {
    console.error("[PrintError]", error);
  }, [error]);

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-4 py-16">
      <EmptyState
        tone="error"
        title={chunkError ? "網站已更新" : "列印預覽暫時無法開啟"}
        action={
          <>
            <LinkButton href="/" variant="gray">
              回首頁
            </LinkButton>
            <Button
              type="button"
              variant="primary"
              icon={RotateCcw}
              onClick={() => chunkError ? window.location.reload() : reset()}
            >
              {chunkError ? "重新整理" : "再試一次"}
            </Button>
          </>
        }
      >
        {chunkError
          ? "請重新整理頁面載入新版。你的本機作答進度已保留"
          : "你的本機作答進度已保留。可能是題目資料載入中斷，請再試一次或回到首頁"}
      </EmptyState>
    </main>
  );
}
