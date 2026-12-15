"use client";

import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { Fragment, Schema, Slice } from "prosemirror-model";
import { EditorState, Selection, type Command } from "prosemirror-state";
import { EditorView } from "prosemirror-view";
import { baseKeymap, chainCommands, toggleMark } from "prosemirror-commands";
import { keymap } from "prosemirror-keymap";
import { history, redo, undo } from "prosemirror-history";
import { InputRule, inputRules, undoInputRule } from "prosemirror-inputrules";
import {
  Bold,
  Italic,
  List,
  ListOrdered,
  Quote,
  Ellipsis,
  Palette,
  IndentIncrease,
  IndentDecrease,
} from "lucide-react";
import { Button, IconButton, Select, Textarea } from "@/components/ui/primitives";
import {
  blockPattern,
  indentPrefix,
  listPrefixInfo,
  MAX_INDENT_LEVEL,
  nextListPrefix,
  parseNote,
  plainNote,
  serializeNote,
  type Color,
  type Line,
} from "@/lib/notes/format";
import { ColorMenu } from "./ColorMenu";
import { DiscardDraftDialog, DraftNavigationGuard } from "./DraftGuards";
import { block, noteInk, NoteBody } from "./NoteBody";

const schema = new Schema({
  nodes: {
    doc: { content: "paragraph+" },
    paragraph: {
      content: "text*",
      attrs: { prefix: { default: "" } },
      toDOM(n) {
        const { tag, style, number } = block(n.attrs.prefix);
        const attrs: Record<string, string> = {};
        if (style) attrs.class = style;
        if (n.attrs.prefix) attrs["data-prefix"] = n.attrs.prefix;
        if (number) attrs["data-number"] = number;
        return [tag, attrs, 0];
      },
      parseDOM: [
        {
          tag: "p, h1, h2, h3, blockquote",
          getAttrs(dom) {
            if (!(dom instanceof HTMLElement)) return { prefix: "" };
            const explicit = dom.getAttribute("data-prefix");
            if (explicit !== null) return { prefix: explicit };
            const num = dom.getAttribute("data-number");
            if (num) return { prefix: num + " " };
            const tag = dom.tagName.toLowerCase();
            if (tag === "h1") return { prefix: "# " };
            if (tag === "h2") return { prefix: "## " };
            if (tag === "h3") return { prefix: "### " };
            if (tag === "blockquote") return { prefix: "> " };
            return { prefix: "" };
          },
        },
      ],
    },
    text: { inline: true },
  },
  marks: {
    color: {
      attrs: { name: {} },
      toDOM(m) {
        const { className, color } = noteInk(m.attrs.name);
        return [
          "span",
          color
            ? { style: "color:" + color, "data-note-color": m.attrs.name }
            : { class: className, "data-note-color": m.attrs.name },
          0,
        ];
      },
      parseDOM: [
        {
          tag: "span[data-note-color]",
          getAttrs(dom) {
            const name = (dom as HTMLElement).getAttribute("data-note-color");
            return name ? { name } : false;
          },
        },
      ],
    },
    italic: {
      toDOM: () => ["em", 0],
      parseDOM: [{ tag: "em" }, { tag: "i" }],
    },
    bold: {
      toDOM: () => ["strong", 0],
      parseDOM: [{ tag: "strong" }, { tag: "b" }],
    },
  },
});

function paragraph(line: Line) {
  return schema.nodes.paragraph.create(
    { prefix: line.prefix },
    line.runs.map((run) =>
      schema.text(run.text, [
        ...(run.color ? [schema.marks.color.create({ name: run.color })] : []),
        ...(run.italic ? [schema.marks.italic.create()] : []),
        ...(run.bold ? [schema.marks.bold.create()] : []),
      ]),
    ),
  );
}

function markdown(state: EditorState) {
  const lines: Line[] = [];
  state.doc.forEach((p) => {
    const line: Line = { prefix: p.attrs.prefix, runs: [] };
    p.forEach((n) =>
      line.runs.push({
        text: n.text!,
        bold: !!schema.marks.bold.isInSet(n.marks),
        italic: !!schema.marks.italic.isInSet(n.marks),
        color: schema.marks.color.isInSet(n.marks)?.attrs.name,
      }),
    );
    lines.push(line);
  });
  return serializeNote(lines);
}

function setPrefix(prefix: string): Command {
  return (state, dispatch) => {
    const { from, to } = state.selection;
    const tr = state.tr;
    let number = 1;
    state.doc.nodesBetween(from, to, (n, pos) => {
      if (n.isTextblock)
        tr.setNodeMarkup(pos, undefined, {
          prefix: prefix === "1. " ? number++ + ". " : prefix,
        });
    });
    dispatch?.(tr);
    return true;
  };
}

