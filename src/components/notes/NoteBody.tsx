import { questionSource, normalizeHex, parseNote, type Color, type Preset } from "@/lib/notes/format";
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
      const indent = prefix.startsWith(" ") ? "ml-10" : "ml-5";
      const wide = prefix.trim().length > 3;
      const numberIndent = prefix.startsWith(" ") ? (wide ? "ml-32" : "ml-12") : wide ? "ml-28" : "ml-7";
      return /\d/.test(prefix)
        ? {
            tag: "p",
            style:
              numberIndent +
              " relative before:absolute before:right-full before:pr-1 before:whitespace-nowrap before:content-[attr(data-number)]",
            number: prefix.trim(),
          }
        : { tag: "p", style: indent + " list-item list-disc" };
    }
  }
}

export function updatedAt(ms: number, created?: number) {
  const d = new Date(ms + 8 * 3600000);
  return (ms === created ? "建立於 " : "更新於 ") + (d.getUTCMonth() + 1) + "/" + d.getUTCDate() + " " + d.toISOString().slice(11, 16);
}

export function NoteBody({ body, bg }: { body: string; bg?: Background | null }) {
  return (
    <div className={"min-w-0 flex-1 whitespace-pre-wrap text-body text-ink [overflow-wrap:anywhere]" + (bg ? "" : " bg-card")}>
      {parseNote(body).map((line, i) => {
        const source = questionSource(line);
        if (source) return <a key={i} className="inline-flex min-h-(--tap) items-center underline" href={source}>查看來源題目</a>;
        const { prefix, runs } = line;
        const { tag: Tag, style, number } = block(prefix);
        return (
          <Tag key={i} className={style} data-number={number}>
            {!runs.length && <br />}
            {runs.map(({ text, bold, italic, color }, j) => {
              const attrs = color && noteInk(color, bg);
              const content = italic ? <em>{text}</em> : text;
              return (
                <span
                  key={j}
                  className={attrs?.className}
                  style={attrs?.color ? { color: attrs.color } : undefined}
                >
                  {bold ? <strong>{content}</strong> : content}
                </span>
              );
            })}
          </Tag>
        );
      })}
    </div>
  );
}
