import { createGame, listGamesForUser } from "@/lib/server/game-service";
import { toErrorResponse } from "@/lib/server/errors";
import { ok, readJson, requireUserId } from "@/lib/server/route-helpers";
import { createGameSchema } from "@/lib/validation/game";

// Per-request by definition (session and/or database): never collect or
// prerender this at build time.
export const dynamic = "force-dynamic";

/** Games the caller has a seat at, newest activity first. */
export async function GET() {
  try {
    const userId = await requireUserId();
    return ok(await listGamesForUser(userId));
  } catch (error) {
    return toErrorResponse(error);
  }
}

/** Create a table and take seat 0 as host + banker. */
export async function POST(request: Request) {
  try {
    const userId = await requireUserId();
    const input = createGameSchema.parse(await readJson(request));
    return ok(await createGame(userId, input), 201);
  } catch (error) {
    return toErrorResponse(error);
  }
}
