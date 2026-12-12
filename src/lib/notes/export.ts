import { chainPaperHref } from "../chain-store";
import { staticSource } from "../content/static-source";
import { noteQuestionTitle } from "../question-label";
import { parseNote, type Preset } from "./format";
import type { Note } from "./repo";
import { groupNotes } from "./collection";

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
    .replace(/([\\*`_{}\[\]()#+.!|~\-])/g, "\\$1");
}

export function markdownBody(body: string) {
  return parseNote(body)
    .map(({ prefix, runs }, i, lines) => {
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
            let content = literal(text);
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
  const [subjects, questions] = await Promise.all([
    staticSource.getSubjects(),
    staticSource.getQuestionMetaByIds(groups.map((g) => g.id)),
  ]);
  const byId = new Map(questions.map((q) => [q.id, q]));
  const names = new Map(subjects.map((s) => [s.id, s.name]));
  const lines = ["# 多保命筆記", ""];
  for (const subject of new Set(groups.map((g) => g.subject))) {
    lines.push("## " + (names.get(subject) ?? "未分類"), "");
    for (const group of groups.filter((g) => g.subject === subject)) {
      const q = byId.get(group.id);
      const href = chainPaperHref(group.id);
      const title = noteQuestionTitle(group.id, q?.source_text);
      lines.push("### " + (href ? "[" + title + "](https://quiz.rnhighpass.com" + href + ")" : title), "");
      if (q) lines.push(literal(Array.from(q.stem.replace(/\s+/g, " ")).slice(0, 40).join("").trimEnd()), "");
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
