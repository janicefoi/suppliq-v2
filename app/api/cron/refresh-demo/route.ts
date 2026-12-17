import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { refreshDemoData } from "@/lib/demo/refresh-demo-data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// The shift runs ~40 UPDATE statements in one transaction. Comfortably under a
// second on warm connections, but Neon can cold-start, so allow headroom.
export const maxDuration = 60;

/**
 * Keeps the public demo looking alive.
 *
 * The seeded data has fixed dates, so without this the dashboard's headline
 * metrics drift to zero within a day of seeding and anyone opening the demo
 * link sees an empty product. Vercel Cron calls this daily; the work itself is
 * idempotent, so a missed or duplicated run costs nothing.
 *
 * Vercel sends `Authorization: Bearer $CRON_SECRET` when that variable is set
 * on the project. Without the variable the endpoint refuses to run rather than
 * sitting open, since it rewrites every timestamp in the database.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;

  if (!secret) {
    console.error("[cron/refresh-demo] CRON_SECRET is not set; refusing to run.");
    return NextResponse.json({ error: "Not configured" }, { status: 503 });
  }

  if (req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await refreshDemoData(db);
    console.log("[cron/refresh-demo]", JSON.stringify(result));
    return NextResponse.json(result);
  } catch (err) {
    console.error("[cron/refresh-demo] failed:", err);
    return NextResponse.json({ error: "Refresh failed" }, { status: 500 });
  }
}
