import { joinGame } from "@/lib/server/game-service";
import { toErrorResponse } from "@/lib/server/errors";
import { ok, readJson, requireUserId } from "@/lib/server/route-helpers";
import { joinGameSchema } from "@/lib/validation/game";

// Per-request by definition (session and/or database): never collect or
// prerender this at build time.
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const userId = await requireUserId();
    const input = joinGameSchema.parse(await readJson(request));
    return ok(await joinGame(userId, input));
  } catch (error) {
    return toErrorResponse(error);
  }
}
