import { chooseSurvivor } from "@/lib/server/merger-service";
import { toErrorResponse } from "@/lib/server/errors";
import { ok, readJson, requireUserId } from "@/lib/server/route-helpers";
import { chooseSurvivorSchema } from "@/lib/validation/game";

// Per-request by definition (session and/or database): never collect or
// prerender this at build time.
export const dynamic = "force-dynamic";

/** Mergemaker breaks a tie for largest corporation. */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const userId = await requireUserId();
    const { id } = await params;
    const { corporationId } = chooseSurvivorSchema.parse(await readJson(request));
    return ok(await chooseSurvivor(id, userId, corporationId));
  } catch (error) {
    return toErrorResponse(error);
  }
}
