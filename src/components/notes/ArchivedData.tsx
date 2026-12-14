"use client";

import { useState } from "react";
import { useViewer } from "@/components/viewer/ViewerProvider";
import { Button, LinkButton } from "@/components/ui/primitives";
import { getNoteUsage } from "@/lib/notes/actions";
import { QuotaDetails } from "./SpaceManager";
import { isMockOnly } from "@/lib/site-mode";

// 功能關閉時不預查每個帳號的 D1。只有本人要求才顯示其已存資料的管理連結。
export function ArchivedData() {
  const viewer = useViewer();
  if (isMockOnly() || viewer.loading || !viewer.userId) return null;
  return <Lookup key={viewer.userId} owner={viewer.userId} />;
}

function Lookup({ owner }: { owner: string }) {
  const [state, setState] = useState<"idle" | "loading" | "found" | "empty" | "error">("idle");

  async function lookup() {
    setState("loading");
    try {
      const result = await getNoteUsage(owner);
      setState(result.ok && result.owner === owner && result.usage.count ? "found" : "empty");
    } catch {
      setState("error");
    }
  }

  return (
    <div className="mb-6 space-y-2 text-ui">
      <Button variant="plain" loading={state === "loading"} onClick={lookup}>
        查詢已停用功能的個人資料
      </Button>
      {state === "found" && <QuotaDetails owner={owner} />}
      <div role="status">
        {state === "empty" && "沒有可管理的舊資料"}
        {state === "error" && "讀不到資料，請確認網路連線後再試"}
        {state === "found" && (
          <LinkButton href="/favorites?tab=notes" prefetch={false} variant="gray">
            到收藏本查看、匯出或刪除已存筆記
          </LinkButton>
        )}
      </div>
    </div>
  );
}
