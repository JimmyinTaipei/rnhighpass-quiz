import { isNoteType } from "@/lib/notes/sources";
import { getNoteUsage } from "@/lib/notes/actions";
import type { Subject } from "@/lib/types";
import { NotesBook } from "./NotesBook";

export async function BookSection({
  existing,
  subjects,
  subject,
  source,
  page,
}: {
  existing?: Awaited<ReturnType<typeof getNoteUsage>>;
  subjects: Subject[];
  subject: string | null;
  source?: unknown;
  page: number;
}) {
  const summary = existing ?? await getNoteUsage().catch(() => null);
  if (!summary?.ok) return <p role="alert">無法讀取筆記，請確認登入狀態與網路連線後重新整理</p>;
  const valid = subject === "none" || subjects.some((s) => s.id === subject);
  return (
    <NotesBook
      owner={summary.owner}
      subjects={subjects}
      usage={summary.usage}
      editable={summary.editable}
      initial={{
        text: "",
        source: isNoteType(source) ? source : "",
        subject: valid && subject ? subject : "",
        page: Number.isSafeInteger(page) && page > 0 ? page : 1,
      }}
    />
  );
}
