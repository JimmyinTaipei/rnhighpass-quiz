import { DemoNotes } from "@/components/notes/DemoNotes";
import { notFound } from "next/navigation";
import { isMockOnly } from "@/lib/site-mode";
import { Card } from "@/components/ui/primitives";

export default async function NotesPreview({ searchParams }: { searchParams: Promise<{ state?: string }> }) {
  if (process.env.NODE_ENV !== "development" || isMockOnly()) notFound();
  const { state = "empty" } = await searchParams;
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-6">
      <Card>
        <DemoNotes state={state} />
      </Card>
    </main>
  );
}