function indentList(delta: 1 | -1): Command {
  return (state, dispatch) => {
    const { from, to } = state.selection;
    let hasList = false;
    let changed = false;
    const tr = state.tr;
    state.doc.nodesBetween(from, to, (n, pos) => {
      if (!n.isTextblock) return;
      const prefix: string = n.attrs.prefix;
      if (!listPrefixInfo(prefix)) return;
      hasList = true;
      const next = indentPrefix(prefix, delta);
      if (next !== prefix) {
        tr.setNodeMarkup(pos, undefined, { prefix: next });
        changed = true;
      }
    });
    if (!hasList) return false;
    if (changed) dispatch?.(tr);
    return true;
  };
}

const exitBlock: Command = (state, dispatch) => {
  const { $from, empty } = state.selection;
  return empty && !$from.parentOffset && !!$from.parent.attrs.prefix && setPrefix("")(state, dispatch);
};

const nextLine: Command = (state, dispatch) => {
  const { $from, $to, empty } = state.selection;
  const prefix: string = $from.parent.attrs.prefix;
  if (!prefix) return false;
  if (empty && !$from.parent.content.size) return exitBlock(state, dispatch);
  if (!$from.sameParent($to)) return false;
  const next = nextListPrefix(prefix);
  const tr = empty ? state.tr : state.tr.deleteSelection();
  dispatch?.(
    tr.split(tr.selection.from, 1, [{ type: schema.nodes.paragraph, attrs: { prefix: next } }]).scrollIntoView(),
  );
  return true;
};

const rules = [
  new InputRule(new RegExp(blockPattern.source + "$"), (state, match, start, end) => {
    const pos = state.doc.resolve(start);
    if (pos.parentOffset || pos.parent.attrs.prefix) return null;
    return state.tr.delete(start, end).setNodeMarkup(pos.before(), undefined, { prefix: match[0] });
  }),
  new InputRule(/(?<![\\*])(\*{1,2})([^*]+)\1$/, (state, match, start, end) => {
    const mark = match[1].length === 2 ? schema.marks.bold : schema.marks.italic;
    const marks = state.storedMarks ?? state.selection.$from.marks();
    return state.tr
      .replaceWith(start, end, schema.text(match[2], mark.create().addToSet(marks)))
      .setStoredMarks(marks);
  }),
];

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
const italic = toggleMark(schema.marks.italic);

