"use client";

import { useEffect } from "react";
import { isChunkError } from "@/lib/chunk-error";
import { RotateCcw } from "lucide-react";
import { Button, EmptyState, LinkButton } from "@/components/ui/primitives";

export default function MockExamError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const chunkError = isChunkError(error);

  useEffect(() => {
    console.error("[MockExamError]", error);
  }, [error]);

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-4 py-16">
      <EmptyState
        tone="error"
        title={chunkError ? "網站已更新" : "模擬考頁面暫時無法開啟"}
        action={
          <>
            <LinkButton href="/mock-exam/select" variant="gray">
              回考卷列表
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
          : "請放心，你的本機作答進度已保留。可能是網路連線中斷或系統暫時忙碌，請先重試或回到考卷列表"}
      </EmptyState>
    </main>
  );
}
