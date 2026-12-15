"use client";

import { Button, LinkButton, Notice } from "@/components/ui/primitives";
import { PageHeader } from "@/components/ui/page";

export function PlanReadError({ failed }: { failed?: boolean }) {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">
      <PageHeader title="考試目標" />
      <Notice tone="warning" action={failed
        ? <Button variant="plain" onClick={() => window.location.reload()}>重新讀取</Button>
        : <LinkButton href="/" variant="plain">回首頁</LinkButton>}>
        {failed ? "讀不到考試目標，請確認網路連線後再試一次" : "考試目標功能準備中"}
      </Notice>
    </main>
  );
}
