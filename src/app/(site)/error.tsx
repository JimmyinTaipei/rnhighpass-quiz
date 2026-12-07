"use client";

import { useEffect } from "react";
import { RotateCcw } from "lucide-react";
import { Button, EmptyState, LinkButton } from "@/components/ui/primitives";

export default function SiteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[SiteError]", error);
  }, [error]);

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-4 py-16">
      <EmptyState
        tone="error"
        title="這個頁面暫時無法開啟"
        action={
          <>
            <Button type="button" variant="primary" icon={RotateCcw} onClick={() => reset()}>
              再試一次
            </Button>
            <LinkButton href="/" variant="gray">
              回首頁
            </LinkButton>
          </>
        }
      >
        可能是網路連線中斷或伺服器暫時忙碌，請確認連線後再試，或先回到首頁繼續瀏覽
      </EmptyState>
    </main>
  );
}
