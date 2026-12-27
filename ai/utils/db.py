"""
Async read/write access to the shared PostgreSQL database.

The AI service shares the same DB as the Next.js app.
Reads: sales, items, stock, expenses, purchase orders, forecasts.
Writes: forecasts table only - the AI is the sole writer there.
"""

from contextlib import asynccontextmanager
from typing import AsyncGenerator

from datetime import date, datetime

import logging
import os

import asyncpg

from config import settings

logger = logging.getLogger(__name__)

_pool: asyncpg.Pool | None = None

def _as_timestamp(value) -> datetime:
    """
    Coerces an ISO date string to a datetime for asyncpg.

    asyncpg binds parameters by inferred type and will not accept a str where
    the query casts to a timestamp, even though Postgres itself would parse it.
    The callers in services/intelligence/briefing.py pass "YYYY-MM-DD", so
    convert here rather than making every caller care.
    """
    if isinstance(value, datetime):
        return value
    if isinstance(value, date):
        return datetime(value.year, value.month, value.day)
    return datetime.fromisoformat(str(value))




# Serverless gives each request its own short-lived process, so a pool sized
# for a long-running server is actively harmful: every invocation would open
# two connections it never reuses, and the platform shares 1,024 file
# descriptors across concurrent executions.
_IS_SERVERLESS = bool(os.getenv("VERCEL"))


async def _create_pool() -> asyncpg.Pool:
    # asyncpg uses prepared statements, which pgbouncer in transaction mode
    # does not support: it reuses server connections between clients, so a
    # statement prepared on one is missing on the next. Disabling the cache is
    # what makes a pooled connection string usable at all, and serverless wants
    # the pooled endpoint precisely because it cannot afford a direct
    # connection per invocation.
    if _IS_SERVERLESS:
        return await asyncpg.create_pool(
            dsn=settings.database_url,
            min_size=0,
            max_size=2,
            command_timeout=30,
            statement_cache_size=0,
        )

    return await asyncpg.create_pool(
        dsn=settings.database_url,
        min_size=2,
        max_size=10,
        command_timeout=30,
    )


async def init_pool() -> None:
    """
    Opens the connection pool, but never prevents the service from starting.

    This used to let the exception propagate, which killed the app at startup:
    uvicorn exited, the machine restarted, and the only symptom from outside
    was a 502 with no body. The actual error went nowhere.

    That mattered little while the service ran continuously and started once.
    It matters now that the machine scales to zero, because startup happens on
    every wake, and the database (Neon) also suspends when idle: a wake can
    race a database that is itself still waking. A slow or briefly unreachable
    database should cost a slow first request, not a crash loop.

    So a failure here is logged loudly and the service starts anyway. /health
    then answers with db_connected false, which is diagnosable from outside,
    and get_conn() retries the connection on first use.
    """
    global _pool
    try:
        _pool = await _create_pool()
        logger.info("Database pool ready.")
    except Exception as exc:  # noqa: BLE001 - startup must not depend on this
        _pool = None
        logger.error(
            "Could not open the database pool at startup: %s: %s. "
            "The service is starting anyway; /health will report db_connected "
            "false and the connection will be retried on first use.",
            type(exc).__name__,
            exc,
        )


async def close_pool() -> None:
    global _pool
    if _pool:
        await _pool.close()
        _pool = None


@asynccontextmanager
async def get_conn() -> AsyncGenerator[asyncpg.Connection, None]:
    # Retry here rather than asserting: the pool may be absent because startup
    # raced a sleeping database, and the first real request is a reasonable
    # moment to try again. A failure now raises normally and surfaces to the
    # caller, which is what a request handler should see.
    global _pool
    if _pool is None:
        logger.info("Database pool missing; attempting to open it now.")
        _pool = await _create_pool()

    async with _pool.acquire() as conn:
        yield conn


async def health_check() -> bool:
    try:
        async with get_conn() as conn:
            await conn.fetchval("SELECT 1")
        return True
    except Exception:
        return False


# ── Organisation helpers ───────────────────────────────────────────────────

# ── Sales analytics ────────────────────────────────────────────────────────

