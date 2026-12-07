"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Flag } from "lucide-react";
import { useFavorites } from "@/components/favorites/FavoritesProvider";
import { Sheet } from "@/components/ui/overlays";
import { Button, IconButton, Spinner } from "@/components/ui/primitives";
import type { ReportCategory } from "@/lib/report-fields";

const ReportForm = dynamic(() => import("./ReportForm").then((m) => m.ReportForm), {
  loading: () => (
    <div className="flex items-center gap-2 py-4 text-ui text-ink-muted">
      <Spinner label="載入回報表單中" /> 載入中…
    </div>
  ),
});

interface ReportButtonProps {
  questionId?: string;
  tableId?: string;
  targetLabel: string;
  /** icon = 題目卡右上角的小圖示；text = 比較表頁的文字按鈕 */
  variant?: "icon" | "text";
  /** 按鈕與對話框標題，預設「回報錯誤」；知識頁用「建議改進」 */
  title?: string;
  defaultCategory?: ReportCategory;
  categories?: ReportCategory[];
  pagePath?: string;
}

/** 開啟錯誤回報面板。登入狀態沿用 FavoritesProvider 已經抓好的結果。 */
export function ReportButton({
  questionId,
  tableId,
  targetLabel,
  variant = "icon",
  title = "回報錯誤",
  defaultCategory,
  categories,
  pagePath,
}: ReportButtonProps) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const loggedIn = useFavorites()?.loggedIn ?? null;
  const openSheet = () => {
    setMounted(true);
    setOpen(true);
  };

  return (
    <>
      {variant === "icon" ? (
        <IconButton
          label={title}
          onClick={openSheet}
          className="-m-1.5 text-ink-muted hover:text-incorrect-ink"
        >
          <Flag size={16} aria-hidden />
        </IconButton>
      ) : (
        <Button variant="gray" icon={Flag} onClick={openSheet}>
          {title}
        </Button>
      )}

      {mounted && (
        <Sheet open={open} onClose={() => setOpen(false)} title={title}>
          <div className="p-4">
            <ReportForm
              questionId={questionId}
              tableId={tableId}
              targetLabel={targetLabel}
              defaultCategory={defaultCategory}
              categories={categories}
              pagePath={pagePath}
              loggedIn={loggedIn}
              onDone={() => setOpen(false)}
            />
          </div>
        </Sheet>
      )}
    </>
  );
}
