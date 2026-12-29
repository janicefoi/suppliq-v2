/**
 * Plan access control for SUPPLIQ.
 *
 * STARTER    — full core ERP, Sales report only, no AI. €29/mo with 14-day trial.
 * GROWTH     — + P&L + Stock Movements reports, + Reorder Alerts (top 5, no reasoning).
 * ENTERPRISE — + all AI modules with full Claude reasoning.
 *
 * Use `canAccess(session.user.plan, feature, session.user.trialEndsAt)` in
 * server pages to gate access. Use `planAtLeast` to compare two plans, and
 * `effectivePlan` where a component is handed a plan to filter by.
 *
 * A company on trial gets everything. New organisations are created on
 * STARTER with trialEndsAt set 14 days out, so gating on the stored plan
 * alone locked every AI page for the whole trial while the site promised the
 * opposite. The trial is the only chance to show what the paid plans do.
 */

export type Plan = "STARTER" | "GROWTH" | "ENTERPRISE";

const PLAN_RANK: Record<Plan, number> = {
  STARTER: 0,
  GROWTH: 1,
  ENTERPRISE: 2,
};

export function planAtLeast(userPlan: string, required: Plan): boolean {
  return (PLAN_RANK[userPlan as Plan] ?? 0) >= PLAN_RANK[required];
}

/**
 * The plan to gate on: the billing plan, or ENTERPRISE while a trial is still
 * running. Billing screens should keep using the stored plan, so that what a
 * company is charged for stays visible and honest.
 */
export function effectivePlan(userPlan: string, trialEndsAt?: string | Date | null): Plan {
  if (trialEndsAt) {
    const endsAt = trialEndsAt instanceof Date ? trialEndsAt : new Date(trialEndsAt);
    if (!Number.isNaN(endsAt.getTime()) && endsAt.getTime() > Date.now()) return "ENTERPRISE";
  }
  return (PLAN_RANK[userPlan as Plan] === undefined ? "STARTER" : userPlan) as Plan;
}

// Feature key → minimum plan required
export const PLAN_FEATURES = {
  // Reports (beyond basic Sales)
  reports_pl:        "GROWTH",
  reports_stock:     "GROWTH",
  // AI — basic (5-item reorder list, no Claude reasoning)
  ai_reorder:        "GROWTH",
  // AI — full (all items + Claude reasoning)
  ai_reorder_full:   "ENTERPRISE",
  ai_overstock:      "ENTERPRISE",
  ai_transfers:      "ENTERPRISE",
  ai_abc:            "ENTERPRISE",
  ai_anomalies:      "ENTERPRISE",
  ai_cash_flow:      "ENTERPRISE",
  ai_briefing:       "ENTERPRISE",
  ai_market:         "ENTERPRISE",
} as const satisfies Record<string, Plan>;

export type FeatureKey = keyof typeof PLAN_FEATURES;

export function canAccess(
  userPlan: string,
  feature: FeatureKey,
  trialEndsAt?: string | Date | null
): boolean {
  return planAtLeast(effectivePlan(userPlan, trialEndsAt), PLAN_FEATURES[feature]);
}

// Human-readable plan names for UI copy
export const PLAN_NAMES: Record<Plan, string> = {
  STARTER:    "Starter",
  GROWTH:     "Growth",
  ENTERPRISE: "Enterprise",
};
