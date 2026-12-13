"use client";

import { useState } from "react";
import { Button, Select } from "@/components/ui/primitives";
import { Dialog, useToast } from "@/components/ui/overlays";
import { appendAnswerToNote } from "@/lib/notes/actions";
import { appendAnswer, plainNote } from "@/lib/notes/format";
import type { Note } from "@/lib/notes/repo";
import type { Usage } from "@/lib/notes/quota";
import { updatedAt } from "./NoteBody";

export type Destination = {
  type: Note["target_type"];
  target: string;
  notes: Note[];
  saved: (note: Note, usage: Usage) => void;
};

export function AnswerTransfer({ destination, answer, max, disabled, close }: {
  destination: Destination;
  answer: string;
  max: number;
  disabled: boolean;
  close: () => void;
}) {
  const { notes, type, target, saved } = destination;
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [id, select] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const selected = notes.find(n => n.id === id);
  const tooLong = selected && new TextEncoder().encode(appendAnswer(selected.body, answer)).length > max;
  const shorten = "合併後超過 8 KiB，請改存成新筆記，或選「編輯後儲存」精簡內容";

  async function submit() {
    if (busy || disabled || !selected || tooLong) return;
    setBusy(true);
    setError("");
    try {
      const result = await appendAnswerToNote(type, target, id, answer);
      if (!result.ok) {
        setError(result.reason === "too_long" ? shorten : result.reason === "quota"
          ? "筆記空間不足，請先到收藏本整理" : "無法追加，請複製回答後重新整理，確認筆記與權限");
        return;
      }
      saved(result.note, result.usage);
      toast("已追加到筆記");
      close();
    } catch {
      setError("無法確認是否已儲存，請先查看筆記再試");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button variant="gray" disabled={disabled || !notes.length} onClick={() => {
        select(notes[0].id);
        setError("");
        setOpen(true);
      }}>追加到已有筆記</Button>
      <Dialog open={open} title="追加到已有筆記" onClose={() => { if (!busy) setOpen(false); }}
        actions={<>
          <Button variant="plain" disabled={busy} onClick={() => setOpen(false)}>取消</Button>
          <Button variant="primary" loading={busy} disabled={disabled || !selected || tooLong} onClick={submit}>追加問答</Button>
        </>}>
        <div className="space-y-3">
          <Select label="選擇筆記" value={id} disabled={busy} onChange={e => { select(e.target.value); setError(""); }}>
            {notes.map(n => <option key={n.id} value={n.id}>{Array.from(plainNote(n.body)).slice(0, 30).join("")} · {updatedAt(n.updated_at)}</option>)}
          </Select>
          <p>完整問答會加在筆記末尾，並標記「AI 產生」</p>
          {(tooLong || error) && <p role="alert" className="text-incorrect-ink">{tooLong ? shorten : error}</p>}
        </div>
      </Dialog>
    </>
  );
}
