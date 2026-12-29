/**
 * Removes every organisation except the ones worth keeping.
 *
 * The database accumulated five tenants from development seeding. Only two
 * earn their place: the public demo (Meridian Electronics, which the demo
 * link signs into) and Caves Dumont, the private tenant actually operated as
 * a business. The rest are leftovers that sit in production, inflate every
 * cross-tenant query, and make the cron and analytics harder to reason about.
 *
 * Why the deletes are written out by hand
 * ---------------------------------------
 * Every foreign key to organizations is RESTRICT, and nothing in the schema
 * cascades, so rows have to be removed children-first. That order is stated
 * explicitly below rather than derived at runtime: this script destroys
 * production data, and someone reviewing it should be able to read the order
 * and check it, not trust a topological sort they cannot see.
 *
 * Safe by default
 * ---------------
 * Reports what it would delete and exits. Pass --apply to actually delete.
 * The deletes run in one transaction, so a foreign key surprise rolls the
 * whole thing back rather than leaving a half-deleted tenant.
 *
 *   npm run db:prune-orgs                 # local, dry run
 *   npm run db:prune-orgs -- --apply      # local, delete
 *   $env:PROD_DATABASE_URL='...'; npm run db:prune-orgs            # prod, dry run
 *   $env:PROD_DATABASE_URL='...'; npm run db:prune-orgs -- --apply # prod, delete
 */
import { PrismaClient, Prisma } from "@prisma/client";
import { DEMO_ACCOUNT_EMAILS } from "../lib/demo/demo-accounts";

const target = process.env.PROD_DATABASE_URL?.trim().replace(/^=+/, "").replace(/^["']|["']$/g, "");
if (target && /localhost|127\.0\.0\.1/.test(target)) {
  console.error("PROD_DATABASE_URL points at localhost. Unset it to prune locally.");
  process.exit(1);
}

const prisma = new PrismaClient(target ? { datasources: { db: { url: target } } } : undefined);

const APPLY = process.argv.includes("--apply");
const WHERE = target ? "PRODUCTION" : "local";

/** Kept by slug. Everything else goes. */
const KEEP_SLUGS = ["caves-dumont"];

/**
 * Children before parents. Each entry says how a row is tied to an
 * organisation; the five tables with no organizationId of their own reach it
 * through their parent.
 */
const DELETE_ORDER: { table: string; scope: (orgIds: string) => string }[] = [
  { table: "sale_items",           scope: (o) => `"saleId" IN (SELECT id FROM sales WHERE "organizationId" IN (${o}))` },
  { table: "purchase_order_items", scope: (o) => `"purchaseOrderId" IN (SELECT id FROM purchase_orders WHERE "organizationId" IN (${o}))` },
  { table: "stock_transfer_items", scope: (o) => `"stockTransferId" IN (SELECT id FROM stock_transfers WHERE "organizationId" IN (${o}))` },
  { table: "credit_payments",      scope: (o) => `"customerId" IN (SELECT id FROM customers WHERE "organizationId" IN (${o}))` },
  { table: "branch_stocks",        scope: (o) => `"itemId" IN (SELECT id FROM items WHERE "organizationId" IN (${o}))` },

  { table: "audit_logs",       scope: (o) => `"organizationId" IN (${o})` },
  { table: "stock_logs",       scope: (o) => `"organizationId" IN (${o})` },
  { table: "forecasts",        scope: (o) => `"organizationId" IN (${o})` },
  { table: "weekly_briefings", scope: (o) => `"organizationId" IN (${o})` },
  { table: "expenses",         scope: (o) => `"organizationId" IN (${o})` },
  { table: "sales",            scope: (o) => `"organizationId" IN (${o})` },
  { table: "purchase_orders",  scope: (o) => `"organizationId" IN (${o})` },
  { table: "stock_transfers",  scope: (o) => `"organizationId" IN (${o})` },
  { table: "customers",        scope: (o) => `"organizationId" IN (${o})` },
  { table: "items",            scope: (o) => `"organizationId" IN (${o})` },
  { table: "categories",       scope: (o) => `"organizationId" IN (${o})` },
  { table: "suppliers",        scope: (o) => `"organizationId" IN (${o})` },
  { table: "users",            scope: (o) => `"organizationId" IN (${o})` },
  { table: "branches",         scope: (o) => `"organizationId" IN (${o})` },
  { table: "organizations",    scope: (o) => `id IN (${o})` },
];

async function main() {
  // The demo org is whichever one holds the demo sign-in, not a hardcoded
  // slug, so this cannot delete the tenant the public demo link lands on.
  const demoUsers = await prisma.user.findMany({
    where: { email: { in: [...DEMO_ACCOUNT_EMAILS] } },
    select: { organizationId: true, email: true },
  });
  const demoOrgIds = [...new Set(demoUsers.map((u) => u.organizationId))];

  const all = await prisma.organization.findMany({ select: { id: true, slug: true, name: true } });
  const keep = all.filter((o) => KEEP_SLUGS.includes(o.slug) || demoOrgIds.includes(o.id));
  const doomed = all.filter((o) => !keep.some((k) => k.id === o.id));

  console.log(`\nTarget: ${WHERE}\n`);
  console.log("KEEPING:");
  for (const o of keep) {
    const why = demoOrgIds.includes(o.id) ? "holds the demo sign-in" : "on the keep list";
    console.log(`  ${o.slug.padEnd(28)} ${o.name}  (${why})`);
  }

  if (doomed.length === 0) {
    console.log("\nNothing to delete. Every organisation present is one to keep.\n");
    return;
  }

  console.log("\nDELETING:");
  for (const o of doomed) console.log(`  ${o.slug.padEnd(28)} ${o.name}`);

  if (demoOrgIds.length === 0) {
    console.error(
      "\nRefusing to continue: no demo account was found, so the demo organisation" +
        "\ncannot be identified and might be among the ones about to be deleted.\n"
    );
    process.exit(1);
  }

  const orgIds = Prisma.join(doomed.map((o) => o.id));
  const list = doomed.map((o) => `'${o.id}'`).join(", ");

  // Count first so the dry run reports real numbers rather than a promise.
  console.log("\nRows affected:");
  let total = 0;
  for (const { table, scope } of DELETE_ORDER) {
    const rows = await prisma.$queryRawUnsafe<{ n: bigint }[]>(
      `SELECT count(*)::bigint AS n FROM ${table} WHERE ${scope(list)}`
    );
    const n = Number(rows[0].n);
    total += n;
    if (n > 0) console.log(`  ${table.padEnd(24)} ${n}`);
  }
  console.log(`  ${"TOTAL".padEnd(24)} ${total}`);

  if (!APPLY) {
    console.log("\nDry run. Nothing was deleted. Re-run with --apply to delete.\n");
    return;
  }

  console.log(`\nDeleting from ${WHERE}...`);
  await prisma.$transaction(async (tx) => {
    for (const { table, scope } of DELETE_ORDER) {
      const n = await tx.$executeRawUnsafe(`DELETE FROM ${table} WHERE ${scope(list)}`);
      if (n > 0) console.log(`  ${table.padEnd(24)} ${n} deleted`);
    }
  });

  const left = await prisma.organization.findMany({ select: { slug: true } });
  console.log(`\nDone. Organisations remaining: ${left.map((o) => o.slug).join(", ")}\n`);
  void orgIds;
}

main()
  .catch((e) => {
    console.error("\nFailed, nothing was deleted:\n", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
