import { redirect } from "next/navigation";

import { ResultView } from "@/app/game/end/result-view";
import { currentUserId } from "@/lib/auth";
import { resolveGameForUser } from "@/lib/server/active-game";
import { getGameResult } from "@/lib/server/endgame-service";
import { AppError } from "@/lib/server/errors";

export const dynamic = "force-dynamic";

/** Final scoring for a completed table. */
export default async function EndOfGamePage({
  searchParams,
}: {
  searchParams: Promise<{ g?: string }>;
}) {
  const userId = await currentUserId();
  if (!userId) redirect("/login?next=/game/end");

  const { g } = await searchParams;
  const target = await resolveGameForUser(userId, g);
  if (!target) redirect("/games");

  try {
    const result = await getGameResult(target.gameId, userId);
    return <ResultView result={result} />;
  } catch (error) {
    // The game has not been scored yet — send them back to the table.
    if (error instanceof AppError && error.code === "NOT_FOUND") {
      redirect(`/game?g=${target.gameId}`);
    }
    throw error;
  }
}
