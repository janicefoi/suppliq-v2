/**
 * The single definition of what counts as demo data.
 *
 * Both the session flag and the nightly date shift read from here. They used
 * to decide independently: `auth.ts` compared the signed-in email, while the
 * shift simply moved every row in the database. Keeping one list means the
 * read-only account and the data that gets rewritten can never drift apart.
 */
export const DEMO_ACCOUNT_EMAILS = ["demo@suppliq.com"] as const;

export function isDemoAccount(email: string | null | undefined): boolean {
  if (!email) return false;
  const normalised = email.toLowerCase();
  return DEMO_ACCOUNT_EMAILS.some((e) => e === normalised);
}