async def get_sales_history(
    org_id: str,
    item_id: str | None = None,
    branch_id: str | None = None,
    days: int = 90,
) -> list[dict]:
    """
    Returns daily sales totals per item per branch for the last `days` days.
    Used by the demand forecasting model as its training data.

    Columns returned: date, item_id, branch_id, total_qty, total_revenue
    """
    async with get_conn() as conn:
        query = """
            SELECT
                DATE(s."createdAt" AT TIME ZONE 'UTC')            AS date,
                si."itemId"                                       AS item_id,
                s."branchId"                                      AS branch_id,
                SUM(si.quantity)                                  AS total_qty,
                SUM(si.quantity * si."unitPrice")                 AS total_revenue
            FROM sale_items si
            JOIN sales s ON s.id = si."saleId"
            WHERE s."organizationId" = $1
              AND s."isVoid" = FALSE
              AND s."createdAt" >= NOW() - INTERVAL '1 day' * $2
              AND ($3::text IS NULL OR si."itemId" = $3)
              AND ($4::text IS NULL OR s."branchId" = $4)
            GROUP BY 1, 2, 3
            ORDER BY 1 DESC
        """
        rows = await conn.fetch(query, org_id, days, item_id, branch_id)
        return [dict(r) for r in rows]


async def get_branch_stock(org_id: str, branch_id: str | None = None) -> list[dict]:
    """
    Returns current stock levels per item per branch.
    Used for reorder point calculations.

    Columns: item_id, item_name, sku, branch_id, branch_name, stock_qty,
             low_stock_threshold, retail_price, cost_price (latest PO)
    """
    async with get_conn() as conn:
        query = """
            SELECT
                bs."itemId"             AS item_id,
                i.name                  AS item_name,
                i.sku,
                bs."branchId"           AS branch_id,
                b.name                  AS branch_name,
                bs."stockQty"           AS stock_qty,
                bs."lowStockThreshold"  AS low_stock_threshold,
                i."retailPrice"         AS retail_price,
                i."wholesalePrice"      AS wholesale_price
            FROM branch_stocks bs
            JOIN items i  ON i.id  = bs."itemId"
            JOIN branches b ON b.id = bs."branchId"
            WHERE i."organizationId" = $1
              AND i."isActive" = TRUE
              AND ($2::text IS NULL OR bs."branchId" = $2)
            ORDER BY bs."stockQty" ASC
        """
        rows = await conn.fetch(query, org_id, branch_id)
        return [dict(r) for r in rows]


async def get_expense_summary(org_id: str, days: int = 90) -> list[dict]:
    """
    Returns expenses grouped by category for the last `days` days.
    Used for cash flow forecasting and cost optimisation analysis.
    """
    async with get_conn() as conn:
        query = """
            SELECT
                category,
                SUM(amount)  AS total,
                COUNT(*)     AS count,
                AVG(amount)  AS avg_amount
            FROM expenses
            WHERE "organizationId" = $1
              AND date >= NOW() - INTERVAL '1 day' * $2
            GROUP BY category
            ORDER BY total DESC
        """
        rows = await conn.fetch(query, org_id, days)
        return [dict(r) for r in rows]


async def get_purchase_order_history(org_id: str, days: int = 180) -> list[dict]:
    """
    Returns purchase order line items with cost per unit and timing.
    Used for lead time estimation and supplier scoring.
    """
    async with get_conn() as conn:
        query = """
            SELECT
                po.id            AS po_id,
                po."supplierId"  AS supplier_id,
                s.name           AS supplier_name,
                po."branchId"    AS branch_id,
                poi."itemId"     AS item_id,
                i.name           AS item_name,
                poi.quantity,
                poi."costPrice"  AS cost_price,
                po."createdAt"   AS created_at,
                po."deliveredAt" AS delivered_at
            FROM purchase_orders po
            JOIN purchase_order_items poi ON poi."purchaseOrderId" = po.id
            JOIN suppliers s ON s.id = po."supplierId"
            JOIN items i     ON i.id = poi."itemId"
            WHERE po."organizationId" = $1
              AND po."createdAt" >= NOW() - INTERVAL '1 day' * $2
            ORDER BY po."createdAt" DESC
        """
        rows = await conn.fetch(query, org_id, days)
        return [dict(r) for r in rows]


async def get_org_details(org_id: str) -> dict | None:
    """Fetches org name, currency, country, and industry for AI context."""
    async with get_conn() as conn:
        row = await conn.fetchrow(
            "SELECT name, currency, country, industry FROM organizations WHERE id = $1",
            org_id,
        )
        return dict(row) if row else None


