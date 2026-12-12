export const colors = ["紅", "藍", "綠"] as const;
export type Color = typeof colors[number];
export type Run = { text: string; bold?: boolean; color?: Color };
export type Line = { bullet: boolean; runs: Run[] };

// 只辨識完整的標記。反斜線保留編輯器中手打的標記字元。
function parseRuns(source: string, color?: Color): Run[] {
  const tokens = /\\([\\*{}-])|\{([紅藍綠])\|((?:\\.|[^{}\\])+)\}|\*\*((?:\\.|[^*\\]|\*(?!\*))+)\*\*/g;
  const runs: Run[] = [];
  function add(text: string, bold = false) {
    if (!text) return;
    const last = runs.at(-1);
    if (last && !!last.bold === bold && last.color === color) last.text += text;
    else runs.push({ text, bold, color });
  }
  let pos = 0;
  for (const m of source.matchAll(tokens)) {
    add(source.slice(pos, m.index));
    if (m[1]) add(m[1]);
    else if (m[2] && !color) runs.push(...parseRuns(m[3], m[2] as Color));
    else if (m[4]) add(m[4].replace(/\\([\\*{}-])/g, "$1"), true);
    else add(m[0]);
    pos = m.index + m[0].length;
  }
  add(source.slice(pos));
  return runs;
}

export function parseNote(body: string): Line[] {
  return body.split(/\r?\n/).map(line => {
    const bullet = line.startsWith("- ");
    return { bullet, runs: parseRuns(bullet ? line.slice(2) : line) };
  });
}

export function serializeNote(lines: Line[]): string {
  return lines.map(({ bullet, runs }) => {
    let content = "";
    let current: Color | undefined;
    for (const { text, color, bold } of runs) {
      if (!text) continue;
      if (color !== current) {
        if (current) content += "}";
        if (color) content += "{" + color + "|";
        current = color;
      }
      const escaped = text.replace(/[\\*{}]/g, "\\$&");
      content += bold ? "**" + escaped + "**" : escaped;
    }
    if (current) content += "}";
    return bullet ? "- " + content : content.replace(/^- /, "\\- ");
  }).join("\n");
}

export function plainNote(body: string) {
  return parseNote(body).map(l => l.runs.map(r => r.text).join("")).join("\n");
}
