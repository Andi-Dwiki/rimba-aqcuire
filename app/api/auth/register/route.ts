import bcrypt from "bcryptjs";

import { prisma } from "@/lib/prisma";
import { conflict, toErrorResponse } from "@/lib/server/errors";
import { ok, readJson } from "@/lib/server/route-helpers";
import { registerSchema } from "@/lib/validation/auth";

// Per-request by definition (session and/or database): never collect or
// prerender this at build time.
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const { name, email, password } = registerSchema.parse(await readJson(request));

    const existing = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });
    if (existing) throw conflict("errors.emailTaken");

    const user = await prisma.user.create({
      data: { name, email, passwordHash: await bcrypt.hash(password, 12) },
      select: { id: true, name: true, email: true },
    });

    return ok(user, 201);
  } catch (error) {
    return toErrorResponse(error);
  }
}