async def get_items_for_org(org_id: str) -> list[dict]:
    """Returns all active items with category for an org."""
    async with get_conn() as conn:
        query = """
            SELECT
                i.id, i.name, i.sku,
                i."retailPrice"    AS retail_price,
                i."wholesalePrice" AS wholesale_price,
                i."reorderPoint"   AS reorder_point,
                c.name             AS category
            FROM items i
            LEFT JOIN categories c ON c.id = i."categoryId"
            WHERE i."organizationId" = $1 AND i."isActive" = TRUE
            ORDER BY i.name
        """
        rows = await conn.fetch(query, org_id)
        return [dict(r) for r in rows]


async def get_suppliers_for_org(org_id: str) -> list[dict]:
    """Returns all suppliers for an org."""
    async with get_conn() as conn:
        query = """
            SELECT id, name, phone, email, notes
            FROM suppliers
            WHERE "organizationId" = $1
            ORDER BY name
        """
        rows = await conn.fetch(query, org_id)
        return [dict(r) for r in rows]


# ── Forecast writes ────────────────────────────────────────────────────────

async def upsert_forecast(forecast: dict) -> None:
    """
    Writes a forecast row. Uses INSERT … ON CONFLICT DO UPDATE so re-running
    the forecast job is safe (idempotent per item+branch+period_start).
    """
    async with get_conn() as conn:
        await conn.execute(
            """
            INSERT INTO forecasts (
                id, "itemId", "branchId", "organizationId",
                "periodStart", "periodEnd",
                "predictedDemand", "confidenceScore",
                "reorderSuggested", "suggestedQty",
                "modelVersion", "generatedAt"
            ) VALUES (
                gen_random_uuid()::text, $1, $2, $3,
                $4, $5,
                $6, $7,
                $8, $9,
                $10, NOW()
            )
            ON CONFLICT ("itemId", "branchId", "periodStart")
            DO UPDATE SET
                "predictedDemand"  = EXCLUDED."predictedDemand",
                "confidenceScore"  = EXCLUDED."confidenceScore",
                "reorderSuggested" = EXCLUDED."reorderSuggested",
                "suggestedQty"     = EXCLUDED."suggestedQty",
                "modelVersion"     = EXCLUDED."modelVersion",
                "generatedAt"      = NOW()
            """,
            forecast["item_id"],
            forecast["branch_id"],
            forecast["organization_id"],
            forecast["period_start"],
            forecast["period_end"],
            forecast["predicted_demand"],
            forecast["confidence_score"],
            forecast["reorder_suggested"],
            forecast.get("suggested_qty"),
            forecast.get("model_version", "v0.1"),
        )


async def get_latest_forecasts_by_item_branch(org_id: str) -> dict[tuple[str, str], dict]:
    """
    Returns the freshest forecast row per (item_id, branch_id) from the last 48 h.

    Result dict key:   (item_id, branch_id)
    Result dict value: { "avg_daily_demand": float, "confidence_score": float, "predicted_demand": float }

    Used by the ROP calculator so it works from real demand, not placeholders.
    """
    async with get_conn() as conn:
        rows = await conn.fetch(
            """
            SELECT DISTINCT ON ("itemId", "branchId")
                "itemId"           AS item_id,
                "branchId"         AS branch_id,
                "predictedDemand"  AS predicted_demand,
                "confidenceScore"  AS confidence_score,
                EXTRACT(DAY FROM ("periodEnd" - "periodStart"))::float AS horizon_days
            FROM forecasts
            WHERE "organizationId" = $1
              AND "generatedAt" >= NOW() - INTERVAL '48 hours'
            ORDER BY "itemId", "branchId", "generatedAt" DESC
            """,
            org_id,
        )
        result = {}
        for r in rows:
            horizon = float(r["horizon_days"]) if r["horizon_days"] and r["horizon_days"] > 0 else 30.0
            avg_daily = float(r["predicted_demand"]) / horizon
            result[(str(r["item_id"]), str(r["branch_id"]))] = {
                "avg_daily_demand": avg_daily,
                "confidence_score": float(r["confidence_score"]),
                "predicted_demand": float(r["predicted_demand"]),
            }
        return result


async def update_branch_rop(item_id: str, branch_id: str, rop_value: int) -> bool:
    """
    Write an AI-calculated ROP back to branch_stocks.low_stock_threshold.
    Returns True if a row was updated, False if the (item, branch) row does not exist.
    """
    async with get_conn() as conn:
        result = await conn.execute(
            """
            UPDATE branch_stocks
            SET "lowStockThreshold" = $1
            WHERE "itemId" = $2 AND "branchId" = $3
            """,
            rop_value,
            item_id,
            branch_id,
        )
        return result != "UPDATE 0"


