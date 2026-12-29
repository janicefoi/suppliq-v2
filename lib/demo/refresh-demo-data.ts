import type { PrismaClient } from "@prisma/client";
import { DEMO_ACCOUNT_EMAILS } from "./demo-accounts";

/**
 * Rolls the seeded demo data forward so it always ends today.
 *
 * The seed scripts contain fixed dates. Every day that passes, the dashboard's
 * time-sensitive widgets (today's revenue, MTD revenue, sales today, top
 * sellers this week) drift towards zero, and the AI pages lose the recent
 * demand they forecast from. Shifting every timestamp by a whole number of
 * days keeps the newest sale on today while preserving relative spacing and
 * time of day.
 *
 * Scoped to the demo organisations and nothing else. An earlier version
 * rewrote every timestamp in the database, which is harmless while the only
 * tenant is a demo and destructive the moment it is not: a real shop's last
 * sale on Tuesday would be moved to Wednesday and its receipts renumbered,
 * silently, overnight. Receipt and purchase-order numbers are financial
 * records, so that is not a cosmetic change.
 *
 * Idempotent: once the newest demo sale is today the offset is zero and this
 * is a no-op, so it is safe to run on a schedule or by hand, as often as you
 * like.
 *
 * Shared by `scripts/shift-dates.ts` (manual) and the cron route (automatic)
 * so there is exactly one implementation to keep correct.
 */

export type RefreshResult =
  | { status: "no-demo-org" }
  | { status: "no-data" }
  | { status: "already-current" }
  | { status: "future-data"; offsetDays: number }
  | {
      status: "shifted";
      offsetDays: number;
      rowsUpdated: number;
      columns: string[];
      organizations: number;
      unscopedTables?: string[];
    };

// Prisma's own bookkeeping table carries no demo data worth moving.
const SKIP_TABLES = new Set(["_prisma_migrations"]);

/**
 * Tables holding demo rows that do not carry `organizationId` themselves.
 * Each needs an explicit route back to an organisation, because the default
 * below is to leave a table alone rather than guess.
 */
const INDIRECT_SCOPE: Record<string, (orgList: string) => string> = {
  // A credit payment belongs to the customer it was paid by.
  credit_payments: (orgList) =>
    `"customerId" IN (SELECT id FROM customers WHERE "organizationId" IN (${orgList}))`,
  // The organisation row itself.
  organizations: (orgList) => `id IN (${orgList})`,
};

