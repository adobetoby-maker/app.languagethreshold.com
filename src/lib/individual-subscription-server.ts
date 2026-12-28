import { createHash } from "node:crypto";
import type { User } from "@supabase/supabase-js";
import type Stripe from "stripe";
import { configuredIndividualPriceIds } from "@/lib/individual-pricing";
import { TeamOperationError, type TeamDb } from "@/lib/team-server";

const ENDED = ["canceled", "incomplete_expired"];
const WORKING = ["active", "trialing"];

export const PLAN_EXISTS =
  "Your account already has a plan, so we didn't open checkout. You have not been charged. To change your plan, email support@languagethreshold.com.";
export const PAYMENT_NEEDS_FIXING =
  "You already have a subscription, but its payment needs fixing, so we didn't open a second one. You have not been charged again. Email support@languagethreshold.com and we'll help.";
export const PAID_WITH_THIS_EMAIL =
  "A plan is already being paid for with your email address, so we didn't open a second one. You have not been charged. Email support@languagethreshold.com and we'll connect it to this account.";

const productId = (price: Stripe.Price) =>
  typeof price.product === "string" ? price.product : price.product.id;

/** Every Stripe customer that could hold this learner's plan. */
export async function learnerCustomers(stripe: Stripe, db: TeamDb, user: User) {
  const [{ data: profile, error }, byEmail] = await Promise.all([
    db.from("profiles").select("data").eq("id", user.id).maybeSingle(),
    stripe.customers.list({ email: user.email, limit: 100 }),
  ]);
  if (error) throw error;
  const saved = (profile?.data as Record<string, unknown> | null)?.stripe_customer_id;
  return {
    ids: [
      ...new Set([
        ...(typeof saved === "string" ? [saved] : []),
        ...byEmail.data.map((customer) => customer.id),
      ]),
    ],
    // Only one made for this account. A shared email can also belong to a team's billing record.
    own: byEmail.data.find((customer) => customer.metadata?.userId === user.id)?.id,
  };
}

/** One Stripe customer per account, even when two tabs ask at the same moment. */
export async function createLearnerCustomer(stripe: Stripe, user: User) {
  const key = createHash("sha256").update(`${user.id}:${user.email}`).digest("hex");
  const customer = await stripe.customers.create(
    { email: user.email, metadata: { userId: user.id } },
    { idempotencyKey: `individual-customer:${key}` },
  );
  return customer.id;
}

/**
 * Stripe is the record of what is being billed; our own copy can lag or miss a purchase. Any
 * course subscription that has not ended blocks a second one, including one with a failed payment.
 */
export async function refuseSecondSubscription(
  stripe: Stripe,
  userId: string,
  customerIds: string[],
) {
  const lists = await Promise.all(
    customerIds.map((customer) =>
      stripe.subscriptions
        .list({ customer, status: "all", limit: 100 })
        .then((list) => list.data)
        .catch((error: { code?: string }) => {
          if (error?.code === "resource_missing") return [];
          throw error;
        }),
    ),
  );
  // Team seats and document storage are separate purchases.
  const open = lists
    .flat()
    .filter(
      (sub) =>
        !ENDED.includes(sub.status) &&
        !sub.metadata?.organizationId &&
        !sub.metadata?.documentPurchase,
    );
  const own = open.filter((sub) => sub.metadata?.userId === userId);
  if (own.length)
    throw new TeamOperationError(
      own.some((sub) => WORKING.includes(sub.status)) ? PLAN_EXISTS : PAYMENT_NEEDS_FIXING,
      409,
    );
  // Bought through a payment link, or under an earlier account with this email. Junior is sold by
  // payment link too, so compare the product.
  if (!open.length) return;
  const prices = await Promise.all(
    configuredIndividualPriceIds().map((id) => stripe.prices.retrieve(id)),
  );
  const products = new Set(prices.map(productId));
  if (open.some((sub) => sub.items.data.some((item) => products.has(productId(item.price)))))
    throw new TeamOperationError(PAID_WITH_THIS_EMAIL, 409);
}

/**
 * Leaves only the newest payment page open, so two tabs cannot both be paid. False means an older
 * page could still be, or has just been, paid.
 */
export async function closeOlderCheckouts(
  stripe: Stripe,
  customer: string,
  session: Stripe.Checkout.Session,
) {
  const open = await stripe.checkout.sessions.list({ customer, status: "open", limit: 100 });
  const older = open.data.filter(
    (other) =>
      other.created < session.created ||
      (other.created === session.created && other.id < session.id),
  );
  const closed = await Promise.all(
    older.map(async (other) => {
      const now = await stripe.checkout.sessions
        .expire(other.id)
        // Another tab may have closed it first, which is just as good.
        .catch(() => stripe.checkout.sessions.retrieve(other.id));
      return now.status === "expired";
    }),
  );
  return closed.every(Boolean);
}
