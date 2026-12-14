"use client";

import { useState } from "react";
import { Button, SearchField, TextField, Select } from "@/components/ui/primitives";
import { Dialog, useToast } from "@/components/ui/overlays";
import { ACCOUNT_CHANGED_NOTE_COPY, ACCOUNT_UNKNOWN_NOTE_COPY } from "@/lib/account-guard";
import { useViewer } from "@/components/viewer/ViewerProvider";
import { getFreeChoices, transferAnswerToFree, appendAnswerToNote } from "@/lib/notes/actions";
import { appendAnswer, plainNote } from "@/lib/notes/format";
import type { AiScope } from "@/lib/ai/config";
import type { Note } from "@/lib/notes/repo";
import type { Usage } from "@/lib/notes/quota";
import { QuotaExceededAlert } from "./DraftGuards";
import { updatedAt } from "./NoteBody";

export type Destination = {
  owner: string;
  type: AiScope;
  target: string;
  notes: Note[];
  allowFree: boolean;
  saved: (note: Note, usage: Usage) => void;
};

export function AnswerTransfer({ destination, question, answer, max, disabled, close }: {
  destination: Destination;
  question: string;
  answer: string;
  max: number;
  disabled: boolean;
  close: () => void;
}) {
  const { owner, notes, type, target, saved } = destination;
  const viewer = useViewer();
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
    if (viewer.loading) {
      setError(ACCOUNT_UNKNOWN_NOTE_COPY);
      return;
    }
    if (!owner || viewer.userId !== owner) {
      setError(ACCOUNT_CHANGED_NOTE_COPY);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const result = await appendAnswerToNote(type, target, id, answer, owner);
      if (!result.ok) {
        setError(
          result.reason === "too_long"
            ? shorten
            : result.reason === "quota"
              ? "quota"
              : result.reason === "account_changed"
                ? ACCOUNT_CHANGED_NOTE_COPY
                : "無法追加，請複製回答後重新整理，確認筆記與權限",
        );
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
      {destination.allowFree && (
        <FreeTransfer destination={destination} question={question} answer={answer} disabled={disabled} close={close} />
      )}
      <Dialog open={open} title="追加到已有筆記" onClose={() => { if (!busy) setOpen(false); }}
        actions={<>
          <Button variant="plain" disabled={busy} onClick={() => setOpen(false)}>取消</Button>
          <Button variant="primary" loading={busy} disabled={disabled || !selected || tooLong} onClick={submit}>追加問答</Button>
        </>}>
        <div className="space-y-3">
          <Select label="選擇筆記" hint={selected && updatedAt(selected.updated_at)} value={id} disabled={busy} onChange={e => { select(e.target.value); setError(""); }}>
            {notes.map(n => <option key={n.id} value={n.id}>{Array.from(plainNote(n.body)).slice(0, 30).join("")}</option>)}
          </Select>
          <p>完整問答會加在筆記末尾，並標記「AI 產生」</p>
          {error === "quota" ? (
            <QuotaExceededAlert getDraft={() => answer} draftLabel="回答" />
          ) : (
            (tooLong || error) && <p role="alert" className="text-incorrect-ink">{tooLong ? shorten : error}</p>
          )}
        </div>
      </Dialog>
    </>
  );
}

type Choice = { title: string; id: string; updated: number };

function FreeTransfer({ destination, question, answer, disabled, close }: {
  destination: Destination;
  question: string;
  answer: string;
  disabled: boolean;
  close: () => void;
}) {
  const viewer = useViewer();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(() => Array.from(question.replace(/\s+/g, " ")).slice(0, 80).join(""));
  const [choices, setChoices] = useState<Choice[]>();
  const [append, setAppend] = useState(false);
  const [query, search] = useState("");
  const [id, select] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const hits = choices?.filter(n => n.title.toLowerCase().includes(query.trim().toLowerCase()));
  const valid = !append || hits?.some(n => n.id === id);

  async function chooseExisting() {
    setError("");
    setAppend(true);
    if (choices) return;
    if (viewer.loading) {
      setError(ACCOUNT_UNKNOWN_NOTE_COPY);
      return;
    }
    if (!destination.owner || viewer.userId !== destination.owner) {
      setError(ACCOUNT_CHANGED_NOTE_COPY);
      return;
    }
    setBusy(true);
    try {
      const response = await getFreeChoices(destination.type, destination.owner);
      if (!response.ok || response.owner !== destination.owner) {
        setError(
          !response.ok && response.reason === "account_changed"
            ? ACCOUNT_CHANGED_NOTE_COPY
            : "讀不到自由筆記，請確認登入與網路連線，再選一次「追加」",
        );
        return;
      }
      setChoices(response.choices);
    } catch {
      setError("讀不到自由筆記，請確認登入與網路連線，再選一次「追加」");
    } finally {
      setBusy(false);
    }
  }

  async function submit() {
    if (busy || disabled || !valid) return;
    if (viewer.loading) {
      setError(ACCOUNT_UNKNOWN_NOTE_COPY);
      return;
    }
    if (!destination.owner || viewer.userId !== destination.owner) {
      setError(ACCOUNT_CHANGED_NOTE_COPY);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const result = await transferAnswerToFree(
        destination.type,
        destination.target,
        answer,
        append ? { id } : { title },
        destination.owner,
      );
      if (!result.ok) {
        setError(
          result.reason === "too_long"
            ? "合併後超過 8 KiB，請改存成新筆記或精簡內容"
            : result.reason === "quota"
              ? "quota"
              : result.reason === "account_changed"
                ? ACCOUNT_CHANGED_NOTE_COPY
                : "無法儲存，請複製回答後重新整理，確認筆記與權限",
        );
        return;
      }
      destination.saved(result.note, result.usage);
      toast("已加入自由筆記");
      close();
    } catch {
      setError("無法確認是否已儲存，請先查看收藏本再試");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button variant="gray" disabled={disabled} onClick={() => setOpen(true)}>加入自由筆記</Button>
      <Dialog open={open} title="加入自由筆記" onClose={() => { if (!busy) setOpen(false); }}
        actions={<>
          <Button variant="plain" disabled={busy} onClick={() => setOpen(false)}>取消</Button>
          <Button variant="primary" loading={busy} disabled={disabled || !valid} onClick={submit}>
            {append ? "追加問答" : "建立自由筆記"}
          </Button>
        </>}>
        <fieldset disabled={busy} className="min-w-0 space-y-3">
          <div className="flex flex-wrap gap-2">
            <Button variant={append ? "plain" : "soft"} aria-pressed={!append}
              onClick={() => { setAppend(false); setError(""); }}>新建</Button>
            <Button variant={append ? "soft" : "plain"} aria-pressed={append} onClick={chooseExisting}>追加</Button>
          </div>
          {!append ? (
            <TextField label="標題（最多 80 字）" value={title}
              onChange={e => setTitle(Array.from(e.target.value).slice(0, 80).join(""))} />
          ) : choices && (
            <>
              <SearchField label="篩選自由筆記標題" hideLabel placeholder="篩選自由筆記標題" value={query}
                onClear={() => search("")} onChange={e => { search(e.target.value); select(""); }}
                countText={"共 " + hits?.length + " 則"} />
              {hits?.length ? (
                <Select label="選擇自由筆記" value={id} onChange={e => { select(e.target.value); setError(""); }}>
                  <option value="">請選擇</option>
                  {hits.map(n => <option key={n.id} value={n.id}>{n.title} · {updatedAt(n.updated)}</option>)}
                </Select>
              ) : <p>找不到筆記，請改用其他關鍵字或新建</p>}
            </>
          )}
          <p>{!append && "科目沿用原始來源。"}保留來源連結與完整問答，並標記「AI 產生」</p>
          {error === "quota" ? (
            <QuotaExceededAlert getDraft={() => answer} draftLabel="回答" />
          ) : (
            error && <p role="alert" className="text-incorrect-ink">{error}</p>
          )}
        </fieldset>
      </Dialog>
    </>
  );
}
