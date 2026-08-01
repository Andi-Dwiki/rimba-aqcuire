import { discardUnplayable } from "@/lib/server/game-service";
import { toErrorResponse } from "@/lib/server/errors";
import { ok, readJson, requireUserId } from "@/lib/server/route-helpers";
import { discardUnplayableSchema } from "@/lib/validation/game";

// Per-request by definition (session and/or database): never collect or
// prerender this at build time.
export const dynamic = "force-dynamic";

/** Set aside tiles that would merge two safe corporations, then redraw. */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const userId = await requireUserId();
    const { id } = await params;
    const { tiles } = discardUnplayableSchema.parse(await readJson(request));
    return ok(await discardUnplayable(id, userId, tiles));
  } catch (error) {
    return toErrorResponse(error);
  }
}
