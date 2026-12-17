/**
 * Repairs sales whose totalAmount is negative.
 *
 * The seed scripts computed `total = subtotal - discount` with flat discounts
 * of up to 3000, so a large discount on a small basket produced a negative
 * sale. Those rows render as a below-zero bar on the revenue chart and make
 * the "vs yesterday" comparison meaningless, since percentage change is
 * undefined against a negative baseline.
 *
 * The seed scripts now clamp, but rows already written keep their values, so
 * this repairs them: the discount is capped at the basket subtotal and the
 * total and tax are recomputed from there. The line items are never touched,
 * so what was sold is preserved; only the over-applied discount is corrected.
 *
 * Local:
 *   npm run db:fix-negative-sales
 *
 * Production (PowerShell, in a window where the variable is set):
 *   $env:PROD_DATABASE_URL = 'postgresql://...'
 *   npm run db:fix-negative-sales
 *
 * Idempotent: once no sale is negative it reports that and does nothing.
 * Runs in one transaction, so a failure rolls back rather than repairing some.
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

  const raw = process.env.PROD_DATABASE_URL ?? process.env.DATABASE_URL;
  if (!raw) {
    console.error("\nNo database URL. Set DATABASE_URL, or PROD_DATABASE_URL for a remote database.\n");
    process.exit(1);
  }
  const url = raw.trim().replace(/^[=\s'"]+/, "").replace(/['"]+$/, "");

  console.log(
    `\nRepairing negative sales. Target: ${/localhost|127\.0\.0\.1/.test(url) ? "local" : "REMOTE"} ` +
      `(${url.replace(/:\/\/[^@]*@/, "://***:***@")})\n`
  );

  const prisma = new PrismaClient({ datasources: { db: { url } }, log: ["error"] });

  try {
    const broken = await prisma.sale.findMany({
      where: { totalAmount: { lt: 0 } },
      select: {
        id: true,
        receiptNumber: true,
        totalAmount: true,
        discountAmount: true,
        organizationId: true,
        items: { select: { subtotal: true } },
      },
    });

    if (broken.length === 0) {
      console.log("No negative sales found. Nothing to repair.\n");
      return;
    }

    console.log(`Found ${broken.length} sale(s) with a negative total.\n`);

    // VAT is extracted from the gross total, matching how the app does it
    // elsewhere: total * (rate / (100 + rate)).
    const orgIds = [...new Set(broken.map((s) => s.organizationId))];
    const orgs = await prisma.organization.findMany({
      where: { id: { in: orgIds } },
      select: { id: true, vatRate: true },
    });
    const vatByOrg = new Map(orgs.map((o) => [o.id, Number(o.vatRate)]));

    await prisma.$transaction(async (tx) => {
      for (const sale of broken) {
        const subtotal = sale.items.reduce((sum, i) => sum + Number(i.subtotal), 0);

        // Cap the discount at the basket rather than discarding it: a 500
        // discount on a 400 basket was plainly meant to zero the sale, not to
        // hand the customer 100 back.
        const discount = Math.min(Number(sale.discountAmount), subtotal);
        const total = Math.max(0, subtotal - discount);

        const rate = vatByOrg.get(sale.organizationId) ?? 20;
        const tax = Math.round(total * (rate / (100 + rate)) * 100) / 100;

        await tx.sale.update({
          where: { id: sale.id },
          data: {
            discountAmount: discount,
            totalAmount: total,
            taxAmount: tax,
          },
        });

        console.log(
          `  ${sale.receiptNumber}: ${Number(sale.totalAmount).toFixed(2)} -> ${total.toFixed(2)} ` +
            `(subtotal ${subtotal.toFixed(2)}, discount ${Number(sale.discountAmount).toFixed(2)} -> ${discount.toFixed(2)})`
        );
      }
    }, { timeout: 60_000 });

    console.log(`\nRepaired ${broken.length} sale(s).\n`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error("\nRepair failed:", e);
  process.exit(1);
});
