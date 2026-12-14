"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { Button, EmptyState, Notice } from "@/components/ui/primitives";
import { useFavorites, type FavoriteKind } from "./FavoritesProvider";
import { useViewer } from "@/components/viewer/ViewerProvider";

const KIND_LABEL: Record<FavoriteKind, string> = {
  question: "題目",
  knowledge: "知識頁",
  table: "表格",
};

/**
 * B16／A09：收藏清單或登入驗證暫時讀取失敗時的原地錯誤與重試元件。
 * 不以「還沒有收藏」誤導，並說明雲端收藏安全且保留既有星號快取。
 */
export function FavoriteLoadError({
  kind,
  authUnavailable = false,
}: {
  kind: FavoriteKind;
  authUnavailable?: boolean;
}) {
  const router = useRouter();
  const favorites = useFavorites();
  const viewer = useViewer();
  const [retrying, setRetrying] = useState(false);

  const cachedCount = !authUnavailable && favorites?.loggedIn === true ? favorites.count(kind) : 0;

  const handleRetry = async () => {
    if (retrying) return;
    setRetrying(true);
    try {
      if (authUnavailable) {
        await viewer.refresh({ broadcast: false });
      } else {
        await favorites?.refresh();
      }
      router.refresh();
    } finally {
      setRetrying(false);
    }
  };

  return (
    <EmptyState
      tone="error"
      title={authUnavailable ? "暫時無法確認登入狀態" : `暫時讀不到收藏的${KIND_LABEL[kind]}`}
      action={
        <Button variant="primary" icon={RefreshCw} loading={retrying} onClick={() => void handleRetry()}>
          重新讀取
        </Button>
      }
    >
      {authUnavailable
        ? "驗證服務暫時忙碌或網路不穩，你的收藏與本機設定不會遺失。請稍後再按「重新讀取」"
        : cachedCount > 0
          ? `讀取${KIND_LABEL[kind]}收藏時發生暫時性錯誤，雲端資料不會遺失（全站星號仍保留先前的 ${cachedCount} 筆快取）。請確認網路連線後重試`
          : `讀取${KIND_LABEL[kind]}收藏時發生暫時性錯誤，雲端資料不會遺失。請確認網路連線後重試`}
    </EmptyState>
  );
}

/** 其他未選中的收藏分頁有讀取失敗時，提供輕量提示與一鍵重試 */
export function PartialFavoritesWarning({ failedKinds }: { failedKinds: FavoriteKind[] }) {
  const router = useRouter();
  const favorites = useFavorites();
  const [retrying, setRetrying] = useState(false);

  if (failedKinds.length === 0) return null;

  const labels = failedKinds.map((k) => KIND_LABEL[k]).join("、");

  const handleRetry = async () => {
    if (retrying) return;
    setRetrying(true);
    try {
      await favorites?.refresh();
      router.refresh();
    } finally {
      setRetrying(false);
    }
  };

  return (
    <Notice tone="warning" className="mb-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span>{labels}收藏暫時讀取失敗，已保留先前的同帳號快取（資料可能不是最新）</span>
        <Button variant="gray" size="md" icon={RefreshCw} loading={retrying} onClick={() => void handleRetry()}>
          重新讀取
        </Button>
      </div>
    </Notice>
  );
}
