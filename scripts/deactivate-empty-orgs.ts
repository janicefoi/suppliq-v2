/**
 * Deactivates organisations that hold no data.
 *
 * The production database accumulated leftovers from an earlier project and
 * from testing. They are invisible in the app, since every query is scoped to
 * the signed-in user's organisation, but they are not free: the AI service's
 * nightly jobs fan out over get_all_org_ids(), which selects every org where
 * isActive is true. Each empty org therefore costs a round of Claude calls a
 * night to produce forecasts and a briefing about nothing.
 *
 * Setting isActive = false removes them from that fan-out. It is deliberately
 * not a delete: dropping an organisation means cascading through 18 tables of
 * live data for rows nobody can see, and this is reversible by flipping the
 * flag back.
 *
 * It does NOT affect sign-in. auth.ts checks the user's own isActive flag, not
 * the organisation's, so members of a deactivated org can still log in and see
 * their (empty) data.
 *
 * Dry run by default. Nothing is written without --apply.
 *
 *   npm run db:deactivate-empty-orgs                 # show what would change
 *   npm run db:deactivate-empty-orgs -- --apply      # actually change it
 *
 * Against production, set PROD_DATABASE_URL first.
 */

import { readFileSync, existsSync } from "node:fs";
import { PrismaClient } from "@prisma/client";

function loadEnvFiles() {
  const fromShell = new Set(Object.keys(process.env));
  for (const file of [".env", ".env.local"]) {
    if (!existsSync(file)) continue;
    for (const line of readFileSync(file, "utf8").split("\n")) {
      const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
      if (!match) continue;
      const [, key, rawValue] = match;
      if (fromShell.has(key)) continue;
      process.env[key] = rawValue.trim().replace(/^["']|["']$/g, "");
    }
  }
}

async function main() {
  loadEnvFiles();
  const apply = process.argv.includes("--apply");

  const raw = process.env.PROD_DATABASE_URL ?? process.env.DATABASE_URL;
  if (!raw) {
    console.error("\nNo database URL. Set DATABASE_URL, or PROD_DATABASE_URL for a remote database.\n");
    process.exit(1);
  }
  const url = raw.trim().replace(/^[=\s'"]+/, "").replace(/['"]+$/, "");

  console.log(
    `\n${apply ? "Deactivating" : "DRY RUN"} empty organisations. Target: ` +
      `${/localhost|127\.0\.0\.1/.test(url) ? "local" : "REMOTE"} ` +
      `(${url.replace(/:\/\/[^@]*@/, "://***:***@")})\n`
  );

  const prisma = new PrismaClient({ datasources: { db: { url } }, log: ["error"] });

  try {
    const orgs = await prisma.organization.findMany({
      select: {
        id: true,
        name: true,
        isActive: true,
        _count: { select: { sales: true, items: true, users: true, branches: true } },
      },
      orderBy: { createdAt: "asc" },
    });

    console.log("  active  sales  items  users  branches  name");
    for (const o of orgs) {
      const c = o._count;
      console.log(
        `  ${String(o.isActive).padEnd(6)}  ${String(c.sales).padStart(5)}  ` +
          `${String(c.items).padStart(5)}  ${String(c.users).padStart(5)}  ` +
          `${String(c.branches).padStart(8)}  ${o.name}`
      );
    }

    // "Empty" means no sales and no items. Users and branches alone do not
    // count: an org can have a signup and a default branch and still be a
    // husk. Anything holding actual trading data is never touched, so the
    // demo org cannot be caught by this no matter how the counts move.
    const candidates = orgs.filter(
      (o) => o.isActive && o._count.sales === 0 && o._count.items === 0
    );

    if (candidates.length === 0) {
      console.log("\nNo active organisation is empty. Nothing to do.\n");
      return;
    }

    console.log(`\n${candidates.length} empty organisation(s) would be deactivated:`);
    for (const o of candidates) console.log(`  - ${o.name}`);

    if (!apply) {
      console.log("\nDry run. Re-run with --apply to write the change.\n");
      return;
    }

    const result = await prisma.organization.updateMany({
      where: { id: { in: candidates.map((o) => o.id) } },
      data: { isActive: false },
    });

    console.log(`\nDeactivated ${result.count} organisation(s).`);
    console.log("Reverse with: isActive = true on those rows.\n");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error("\nFailed:", e);
  process.exit(1);
});
