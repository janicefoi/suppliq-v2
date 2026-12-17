import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { refreshDemoData } from "@/lib/demo/refresh-demo-data";
import { ai } from "@/lib/ai/client";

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

    // The AI service scales to zero, so its in-process scheduler cannot run
    // the nightly demand forecast: there is no process awake at 02:00 to fire
    // it. Triggering it here instead means the one cron this plan allows does
    // both jobs, and the request doubles as the daily wake-up.
    //
    // Best effort on purpose. The demo data refresh is the job that must not
    // fail, and reorder falls back to a heuristic when no forecast exists, so
    // a sleeping or unreachable AI service degrades the insight pages rather
    // than breaking the cron.
    const forecast = await ai.post("/forecast/run-all", {});
    console.log(
      "[cron/refresh-demo] forecast trigger:",
      forecast.ok ? "accepted" : `skipped (${forecast.error})`
    );

    return NextResponse.json({ ...result, forecastTriggered: forecast.ok });
  } catch (err) {
    console.error("[cron/refresh-demo] failed:", err);
    return NextResponse.json({ error: "Refresh failed" }, { status: 500 });
  }
}
