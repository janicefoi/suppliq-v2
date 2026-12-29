import type { NextAuthConfig } from "next-auth";

// Edge-safe config - no Prisma, no Node-only modules.
// Used by middleware to verify JWT and enforce route guards.
const PUBLIC_PATHS = new Set(["/", "/about", "/register"]);

export const authConfig: NextAuthConfig = {
  secret: process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET,
  pages: {
    signIn: "/login",
  },
  session: { strategy: "jwt" },
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const path = nextUrl.pathname;

      // Always pass NextAuth API routes through
      if (path.startsWith("/api/auth")) return true;

      // Machine-called endpoints authenticate their own caller: Stripe checks
      // a webhook signature, the cron route a bearer token. They carry no
      // session cookie, so falling through to the login check below would
      // redirect them and the handler would never run. The matcher excludes
      // these too; this is the second line of defence.
      if (path.startsWith("/api/webhooks") || path.startsWith("/api/cron")) return true;

      // Public marketing pages - always accessible. Kept as a list because
      // the previous inline check silently made every new marketing page
      // login-only: anything not named here falls through to the catch-all
      // below and redirects to /login, which is a broken page rather than an
      // obvious error.
      if (PUBLIC_PATHS.has(path)) return true;

      // Auth pages: bounce already-authenticated users to dashboard
      if (path === "/login" || path === "/signup") {
        return isLoggedIn
          ? Response.redirect(new URL("/dashboard", nextUrl))
          : true;
      }

      // Admin-only section - non-admins bounce to /dashboard
      if (path.startsWith("/admin")) {
        if (!isLoggedIn) return false; // → /login
        if (auth?.user?.role !== "ADMIN") {
          return Response.redirect(new URL("/dashboard", nextUrl));
        }
        return true;
      }

      // Every other route requires login
      return isLoggedIn; // false → /login
    },
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as { role: string }).role;
        token.branchId = (user as { branchId?: string | null }).branchId ?? null;
        token.organizationId = (user as unknown as { organizationId: string }).organizationId;
        token.currency = (user as unknown as { currency: string }).currency ?? "EUR";
        token.plan = (user as unknown as { plan?: string }).plan ?? "STARTER";
        token.trialEndsAt = (user as unknown as { trialEndsAt?: string | null }).trialEndsAt ?? null;
        token.isDemo = (user as unknown as { isDemo?: boolean }).isDemo ?? false;
      }
      return token;
    },
    session({ session, token }) {
      session.user.id = token.id as string;
      session.user.role = token.role as string;
      session.user.branchId = (token.branchId ?? null) as string | null;
      session.user.organizationId = token.organizationId as string;
      session.user.currency = (token.currency ?? "EUR") as string;
      session.user.plan = (token.plan ?? "STARTER") as string;
      session.user.trialEndsAt = (token.trialEndsAt ?? null) as string | null;
      session.user.isDemo = (token.isDemo ?? false) as boolean;
      return session;
    },
  },
  providers: [],
};
