"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { GoogleLoginButton } from "@/components/ui/GoogleLoginButton";
import { overlayMotion } from "@/lib/motion";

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
  const reduce = useReducedMotion();
  const skipRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    skipRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          key="guest-login-prompt"
          {...overlayMotion("scrim", reduce)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="mock-guest-login-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
        >
          <motion.div
            {...overlayMotion("dialog", reduce)}
            className="w-full max-w-md rounded-card border border-card-border bg-card p-6 text-center shadow-xl"
          >
            <h2 id="mock-guest-login-title" className="mb-3 text-lg font-bold text-deep">
              登入後可以直接儲存作答紀錄
            </h2>
            <p className="mb-6 text-sm leading-relaxed text-ink">
              登入後，成績與答錯的題目會自動存進你的帳號。不登入也可以照常作答，進度會暫存在這台裝置
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                ref={skipRef}
                type="button"
                onClick={onContinueAsGuest}
                className="h-12 w-full rounded-full border border-card-border bg-card px-5 text-sm font-medium text-ink hover:bg-page"
              >
                先不登入，直接開始
              </button>
              <GoogleLoginButton next={next} tone="primary" fill />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
