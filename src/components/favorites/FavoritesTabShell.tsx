"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Button, Notice } from "@/components/ui/primitives";
import { Tabs, type Choice } from "@/components/ui/controls";
import { DiscardDraftDialog } from "@/components/notes/DraftGuards";

type DraftState = { dirty: boolean; busy: boolean };

type NotesDraftGuardContextValue = {
  setDraftState: (next: DraftState) => void;
  requestLeave: (proceed: () => void, description: string) => void;
};

const NotesDraftGuardContext = createContext<NotesDraftGuardContextValue | null>(null);

export function useNotesDraftGuard() {
  return useContext(NotesDraftGuardContext);
}

/**
 * 收藏本分頁外殼（B03）：
 * 讓收藏本外層分頁切換與筆記內的「看原文／看表格／看題目」共用同一份未儲存狀態與確認視窗。
 * 沒有修改時直接切換；儲存中避免重複操作；有修改時跳「繼續編輯／捨棄草稿」。
 */
export function FavoritesTabShell<T extends string>({
  label,
  idPrefix,
  activeTab,
  tabs,
  children,
}: {
  label: string;
  idPrefix: string;
  activeTab: T;
  tabs: Choice<T>[];
  children: ReactNode;
}) {
  const router = useRouter();
  const draftRef = useRef<DraftState>({ dirty: false, busy: false });
  const [offlineHref, setOfflineHref] = useState<string | null>(null);
  const [pending, setPending] = useState<{ description: string; proceed: () => void } | null>(null);

  const setDraftState = useCallback((next: DraftState) => {
    draftRef.current = next;
  }, []);

  const requestLeave = useCallback((proceed: () => void, description: string) => {
    const { dirty, busy } = draftRef.current;
    if (busy) return;
    if (!dirty) {
      proceed();
      return;
    }
    setPending({ description, proceed });
  }, []);

  // 在 Link 交給 App Router 前攔住，避免離線 RSC 失敗後退回整頁導航。
  const switchTab = (href: string) => {
    if (!navigator.onLine) {
      setOfflineHref(href);
      return;
    }
    if (draftRef.current.busy) return;
    setOfflineHref(null);
    requestLeave(() => {
      // 確認捨棄草稿期間也可能斷線。
      if (!navigator.onLine) {
        setOfflineHref(href);
        return;
      }
      router.push(href, { scroll: false });
    }, "切換分頁後，剛才編輯的內容將會遺失");
  };

  const contextValue = useMemo(
    () => ({ setDraftState, requestLeave }),
    [setDraftState, requestLeave],
  );

  return (
    <NotesDraftGuardContext.Provider value={contextValue}>
      <Tabs
        label={label}
        idPrefix={idPrefix}
        value={activeTab}
        className="mb-4"
        tabs={tabs}
        onBeforeNavigate={(nextValue, href, event) => {
          const { dirty, busy } = draftRef.current;
          if (navigator.onLine && (nextValue === activeTab || (!dirty && !busy))) {
            setOfflineHref(null);
            return;
          }
          event.preventDefault();
          switchTab(href);
        }}
      />
      {offlineHref && (
        <Notice
          tone="incorrect"
          className="mb-4"
          action={<Button variant="gray" onClick={() => switchTab(offlineHref)}>重新讀取</Button>}
        >
          目前離線，無法切換分頁。請連上網路後再試
        </Notice>
      )}
      <div role="tabpanel" aria-labelledby={`${idPrefix}-${activeTab}`}>
        {children}
      </div>
      <DiscardDraftDialog
        open={pending !== null}
        description={pending?.description ?? "離開目前頁面後，剛才編輯的內容將會遺失"}
        onKeep={() => setPending(null)}
        onDiscard={() => {
          const action = pending;
          setPending(null);
          // 由 NotesBook 卸載時清除草稿狀態，離線留在原頁時仍須保護草稿。
          action?.proceed();
        }}
      />
    </NotesDraftGuardContext.Provider>
  );
}
