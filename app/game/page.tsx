import { redirect } from "next/navigation";

import { GameTable } from "@/app/game/game-table";
import { TableEmptyState } from "@/components/game/table-states";
import { PageShell } from "@/components/page-shell";
import { currentUserId } from "@/lib/auth";
import { resolveGameForUser } from "@/lib/server/active-game";
import { getGameState, getUnplayableTiles } from "@/lib/server/game-service";

/** Always read fresh state — the table changes whenever anyone moves. */
export const dynamic = "force-dynamic";

/**
 * The table for `?g=<id>`, or the one this player is most likely to want (see
 * resolveGameForUser). A lobby sends them to the waiting room; a finished game
 * sends them to the scores.
 */
export default async function GameTablePage({
  searchParams,
}: {
  searchParams: Promise<{ g?: string }>;
}) {
  const userId = await currentUserId();
  if (!userId) redirect("/login?next=/game");

  const { g } = await searchParams;
  const target = await resolveGameForUser(userId, g);

  if (!target) {
    return (
      <PageShell width="wide">
        <TableEmptyState />
      </PageShell>
    );
  }
  if (target.status === "LOBBY") redirect(`/setup/lobby/${target.gameId}`);
  if (target.status === "COMPLETED") redirect(`/game/end?g=${target.gameId}`);

  const [state, unplayable] = await Promise.all([
    getGameState(target.gameId, userId),
    getUnplayableTiles(target.gameId, userId),
  ]);

  return <GameTable state={state} unplayable={unplayable} />;
}
