"use client";

import { Dialog } from "@/components/ui/overlays";
import { Button } from "@/components/ui/primitives";

interface ConfirmDialogProps {
  open?: boolean;
  title: string;
  message: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  /** 刪除、清除這類破壞性動作改紅色（規則：docs/網站/UI/設計規範.md「介面決策」） */
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open = true,
  title,
  message,
  confirmLabel = "確定",
  cancelLabel = "取消",
  danger = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Dialog open={open} onClose={onCancel} title={title} actions={<>
      <Button variant="plain" onClick={onCancel}>{cancelLabel}</Button>
      <Button variant={danger ? "danger" : "primary"} onClick={onConfirm}>{confirmLabel}</Button>
    </>}>
      {message}
    </Dialog>
  );
}
