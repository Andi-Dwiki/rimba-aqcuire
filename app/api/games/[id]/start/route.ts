import { startGame } from "@/lib/server/game-service";
import { toErrorResponse } from "@/lib/server/errors";
import { ok, requireUserId } from "@/lib/server/route-helpers";

// Per-request by definition (session and/or database): never collect or
// prerender this at build time.
export const dynamic = "force-dynamic";

/** Host only: shuffle, first-player draw, deal six tiles each, open turn 1. */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const userId = await requireUserId();
    const { id } = await params;
    return ok(await startGame(id, userId));
  } catch (error) {
    return toErrorResponse(error);
  }
}
