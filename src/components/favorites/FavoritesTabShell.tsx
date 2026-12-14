"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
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
          if (nextValue === activeTab) return;
          const { dirty, busy } = draftRef.current;
          if (busy) {
            event.preventDefault();
            return;
          }
          if (dirty) {
            event.preventDefault();
            setPending({
              description: "切換分頁後，剛才編輯的內容將會遺失",
              proceed: () => router.push(href, { scroll: false }),
            });
          }
        }}
      />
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
          draftRef.current = { dirty: false, busy: false };
          action?.proceed();
        }}
      />
    </NotesDraftGuardContext.Provider>
  );
}
