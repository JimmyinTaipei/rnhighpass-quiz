import { noteOrigins } from "./origins";
import { staticSource } from "../content/static-source";
import { sourceLabels } from "./sources";
import { answerSource, escapeOutsideMath, parseNote, type Preset } from "./format";
import type { Note } from "./repo";
import { freeTitle, groupNotes } from "./collection";

const light = { 紅: "#B42336", 藍: "#1556B0", 綠: "#127044" };

function timestamp(ms: number) {
  return new Date(ms + 8 * 3600000).toISOString().slice(0, 16).replace("T", " ");
}

// 只有預設或格式驗證過的六碼 hex 及格式產生標籤，原文不可變成 HTML、圖片或外部連結
function literal(text: string) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replace(/([\\*`_{}\[\]()#+.!|~\-])/g, "\\$1")
    .replaceAll(":", "&#58;")
    .replaceAll("@", "&#64;")
    .replaceAll("=", "&#61;");
}

export function markdownBody(body: string) {
  return parseNote(body)
    .map(({ prefix, runs }, i, lines) => {
      const source = answerSource(lines[i]);
      if (source) return (i ? "\n\n" : "") + "[" + source.label + "](" + source.href + ")";
      const previous = lines[i - 1];
      const list = /[-*\d]/.test(prefix);
      const previousList = previous && /[-*\d]/.test(previous.prefix);
      let separator = i ? "\n" : "";
      if (previous?.runs.length && runs.length) {
        if (!prefix && !previous.prefix) separator = "\\\n";
        else if (!(list && previousList) && !(prefix === "> " && previous.prefix === "> "))
          separator = "\n\n";
      }
      return (
        separator +
        prefix +
        runs
          .map(({ text, bold, italic, color }) => {
            let content = escapeOutsideMath(text, literal);
            if (italic) content = "<em>" + content + "</em>";
            if (bold) content = "<strong>" + content + "</strong>";
            if (!color) return content;
            const hex = color.startsWith("#") ? color : light[color as Preset];
            return '<span style="color:' + hex + '">' + content + "</span>";
          })
          .join("")
      );
    })
    .join("");
}

export async function exportNotes(notes: Note[]) {
  const groups = groupNotes(notes);
  const [subjects, origins] = await Promise.all([
    staticSource.getSubjects(),
    noteOrigins(groups),
  ]);
  const names = new Map(subjects.map((s) => [s.id, s.name]));
  const lines = ["# 多保命筆記", ""];
  for (const subject of new Set(groups.map((g) => g.subject))) {
    lines.push("## " + literal(names.get(subject) ?? "未分類"), "");
    for (const group of groups.filter((g) => g.subject === subject)) {
      const origin = origins.get(group.key);
      const title = literal((group.type === "free" ? freeTitle(group.latest) : origin?.title ?? group.id).replace(/\s+/g, " "));
      const href = origin?.href?.replaceAll("(", "%28").replaceAll(")", "%29");
      const heading = href ? "[" + title + "](https://quiz.rnhighpass.com" + href + ")" : title;
      lines.push("### " + sourceLabels[group.type] + (group.type === "free" ? " · " : "筆記 · ") + heading, "");
      if (origin?.stem) lines.push(literal(Array.from(origin.stem.replace(/\s+/g, " ")).slice(0, 40).join("").trimEnd()), "");
      for (const item of group.items) {
        lines.push(
          "建立於 " + timestamp(item.created_at) + " · 更新於 " + timestamp(item.updated_at) + (item.ai_generated ? " · AI 產生" : ""),
          "",
          markdownBody(item.body),
          "",
        );
      }
    }
  }
  return {
    filename: "多保命筆記-" + timestamp(Date.now()).slice(0, 10).replaceAll("-", "") + ".md",
    markdown: lines.join("\n"),
  };
}
