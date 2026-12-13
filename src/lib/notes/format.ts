export const colors = ["紅", "藍", "綠"] as const;
export type Preset = (typeof colors)[number];
export type Hex = `#${string}`;
export const defaultHex: Hex = "#1A73E8";
export type Color = Preset | Hex;
export type Run = { text: string; bold?: boolean; italic?: boolean; color?: Color };
// 保留原始列點符號、縮排與序號，切換原文模式時不重排
export type Line = { prefix: string; runs: Run[] };
export const blockPattern = /^(?:#{1,3}|>|(?: {2}| {4})?(?:[-*]|\d{1,9}\.)) /;

export function normalizeHex(value: string): Hex | undefined {
  if (!/^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(value)) return;
  return (value.length === 4 ? value.replace(/[\da-f]/gi, "$&$&") : value).toUpperCase() as Hex;
}

// 一次只處理一行。只有成對的星號才套格式；未閉合的符號留在原位。
// 先取出不支援的行內語法，避免解析連結標籤或程式碼裡的星號。
function parseRuns(source: string, color?: Color): Run[] {
  const tokens =
    /\\([\\*{}-]|#{1,3}(?= )|>(?= )|\d(?=\d{0,8}\. ))|`[^`]*`|!?\[[^\]]*\]\([^)]*\)|<[^>]*>|\{([紅藍綠]|#[\da-fA-F]{6})\|((?:\\.|[^{}\\])+)\}|(\*+)/g;
  const runs: Run[] = [];
  const open: { size: number; index: number }[] = [];
  function add(text: string) {
    if (text) runs.push({ text, color });
  }
  let pos = 0;
  for (const m of source.matchAll(tokens)) {
    add(source.slice(pos, m.index));
    if (m[1]) add(m[1]);
    else if (m[2] && !color) runs.push(...parseRuns(m[3], m[2] as Color));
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
    if (delimiter || fence || /^\s*\|.*\|\s*$/.test(line))
      return { prefix: "", runs: line ? [{ text: line }] : [] };
    const prefix = line.match(blockPattern)?.[0] ?? "";
    return { prefix, runs: parseRuns(line.slice(prefix.length)) };
  });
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
        const escaped = text.replace(/[\\*{}]/g, "\\$&");
        const stars = (bold ? "**" : "") + (italic ? "*" : "");
        content += stars + escaped + stars;
      }
      if (current) content += "}";
      return prefix || !blockPattern.test(content) ? prefix + content : content.replace(/^ */, "$&\\");
    })
    .join("\n");
}

export function plainNote(body: string) {
  return parseNote(body)
    .map((l) => l.runs.map((r) => r.text).join(""))
    .join("\n");
}

export function appendAnswer(body: string, answer: string) {
  return body + "\n\n---\n\n" + answer;
}

// 僅將本站固定格式的題目來源行轉成連結，其他輸入仍視為純文字。
export function questionSource(line: Line) {
  if (line.prefix || line.runs.length !== 1) return null;
  return /^來源：(https:\/\/quiz\.rnhighpass\.com\/exams\/[\w-]+\/(?:BM|FA|MS|OP|PC)#q-[\w-]+)$/.exec(line.runs[0].text)?.[1] ?? null;
}
