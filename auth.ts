import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { cache } from "react";
import { db } from "@/lib/db";
import { authConfig } from "./auth.config";
import { isDemoAccount } from "@/lib/demo/demo-accounts";
import { recordAudit } from "@/lib/audit";

const CredentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const { handlers, auth: uncachedAuth, signIn, signOut } = NextAuth({
  ...authConfig,
  secret: process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET,
  providers: [
    Credentials({
      async authorize(credentials) {
        const parsed = CredentialsSchema.safeParse(credentials);
        if (!parsed.success) return null;

        // This is the first query the app makes on a cold deploy. If the
        // database is unreachable or unmigrated, an uncaught throw here
        // surfaces as an opaque 500 with nothing in the browser to explain it.
        // Log the real cause server-side (visible in Vercel runtime logs) and
        // fail closed instead.
        let user;
        try {
          user = await db.user.findUnique({
            where: { email: parsed.data.email },
            select: {
              id: true,
              name: true,
              email: true,
              passwordHash: true,
              role: true,
              isActive: true,
              branchId: true,
              organizationId: true,
              organization: { select: { currency: true, plan: true, trialEndsAt: true } },
            },
          });
        } catch (err) {
          console.error("[auth] database lookup failed during sign-in:", err);
          return null;
        }

        if (!user || !user.isActive) return null;

        const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
        if (!valid) return null;

        // Recorded here rather than in a callback: this is the only point
        // that knows the attempt actually succeeded, for a known user, in a
        // known organisation.
        await recordAudit({
          organizationId: user.organizationId,
          userId: user.id,
          action: "LOGIN",
          entity: "User",
          entityId: user.id,
          description: `${user.name ?? user.email} signed in`,
          metadata: { email: user.email, role: user.role },
        });

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          branchId: user.branchId,
          organizationId: user.organizationId,
          currency: user.organization.currency,
          plan: user.organization.plan,
          trialEndsAt: user.organization.trialEndsAt?.toISOString() ?? null,
          isDemo: isDemoAccount(user.email),
        };
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    async jwt({ token, user }) {
      // At sign-in: stamp all fields from the user object
      if (user) {
        token.id             = user.id;
        token.role           = (user as { role: string }).role;
        token.branchId       = (user as { branchId?: string | null }).branchId ?? null;
        token.organizationId = (user as unknown as { organizationId: string }).organizationId;
        token.currency       = (user as unknown as { currency: string }).currency ?? "EUR";
        token.plan           = (user as unknown as { plan?: string }).plan ?? "STARTER";
        token.trialEndsAt    = (user as unknown as { trialEndsAt?: string | null }).trialEndsAt ?? null;
        token.isDemo         = (user as unknown as { isDemo?: boolean }).isDemo ?? false;
        token.planCheckedAt  = Date.now();
        return token;
      }

      // On subsequent refreshes: re-read plan + currency from DB every 5 minutes
      // so Stripe-triggered plan changes propagate without requiring a re-login.
      const now = Date.now();
      const lastCheck = (token.planCheckedAt as number | undefined) ?? 0;
      if (now - lastCheck > 5 * 60 * 1000) {
        // Runs on every authenticated request once the window elapses. A throw
        // here would 500 every page in the app, so keep the existing token on
        // failure and retry on the next request.
        try {
          const org = await db.organization.findUnique({
            where: { id: token.organizationId as string },
            select: { plan: true, currency: true, trialEndsAt: true },
          });
          if (org) {
            token.plan          = org.plan;
            token.currency      = org.currency;
            token.trialEndsAt   = org.trialEndsAt?.toISOString() ?? null;
            token.planCheckedAt = now;
          }
        } catch (err) {
          console.error("[auth] plan refresh failed, keeping cached token:", err);
        }
      }

      return token;
    },
  },
});

// Deduplicate auth() calls within a single request using React cache
export const auth = cache(uncachedAuth);
export { handlers, signIn, signOut };
