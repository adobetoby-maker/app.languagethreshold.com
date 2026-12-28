export const BILLING_PLANS = ["monthly", "annual", "family-monthly", "family", "junior"] as const;
export type BillingPlan = (typeof BILLING_PLANS)[number];

export function isBillingPlan(value: string | null): value is BillingPlan {
  return BILLING_PLANS.includes(value as BillingPlan);
}

/**
 * The pricing address a buyer returns to after email confirmation or Google sign-in. The plan is in
 * the address, not in storage, because the email link often opens in a different browser.
 */
export function pricingReturnPath(params: URLSearchParams): string {
  const plan = params.get("plan");
  if (!isBillingPlan(plan)) return "/pricing";
  const kept = new URLSearchParams({ plan });
  if (params.get("checkout") === "1") kept.set("checkout", "1");
  return "/pricing?" + kept;
}
