"use client";

import { Ellipsis, Pin, PinOff, Pencil, Trash2 } from "lucide-react";
import { Badge, Button } from "@/components/ui/primitives";
import { Dialog, Menu } from "@/components/ui/overlays";
import type { MetaChange, Note } from "@/lib/notes/repo";
import { NoteBody, updatedAt } from "./NoteBody";

export function SavedNote({
  note, disabled, edit, remove, change,
}: {
  note: Note;
  disabled: boolean;
  edit?: () => void;
  change?: (change: MetaChange) => void;
  remove: () => void;
}) {
  return (
    <article className="space-y-1">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          {!!note.pinned && <Badge className="mb-1 mr-1"><Pin size={14} />置頂</Badge>}
          {!!note.ai_generated && <Badge className="mb-1">AI 產生</Badge>}
          <NoteBody body={note.body} />
        </div>
        {!disabled && (
          <Menu
            label="筆記選單"
            items={[
              ...(edit ? [{ label: "編輯", icon: Pencil, onSelect: edit }] : []),
              ...(change ? [{
                label: note.pinned ? "取消置頂" : "置頂", icon: note.pinned ? PinOff : Pin,
                onSelect: () => change({ field: "pinned", value: !note.pinned }),
              }] : []),
              { label: "刪除", icon: Trash2, danger: true, onSelect: remove },
            ]}
          >
            <Ellipsis size={20} />
          </Menu>
        )}
      </div>
      <p className="text-meta text-ink-muted">{updatedAt(note.updated_at, note.created_at)}</p>
    </article>
  );
}

export function ConfirmDialog({
  open, busy, cancel, remove,
}: {
  open: boolean;
  busy: boolean;
  cancel: () => void;
  remove: () => void;
}) {
  return (
    <Dialog
      open={open}
      title="刪除這則筆記？"
      onClose={() => { if (!busy) cancel(); }}
      actions={
        <>
          <Button variant="plain" disabled={busy} onClick={cancel}>取消</Button>
          <Button variant="danger" loading={busy} onClick={remove}>刪除</Button>
        </>
      }
    >
      刪除後無法復原
    </Dialog>
  );
}
