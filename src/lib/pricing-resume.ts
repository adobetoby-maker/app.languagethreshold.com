export const BILLING_PLANS = ["monthly", "annual", "family-monthly", "family", "junior"] as const;
export type BillingPlan = (typeof BILLING_PLANS)[number];

export function isBillingPlan(value: string | null): value is BillingPlan {
  return BILLING_PLANS.includes(value as BillingPlan);
}

/**
 * Marks a purchase to continue after sign-in: /pricing?buy=annual. It is separate from `plan`, which
 * only highlights a price and which the analytics privacy rules treat as a private team plan.
 */
export const BUY_PARAM = "buy";

/**
 * The pricing address a buyer returns to after email confirmation or Google sign-in. The plan is in
 * the address, not in storage, because the email link often opens in a different browser.
 */
export function pricingReturnPath(params: URLSearchParams): string {
  for (const key of [BUY_PARAM, "plan"]) {
    const plan = params.get(key);
    if (isBillingPlan(plan)) return "/pricing?" + new URLSearchParams({ [key]: plan });
  }
  return "/pricing";
}
