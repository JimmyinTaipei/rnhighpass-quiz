"use client";

import type { ReactNode } from "react";
import type { Question } from "@/lib/types";
import { AISettings } from "./AISettings";
import { AskAI } from "./AskAI";
import { NotesProvider, Explanation } from "./NotesProvider";
import { Quota } from "./Quota";
import { sample } from "./sample";

const DEMO_QUESTION: Question = {
  id: "113-2_MS_012",
  source_text: "113-2-內外-12",
  exam_sitting: "113-2",
  is_makeup: false,
  exam_group_id: "MS",
  question_no: 12,
  primary_chapter_id: 1,
  topic_id: 1,
  stem: "下列關於急性心肌梗塞（AMI）病人初期給藥的敘述，何者正確？",
  option_a: "Nitroglycerin 舌下含服以擴張冠狀動脈",
  option_b: "Atropine 為常規第一線止痛藥",
  option_c: "Digoxin 為初期必用降壓藥",
  option_d: "Warfarin 立即靜脈推注溶栓",
  answer: "A",
  explanation_text: "急性心肌梗塞初期常規使用 MONA 原則，Nitroglycerin 可擴張冠狀動脈並減輕心肌耗氧量。",
  key_point: "急性心肌梗塞初期處置（MONA）",
  correct_reason: "Nitroglycerin 舌下含服可擴張冠狀動脈與周邊靜脈，減輕前負荷與胸痛。",
  wrong_options_reason: "B 適用於症狀性心搏過緩；C 非初期降壓藥；D 為口服抗凝血劑，非立即溶栓用藥。",
  extra_notes: "給藥前須確認收縮壓與是否近期使用 PDE-5 抑制劑。",
  ref: null,
};

export function DemoNotes({ state, children, questionId }: { state: string; children?: ReactNode; questionId?: string }) {
  const id = questionId ?? "105-1_BM_001";
  const bodies = state === "latex"
    ? ["**換氣過度**\n比較二氧化碳（$CO_2$）與氧氣（$O_2$），注意題目問的是「何者錯誤」\n\n| 氣體 | 分壓記號 |\n| --- | --- |\n| $CO_2$ | $PaCO_2$ |\n| $O_2$ | $PaO_2$ |"]
    : sample;
  const notes = ["empty", "guest", "quiz"].includes(state)
    ? []
    : bodies.map((body, i) => ({
        body,
        id: String(i + 1),
        target_type: "question" as const,
        target_id: id,
        subject: state === "latex" ? null : "01_生解",
        created_at: 1797082200000 + i * 3600000,
        updated_at: 1797082200000 + i * 3600000,
      }));
  const usage = {
    bytes: state === "full" ? 1048576 : notes.length * 240,
    count: notes.length,
    max: 8192,
    quota: 1048576,
  };
  if (state === "ai-settings") return <AISettings />;
  if (state === "ai-ask") {
    return (
      <AskAI
        uid="demo-uid"
        destination={{
          owner: "demo-uid",
          type: "question",
          target: DEMO_QUESTION.id,
          notes,
          allowFree: true,
          saved: () => {},
        }}
        question={DEMO_QUESTION}
        busy={false}
        full={false}
        quotaError={false}
        max={8192}
        save={async () => true}
      />
    );
  }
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
