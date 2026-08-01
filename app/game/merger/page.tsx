import { redirect } from "next/navigation";

import { MergerView } from "@/app/game/merger/merger-view";
import { currentUserId } from "@/lib/auth";
import { resolveGameForUser } from "@/lib/server/active-game";
import { AppError } from "@/lib/server/errors";
import { getMergerState } from "@/lib/server/merger-service";

export const dynamic = "force-dynamic";

/** Resolve the merger that is holding up the current table. */
export default async function MergerPage({
  searchParams,
}: {
  searchParams: Promise<{ g?: string }>;
}) {
  const userId = await currentUserId();
  if (!userId) redirect("/login?next=/game/merger");

  const { g } = await searchParams;
  const target = await resolveGameForUser(userId, g);
  if (!target) redirect("/games");
  if (target.status === "LOBBY") redirect(`/setup/lobby/${target.gameId}`);

  try {
    const state = await getMergerState(target.gameId, userId);
    return <MergerView state={state} gameId={target.gameId} />;
  } catch (error) {
    // No merger pending — nothing to resolve, so go back to the table.
    if (error instanceof AppError && error.code === "NOT_FOUND") {
      redirect(`/game?g=${target.gameId}`);
    }
    throw error;
  }
}
