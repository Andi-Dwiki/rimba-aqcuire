import { endGameConditions } from "@/lib/server/endgame-service";
import { toErrorResponse } from "@/lib/server/errors";
import { ok, requireUserId } from "@/lib/server/route-helpers";

// Per-request by definition (session and/or database): never collect or
// prerender this at build time.
export const dynamic = "force-dynamic";

/** Whether the end of the game may be announced (rulebook's two conditions). */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const userId = await requireUserId();
    const { id } = await params;
    return ok(await endGameConditions(id, userId));
  } catch (error) {
    return toErrorResponse(error);
  }
}
