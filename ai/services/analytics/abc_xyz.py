"""
ABC / XYZ Inventory Classification Service

ABC — by cumulative revenue contribution (Pareto):
  A : top items whose cumulative revenue reaches 80%   (~20% of SKUs)
  B : next band reaching 95%                            (~30% of SKUs)
  C : remaining items                                   (~50% of SKUs)

XYZ — by demand variability (coefficient of variation = std / mean):
  X : CV < 0.5    stable, predictable demand
  Y : 0.5 ≤ CV < 1.0   moderate variability
  Z : CV ≥ 1.0   highly variable / sporadic

Combined class (AX … CZ) drives stock strategy:
  AX  high revenue + stable       → maintain stock, safety buffer
  AZ  high revenue + variable     → critical attention, extra buffer
  CZ  low revenue + variable      → review for discontinuation

Requires at least MIN_WEEKS_FOR_XYZ weeks of sales data for reliable CV;
items with fewer weeks are classified Z (conservative: treat as variable).
"""

import asyncio
import logging

from utils.llm import explain_high_risk_item, is_configured
from utils.db import (
    get_items_for_org,
    get_item_revenue,
    get_item_weekly_variability,
    get_branch_stock,
    get_org_details,
)

# ── Thresholds ─────────────────────────────────────────────────────────────

ABC_A_THRESHOLD = 80.0   # cumulative revenue % up to A/B boundary
ABC_B_THRESHOLD = 95.0   # cumulative revenue % up to B/C boundary
CV_X_THRESHOLD  = 0.5    # CV below this → X (stable)
CV_Y_THRESHOLD  = 1.0    # CV below this → Y (moderate), else Z
MIN_WEEKS_FOR_XYZ = 3    # need at least this many weeks for a reliable CV


# ── Recommendation text per combined class ─────────────────────────────────

# Currency symbols for the templated notes below. Falls back to the code
# itself, so an unlisted currency reads "SEK 4,200" rather than breaking.
_SYMBOLS = {"GBP": "\u00a3", "EUR": "\u20ac", "USD": "$", "KES": "KSh", "NGN": "\u20a6", "ZAR": "R"}


# AZ is usually ~12 items; the cap stops a pathological catalogue turning
# one page load into a hundred API calls.
logger = logging.getLogger(__name__)

MAX_AI_NOTES = 15
AI_NOTE_CONCURRENCY = 6


def _money(value: float, currency: str) -> str:
    symbol = _SYMBOLS.get(currency)
    return f"{symbol}{value:,.0f}" if symbol else f"{currency} {value:,.0f}"


def _plain_action(item: dict, currency: str) -> str:
    """
    A recommendation written from this item's own figures.

    This replaced a nine-row lookup keyed on the class, which meant every AZ
    item got an identical sentence whether it earned 300,000 or 3,000, and
    whether 400 units sat in stock or 4. Advice that ignores the numbers it is
    advising on is decoration.

    Deliberately plain: the people reading this run shops and warehouses, and
    do not "rationalise a SKU". Nothing here costs an API call.
    """
    rev = _money(item["revenue"], currency)
    stock_val = _money(item["stock_value"], currency)
    pct = item["revenue_pct"]
    cls = item["combined_class"]

    if cls == "AX":
        return f"Earns {rev} ({pct:.1f}% of revenue) and sells steadily. Never let this run out; a fixed reorder point works well here."
    if cls == "AY":
        return f"Earns {rev} ({pct:.1f}%) but demand moves around. Hold a bigger buffer than a steady seller needs."
    if cls == "AZ":
        return f"Earns {rev} ({pct:.1f}%) and demand is hard to predict. Your biggest stockout risk, with {stock_val} in stock now."
    if cls == "BX":
        return f"Earns {rev} and sells steadily. Routine reordering is fine, no special attention needed."
    if cls == "BY":
        return f"Earns {rev} with some swing in demand. Check stock monthly rather than setting and forgetting."
    if cls == "BZ":
        return f"Earns {rev} and sells unpredictably. Worth asking whether it still earns its shelf space."
    if cls == "CX":
        return f"Earns only {rev} but sells steadily. Keep stock lean; {stock_val} is tied up in it."
    if cls == "CY":
        return f"Earns only {rev} with uneven demand. Consider holding less of it."
    if cls == "CZ":
        return f"Earns only {rev} and sells erratically. {stock_val} tied up here; a candidate to stop stocking."
    return ""


# Kept for the matrix, which needs the nine keys to build its grid.
CLASS_ACTION = {
    "AX": "", "AY": "", "AZ": "",
    "BX": "", "BY": "", "BZ": "",
    "CX": "", "CY": "", "CZ": "",
}

CLASS_COLOURS = {
    "AX": "#22c55e",  "AY": "#10b981",  "AZ": "#f59e0b",
    "BX": "#38bdf8",  "BY": "#64748b",  "BZ": "#f97316",
    "CX": "#a3e635",  "CY": "#facc15",  "CZ": "#ef4444",
}


def _xyz(avg_weekly: float, std_weekly: float, week_count: int) -> tuple[str, float]:
    """Returns (class, cv)."""
    if avg_weekly <= 0 or week_count < MIN_WEEKS_FOR_XYZ:
        return "Z", 0.0
    cv = std_weekly / avg_weekly
    if cv < CV_X_THRESHOLD:   return "X", round(cv, 3)
    if cv < CV_Y_THRESHOLD:   return "Y", round(cv, 3)
    return "Z", round(cv, 3)


