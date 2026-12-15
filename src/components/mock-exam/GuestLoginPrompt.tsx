"use client";

import { Dialog } from "@/components/ui/overlays";
import { Button } from "@/components/ui/primitives";
import { GoogleLoginButton } from "@/components/ui/GoogleLoginButton";

interface GuestLoginPromptProps {
  open: boolean;
  /** 登入完成後回到的站內路徑（同一份考卷的確認頁） */
  next: string;
  /** 選「先不登入，直接開始」 */
  onContinueAsGuest: () => void;
  /** Esc 或點外面關閉：回到確認頁，不開始作答 */
  onClose: () => void;
}

/**
 * 主站歷年考題模擬、未登入時開始前的提示卡（批次 26）：
 * - 左「先不登入，直接開始」（次要）、右「使用 Google 登入」（主要）
 * - 不登入就照原本的方式作答（存這台裝置，交卷後仍可登入承接）
 */
export function GuestLoginPrompt({ open, next, onContinueAsGuest, onClose }: GuestLoginPromptProps) {
  return (
    <Dialog open={open} onClose={onClose} title="登入後可以直接儲存作答紀錄" actions={<>
      <Button variant="gray" onClick={onContinueAsGuest}>先不登入，直接開始</Button>
      <GoogleLoginButton next={next} tone="primary" />
    </>}>
      登入後，成績與答錯的題目會自動存進你的帳號。不登入也可以照常作答，進度會暫存在這台裝置
    </Dialog>
  );
}
