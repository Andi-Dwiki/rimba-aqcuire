import { buyStocks } from "@/lib/server/game-service";
import { toErrorResponse } from "@/lib/server/errors";
import { ok, readJson, requireUserId } from "@/lib/server/route-helpers";
import { buyStocksSchema } from "@/lib/validation/game";

// Per-request by definition (session and/or database): never collect or
// prerender this at build time.
export const dynamic = "force-dynamic";

/** Step 2: up to three stocks, validated against the tray and your money. */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const userId = await requireUserId();
    const { id } = await params;
    const input = buyStocksSchema.parse(await readJson(request));
    return ok(await buyStocks(id, userId, input));
  } catch (error) {
    return toErrorResponse(error);
  }
}
