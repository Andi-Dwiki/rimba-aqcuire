import { payMergerBonuses } from "@/lib/server/merger-service";
import { toErrorResponse } from "@/lib/server/errors";
import { ok, requireUserId } from "@/lib/server/route-helpers";

// Per-request by definition (session and/or database): never collect or
// prerender this at build time.
export const dynamic = "force-dynamic";

/** Pay the stockholder bonuses for every defunct corporation in the merger. */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const userId = await requireUserId();
    const { id } = await params;
    return ok(await payMergerBonuses(id, userId));
  } catch (error) {
    return toErrorResponse(error);
  }
}
