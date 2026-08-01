import { TableSkeleton } from "@/components/game/table-states";
import { PageShell } from "@/components/page-shell";

/** Shown while the table state is being read from the database. */
export default function Loading() {
  return (
    <PageShell width="wide">
      <TableSkeleton />
    </PageShell>
  );
}
