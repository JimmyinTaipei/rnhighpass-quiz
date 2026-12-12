import type { ReactNode } from "react";
import { NotesProvider, Explanation } from "./NotesProvider";
import { Quota } from "./Quota";

export const sample = [
  "{紅|**先讀題幹**}，圈出關鍵詞\n- 注意題目問的是「正確」或「錯誤」\n- {藍|逐一排除}不符合的選項",
  "第二次練習\n{綠|先說出理由}，再看詳解",
  "**週末複習**\n整理相似的題型，試著用自己的話解釋",
];
export function DemoNotes({ state, children }: { state: string; children?: ReactNode }) {
  const id = "105-1_BM_001";
  const notes = ["empty", "guest", "quiz"].includes(state)
    ? []
    : sample.map((body, i) => ({
        body,
        id: String(i + 1),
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
