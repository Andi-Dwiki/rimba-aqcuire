import { foundCorporation } from "@/lib/server/game-service";
import { toErrorResponse } from "@/lib/server/errors";
import { ok, readJson, requireUserId } from "@/lib/server/route-helpers";
import { foundCorporationSchema } from "@/lib/validation/game";

// Per-request by definition (session and/or database): never collect or
// prerender this at build time.
export const dynamic = "force-dynamic";

/** Choose a headquarters building + banner and take the founder's bonus stock. */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const userId = await requireUserId();
    const { id } = await params;
    const input = foundCorporationSchema.parse(await readJson(request));
    return ok(await foundCorporation(id, userId, input));
  } catch (error) {
    return toErrorResponse(error);
  }
}
