import { placeTile } from "@/lib/server/game-service";
import { toErrorResponse } from "@/lib/server/errors";
import { ok, readJson, requireUserId } from "@/lib/server/route-helpers";
import { placeTileSchema } from "@/lib/validation/game";

// Per-request by definition (session and/or database): never collect or
// prerender this at build time.
export const dynamic = "force-dynamic";

/**
 * Step 1 of a turn. Returns what happened: NOTHING / GROW / FOUND (the client
 * then picks a banner) / MERGE (turn parks in MERGER_PENDING).
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const userId = await requireUserId();
    const { id } = await params;
    const { tile } = placeTileSchema.parse(await readJson(request));
    return ok(await placeTile(id, userId, tile));
  } catch (error) {
    return toErrorResponse(error);
  }
}
