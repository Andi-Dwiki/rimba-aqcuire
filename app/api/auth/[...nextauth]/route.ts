import { handlers } from "@/lib/auth";

// Per-request by definition (session and/or database): never collect or
// prerender this at build time.
export const dynamic = "force-dynamic";

export const { GET, POST } = handlers;
