import NextAuth from "next-auth";

import { authConfig } from "@/lib/auth.config";

// Edge middleware: the `authorized` callback in authConfig decides which paths
// need a session; unauthenticated visitors are redirected to /login.
export const { auth: middleware } = NextAuth(authConfig);

export default middleware;

export const config = {
  matcher: ["/setup/:path*", "/game/:path*", "/games/:path*"],
};
