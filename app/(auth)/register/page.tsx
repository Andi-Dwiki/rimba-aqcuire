import { redirect } from "next/navigation";

import { AuthForm } from "@/app/(auth)/auth-form";
import { currentUserId } from "@/lib/auth";

/** Only same-origin paths are honoured, so the callback cannot be an open redirect. */
function toPath(url?: string): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url, "http://localhost");
    return parsed.pathname.startsWith("/") ? parsed.pathname + parsed.search : null;
  } catch {
    return null;
  }
}

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; callbackUrl?: string }>;
}) {
  const { next, callbackUrl } = await searchParams;
  const target = next ?? toPath(callbackUrl) ?? "/games";
  if (await currentUserId()) redirect(target);
  return <AuthForm mode="register" next={target} />;
}
