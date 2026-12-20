"use client";

import { createContext, useCallback, useContext, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { getCommentCounts } from "@/lib/comments/actions";

function pageCounts() {
  const counts = new Map<string, number>();
  const pending = new Set<string>();
  const loading = new Set<string>();
  const listeners = new Map<string, Set<() => void>>();
  let timer: ReturnType<typeof setTimeout>;

  function update(id: string, n: number) {
    counts.set(id, n);
    pending.delete(id);
    listeners.get(id)?.forEach(fn => fn());
  }

  async function flush() {
    const ids = [...pending];
    pending.clear();
    ids.forEach(id => loading.add(id));
    for (let i = 0; i < ids.length; i += 100) {
      const batch = ids.slice(i, i + 100);
      const result = await getCommentCounts(batch).catch(() => null);
      for (const id of batch) {
        loading.delete(id);
        // 已開過分頁時，優先用較新的完整清單計數。
        if (result && !counts.has(id)) update(id, Object.hasOwn(result, id) ? result[id] : 0);
      }
    }
  }

  return {
    update,
    read: (id: string) => counts.get(id) ?? 0,
    subscribe(id: string, fn: () => void) {
      const set = listeners.get(id) ?? new Set();
      listeners.set(id, set);
      set.add(fn);
      if (!counts.has(id) && !loading.has(id)) {
        pending.add(id);
        clearTimeout(timer);
        timer = setTimeout(flush, 100);
      }
      return () => {
        set.delete(fn);
        if (!set.size) {
          listeners.delete(id);
          pending.delete(id);
        }
      };
    },
  };
}

const Context = createContext<ReturnType<typeof pageCounts> | null>(null);
const disabledCounts = {
  update: () => {},
  read: () => 0,
  subscribe: () => () => {},
};
export function CommentCounts({ scope, disabled = false, children }: { scope: string; disabled?: boolean; children: ReactNode }) {
  // 同一路徑重用登記結果，換頁或切換身分時重建，不能重掛作答元件。
  const store = useMemo(() => (disabled ? disabledCounts : { ...pageCounts(), scope }), [scope, disabled]);
  return <Context.Provider value={store}>{children}</Context.Provider>;
}

const empty = () => 0;
export function useCommentCount(id: string, enabled: boolean) {
  const store = useContext(Context);
  const subscribe = useCallback((fn: () => void) =>
    enabled && store ? store.subscribe(id, fn) : () => {}, [store, id, enabled]);
  return useSyncExternalStore(subscribe, () => enabled && store ? store.read(id) : 0, empty);
}

export function useUpdateCount() {
  return useContext(Context)?.update;
}
