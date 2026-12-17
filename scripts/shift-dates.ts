/**
 * Rolls the seeded demo data forward so it always ends today.
 *
 * The logic lives in lib/demo/refresh-demo-data.ts and is shared with the
 * daily cron route, so there is one implementation rather than two that can
 * drift apart. This file is the manual entry point.
 *
 * Local:
 *   npm run db:shift-dates
 *
 * Production (PowerShell, in a window where the variable is set):
 *   $env:PROD_DATABASE_URL = 'postgresql://...'
 *   npm run db:shift-dates
 *
 * Idempotent: once the newest sale is today the offset is zero and it does
 * nothing, so it is safe to run as often as you like.
 */

import { readFileSync, existsSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import { refreshDemoData } from "../lib/demo/refresh-demo-data";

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
    console.error("\nNo database URL. Set DATABASE_URL in .env, or PROD_DATABASE_URL for a remote database.\n");
    process.exit(1);
  }

  // Tolerate the stray characters shell quoting tends to leave behind.
  const url = raw.trim().replace(/^[=\s'"]+/, "").replace(/['"]+$/, "");
  const isRemote = !/localhost|127\.0\.0\.1/.test(url);

  console.log(
    `\nShifting demo dates. Target: ${isRemote ? "REMOTE" : "local"} ` +
      `(${url.replace(/:\/\/[^@]*@/, "://***:***@")})\n`
  );

  const prisma = new PrismaClient({ datasources: { db: { url } }, log: ["error"] });

  try {
    const result = await refreshDemoData(prisma);

    switch (result.status) {
      case "no-data":
        console.log("No sales found. Seed the database first.\n");
        break;
      case "already-current":
        console.log("Already current. The newest sale is today, nothing to do.\n");
        break;
      case "future-data":
        console.log(
          `The newest sale is ${Math.abs(result.offsetDays)} day(s) in the future.\n` +
            "Refusing to shift backwards, which usually means the wrong database.\n"
        );
        break;
      case "shifted":
        for (const line of result.columns) console.log(`  ${line}`);
        console.log(
          `\nShifted ${result.rowsUpdated} timestamps across ${result.columns.length} columns ` +
            `by ${result.offsetDays} days.\nThe newest sale is now today.\n`
        );
        break;
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error("\nDate shift failed:", e);
  process.exit(1);
});