async def get_item_revenue(org_id: str, days: int = 180) -> dict[str, dict]:
    """
    Total revenue and quantity sold per item over the last `days` days.
    Returns {item_id: {"revenue": float, "total_qty_sold": int}}.
    """
    async with get_conn() as conn:
        rows = await conn.fetch(
            """
            SELECT
                si."itemId"                             AS item_id,
                SUM(si.quantity * si."unitPrice")::float AS revenue,
                SUM(si.quantity)::int                   AS total_qty_sold
            FROM sale_items si
            JOIN sales s ON s.id = si."saleId"
            WHERE s."organizationId" = $1
              AND s."isVoid" = FALSE
              AND s."createdAt" >= NOW() - INTERVAL '1 day' * $2
            GROUP BY si."itemId"
            """,
            org_id,
            days,
        )
        return {
            str(r["item_id"]): {
                "revenue":        float(r["revenue"]),
                "total_qty_sold": int(r["total_qty_sold"]),
            }
            for r in rows
        }


async def get_item_weekly_variability(org_id: str, days: int = 180) -> dict[str, dict]:
    """
    Weekly demand variability per item: avg, std dev, and week count.
    Used to compute CV = std / avg for XYZ classification.
    Returns {item_id: {"avg_weekly": float, "std_weekly": float, "week_count": int}}.
    """
    async with get_conn() as conn:
        rows = await conn.fetch(
            """
            WITH weekly AS (
                SELECT
                    si."itemId" AS item_id,
                    DATE_TRUNC('week', s."createdAt" AT TIME ZONE 'UTC') AS week,
                    SUM(si.quantity)::float AS weekly_qty
                FROM sale_items si
                JOIN sales s ON s.id = si."saleId"
                WHERE s."organizationId" = $1
                  AND s."isVoid" = FALSE
                  AND s."createdAt" >= NOW() - INTERVAL '1 day' * $2
                GROUP BY si."itemId", DATE_TRUNC('week', s."createdAt" AT TIME ZONE 'UTC')
            )
            SELECT
                item_id,
                AVG(weekly_qty)::float                      AS avg_weekly,
                COALESCE(STDDEV(weekly_qty)::float, 0.0)   AS std_weekly,
                COUNT(*)::int                               AS week_count
            FROM weekly
            GROUP BY item_id
            """,
            org_id,
            days,
        )
        return {
            str(r["item_id"]): {
                "avg_weekly":  float(r["avg_weekly"]),
                "std_weekly":  float(r["std_weekly"]),
                "week_count":  int(r["week_count"]),
            }
            for r in rows
        }


async def get_all_org_ids() -> list[str]:
    """Returns all active organization IDs — used by scheduled jobs."""
    async with get_conn() as conn:
        rows = await conn.fetch(
            'SELECT id FROM organizations WHERE "isActive" = true'
        )
        return [str(r["id"]) for r in rows]


async def get_supplier_lead_times(org_id: str, limit: int = 5) -> list[dict]:
    """
    Returns suppliers sorted by avg lead time descending (slowest first).
    Lead time = days between PO creation and receiving (updatedAt when status=RECEIVED).
    Only includes suppliers with >= 2 received POs in the last 180 days.
    """
    async with get_conn() as conn:
        rows = await conn.fetch(
            """
            SELECT
                s.name                                                  AS supplier_name,
                COUNT(po.id)::int                                       AS order_count,
                ROUND(AVG(
                    EXTRACT(EPOCH FROM (po."updatedAt" - po."createdAt")) / 86400
                )::numeric, 1)::float                                   AS avg_lead_days
            FROM purchase_orders po
            JOIN suppliers s ON s.id = po."supplierId"
            WHERE po."organizationId" = $1
              AND po.status = 'RECEIVED'
              AND po."createdAt" >= NOW() - INTERVAL '180 days'
            GROUP BY s.id, s.name
            HAVING COUNT(po.id) >= 2
            ORDER BY avg_lead_days DESC NULLS LAST
            LIMIT $2
            """,
            org_id,
            limit,
        )
        return [dict(r) for r in rows]


