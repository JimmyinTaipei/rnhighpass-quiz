"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Fragment, Schema, Slice } from "prosemirror-model";
import { EditorState, type Command } from "prosemirror-state";
import { EditorView } from "prosemirror-view";
import { baseKeymap, toggleMark } from "prosemirror-commands";
import { keymap } from "prosemirror-keymap";
import { history, redo, undo } from "prosemirror-history";
import { Bold, List, Type } from "lucide-react";
import { Button, IconButton } from "@/components/ui/primitives";
import { colors, parseNote, plainNote, serializeNote, type Color, type Line } from "@/lib/notes/format";
import { ink } from "./NoteBody";

const schema = new Schema({
  nodes: {
    doc: { content: "paragraph+" },
    paragraph: {
      content: "text*",
      attrs: { bullet: { default: false } },
      toDOM: (n) => ["p", { class: n.attrs.bullet ? "ml-5 list-item list-disc" : "" }, 0],
    },
    text: { inline: true },
  },
  marks: {
    color: { attrs: { name: {} }, toDOM: (m) => ["span", { class: ink[m.attrs.name as Color] }, 0] },
    bold: { toDOM: () => ["strong", 0] },
  },
});

function paragraph(line: Line) {
  return schema.nodes.paragraph.create(
    { bullet: line.bullet },
    line.runs.map((run) =>
      schema.text(run.text, [
        ...(run.color ? [schema.marks.color.create({ name: run.color })] : []),
        ...(run.bold ? [schema.marks.bold.create()] : []),
      ]),
    ),
  );
}

function markdown(state: EditorState) {
  const lines: Line[] = [];
  state.doc.forEach((p) => {
    const line: Line = { bullet: p.attrs.bullet, runs: [] };
    p.forEach((n) =>
      line.runs.push({
        text: n.text!,
        bold: !!schema.marks.bold.isInSet(n.marks),
        color: schema.marks.color.isInSet(n.marks)?.attrs.name,
      }),
    );
    lines.push(line);
  });
  return serializeNote(lines);
}

const bullet: Command = (state, dispatch) => {
  const { from, to, $from } = state.selection;
  const value = !$from.parent.attrs.bullet;
  const tr = state.tr;
  state.doc.nodesBetween(from, to, (n, pos) => {
    if (n.isTextblock) tr.setNodeMarkup(pos, undefined, { bullet: value });
  });
  dispatch?.(tr);
  return true;
};

function paint(name?: Color): Command {
  return (state, dispatch) => {
    const { from, to, empty } = state.selection;
    const mark = schema.marks.color;
    const tr = state.tr;
    if (empty) {
      tr.removeStoredMark(mark);
      if (name) tr.addStoredMark(mark.create({ name }));
    } else {
      tr.removeMark(from, to, mark);
      if (name) tr.addMark(from, to, mark.create({ name }));
    }
    dispatch?.(tr);
    return true;
  };
}

const bold = toggleMark(schema.marks.bold);
const exitBullet: Command = (state, dispatch) => {
  const { parent } = state.selection.$from;
  return parent.attrs.bullet && !parent.content.size && bullet(state, dispatch);
};

export default function Editor({
  initial,
  max,
  busy,
  onSave,
  cancel,
  children,
}: {
  initial: string;
  max: number;
  busy: boolean;
  onSave: (body: string) => void;
  cancel: () => void;
  children: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const [body, setBody] = useState(initial);
  const [active, setActive] = useState<{ bold?: boolean; bullet?: boolean; color?: Color }>(() => {
    const first = parseNote(initial)[0];
    return { bullet: first.bullet, bold: first.runs[0]?.bold, color: first.runs[0]?.color };
  });
  useEffect(() => {
    const editor = new EditorView(root.current!, {
      state: EditorState.create({
        doc: schema.node("doc", null, parseNote(initial).map(paragraph)),
        plugins: [
          history(),
          keymap({
            "Mod-z": undo,
            "Mod-y": redo,
            "Mod-Shift-z": redo,
            "Mod-b": bold,
            Enter: exitBullet,
            Backspace: exitBullet,
            "Shift-Enter": baseKeymap.Enter,
          }),
          keymap(baseKeymap),
        ],
      }),
      attributes: {
        role: "textbox",
        "aria-label": "筆記內容",
        "aria-multiline": "true",
        class: "relative min-h-36 p-3 text-base whitespace-pre-wrap [overflow-wrap:anywhere] outline-none",
      },
      handlePaste(v, event) {
        const raw = event.clipboardData?.getData("text/plain") ?? "";
        if (raw) {
          const nodes = raw
            .split(/\r\n?|\n/)
            .map((s) => paragraph({ bullet: false, runs: s ? [{ text: s }] : [] }));
          v.dispatch(v.state.tr.replaceSelection(new Slice(Fragment.from(nodes), 1, 1)).scrollIntoView());
        }
        return true;
      },
      handleDOMEvents: {
        drop: (_, e) => {
          e.preventDefault();
          return true;
        },
      },
      dispatchTransaction(tr) {
        const next = editor.state.apply(tr);
        editor.updateState(next);
        if (tr.docChanged) setBody(markdown(next));
        const { $from } = next.selection;
        const marks = next.storedMarks ?? $from.marks();
        setActive({
          bold: !!schema.marks.bold.isInSet(marks),
          bullet: $from.parent.attrs.bullet,
          color: schema.marks.color.isInSet(marks)?.attrs.name,
        });
      },
    });
    view.current = editor;
    editor.focus();
    return () => {
      editor.destroy();
      view.current = null;
    };
  }, [initial]);
  useEffect(() => {
    view.current?.setProps({ editable: () => !busy });
  }, [busy]);

  function apply(command: Command) {
    const v = view.current;
    if (!v) return;
    command(v.state, v.dispatch, v);
    v.focus();
  }
  const left = max - new TextEncoder().encode(body).length;
  const tool = (label: string, command: Command, on: boolean, icon: ReactNode) => (
    <IconButton
      key={label}
      label={label}
      disabled={busy}
      pressed={on}
      className="size-11 after:inset-0"
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => apply(command)}
    >
      {icon}
    </IconButton>
  );
  return (
    <div className="space-y-2" onKeyDown={(e) => e.stopPropagation()}>
      <div className="rounded-btn border border-line-strong focus-within:border-blue-accent">
        <div role="group" aria-label="筆記格式" className="flex flex-wrap items-center border-b border-line">
          {tool("粗體", bold, !!active.bold, <Bold size={18} />)}
          {tool("列點", bullet, !!active.bullet, <List size={18} />)}
          {tool("預設字色", paint(), !active.color, <Type size={18} />)}
          {colors.map((c) =>
            tool(c + "色", paint(c), active.color === c, <Type size={19} className={ink[c]} />),
          )}
        </div>
        <div ref={root} />
      </div>
      {left < max * 0.15 && (
        <p role="status" className={left < 0 ? "text-meta text-incorrect-ink" : "text-meta text-ink-muted"}>
          {left < 0 ? "筆記太長，請縮短後再儲存" : "還能寫 " + Math.floor(left / 3) + " 字"}
        </p>
      )}
      {children}
      <div className="flex justify-end gap-2">
        <Button variant="plain" disabled={busy} onClick={cancel}>
          取消
        </Button>
        <Button
          variant="primary"
          loading={busy}
          disabled={left < 0 || !plainNote(body).trim()}
          onClick={() => onSave(body)}
        >
          儲存
        </Button>
      </div>
    </div>
  );
}
