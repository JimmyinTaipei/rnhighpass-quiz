import type { ReactNode } from "react";
import { NotesProvider, Explanation } from "./NotesProvider";
import { Quota } from "./Quota";
import { sample } from "./sample";

export function DemoNotes({ state, children }: { state: string; children?: ReactNode }) {
  const id = "105-1_BM_001";
  const notes = ["empty", "guest", "quiz"].includes(state)
    ? []
    : sample.map((body, i) => ({
        body,
        id: String(i + 1),
        target_type: "question" as const,
        target_id: id,
        subject: "01_生解",
        created_at: 1797082200000 + i * 3600000,
        updated_at: 1797082200000 + i * 3600000,
      }));
  const usage = {
    bytes: state === "full" ? 1048576 : notes.length * 240,
    count: notes.length,
    max: 8192,
    quota: 1048576,
  };
  if (state === "quota-a" || state === "quota-b")
    return (
      <Quota
        usage={{ ...usage, count: 120, bytes: 367002 }}
        questions={state === "quota-a" ? 76 : undefined}
      />
    );
  return (
    <NotesProvider demo={{ state, notes, usage }}>
      {children ?? (
        <Explanation questionId={id}>
          <p className="py-4">題目詳解</p>
        </Explanation>
      )}
    </NotesProvider>
  );
}
