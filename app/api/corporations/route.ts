import { prisma } from "@/lib/prisma";
import { toErrorResponse } from "@/lib/server/errors";
import { ok } from "@/lib/server/route-helpers";

// Read at request time, not at build time — a production build must not need a
// database connection.
export const dynamic = "force-dynamic";

/** Reference data: the seven corporations plus the four spare banners. */
export async function GET() {
  try {
    const corporations = await prisma.corporation.findMany({
      orderBy: { sortOrder: "asc" },
    });
    return ok(corporations);
  } catch (error) {
    return toErrorResponse(error);
  }
}
