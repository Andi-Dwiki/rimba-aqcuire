import type { NextAuthConfig } from "next-auth";

/** Paths that require a signed-in account. */
const PROTECTED_PREFIXES = ["/setup", "/game", "/games"];

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

/**
 * Edge-safe half of the Auth.js config: no Prisma, no bcrypt. Imported both by
 * `lib/auth.ts` (which adds the credentials provider) and by `middleware.ts`.
 */
export const authConfig = {
  pages: { signIn: "/login" },
  session: { strategy: "jwt" },
  trustHost: true,
  providers: [],
  callbacks: {
    authorized({ auth, request }) {
      const signedIn = Boolean(auth?.user);
      if (isProtectedPath(request.nextUrl.pathname)) return signedIn;
      return true;
    },
    jwt({ token, user }) {
      if (user) {
        token.sub = user.id;
        token.name = user.name;
        token.email = user.email;
      }
      return token;
    },
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      return session;
    },
  },
} satisfies NextAuthConfig;