async def get_abc_xyz_analysis(org_id: str, days: int = 180) -> dict:
    """
    Full ABC/XYZ classification for all active items in an org.

    Returns:
        organization_id, currency, period_days,
        items          — list of classified item dicts (revenue-sorted, A first)
        matrix         — {class_key: {count, revenue}} for the 3×3 grid
        total_revenue, item_count,
        class_counts   — {A, B, C} and {X, Y, Z} tallies
    """
    (org, all_items, revenue_map, variability_map, stocks) = await asyncio.gather(
        get_org_details(org_id),
        get_items_for_org(org_id),
        get_item_revenue(org_id, days=days),
        get_item_weekly_variability(org_id, days=days),
        get_branch_stock(org_id),
    )
    currency = org["currency"] if org else "EUR"

    # Aggregate stock per item across all branches
    stock_totals: dict[str, dict] = {}
    for s in stocks:
        iid = s["item_id"]
        if iid not in stock_totals:
            stock_totals[iid] = {"stock_qty": 0, "stock_value": 0.0}
        stock_totals[iid]["stock_qty"] += s["stock_qty"]
        price = float(s.get("wholesale_price") or s.get("retail_price") or 0)
        stock_totals[iid]["stock_value"] += s["stock_qty"] * price

    # Build unsorted item list
    items = []
    for item in all_items:
        iid        = item["id"]
        rev_data   = revenue_map.get(iid, {"revenue": 0.0, "total_qty_sold": 0})
        var_data   = variability_map.get(iid, {"avg_weekly": 0.0, "std_weekly": 0.0, "week_count": 0})
        stk        = stock_totals.get(iid, {"stock_qty": 0, "stock_value": 0.0})

        xyz_class, cv = _xyz(
            var_data["avg_weekly"],
            var_data["std_weekly"],
            var_data["week_count"],
        )

        items.append({
            "item_id":          iid,
            "item_name":        item["name"],
            "sku":              item["sku"],
            "category":         item.get("category") or "Uncategorised",
            "revenue":          round(rev_data["revenue"], 2),
            "total_qty_sold":   rev_data["total_qty_sold"],
            "avg_weekly_demand": round(var_data["avg_weekly"], 2),
            "cv":               cv,
            "week_count":       var_data["week_count"],
            "xyz_class":        xyz_class,
            "stock_qty":        stk["stock_qty"],
            "stock_value":      round(stk["stock_value"], 2),
            # ABC fields set below after sorting
            "abc_class":            "",
            "combined_class":       "",
            "revenue_pct":          0.0,
            "cumulative_revenue_pct": 0.0,
            "rank":                 0,
        })

    # ── ABC classification ─────────────────────────────────────────────────
    items.sort(key=lambda x: x["revenue"], reverse=True)
    total_revenue = sum(x["revenue"] for x in items)

    cumulative = 0.0
    for rank, item in enumerate(items, start=1):
        item["rank"] = rank
        revenue_pct = (item["revenue"] / total_revenue * 100) if total_revenue > 0 else 0.0
        cumulative += item["revenue"]
        cum_pct = (cumulative / total_revenue * 100) if total_revenue > 0 else 100.0

        item["revenue_pct"]          = round(revenue_pct, 3)
        item["cumulative_revenue_pct"] = round(cum_pct, 2)

        if item["revenue"] == 0:
            item["abc_class"] = "C"
        elif cum_pct <= ABC_A_THRESHOLD:
            item["abc_class"] = "A"
        elif cum_pct <= ABC_B_THRESHOLD:
            item["abc_class"] = "B"
        else:
            item["abc_class"] = "C"

        item["combined_class"]  = item["abc_class"] + item["xyz_class"]
        item["colour"]          = CLASS_COLOURS.get(item["combined_class"], "#64748b")
        item["action"]          = _plain_action(item, currency)
        item["ai_note"]         = ""

    # ── Claude notes, AZ only ──────────────────────────────────────────────
    # AZ is the corner that actually costs money: real revenue, demand that
    # will not fit a formula. Typically a dozen items, so this is one bounded
    # burst of calls rather than one per item in the catalogue.
    #
    # Best effort throughout. The templated action already says something
    # useful, so a missing or failed note degrades the row rather than the
    # request.
    high_risk = [i for i in items if i["combined_class"] == "AZ"][:MAX_AI_NOTES]
    if high_risk and is_configured():
        semaphore = asyncio.Semaphore(AI_NOTE_CONCURRENCY)

        async def annotate(entry: dict) -> None:
            async with semaphore:
                try:
                    entry["ai_note"] = await explain_high_risk_item(entry, currency)
                except Exception as exc:  # noqa: BLE001 - never fail the request
                    logger.warning("AI note failed for %s: %s", entry.get("sku"), exc)

        await asyncio.gather(*(annotate(i) for i in high_risk))

    # ── Matrix summary ─────────────────────────────────────────────────────
    matrix: dict[str, dict] = {k: {"count": 0, "revenue": 0.0} for k in CLASS_ACTION}
    for item in items:
        c = item["combined_class"]
        if c in matrix:
            matrix[c]["count"]   += 1
            matrix[c]["revenue"] += item["revenue"]

    for v in matrix.values():
        v["revenue"] = round(v["revenue"], 2)

    return {
        "organization_id":  org_id,
        "currency":         currency,
        "period_days":      days,
        "total_revenue":    round(total_revenue, 2),
        "item_count":       len(items),
        "items":            items,
        "matrix":           matrix,
        "class_counts": {
            "A": sum(1 for x in items if x["abc_class"] == "A"),
            "B": sum(1 for x in items if x["abc_class"] == "B"),
            "C": sum(1 for x in items if x["abc_class"] == "C"),
            "X": sum(1 for x in items if x["xyz_class"] == "X"),
            "Y": sum(1 for x in items if x["xyz_class"] == "Y"),
            "Z": sum(1 for x in items if x["xyz_class"] == "Z"),
        },
    }
