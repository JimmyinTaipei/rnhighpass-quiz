"use client";

import { useState } from "react";
import { backgrounds, backgroundClass, type Background } from "@/lib/notes/contrast";
import { Palette, Ellipsis, Pin, PinOff, Pencil, Trash2 } from "lucide-react";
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
  const [choosing, setChoosing] = useState(false);
  return (
    <article className={"space-y-1 " + backgroundClass(note.bg_color)}>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          {!!note.pinned && <Badge className="mb-1 mr-1"><Pin size={14} />置頂</Badge>}
          {!!note.ai_generated && <Badge className="mb-1">AI 產生</Badge>}
          <NoteBody body={note.body} bg={note.bg_color} />
        </div>
        {!disabled && (
          <Menu
            label="筆記選單"
            items={[
              ...(edit ? [{ label: "編輯", icon: Pencil, onSelect: edit }] : []),
              ...(change ? [{
                label: note.pinned ? "取消置頂" : "置頂", icon: note.pinned ? PinOff : Pin,
                onSelect: () => change({ field: "pinned", value: !note.pinned }),
              }, { label: "背景色", icon: Palette, onSelect: () => setChoosing(true) }] : []),
              { label: "刪除", icon: Trash2, danger: true, onSelect: remove },
            ]}
          >
            <Ellipsis size={20} />
          </Menu>
        )}
      </div>
      {change && (
        <Dialog open={choosing} title="筆記背景色" onClose={() => setChoosing(false)}
          actions={<Button variant="plain" onClick={() => setChoosing(false)}>取消</Button>}>
          <div className="grid gap-2">
            {[null, ...Object.keys(backgrounds) as Background[]].map(bg => (
              <Button key={bg ?? "default"} variant="plain" disabled={disabled}
                aria-pressed={(note.bg_color ?? null) === bg}
                className={"min-h-(--tap) text-ink " + (bg ? backgrounds[bg].css : "bg-card")}
                onClick={() => {
                  setChoosing(false);
                  if ((note.bg_color ?? null) !== bg) change({ field: "bg_color", value: bg });
                }}>
                {bg ? backgrounds[bg].label : "預設（無背景色）"}
                {(note.bg_color ?? null) === bg && " ✓"}
              </Button>
            ))}
          </div>
        </Dialog>
      )}
      <p className={note.bg_color ? "text-meta text-ink" : "text-meta text-ink-muted"}>{updatedAt(note.updated_at, note.created_at)}</p>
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
      刪除後可在數秒內點「復原」救回，之後將無法復原
    </Dialog>
  );
}
