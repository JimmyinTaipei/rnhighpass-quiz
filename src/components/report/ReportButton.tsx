"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { Flag } from "lucide-react";
import { useViewer } from "@/components/viewer/ViewerProvider";
import { Sheet } from "@/components/ui/overlays";
import { Button, IconButton, Notice, Spinner } from "@/components/ui/primitives";
import { lazyPart } from "@/components/ui/lazy-part";
import type { ReportCategory } from "@/lib/report-fields";

const ReportPreviewContext = createContext(false);

/** DEV 預覽專用：保留同一顆 ReportButton 外觀，但開啟面板僅顯示不寫入提示、不送出 Supabase 回報 */
export function ReportPreviewProvider({ children }: { children: ReactNode }) {
  return <ReportPreviewContext.Provider value={true}>{children}</ReportPreviewContext.Provider>;
}

const ReportForm = lazyPart(
  () => import("./ReportForm").then((m) => m.ReportForm),
  <div className="flex items-center gap-2 py-4 text-ui text-ink-muted">
    <Spinner label="載入回報表單中" /> 載入中…
  </div>,
);

interface ReportButtonProps {
  questionId?: string;
  tableId?: string;
  targetLabel: string;
  /** icon = 題目卡右上角的小圖示；text = 比較表頁的文字按鈕 */
  trigger?: string;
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
  trigger,
  variant = "icon",
  title = "回報錯誤",
  defaultCategory,
  categories,
  pagePath,
}: ReportButtonProps) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const preview = useContext(ReportPreviewContext);
  const viewer = useViewer();
  const openSheet = () => {
    setMounted(true);
    setOpen(true);
  };

  return (
    <>
      {trigger ? (
        <Button variant="plain" className="px-0 text-meta text-blue-ink" onClick={openSheet}>{trigger}</Button>
      ) : variant === "icon" ? (
        <IconButton
          label={title}
          onClick={openSheet}
          className="-m-2 text-ink-muted hover:text-incorrect-ink"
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
            {preview ? (
              <Notice tone="warning">
                DEV 預覽：預覽模式不送出回報，請於正式開放頁面或知識庫原頁回報
              </Notice>
            ) : (
              <ReportForm
                questionId={questionId}
                tableId={tableId}
                targetLabel={targetLabel}
                defaultCategory={defaultCategory}
                categories={categories}
                pagePath={pagePath}
                userId={viewer.loading ? undefined : viewer.userId}
                authUnavailable={viewer.authStatus === "unavailable"}
                onDone={() => setOpen(false)}
              />
            )}
          </div>
        </Sheet>
      )}
    </>
  );
}