async def upsert_weekly_briefing(
    org_id: str,
    week_start: str,          # ISO date string "YYYY-MM-DD"
    prose: str,
    stockout_risks: list,
    biggest_anomaly: dict | None,
    supplier_watch: dict | None,
    recommendation: str,
) -> None:
    """
    Inserts or replaces the weekly briefing for an org/week pair.
    week_start must be the Monday of the target week.
    """
    import json as _json
    async with get_conn() as conn:
        await conn.execute(
            """
            INSERT INTO weekly_briefings
                (id, "organizationId", "weekStart", prose, "stockoutRisks",
                 "biggestAnomaly", "supplierWatch", recommendation, "generatedAt")
            VALUES (
                gen_random_uuid()::text, $1,
                $2::timestamptz,
                $3, $4::jsonb, $5::jsonb, $6::jsonb, $7, NOW()
            )
            ON CONFLICT ("organizationId", "weekStart")
            DO UPDATE SET
                prose            = EXCLUDED.prose,
                "stockoutRisks"  = EXCLUDED."stockoutRisks",
                "biggestAnomaly" = EXCLUDED."biggestAnomaly",
                "supplierWatch"  = EXCLUDED."supplierWatch",
                recommendation   = EXCLUDED.recommendation,
                "generatedAt"    = NOW()
            """,
            org_id,
            _as_timestamp(week_start),
            prose,
            _json.dumps(stockout_risks),
            _json.dumps(biggest_anomaly) if biggest_anomaly is not None else None,
            _json.dumps(supplier_watch) if supplier_watch is not None else None,
            recommendation,
        )


async def get_weekly_briefing(org_id: str, week_start: str) -> dict | None:
    """
    Returns the stored briefing for the given org/week, or None if not generated yet.
    week_start: "YYYY-MM-DD" Monday of the target week.
    """
    import json as _json
    async with get_conn() as conn:
        row = await conn.fetchrow(
            """
            SELECT id, "organizationId", "weekStart", prose,
                   "stockoutRisks", "biggestAnomaly", "supplierWatch",
                   recommendation, "generatedAt"
            FROM weekly_briefings
            WHERE "organizationId" = $1
              AND "weekStart" = $2::timestamptz
            """,
            org_id,
            _as_timestamp(week_start),
        )
        if not row:
            return None
        d = dict(row)
        for col in ("stockoutRisks", "biggestAnomaly", "supplierWatch"):
            if d.get(col) and isinstance(d[col], str):
                d[col] = _json.loads(d[col])
        return d


async def get_daily_revenue_agg(org_id: str, days: int = 30) -> list[dict]:
    """
    Aggregates daily revenue across all items and branches.
    Returns [{date, revenue}] sorted ascending — used for the cash flow trend.
    Different from get_sales_history which is per-item-per-branch.
    """
    async with get_conn() as conn:
        rows = await conn.fetch(
            """
            SELECT
                DATE(s."createdAt" AT TIME ZONE 'UTC')          AS date,
                SUM(si.quantity * si."unitPrice")::float        AS revenue
            FROM sale_items si
            JOIN sales s ON s.id = si."saleId"
            WHERE s."organizationId" = $1
              AND s."isVoid" = FALSE
              AND s."createdAt" >= NOW() - INTERVAL '1 day' * $2
            GROUP BY DATE(s."createdAt" AT TIME ZONE 'UTC')
            ORDER BY date ASC
            """,
            org_id,
            days,
        )
        return [dict(r) for r in rows]


async def get_branch_names(org_id: str) -> dict[str, str]:
    """Returns {branch_id: branch_name} for all branches in an org."""
    async with get_conn() as conn:
        rows = await conn.fetch(
            'SELECT id, name FROM branches WHERE "organizationId" = $1',
            org_id,
        )
        return {str(r["id"]): r["name"] for r in rows}


