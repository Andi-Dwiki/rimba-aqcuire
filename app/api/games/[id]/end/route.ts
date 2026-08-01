import { announceEndGame, getGameResult } from "@/lib/server/endgame-service";
import { toErrorResponse } from "@/lib/server/errors";
import { ok, requireUserId } from "@/lib/server/route-helpers";

// Per-request by definition (session and/or database): never collect or
// prerender this at build time.
export const dynamic = "force-dynamic";

/** Announce the end of the game: pay out, sell everything, freeze the scores. */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const userId = await requireUserId();
    const { id } = await params;
    return ok(await announceEndGame(id, userId));
  } catch (error) {
    return toErrorResponse(error);
  }
}

/** Final scoring for a completed game. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const userId = await requireUserId();
    const { id } = await params;
    return ok(await getGameResult(id, userId));
  } catch (error) {
    return toErrorResponse(error);
  }
}
