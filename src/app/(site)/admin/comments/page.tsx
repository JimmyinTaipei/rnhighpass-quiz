import { notFound } from "next/navigation";
import { canModerate } from "@/lib/comments/access";
import { CommentReview } from "@/components/comments/CommentReview";

export default async function AdminCommentsPage() {
  if (!(await canModerate())) notFound();
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">
      <CommentReview />
    </main>
  );
}
