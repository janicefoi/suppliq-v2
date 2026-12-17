import type { PrismaClient } from "@prisma/client";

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
 * Idempotent: once the newest sale is today the offset is zero and this is a
 * no-op, so it is safe to run on a schedule or by hand, as often as you like.
 *
 * Shared by `scripts/shift-dates.ts` (manual) and the cron route (automatic)
 * so there is exactly one implementation to keep correct.
 */

export type RefreshResult =
  | { status: "no-data" }
  | { status: "already-current" }
  | { status: "future-data"; offsetDays: number }
  | { status: "shifted"; offsetDays: number; rowsUpdated: number; columns: string[] };

// Prisma's own bookkeeping table carries no demo data worth moving.
const SKIP_TABLES = new Set(["_prisma_migrations"]);

export async function refreshDemoData(prisma: PrismaClient): Promise<RefreshResult> {
  // Anchor on the newest sale, landing it exactly on today.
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
    `SELECT (CURRENT_DATE - MAX("createdAt")::date)::int AS offset_days FROM sales`
  );

  const offsetDays = anchor?.offset_days ?? null;

  if (offsetDays === null) return { status: "no-data" };
  if (offsetDays === 0) return { status: "already-current" };
  // Data ahead of today usually means the wrong database, not a stale demo.
  if (offsetDays < 0) return { status: "future-data", offsetDays };

  // Interpolated below rather than bound as a parameter, so assert it really is
  // a plain integer. It comes from a ::int cast, but this keeps the
  // no-injection argument local and obvious.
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

  const targets = columns.filter((c) => !SKIP_TABLES.has(c.table_name));
  if (targets.length === 0) return { status: "no-data" };

  let rowsUpdated = 0;
  const touched: string[] = [];

  await prisma.$transaction(
    async (tx) => {
      for (const { table_name, column_name } of targets) {
        // Identifiers come from information_schema, not user input; quote them
        // anyway so mixed-case Prisma column names resolve correctly.
        const table = `"${table_name.replace(/"/g, '""')}"`;
        const column = `"${column_name.replace(/"/g, '""')}"`;

        const rows = await tx.$executeRawUnsafe(
          `UPDATE ${table} SET ${column} = ${column} + INTERVAL '${offsetDays} days' WHERE ${column} IS NOT NULL`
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
      // numbering being consistent with createdAt.
      for (const [table, column, prefix] of [
        ["sales", "receiptNumber", "RCP"],
        ["purchase_orders", "poNumber", "PO"],
      ] as const) {
        await tx.$executeRawUnsafe(`UPDATE ${table} SET "${column}" = 'TMP-' || id`);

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

  return { status: "shifted", offsetDays, rowsUpdated, columns: touched };
}
