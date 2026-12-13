import { staticSource } from "@/lib/content/static-source";
import { noteOrigins } from "@/lib/notes/origins";
import { groupNotes, type NoteOrigin } from "@/lib/notes/collection";
import { exportNotes } from "@/lib/notes/export";
import type { Subject } from "@/lib/types";
import { sample } from "./sample";
import { NotesBook } from "./NotesBook";

async function previewData() {
  const ids = [
    "105-1_BM_001",
    ...Array.from({ length: 24 }, (_, i) => "113-2_MS_" + String(i + 1).padStart(3, "0")),
  ];
  const questions = await staticSource.getQuestionMetaByIds(ids);
  const chapters = new Map((await staticSource.getAllChapters()).map((c) => [c.id, c.subject_id]));
  const notes = questions.flatMap((q, i) =>
    (i === 0 ? sample : [i % 2 ? "先遮住詳解，回想這題的**關鍵詞**" : "下週重新練習，再比對選項"]).map(
      (body, j) => ({
        id: q.id + "-" + j,
        target_type: "question" as const,
        target_id: q.id,
        subject: chapters.get(q.primary_chapter_id ?? 0) ?? null,
        body,
        created_at: 1797082200000 - i * 3600000 + j * 60000,
        updated_at: 1797082200000 - i * 3600000 + j * 60000,
      }),
    ),
  );
  return { notes, sources: await noteOrigins(groupNotes(notes)) };
}

export async function previewNotes() {
  return (await previewData()).notes;
}

export async function PreviewBook({ subjects, empty }: { subjects: Subject[]; empty: boolean }) {
  const { notes, sources } = empty ? { notes: [], sources: new Map<string, NoteOrigin>() } : await previewData();
  const file = await exportNotes(notes);
  return (
    <NotesBook
      subjects={subjects}
      usage={{ count: notes.length, bytes: empty ? 0 : 6880, quota: empty ? 1048576 : 8192, max: 8192 }}
      initial={{ text: "", subject: "", page: 1 }}
      demo={{ notes, sources, file }}
    />
  );
}