async def get_stock_shrinkage_logs(org_id: str, days: int = 7) -> list[dict]:
    """
    Returns MANUAL_ADJUSTMENT stock log entries with net-negative quantity.
    Grouped per (item, branch): if the sum of all adjustments in the window
    is negative, the item lost stock for a reason that wasn't a sale or transfer.
    This is the canonical signal for shrinkage / theft / spoilage.
    """
    async with get_conn() as conn:
        rows = await conn.fetch(
            """
            SELECT
                sl."itemId"        AS item_id,
                i.name             AS item_name,
                i.sku,
                COALESCE(i."wholesalePrice", 0)::float AS unit_cost,
                sl."branchId"      AS branch_id,
                b.name             AS branch_name,
                SUM(sl.quantity)::int   AS net_qty,
                COUNT(*)::int           AS adjustment_count,
                MIN(sl."createdAt")     AS first_at
            FROM stock_logs sl
            JOIN items i ON i.id = sl."itemId"
            LEFT JOIN branches b ON b.id = sl."branchId"
            WHERE sl."organizationId" = $1
              AND sl.reason = 'MANUAL_ADJUSTMENT'
              AND sl.quantity < 0
              AND sl."createdAt" >= NOW() - INTERVAL '1 day' * $2
            GROUP BY sl."itemId", i.name, i.sku, i."wholesalePrice", sl."branchId", b.name
            HAVING SUM(sl.quantity) < 0
            ORDER BY SUM(sl.quantity) ASC
            """,
            org_id,
            days,
        )
        return [dict(r) for r in rows]


async def get_expense_by_period(
    org_id: str, start_days_ago: int, end_days_ago: int
) -> dict[str, float]:
    """
    Returns total spend per expense category for the window
    [NOW() - start_days_ago, NOW() - end_days_ago].
    Example: start_days_ago=30, end_days_ago=0 → last 30 days.
    """
    async with get_conn() as conn:
        rows = await conn.fetch(
            """
            SELECT category, SUM(amount)::float AS total
            FROM expenses
            WHERE "organizationId" = $1
              AND date >= NOW() - INTERVAL '1 day' * $2
              AND date <  NOW() - INTERVAL '1 day' * $3
            GROUP BY category
            """,
            org_id,
            start_days_ago,
            end_days_ago,
        )
        return {r["category"]: float(r["total"]) for r in rows}


async def get_supplier_avg_lead_times(org_id: str, days: int = 180) -> dict[str, float]:
    """
    Avg delivery lead time per supplier, derived from PO history where delivered_at is set.
    Returns {supplier_id: avg_lead_days}.

    This is the authoritative lead-time source — it reflects actual delivery performance,
    not a static estimate.  When a supplier slows down, their avg_lead_days rises here,
    which flows into calculate_rop() and raises the ROP for their items automatically.
    """
    async with get_conn() as conn:
        rows = await conn.fetch(
            """
            SELECT
                "supplierId" AS supplier_id,
                AVG(
                    EXTRACT(EPOCH FROM ("deliveredAt" - "createdAt")) / 86400.0
                )::float AS avg_lead_days
            FROM purchase_orders
            WHERE "organizationId" = $1
              AND "createdAt" >= NOW() - INTERVAL '1 day' * $2
              AND "deliveredAt" IS NOT NULL
              AND "deliveredAt" > "createdAt"
            GROUP BY "supplierId"
            """,
            org_id,
            days,
        )
        return {str(r["supplier_id"]): float(r["avg_lead_days"]) for r in rows}


async def get_item_preferred_supplier(org_id: str, days: int = 180) -> dict[str, str]:
    """
    Most recent supplier per item, from PO history.
    Returns {item_id: supplier_id}.

    Used to link an item to a supplier's lead-time performance.
    DISTINCT ON (item_id) picks the latest PO for each item.
    """
    async with get_conn() as conn:
        rows = await conn.fetch(
            """
            SELECT DISTINCT ON (poi."itemId")
                poi."itemId"    AS item_id,
                po."supplierId" AS supplier_id
            FROM purchase_order_items poi
            JOIN purchase_orders po ON po.id = poi."purchaseOrderId"
            WHERE po."organizationId" = $1
              AND po."createdAt" >= NOW() - INTERVAL '1 day' * $2
            ORDER BY poi."itemId", po."createdAt" DESC
            """,
            org_id,
            days,
        )
        return {str(r["item_id"]): str(r["supplier_id"]) for r in rows}


async def get_forecast_summary(org_id: str) -> dict:
    """Return a quick summary of the most recent forecast run for an org."""
    async with get_conn() as conn:
        row = await conn.fetchrow(
            """
            SELECT
                COUNT(*)::int           AS total_forecasts,
                MAX("generatedAt")      AS last_run_at,
                MIN("periodStart")      AS period_start,
                MAX("periodEnd")        AS period_end,
                MAX("modelVersion")     AS model_version
            FROM forecasts
            WHERE "organizationId" = $1
            """,
            org_id,
        )
        return dict(row) if row else {}
