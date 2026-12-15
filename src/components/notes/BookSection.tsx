import { isNoteType } from "@/lib/notes/sources";
import { getNoteUsage } from "@/lib/notes/actions";
import type { Subject } from "@/lib/types";
import { BookSummary } from "./NotesBook";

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
  const valid = subject === "none" || subjects.some((s) => s.id === subject);
  return (
    <BookSummary
      summary={summary}
      subjects={subjects}
      initial={{
        text: "",
        source: isNoteType(source) ? source : "",
        subject: valid && subject ? subject : "",
        page: Number.isSafeInteger(page) && page > 0 ? page : 1,
      }}
    />
  );
}
