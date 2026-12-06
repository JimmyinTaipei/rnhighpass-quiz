import { Card } from "@/components/ui/primitives";
import { Skeleton } from "@/components/ui/Skeleton";

export default function ExamPaperLoading() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-4 py-8" aria-busy="true">
      <div className="space-y-2">
        <Skeleton className="h-8 w-72" />
        <Skeleton className="h-5 w-32" />
      </div>
      <div className="space-y-4">
        {[1, 2, 3].map((n) => (
          <Card key={n} padding="md" className="space-y-3">
            <Skeleton className="h-5 w-28" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </Card>
        ))}
      </div>
    </main>
  );
}