export default function Editor({
  initial,
  max,
  busy,
  onSave,
  cancel,
  onDirtyChange,
  extraDirty = false,
  startAtEnd = false,
  draftRef,
  children,
}: {
  initial: string;
  max: number;
  busy: boolean;
  onSave: (body: string) => void;
  cancel: () => void;
  onDirtyChange?: (dirty: boolean) => void;
  extraDirty?: boolean;
  startAtEnd?: boolean;
  draftRef?: RefObject<string>;
  children?: ReactNode;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const actionBarRef = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const [body, setBody] = useState(initial);
  const [raw, setRaw] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [inDialog, setInDialog] = useState(false);
  const [kbInset, setKbInset] = useState(0);

  // iPad／手機虛擬鍵盤彈出時，保持編輯器底部「取消／儲存」列在可視區上方；
  // 抽屜（<dialog>）內由 Sheet 自身縮放高度，頁面內編輯器則依 visualViewport 抬高 sticky 底距。
  useEffect(() => {
    const insideDialog = Boolean(wrapRef.current?.closest("dialog"));
    setInDialog(insideDialog);
    const vv = window.visualViewport;
    if (!vv) return;
    const ensureActionVisible = () => {
      const wrap = wrapRef.current;
      const bar = actionBarRef.current;
      if (!wrap || !bar || !wrap.contains(document.activeElement)) return;
      const visibleBottom = vv.offsetTop + vv.height;
      const rect = bar.getBoundingClientRect();
      if (rect.bottom > visibleBottom + 4 || rect.top < vv.offsetTop) {
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        bar.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" });
      }
    };
    const sync = () => {
      const inset = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
      const open = inset > 80 || window.innerHeight - vv.height > 80;
      setKbInset(!insideDialog && open ? inset : 0);
      if (open) requestAnimationFrame(ensureActionVisible);
    };
    sync();
    vv.addEventListener("resize", sync);
    vv.addEventListener("scroll", sync);
    return () => {
      vv.removeEventListener("resize", sync);
      vv.removeEventListener("scroll", sync);
    };
  }, []);

  const dirty = body !== initial || extraDirty;
  useEffect(() => {
    if (draftRef) draftRef.current = body;
  }, [body, draftRef]);
  useEffect(() => {
    onDirtyChange?.(dirty);
  }, [dirty, onDirtyChange]);
  useEffect(() => () => {
    onDirtyChange?.(false);
  }, [onDirtyChange]);
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  const [active, setActive] = useState(() => {
    const { prefix, runs } = parseNote(initial)[0];
    return { prefix, bold: !!runs[0]?.bold, italic: !!runs[0]?.italic, color: runs[0]?.color };
  });
  useEffect(() => {
    const editor = new EditorView(root.current!, {
      state: EditorState.create({
        doc: schema.node("doc", null, parseNote(initial).map(paragraph)),
        plugins: [
          history(),
          inputRules({ rules }),
          keymap({
            "Mod-z": undo,
            "Mod-y": redo,
            "Mod-Shift-z": redo,
            "Mod-b": bold,
            "Mod-i": italic,
            Enter: nextLine,
            Tab: indentList(1),
            "Shift-Tab": indentList(-1),
            Backspace: chainCommands(undoInputRule, exitBlock),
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
          const lines = parseNote(raw);
          const formatted = lines.some((l) => l.prefix || l.runs.some((r) => r.bold || r.italic || r.color));
          const nodes = formatted
            ? lines.map(paragraph)
            : raw.split(/\r\n?|\n/).map((s) => paragraph({ prefix: "", runs: s ? [{ text: s }] : [] }));
          const { $from, $to } = v.state.selection;
          const tr = v.state.tr;
          if (formatted && !$from.parentOffset && $to.parentOffset === $to.parent.content.size)
            tr.replaceWith($from.before(), $to.after(), nodes);
          else {
            const open = lines[0].prefix ? 0 : 1;
            tr.replaceSelection(new Slice(Fragment.from(nodes), open, 1));
          }
          v.dispatch(tr.scrollIntoView());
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
          italic: !!schema.marks.italic.isInSet(marks),
          prefix: $from.parent.attrs.prefix,
          color: schema.marks.color.isInSet(marks)?.attrs.name,
        });
      },
    });
    view.current = editor;
    if (startAtEnd) editor.dispatch(editor.state.tr.setSelection(Selection.atEnd(editor.state.doc)));
    editor.focus();
    return () => {
      editor.destroy();
      view.current = null;
    };
  }, [initial, startAtEnd]);
  useEffect(() => {
    view.current?.setProps({ editable: () => !busy });
  }, [busy]);

  function apply(command: Command) {
    const v = view.current;
    if (!v) return;
    command(v.state, v.dispatch, v);
    v.focus();
  }
  function toggleMode() {
    const v = view.current;
    if (raw && v) {
      v.dispatch(v.state.tr.replaceWith(0, v.state.doc.content.size, parseNote(body).map(paragraph)));
      requestAnimationFrame(() => v.focus());
    }
    setRaw(!raw);
  }

  const left = max - new TextEncoder().encode(body).length;
  return (
    <div
      ref={wrapRef}
      className="space-y-2"
      onKeyDown={(e) => e.stopPropagation()}
      onFocusCapture={() => {
        const vv = window.visualViewport;
        const bar = actionBarRef.current;
        if (!vv || !bar) return;
        requestAnimationFrame(() => {
          const rect = bar.getBoundingClientRect();
          if (rect.bottom > vv.offsetTop + vv.height + 4) {
            const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            bar.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" });
          }
        });
      }}
    >
      <div className="@container rounded-btn border border-line-strong bg-card focus-within:border-blue-accent">
        <Toolbar busy={busy} raw={raw} active={active} run={apply} toggleMode={toggleMode} />
        {raw && (
          <Textarea
            label="Markdown 原文"
            hideLabel
            autoFocus
            disabled={busy}
            rows={10}
            value={body}
            className="p-2 font-mono"
            onChange={(e) => setBody(e.target.value)}
          />
        )}
        <div hidden={raw} ref={root} />
      </div>
      {body.includes("$") && (
        <details className="text-ui">
          <summary className="cursor-pointer py-3 text-blue-deep">預覽筆記</summary>
          <NoteBody body={body} />
        </details>
      )}
      {left < max * 0.15 && (
        <p role="status" className={left < 0 ? "text-meta text-incorrect-ink" : "text-meta text-ink-muted"}>
          {left < 0 ? "筆記太長，請縮短後再儲存" : "還能寫 " + Math.floor(left / 3) + " 字"}
        </p>
      )}
      {children}
      <div
        ref={actionBarRef}
        style={kbInset > 0 ? { bottom: kbInset } : undefined}
        className={
          "sticky z-10 flex justify-end gap-2 border-t border-line bg-card py-2" +
          (inDialog ? " bottom-0" : " bottom-(--chrome-bottom)")
        }
      >
        <Button
          variant="plain"
          disabled={busy}
          onClick={() => {
            if (busy) return;
            if (dirty) {
              setConfirmCancel(true);
              return;
            }
            cancel();
          }}
        >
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
      {dirty && <DraftNavigationGuard busy={busy} />}
      <DiscardDraftDialog
        open={confirmCancel}
        description="取消編輯後，剛才編輯的內容將會遺失"
        onKeep={() => setConfirmCancel(false)}
        onDiscard={() => {
          setConfirmCancel(false);
          cancel();
        }}
      />
    </div>
  );
}

function Toolbar({
  busy,
  raw,
  active,
  run,
  toggleMode,
}: {
  busy: boolean;
  raw: boolean;
  active: { prefix: string; bold: boolean; italic: boolean; color?: Color };
  run: (command: Command) => void;
  toggleMode: () => void;
}) {
  const [panel, setPanel] = useState<"more" | "color" | null>(null);
  function apply(command: Command) {
    setPanel(null);
    run(command);
  }
  const { prefix } = active;
  const listInfo = listPrefixInfo(prefix);
  const numbered = listInfo?.kind === "ordered";
  const bullet = listInfo?.kind === "bullet";
  const indentLevel = listInfo?.level ?? 0;
  const quote = prefix === "> ";

  const tool = (label: string, command: Command, on: boolean, icon: ReactNode, disabled = false) => (
    <IconButton
      key={label}
      label={label}
      disabled={busy || disabled}
      pressed={on}
      className="size-11 after:inset-0"
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => apply(command)}
    >
      {icon}
    </IconButton>
  );
  const extra = (
    <>
      <Select
        label="標題"
        hideLabel
        disabled={busy}
        value={prefix.startsWith("#") ? prefix : ""}
        onChange={(e) => apply(setPrefix(e.target.value))}
      >
        <option value="">內文</option>
        {["# ", "## ", "### "].map((p, i) => (
          <option value={p} key={p}>
            標題 {i + 1}
          </option>
        ))}
      </Select>
      {tool("編號列點", setPrefix(numbered ? "" : "1. "), numbered, <ListOrdered size={18} />)}
      {tool("引用", setPrefix(quote ? "" : "> "), quote, <Quote size={18} />)}
      {(bullet || numbered) && (
        <>
          {tool("減少縮排", indentList(-1), false, <IndentDecrease size={18} />, indentLevel <= 0)}
          {tool("增加縮排", indentList(1), false, <IndentIncrease size={18} />, indentLevel >= MAX_INDENT_LEVEL)}
        </>
      )}
    </>
  );
  return (
    <>
      <div
        role="group"
        aria-label="筆記格式"
        className="flex flex-wrap items-center border-b border-line p-1"
      >
        {!raw && (
          <>
            {tool("粗體", bold, active.bold, <Bold size={18} />)}
            {tool("斜體", italic, active.italic, <Italic size={18} />)}
            {tool("列點", setPrefix(bullet ? "" : "- "), bullet, <List size={18} />)}
            <div className="hidden items-center @lg:flex">{extra}</div>
            <IconButton
              label="字色"
              disabled={busy}
              className="size-11 after:inset-0"
              aria-expanded={panel === "color"}
              pressed={panel === "color"}
              onClick={() => setPanel(panel === "color" ? null : "color")}
            >
              <Palette size={19} />
            </IconButton>
            <IconButton
              label="更多"
              disabled={busy}
              className="size-11 after:inset-0 @lg:hidden"
              aria-expanded={panel === "more"}
              pressed={panel === "more"}
              onClick={() => setPanel(panel === "more" ? null : "more")}
            >
              <Ellipsis size={19} />
            </IconButton>
          </>
        )}
        <Button
          variant="gray"
          className="ml-auto px-2"
          disabled={busy}
          aria-pressed={raw}
          aria-label={raw ? "切換到格式編輯" : "切換到 Markdown 原文"}
          onClick={() => {
            setPanel(null);
            toggleMode();
          }}
        >
          Aa／MD
        </Button>
      </div>
      {panel === "more" && (
        <div className="flex flex-wrap items-center border-b border-line p-1 @lg:hidden">{extra}</div>
      )}
      {panel === "color" && !busy && <ColorMenu active={active.color} apply={(c) => apply(paint(c))} />}
    </>
  );
}
