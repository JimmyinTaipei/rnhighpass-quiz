import { notFound } from "next/navigation";
import { isMockOnly } from "@/lib/site-mode";
import { Card } from "@/components/ui/primitives";

export default async function NotesPreview({ searchParams }: { searchParams: Promise<{ state?: string }> }) {
  if (process.env.NODE_ENV !== "development" || isMockOnly()) notFound();
  const { state = "empty" } = await searchParams;
  return <main className="mx-auto max-w-3xl px-4 py-6"><Card>個人筆記預覽（{state}）</Card></main>;
}
