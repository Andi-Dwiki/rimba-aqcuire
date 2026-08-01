import { prisma } from "@/lib/prisma";
import { toErrorResponse } from "@/lib/server/errors";
import { ok } from "@/lib/server/route-helpers";

// Read at request time, not at build time — a production build must not need a
// database connection.
export const dynamic = "force-dynamic";

/** Reference data: the stockholder info card, cheapest row first. */
export async function GET() {
  try {
    const rows = await prisma.priceChartRow.findMany({ orderBy: { id: "asc" } });
    return ok(rows);
  } catch (error) {
    return toErrorResponse(error);
  }
}
