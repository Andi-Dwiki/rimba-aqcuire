import { disposeDefunctStock } from "@/lib/server/merger-service";
import { toErrorResponse } from "@/lib/server/errors";
import { ok, readJson, requireUserId } from "@/lib/server/route-helpers";
import { disposalSchema } from "@/lib/validation/game";

// Per-request by definition (session and/or database): never collect or
// prerender this at build time.
export const dynamic = "force-dynamic";

/** Keep / sell / trade one player's defunct stock. */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const userId = await requireUserId();
    const { id } = await params;
    const input = disposalSchema.parse(await readJson(request));
    return ok(await disposeDefunctStock(id, userId, input));
  } catch (error) {
    return toErrorResponse(error);
  }
}
