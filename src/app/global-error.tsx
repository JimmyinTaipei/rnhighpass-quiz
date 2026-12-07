"use client";

import { useEffect } from "react";
import { RotateCcw } from "lucide-react";
import { Button, EmptyState, buttonClass } from "@/components/ui/primitives";
import "./globals.css";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[GlobalError]", error);
  }, [error]);

  return (
    <html lang="zh-Hant" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-page text-ink">
        <div data-ui="apple" className="flex flex-1 flex-col">
          <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-4 py-16">
            <EmptyState
              tone="error"
              title="網站暫時無法開啟"
              action={
                <>
                  <Button type="button" variant="primary" icon={RotateCcw} onClick={() => reset()}>
                    再試一次
                  </Button>
                  {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
                  <a href="/" className={buttonClass({ variant: "gray" })}>
                    回首頁
                  </a>
                </>
              }
            >
              可能是網路連線中斷或伺服器暫時忙碌，請稍後再試，或重新回到首頁
            </EmptyState>
          </main>
        </div>
      </body>
    </html>
  );
}
