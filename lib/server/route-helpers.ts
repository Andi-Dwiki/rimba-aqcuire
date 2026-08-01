import { NextResponse } from "next/server";

import { currentUserId } from "@/lib/auth";
import { unauthorized } from "@/lib/server/errors";

/** The signed-in user id, or throw a 401 AppError. */
export async function requireUserId(): Promise<string> {
  const userId = await currentUserId();
  if (!userId) throw unauthorized();
  return userId;
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return {};
  }
}

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ data }, { status });
}
