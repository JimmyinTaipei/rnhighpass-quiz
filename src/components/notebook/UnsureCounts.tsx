"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { SubjectPicker } from "@/components/subjects/SubjectPicker";
import type { Subject } from "@/lib/types";

// 每次切換科目或收到新的伺服器清單時，由父層 key 重設這份差額。
const UnsureContext = createContext<{ removed: number; adjust: (delta: number) => void }>({ removed: 0, adjust: () => {} });

export function UnsureCounts({ children }: { children: ReactNode }) {
  const [removed, setRemoved] = useState(0);
  return (
    <UnsureContext.Provider value={{ removed, adjust: delta => setRemoved(n => n + delta) }}>
      {children}
    </UnsureContext.Provider>
  );
}

export function useAdjustUnsureCount() {
  return useContext(UnsureContext).adjust;
}

export function UnsureLabel({ total }: { total: number }) {
  const { removed } = useContext(UnsureContext);
  return <>不確定但答對（{Math.max(0, total - removed)}）</>;
}

export function UnsureSubjects({ subjects, counts, selected, preview = false }: {
  subjects: Subject[];
  counts: Map<string, number>;
  selected: string;
  preview?: boolean;
}) {
  const { removed } = useContext(UnsureContext);
  const updated = new Map(counts);
  updated.set(selected, Math.max(0, (counts.get(selected) ?? 0) - removed));
  return (
    <SubjectPicker
      subjects={subjects}
      counts={updated}
      selected={selected}
      hrefFor={id => preview ? "/dev/mistakes?tab=unsure" : `/mistakes?tab=unsure&subject=${encodeURIComponent(id)}`}
      responsive
    />
  );
}
