import {
  mathText,
  listPrefixInfo,
  normalizeHex,
  parseNoteBlocks,
  answerSource,
  type Color,
  type Preset,
  type Run,
  type TableAlign,
} from "@/lib/notes/format";
import { Formula } from "./Formula";
import { readable, type Background } from "@/lib/notes/contrast";

export const ink: Record<Preset, string> = {
  紅: "text-note-red",
  藍: "text-note-blue",
  綠: "text-note-green",
};

export function noteInk(color: Color, bg?: Background | null) {
  const hex = normalizeHex(color);
  return hex
    ? { color: "light-dark(" + readable(hex, "light", bg) + ", " + readable(hex, "dark", bg) + ")" }
    : { className: ink[color as Preset] };
}

const BULLET_LEVELS = [
  "ml-5 list-item list-disc",
  "ml-10 list-item list-[circle]",
  "ml-15 list-item list-[square]",
  "ml-20 list-item list-disc",
  "ml-25 list-item list-[circle]",
] as const;

const NUMBER_LEVELS = ["ml-7", "ml-12", "ml-17", "ml-22", "ml-27"] as const;
const NUMBER_WIDE_LEVELS = ["ml-28", "ml-32", "ml-36", "ml-40", "ml-44"] as const;

export function block(prefix: string): {
  tag: "p" | "h1" | "h2" | "h3" | "blockquote";
  style: string;
  number?: string;
} {
  switch (prefix) {
    case "# ":
      return { tag: "h1", style: "text-display font-bold" };
    case "## ":
      return { tag: "h2", style: "text-title font-bold" };
    case "### ":
      return { tag: "h3", style: "text-body font-bold" };
    case "> ":
      return { tag: "blockquote", style: "border-l-2 border-blue-accent pl-3" };
    case "":
      return { tag: "p", style: "" };
    default: {
      const info = listPrefixInfo(prefix);
      const level = info?.level ?? (prefix.startsWith(" ") ? 1 : 0);
      if (info?.kind === "ordered" || /\d/.test(prefix)) {
        const wide = prefix.trim().length > 3;
        const numberIndent = (wide ? NUMBER_WIDE_LEVELS : NUMBER_LEVELS)[Math.min(level, NUMBER_LEVELS.length - 1)];
        return {
          tag: "p",
          style:
            numberIndent +
            " relative before:absolute before:right-full before:pr-1 before:whitespace-nowrap before:content-[attr(data-number)]",
          number: prefix.trim(),
        };
      }
      return {
        tag: "p",
        style: BULLET_LEVELS[Math.min(level, BULLET_LEVELS.length - 1)],
      };
    }
  }
}

export function updatedAt(ms: number, created?: number) {
  const d = new Date(ms + 8 * 3600000);
  return (ms === created ? "建立於 " : "更新於 ") + (d.getUTCMonth() + 1) + "/" + d.getUTCDate() + " " + d.toISOString().slice(11, 16);
}

function alignClass(align: TableAlign) {
  if (align === "center") return "text-center";
  if (align === "right") return "text-right";
  return "text-left";
}

function renderRuns(runs: Run[], bg?: Background | null) {
  return runs.map((run, j) => {
    const { text, bold, italic, color, math } = run;
    const attrs = color && noteInk(color, bg);
    const value = math ? <Formula raw={text} tex={mathText(run)} display={math === "display"} /> : mathText(run);
    const content = italic ? <em>{value}</em> : value;
    return (
      <span
        key={j}
        className={attrs?.className}
        style={attrs?.color ? { color: attrs.color } : undefined}
      >
        {bold ? <strong>{content}</strong> : content}
      </span>
    );
  });
}

export function NoteBody({ body, bg }: { body: string; bg?: Background | null }) {
  return (
    <div className={"min-w-0 flex-1 whitespace-pre-wrap text-body text-ink [overflow-wrap:anywhere]" + (bg ? "" : " bg-card")}>
      {parseNoteBlocks(body).map((entry, i) => {
        if (entry.kind === "divider") return <hr key={i} className="my-3 border-line" />;
        if (entry.kind === "table") {
          const { headers, alignments, rows } = entry.table;
          return (
            <div
              key={i}
              className="my-2 max-w-full overflow-x-auto rounded-btn border border-line bg-card"
              tabIndex={0}
              role="region"
              aria-label="筆記表格，可左右捲動"
            >
              <table style={{ minWidth: headers.length * 8 + "rem" }} className="w-full table-fixed border-collapse text-ui leading-snug whitespace-normal [overflow-wrap:break-word]">
                <thead>
                  <tr className="bg-sidebar">
                    {headers.map((cell, col) => (
                      <th
                        key={col}
                        scope="col"
                        className={`min-w-24 border-b border-line px-3 py-2 align-top font-semibold whitespace-pre-line text-blue-deep ${alignClass(alignments[col])}`}
                      >
                        {renderRuns(cell, null)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, r) => (
                    <tr key={r} className="last:[&>td]:border-b-0">
                      {row.map((cell, col) => (
                        <td
                          key={col}
                          className={`min-w-24 border-b border-line bg-card px-3 py-2 align-top whitespace-pre-line text-ink ${alignClass(alignments[col])}`}
                        >
                          {renderRuns(cell, null)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        const { line } = entry;
        const source = answerSource(line);
        if (source) return <a key={i} className="inline-flex min-h-(--tap) items-center underline" href={source.href}>查看{source.label}</a>;
        const { prefix, runs } = line;
        const { tag: Tag, style, number } = block(prefix);
        return (
          <Tag key={i} className={style} data-number={number}>
            {!runs.length && <br />}
            {renderRuns(runs, bg)}
          </Tag>
        );
      })}
    </div>
  );
}
