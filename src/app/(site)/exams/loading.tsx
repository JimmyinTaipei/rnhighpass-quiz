import { Card } from "@/components/ui/primitives";
import { Skeleton } from "@/components/ui/Skeleton";

export default function ExamsLoading() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 space-y-6 px-4 py-8" aria-busy="true">
      <div className="space-y-2">
        <Skeleton className="h-8 w-36" />
        <Skeleton className="h-5 w-80" />
      </div>
      <Card padding="md" className="space-y-3">
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-72 w-full" />
      </Card>
    </main>
  );
}
