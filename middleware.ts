import NextAuth from "next-auth";
import { authConfig } from "./auth.config";

// Use the edge-safe config - Prisma never runs in middleware
export default NextAuth(authConfig).auth;

export const config = {
  // Run on all routes except Next.js internals, static assets, and endpoints
  // called by machines rather than browsers.
  //
  // Static files are excluded by extension. Only .png was listed before, so
  // every other asset in public/ went through the auth check and redirected
  // to /login, which a browser shows as a broken image rather than an error.
  //
  // Stripe and Vercel Cron send a signature or bearer token, never a session
  // cookie, so the auth check would redirect them to /login and the handler
  // would never run. Both verify their own caller.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|api/webhooks|api/cron|.*\\.(?:png|jpe?g|gif|webp|avif|svg|ico)$).*)",
  ],
};
