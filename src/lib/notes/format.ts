export const colors = ["紅", "藍", "綠"] as const;
export type Preset = (typeof colors)[number];
export type Hex = `#${string}`;
export const defaultHex: Hex = "#1A73E8";
export type Color = Preset | Hex;
export type Run = { text: string; math?: "inline" | "display"; bold?: boolean; italic?: boolean; color?: Color };
// 保留原始列點符號、縮排與序號，切換原文模式時不重排
export type Line = { prefix: string; runs: Run[] };
export const MAX_INDENT_LEVEL = 4;
// 編號「1. 」下的星號子項也可能對齊三格，保留原始縮排並視為一層。
export const blockPattern = /^(?:#{1,3}|>| {3}\*|(?: {2}){0,4}(?:[-*]|\d{1,9}\.)) /;

export function listPrefixInfo(prefix: string): {
  level: number;
  kind: "bullet" | "ordered";
  marker: string;
} | null {
  if (prefix === "   * ") return { level: 1, kind: "bullet", marker: "*" };
  const m = /^((?: {2}){0,4})([-*]|\d{1,9}\.) $/.exec(prefix);
  if (!m) return null;
  return {
    level: m[1].length / 2,
    kind: m[2] === "-" || m[2] === "*" ? "bullet" : "ordered",
    marker: m[2],
  };
}

export function indentPrefix(prefix: string, delta: 1 | -1): string {
  const info = listPrefixInfo(prefix);
  if (!info) return prefix;
  const nextLevel = Math.max(0, Math.min(MAX_INDENT_LEVEL, info.level + delta));
  return "  ".repeat(nextLevel) + info.marker + " ";
}

export function nextListPrefix(prefix: string): string {
  if (!prefix || prefix.startsWith("#")) return "";
  const info = listPrefixInfo(prefix);
  if (info?.kind === "ordered") {
    const nextNum = Math.min(999999999, Number(info.marker.slice(0, -1)) + 1);
    return "  ".repeat(info.level) + nextNum + ". ";
  }
  return prefix;
}

export function normalizeHex(value: string): Hex | undefined {
  if (!/^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(value)) return;
  return (value.length === 4 ? value.replace(/[\da-f]/gi, "$&$&") : value).toUpperCase() as Hex;
}

// 先辨識行內程式碼和跳脫。分隔符內側不可留白，也不跨行或跨另一個 $。
const formula = /\\\$|\$\$(?![\s$])(?:\\[^\r\n]|[^$\\\r\n])+(?<!\s)\$\$|(?<!\$)\$(?![\s$])(?:\\[^\r\n]|[^$\\\r\n])+(?<!\s)\$(?!\$)/g;

export function mathText(run: Run) {
  if (run.math === "display") return run.text.slice(2, -2);
  if (run.math === "inline") return run.text.slice(1, -1);
  return run.text === "\\$" ? "$" : run.text;
}

// 編輯器與匯出保留公式原文，只跳脫一般文字。
export function escapeOutsideMath(text: string, escape: (part: string) => string) {
  if (!text.includes("$")) return escape(text);
  let result = "";
  let pos = 0;
  for (const m of text.matchAll(new RegExp("`[^`]*`|" + formula.source, "g"))) {
    const raw = m[0];
    result += escape(text.slice(pos, m.index));
    // 匯出檔不得夾帶 HTML、Markdown 連結或圖片。
    result += raw.startsWith("`") || /[<\[\]`@]|:\/\//.test(raw) ? escape(raw) : raw;
    pos = m.index + raw.length;
  }
  return result + escape(text.slice(pos));
}

// 一次只處理一行。只有成對的星號才套格式；未閉合的符號留在原位。
// 先取出不支援的行內語法，避免解析連結標籤或程式碼裡的星號。
// 只在閱讀模式修正 AI 多包的一層反引號，編輯與匯出保留原始 Markdown。
const codeFormula = new RegExp("^`(" + formula.source + ")`$");

function parseRuns(source: string, color?: Color, reading = false): Run[] {
  const markup =
    /\\([\\*{}-]|#{1,3}(?= )|>(?= )|\d(?=\d{0,8}\. ))|`[^`]*`|!?\[[^\]]*\]\([^)]*\)|<\/?[a-zA-Z][^<>]*>|\{([紅藍綠]|#[\da-fA-F]{6})\|((?:\\.|[^{}\\])+)\}|(\*+)/g;
  const tokens = source.includes("$") ? new RegExp(markup.source + "|(" + formula.source + ")", "g") : markup;
  const runs: Run[] = [];
  const open: { size: number; index: number }[] = [];
  function add(text: string) {
    if (text) runs.push({ text, color });
  }
  let pos = 0;
  for (const m of source.matchAll(tokens)) {
    add(source.slice(pos, m.index));
    const wrapped = reading && m[0].startsWith("`$") && !m[0].startsWith("`$$")
      ? codeFormula.exec(m[0])?.[1] : undefined;
    if (wrapped) runs.push({ text: wrapped, color, math: "inline" });
    else if (m[5]) {
      if (m[5] === "\\$") add(m[5]);
      else {
        // 色彩標記的內容會額外跳脫反斜線與大括號。
        const text = color ? m[5].replace(/\\([\\*{}])/g, "$1") : m[5];
        runs.push({ text, color, math: text.startsWith("$$") ? "display" : "inline" });
      }
    } else if (m[1]) add(m[1]);
    else if (m[2] && !color) runs.push(...parseRuns(m[3], m[2] as Color, reading));
    else if (m[4] && m[4].length <= 6) {
      let count = m[4].length;
      while (count) {
        const last = open.at(-1);
        if (last && last.size <= count && last.index + 1 < runs.length) {
          open.pop();
          runs[last.index].text = "";
          for (let i = last.index + 1; i < runs.length; i++)
            runs[i][last.size === 2 ? "bold" : "italic"] = true;
          count -= last.size;
        } else {
          const size = Math.min(2, count);
          open.push({ size, index: runs.length });
          add("*".repeat(size));
          count -= size;
        }
      }
    } else add(m[0].replace(/\\([\\*{}])/g, "$1"));
    pos = m.index + m[0].length;
  }
  add(source.slice(pos));
  return runs.filter((r) => r.text);
}

export function parseNote(body: string): Line[] {
  let fence = false;
  return body.split(/\r\n?|\n/).map((line) => {
    const delimiter = /^ *```/.test(line);
    if (delimiter) fence = !fence;
    if (delimiter || fence || isPipeRow(line))
      return { prefix: "", runs: line ? [{ text: line }] : [] };
    const prefix = line.match(blockPattern)?.[0] ?? "";
    return { prefix, runs: parseRuns(line.slice(prefix.length)) };
  });
}

export type TableAlign = "left" | "center" | "right" | null;
export type NoteTable = {
  headers: Run[][];
  alignments: TableAlign[];
  rows: Run[][][];
};
export type NoteBlock =
  | { kind: "divider" }
  | { kind: "line"; line: Line }
  | { kind: "table"; table: NoteTable };

function isPipeRow(line: string): boolean {
  return /^\s*\|.*\|\s*$/.test(line);
}

function splitTableCells(line: string): string[] {
  const trimmed = line.trim();
  const inner = trimmed.slice(1, -1);
  const cells: string[] = [];
  let cur = "";
  let inCode = false;
  let braceDepth = 0;
  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i];
    if (ch === "\\" && inner[i + 1] === "|") {
      cur += "|";
      i++;
    } else if (ch === "`") {
      inCode = !inCode;
      cur += ch;
    } else if (!inCode && ch === "{") {
      braceDepth++;
      cur += ch;
    } else if (!inCode && ch === "}" && braceDepth > 0) {
      braceDepth--;
      cur += ch;
    } else if (!inCode && braceDepth === 0 && ch === "|") {
      cells.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  cells.push(cur.trim());
  return cells;
}

function parseTableSeparator(line: string, expectedCols: number): TableAlign[] | null {
  if (!isPipeRow(line) || expectedCols === 0) return null;
  const cells = splitTableCells(line);
  if (cells.length !== expectedCols) return null;
  const pattern = expectedCols === 1 ? /^:?-{3,}:?$/ : /^:?-{1,}:?$/;
  const aligns: TableAlign[] = [];
  for (const cell of cells) {
    if (!pattern.test(cell)) return null;
    const left = cell.startsWith(":");
    const right = cell.endsWith(":");
    aligns.push(left && right ? "center" : right ? "right" : left ? "left" : null);
  }
  return aligns;
}

function parseTableCell(cell: string): Run[] {
  return parseRuns(cell.replace(/<br\s*\/?>/gi, "\n"), undefined, true);
}

/** 閱讀端解析：保留逐行結構，並將標準 Markdown 表格（表頭＋分隔列＋資料列）轉成結構化表格區塊 */
export function parseNoteBlocks(body: string): NoteBlock[] {
  const rawLines = body.split(/\r\n?|\n/);
  const blocks: NoteBlock[] = [];
  let fence = false;

  for (let i = 0; i < rawLines.length; i++) {
    const raw = rawLines[i];
    const delimiter = /^ *```/.test(raw);
    if (delimiter) fence = !fence;
    if (delimiter || fence) {
      blocks.push({ kind: "line", line: { prefix: "", runs: raw ? [{ text: raw }] : [] } });
      continue;
    }

    if (raw.trim() === "---") {
      blocks.push({ kind: "divider" });
      continue;
    }
    if (isPipeRow(raw) && i + 1 < rawLines.length) {
      const headerCells = splitTableCells(raw);
      const alignments = parseTableSeparator(rawLines[i + 1], headerCells.length);
      if (alignments) {
        const headers = headerCells.map(parseTableCell);
        const rows: Run[][][] = [];
        let j = i + 2;
        while (j < rawLines.length && !/^ *```/.test(rawLines[j]) && isPipeRow(rawLines[j])) {
          const cells = splitTableCells(rawLines[j]);
          const normalized: Run[][] = [];
          for (let c = 0; c < headers.length; c++) {
            normalized.push(c < cells.length ? parseTableCell(cells[c]) : []);
          }
          rows.push(normalized);
          j++;
        }
        blocks.push({ kind: "table", table: { headers, alignments, rows } });
        i = j - 1;
        continue;
      }
    }

    if (isPipeRow(raw)) {
      blocks.push({ kind: "line", line: { prefix: "", runs: raw ? [{ text: raw }] : [] } });
      continue;
    }

    const prefix = raw.match(blockPattern)?.[0] ?? "";
    blocks.push({ kind: "line", line: { prefix, runs: parseRuns(raw.slice(prefix.length), undefined, true) } });
  }

  return blocks;
}

export function serializeNote(lines: Line[]): string {
  let fence = false;
  return lines
    .map(({ prefix, runs }) => {
      const text = runs.map((r) => r.text).join("");
      const delimiter = !prefix && /^ *```/.test(text);
      if (delimiter) fence = !fence;
      if (delimiter || fence || (!prefix && /^\s*\|.*\|\s*$/.test(text))) return text;
      if (
        runs.every((r) => !r.color && !r.bold && !r.italic) &&
        (prefix || !blockPattern.test(text)) &&
        parseRuns(text)
          .map((r) => r.text)
          .join("") === text
      )
        return prefix + text;
      let content = "";
      let current: Color | undefined;
      for (const { text, color, bold, italic } of runs) {
        if (!text) continue;
        if (color !== current) {
          if (current) content += "}";
          if (color) content += "{" + color + "|";
          current = color;
        }
        const escape = (part: string) => part.replace(/[\\*{}]/g, "\\$&");
        const escaped = color ? escape(text) : escapeOutsideMath(text, escape);
        const stars = (bold ? "**" : "") + (italic ? "*" : "");
        content += stars + escaped + stars;
      }
      if (current) content += "}";
      return prefix || !blockPattern.test(content) ? prefix + content : content.replace(/^ */, "$&\\");
    })
    .join("\n");
}

// 預覽去掉區塊語法，不改儲存、搜尋與編輯器的純文字判斷。
export function notePreview(body: string) {
  const text = (runs: Run[]) => runs.map(mathText).join("");
  return parseNoteBlocks(body).flatMap(block => {
    if (block.kind === "divider") return [];
    if (block.kind === "line") return [text(block.line.runs)];
    return [block.table.headers, ...block.table.rows].map(row => row.map(text).join(" "));
  }).join("\n").trim();
}

export function plainNote(body: string) {
  return parseNote(body)
    .map((l) => l.runs.map((r) => r.text).join(""))
    .join("\n");
}

export function appendAnswer(body: string, answer: string) {
  return body + "\n\n---\n\n" + answer;
}

// 只認本站三種固定來源路徑，其他輸入仍視為純文字。
export function answerSource(line: Line) {
  if (line.prefix || line.runs.length !== 1) return null;
  const href = line.runs[0].text.match(/^來源：(https:\/\/quiz\.rnhighpass\.com\/\S+)$/)?.[1];
  if (!href) return null;
  const path = href.slice("https://quiz.rnhighpass.com".length);
  if (/^\/exams\/[\w-]+\/(?:BM|FA|MS|OP|PC)#q-[\w-]+$/.test(path)) return { href, label: "來源題目" };
  if (/^\/learn\/[\w%-]+#[\w%-]+$/.test(path)) return { href, label: "來源段落" };
  if (/^\/tables\/(?:knowledge\/kb-|tbl_)[\w%-]+$/.test(path)) return { href, label: "來源表格" };
  return null;
}
