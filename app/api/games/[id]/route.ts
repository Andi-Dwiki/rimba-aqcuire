import {
  abandonGame,
  getGameState,
  updateHouseRules,
} from "@/lib/server/game-service";
import { toErrorResponse } from "@/lib/server/errors";
import { ok, readJson, requireUserId } from "@/lib/server/route-helpers";
import { updateGameSchema } from "@/lib/validation/game";

// Per-request by definition (session and/or database): never collect or
// prerender this at build time.
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

/** Full table state, with other players' racks hidden. */
export async function GET(_request: Request, { params }: Context) {
  try {
    const userId = await requireUserId();
    const { id } = await params;
    return ok(await getGameState(id, userId));
  } catch (error) {
    return toErrorResponse(error);
  }
}

/** House rules (open vs secret holdings) or abandon the table. */
export async function PATCH(request: Request, { params }: Context) {
  try {
    const userId = await requireUserId();
    const { id } = await params;
    const input = updateGameSchema.parse(await readJson(request));

    if (input.status === "ABANDONED") return ok(await abandonGame(id, userId));
    if (typeof input.openHoldings === "boolean") {
      return ok(await updateHouseRules(id, userId, input.openHoldings));
    }
    return ok({ id, unchanged: true });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  try {
    const userId = await requireUserId();
    const { id } = await params;
    return ok(await abandonGame(id, userId));
  } catch (error) {
    return toErrorResponse(error);
  }
}
