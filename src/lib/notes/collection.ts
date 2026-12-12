import { noteQuestionTitle } from "../question-label";
import { plainNote } from "./format";
import type { Note } from "./repo";

export type Filter = { text: string; subject: string; page: number };
export const pageSize = 20;
export function groupNotes(notes: Note[]) {
  const groups = new Map<string, Note[]>();
  for (const note of notes) {
    const group = groups.get(note.target_id);
    if (group) group.push(note);
    else groups.set(note.target_id, [note]);
  }
  return Array.from(groups, ([id, items]) => {
    const latest = items.reduce((a, b) => (a.updated_at >= b.updated_at ? a : b));
    return { id, subject: latest.subject ?? "none", latest, items };
  }).sort((a, b) => b.latest.updated_at - a.latest.updated_at || a.id.localeCompare(b.id));
}

// 傳入資料依建立時間排序。搜尋以題為單位，預覽優先顯示命中的那一則。
export function notePage(notes: Note[], filter: Filter) {
  const query = filter.text.trim().toLowerCase();
  const counts: Record<string, number> = {};
  const hits = groupNotes(notes).flatMap((group) => {
    counts[group.subject] = (counts[group.subject] ?? 0) + 1;
    if (filter.subject && group.subject !== filter.subject) return [];
    const match = query
      ? group.items.find((note) => plainNote(note.body).toLowerCase().includes(query))
      : group.latest;
    return match ? [{ ...group, previewAI: !!match.ai_generated, preview: plainNote(match.body) }] : [];
  });
  const pages = Math.max(1, Math.ceil(hits.length / pageSize));
  const page = Math.max(1, Math.min(pages, Math.floor(filter.page) || 1));
  const rows = hits
    .slice((page - 1) * pageSize, page * pageSize)
    .map(({ id, subject, latest, items, previewAI, preview }) => ({
      id,
      subject,
      updated: latest.updated_at,
      items,
      previewAI,
      preview,
    }));
  return { page, pages, total: hits.length, counts, rows };
}

// 只回傳標題，不把靜態題幹帶進收藏本清單
export function withNoteTitles(page: ReturnType<typeof notePage>, sources: ReadonlyMap<string, string>) {
  return {
    ...page,
    rows: page.rows.map((row) => ({ ...row, title: noteQuestionTitle(row.id, sources.get(row.id)) })),
  };
}
