import { staticSource } from "@/lib/content/static-source";
import { QuestionCard } from "@/components/quiz/QuestionCard";
import { DemoNotes } from "@/components/notes/DemoNotes";
import { notFound } from "next/navigation";
import { isMockOnly } from "@/lib/site-mode";
import { Card } from "@/components/ui/primitives";

export default async function NotesPreview({ searchParams }: { searchParams: Promise<{ state?: string }> }) {
  if (process.env.NODE_ENV !== "development" || isMockOnly()) notFound();
  const { state = "empty" } = await searchParams;
  if (state === "latex") {
    const [question] = await staticSource.getQuestionsByIds(["110-1_OP_013"]);
    if (!question) notFound();
    return (
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6">
        <DemoNotes state={state} questionId={question.id}>
          <QuestionCard question={question} isLoggedIn={false} mode="exam" browseMode />
        </DemoNotes>
      </main>
    );
  }
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-6">
      <Card>
        <DemoNotes state={state} />
      </Card>
    </main>
  );
}