export async function refreshDemoData(prisma: PrismaClient): Promise<RefreshResult> {
  // Which organisations are demo data? Derived from the same account list the
  // read-only session flag uses, so there is one answer to that question.
  const emailList = DEMO_ACCOUNT_EMAILS.map((e) => `'${e.replace(/'/g, "''")}'`).join(", ");
  const orgRows = await prisma.$queryRawUnsafe<{ organizationId: string }[]>(
    `SELECT DISTINCT "organizationId" FROM users WHERE lower(email) IN (${emailList})`
  );

  const orgIds = orgRows.map((r) => r.organizationId).filter(Boolean);

  // No demo organisation means there is nothing this job may touch. Returning
  // here rather than falling through is the point: the failure mode of a
  // missing demo account is "do nothing", never "shift the whole database".
  if (orgIds.length === 0) return { status: "no-demo-org" };

  // Ids come from our own primary keys, but they are interpolated below, so
  // keep the no-injection argument local and obvious.
  for (const id of orgIds) {
    if (!/^[A-Za-z0-9_-]+$/.test(id)) {
      throw new Error(`Unexpected organization id shape: ${JSON.stringify(id)}`);
    }
  }
  const orgList = orgIds.map((id) => `'${id}'`).join(", ");

  // Anchor on the newest demo sale, landing it exactly on today.
  //
  // It is tempting to aim a day further ahead so the data outlives a missed
  // run, but that breaks the guarantee this exists to provide. The seed has
  // sales Monday to Friday only, so five days in seven are populated. Under a
  // uniform shift the only day certain to hold sales is the newest one, since
  // it is the newest *because* a sale is on it. Aiming at tomorrow puts today
  // on the day before, which lands on an empty weekend roughly two days in
  // seven.
  //
  // So: today is guaranteed, and the cost is that between UTC midnight and the
  // cron firing the newest sale is still yesterday. See the cron schedule in
  // vercel.json, which runs at midnight to keep that window short.
  const [anchor] = await prisma.$queryRawUnsafe<{ offset_days: number | null }[]>(
    `SELECT (CURRENT_DATE - MAX("createdAt")::date)::int AS offset_days
       FROM sales WHERE "organizationId" IN (${orgList})`
  );

  const offsetDays = anchor?.offset_days ?? null;

  if (offsetDays === null) return { status: "no-data" };
  if (offsetDays === 0) return { status: "already-current" };
  // Data ahead of today usually means the wrong database, not a stale demo.
  if (offsetDays < 0) return { status: "future-data", offsetDays };

  if (!Number.isSafeInteger(offsetDays)) {
    throw new Error(`Computed offset is not an integer: ${String(offsetDays)}`);
  }

  // Discover every date/timestamp column rather than hard-coding a list, so
  // this keeps working when the schema gains new models.
  const columns = await prisma.$queryRawUnsafe<{ table_name: string; column_name: string }[]>(
    `SELECT c.table_name, c.column_name
       FROM information_schema.columns c
       JOIN information_schema.tables t
         ON t.table_schema = c.table_schema AND t.table_name = c.table_name
      WHERE c.table_schema = 'public'
        AND t.table_type = 'BASE TABLE'
        AND c.data_type IN ('timestamp without time zone', 'timestamp with time zone', 'date')
      ORDER BY c.table_name, c.column_name`
  );

  // Which of those tables can be tied to an organisation at all.
  const orgScoped = new Set(
    (
      await prisma.$queryRawUnsafe<{ table_name: string }[]>(
        `SELECT table_name FROM information_schema.columns
          WHERE table_schema = 'public' AND column_name = 'organizationId'`
      )
    ).map((r) => r.table_name)
  );

  const targets = columns.filter((c) => !SKIP_TABLES.has(c.table_name));
  if (targets.length === 0) return { status: "no-data" };

  let rowsUpdated = 0;
  const touched: string[] = [];
  const unscoped = new Set<string>();

  await prisma.$transaction(
    async (tx) => {
      for (const { table_name, column_name } of targets) {
        // A table we cannot tie to an organisation is left alone. Skipping
        // keeps someone else's rows safe; the names are reported so a new
        // model that needs shifting is noticed rather than silently missed.
        const where = orgScoped.has(table_name)
          ? `"organizationId" IN (${orgList})`
          : INDIRECT_SCOPE[table_name]?.(orgList);

        if (!where) {
          unscoped.add(table_name);
          continue;
        }

        // Identifiers come from information_schema, not user input; quote them
        // anyway so mixed-case Prisma column names resolve correctly.
        const table = `"${table_name.replace(/"/g, '""')}"`;
        const column = `"${column_name.replace(/"/g, '""')}"`;

        const rows = await tx.$executeRawUnsafe(
          `UPDATE ${table} SET ${column} = ${column} + INTERVAL '${offsetDays} days'
            WHERE ${column} IS NOT NULL AND ${where}`
        );

        if (rows > 0) {
          rowsUpdated += rows;
          touched.push(`${table_name}.${column_name} (${rows})`);
        }
      }

      // Receipt and PO numbers embed the date they were issued on
      // (RCP-20260617-0006), so left alone they would contradict their row's
      // own createdAt.
      //
      // Two passes are required. Both columns carry a UNIQUE constraint that
      // Postgres enforces row by row rather than at commit, so renaming in
      // place collides: a sale moving onto 9 June claims RCP-20260609-0001
      // while the sale already there still holds it. Parking every row on a
      // guaranteed-unique temporary value first removes the overlap.
      //
      // The sequence is regenerated from the new ordering rather than reused,
      // making the result unique by construction instead of relying on the old
      // numbering being consistent with createdAt. Numbering restarts per
      // organisation per day, so renumbering demo rows cannot collide with,
      // or renumber, anybody else's.
      for (const [table, column, prefix] of [
        ["sales", "receiptNumber", "RCP"],
        ["purchase_orders", "poNumber", "PO"],
      ] as const) {
        await tx.$executeRawUnsafe(
          `UPDATE ${table} SET "${column}" = 'TMP-' || id WHERE "organizationId" IN (${orgList})`
        );

        const renamed = await tx.$executeRawUnsafe(
          `WITH numbered AS (
             SELECT id,
                    '${prefix}-' || to_char("createdAt", 'YYYYMMDD') || '-' ||
                    lpad(
                      (row_number() OVER (
                         PARTITION BY "organizationId", ("createdAt")::date
                         ORDER BY "createdAt", id
                       ))::text, 4, '0'
                    ) AS new_number
               FROM ${table}
              WHERE "organizationId" IN (${orgList})
           )
           UPDATE ${table} t
              SET "${column}" = n.new_number
             FROM numbered n
            WHERE t.id = n.id`
        );

        if (renamed > 0) touched.push(`${table}.${column} (${renamed})`);
      }
    },
    { timeout: 120_000, maxWait: 15_000 }
  );

  return {
    status: "shifted",
    offsetDays,
    rowsUpdated,
    columns: touched,
    organizations: orgIds.length,
    ...(unscoped.size > 0 ? { unscopedTables: [...unscoped].sort() } : {}),
  };
}
