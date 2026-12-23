"use client";

import { useEffect, useRef, useState } from "react";
import { Star } from "lucide-react";
import { CurrentPageLogin } from "@/components/auth/CurrentPageLogin";
import { Button, FOCUS } from "@/components/ui/primitives";
import { Dialog, useToast } from "@/components/ui/overlays";
import { AUTH_UNAVAILABLE_COPY } from "@/lib/account-guard";
import { useFavorites, type FavoriteKind } from "./FavoritesProvider";

interface FavoriteButtonProps {
  /** 題目 id、知識頁 "slug"／"slug#段落id"，或 kind="table" 的 kb- 表格 id */
  questionId: string;
  kind?: FavoriteKind;
  /** 臨時測驗以開場身分為準，即使其他分頁登入也不寫收藏。 */
  guestQuiz?: boolean;
  /** 螢幕閱讀器與滑過提示用的對象名稱，例如「這一題」「這一頁」「這一段」 */
  label?: string;
  size?: number;
  className?: string;
}

/** 收藏星號(題目卡右上角、知識頁標題與段落標題)。沒有 Provider 的地方(例如模擬考站)不渲染。 */
export function FavoriteButton({ questionId, guestQuiz = false, kind = "question", label = "這一題", size = 18, className = "" }: FavoriteButtonProps) {
  const favorites = useFavorites();
  const toast = useToast();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [loginOpen, setLoginOpen] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  useEffect(() => {
    if (!hint) return;
    const t = setTimeout(() => setHint(null), 2500);
    return () => clearTimeout(t);
  }, [hint]);
  if (!favorites) return null;

  const loggedIn = guestQuiz ? false : favorites.loggedIn;
  const active = !guestQuiz && favorites.isFavorite(questionId, kind);

  const actionLabel = loggedIn === null ? "正在確認登入狀態，請稍候" : active ? `取消收藏${label}` : `收藏${label}`;

  const openLoginDialog = () => {
    // 確保開啟登入對話框前焦點在星號按鈕本身（Safari／面板內點按鈕時 activeElement 可能停在面板頂端）
    buttonRef.current?.focus({ preventScroll: true });
    setLoginOpen(true);
  };

  const onClick = async () => {
    if (loggedIn === false) {
      openLoginDialog();
      return;
    }
    setHint(null);
    const failure = await favorites.toggle(questionId, kind);
    if (failure === "not_logged_in") openLoginDialog();
    else if (failure === "favorites_limit") setHint("收藏已達上限");
    else if (failure === "account_changed") setHint("登入帳號已變更，請重新整理");
    else if (failure === "auth_unavailable") setHint(AUTH_UNAVAILABLE_COPY);
    else if (failure) setHint("收藏失敗，請再試一次");
    else if (active) {
      // 取消收藏可以復原（批次 D 37-2）：toast 約 6 秒，按了走同一個 toggle 函式、指定變回「已收藏」；
      // 此按鈕可能已因清單移除而卸載，所以用 provider 的 toggle，不依賴這個元件的狀態
      toast(`已取消收藏${label}`, {
        action: {
          label: "復原",
          run: () => {
            void favorites.toggle(questionId, kind, true).then((undoFailure) => {
              if (undoFailure === "favorites_limit") toast("收藏已達上限，無法復原", { tone: "error" });
              else if (undoFailure) toast("復原失敗，請再試一次", { tone: "error" });
            });
          },
        },
      });
    } else {
      toast(`已收藏${label}`);
    }
  };

  return (
    <span className="relative inline-flex">
      <button
        ref={buttonRef}
        type="button"
        onClick={onClick}
        aria-pressed={active}
        disabled={loggedIn === null || (!guestQuiz && favorites.isPending(questionId, kind))}
        aria-label={actionLabel}
        title={actionLabel}
        aria-busy={loggedIn === null || undefined}
        className={`favorite-button relative -m-2 inline-flex min-h-(--tap) min-w-(--tap) items-center justify-center rounded-btn transition-[color,opacity] duration-(--dur-fast) ${FOCUS} ${
          loggedIn === null
            ? "pointer-events-none opacity-0"
            : active
              ? "text-favorite"
              : "text-ink-muted hover:text-favorite"
        } ${className}`}
        data-active={active || undefined}
      >
        <Star size={size} fill={active ? "currentColor" : "none"} />
      </button>
      <Dialog
        open={loginOpen}
        onClose={() => setLoginOpen(false)}
        title="登入後才能收藏"
        actions={
          <>
            <Button variant="plain" onClick={() => setLoginOpen(false)}>取消</Button>
            <CurrentPageLogin />
          </>
        }
      >
        登入後就能把{label}存進收藏本，換裝置也能查看
        {guestQuiz && "。離開後這輪不會保存"}
      </Dialog>
      {hint && (
        <span
          role="status"
          className="ui-pop absolute top-full right-0 z-10 mt-1 whitespace-nowrap rounded-btn bg-ink-strong px-2 py-1 text-meta text-on-deep shadow-pop"
        >
          {hint}
        </span>
      )}
    </span>
  );
}
