import { BoardLoader } from "@/components/game-fx/board-loader";
import { PageShell } from "@/components/page-shell";

/** Shown while the table state is being read from the database. */
export default function Loading() {
  return (
    <PageShell width="wide">
      <BoardLoader />
    </PageShell>
  );
}
