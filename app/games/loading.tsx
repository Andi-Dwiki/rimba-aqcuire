import { PageShell } from "@/components/page-shell";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

/** Shown while the caller's tables are read from the database. */
export default function Loading() {
  return (
    <PageShell>
      <div className="mb-8 space-y-2">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-3">
          {Array.from({ length: 3 }, (_, i) => (
            <Card key={i}>
              <CardContent className="space-y-2">
                <Skeleton className="h-6 w-48" />
                <Skeleton className="h-3 w-64 max-w-full" />
                <div className="flex gap-1 pt-1">
                  {Array.from({ length: 4 }, (_, j) => (
                    <Skeleton key={j} className="size-6 rounded-full" />
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
        <Card>
          <CardContent className="space-y-3">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
          </CardContent>
        </Card>
      </div>
    </PageShell>
  );
}
