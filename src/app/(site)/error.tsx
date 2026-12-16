"use client";

import { useEffect } from "react";
import { isChunkError } from "@/lib/chunk-error";
import { RotateCcw } from "lucide-react";
import { Button, EmptyState, LinkButton } from "@/components/ui/primitives";

export default function SiteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const chunkError = isChunkError(error);

  useEffect(() => {
    console.error("[SiteError]", error);
  }, [error]);

  return (
    <main data-chunk-error={chunkError || undefined} className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-4 py-16">
      <EmptyState
        tone="error"
        title={chunkError ? "網站已更新" : "這個頁面暫時無法開啟"}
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
          ? "請重新整理頁面載入新版。已交卷的作答都已儲存"
          : "可能是網路連線中斷或伺服器暫時忙碌，請確認連線後再試，或先回到首頁繼續瀏覽"}
      </EmptyState>
    </main>
  );
}
