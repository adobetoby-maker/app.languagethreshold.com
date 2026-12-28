import type Stripe from "stripe";
import { configuredIndividualPriceIds } from "@/lib/individual-pricing";
import { TeamOperationError, type TeamDb } from "@/lib/team-server";

// The live Stripe key is restricted. Everything here uses permissions checkout already needs
// (Checkout Sessions, Subscriptions, Prices); it must not call the Customers API.

const ENDED = ["canceled", "incomplete_expired"];
type Learner = { id: string; email?: string };

export const PLAN_EXISTS =
  "Your account already has a plan, so we didn't open checkout. You have not been charged. To change your plan, email support@languagethreshold.com.";
export const PLAN_NOT_UNLOCKED =
  "You already have a paid plan, so we didn't open a second one. If the app hasn't unlocked it in a few minutes, email support@languagethreshold.com and we'll fix it.";
export const PAYMENT_NEEDS_FIXING =
  "You already have a subscription, but its payment needs fixing, so we didn't open a second one. Email support@languagethreshold.com and we'll help.";
export const PAID_WITH_THIS_EMAIL =
  "A plan is already being paid for with your email address, so we didn't open a second one. Email support@languagethreshold.com and we'll connect it to this account.";

export const isWorking = (sub: Stripe.Subscription) => ["active", "trialing"].includes(sub.status);
const idOf = (ref: string | { id: string } | null | undefined) =>
  typeof ref === "string" ? ref : ref?.id;

/**
 * Course subscriptions Stripe could still bill for this learner. Stripe is the record of what is
 * being billed; our own copy can lag or miss a purchase.
 */
export async function openCourseSubscriptions(stripe: Stripe, db: TeamDb, user: Learner) {
  const [{ data: profile, error }, paid] = await Promise.all([
    db.from("profiles").select("data").eq("id", user.id).maybeSingle(),
    user.email
      ? stripe.checkout.sessions.list({
          customer_details: { email: user.email },
          status: "complete",
          limit: 100,
        })
      : null,
  ]);
  if (error) throw error;
  const saved = (profile?.data as Record<string, unknown> | null)?.stripe_customer_id;
  const customers = new Set(
    [saved, ...(paid?.data ?? []).map((session) => idOf(session.customer))].filter(
      (id): id is string => typeof id === "string",
    ),
  );
  const lists = await Promise.all(
    [...customers].map((customer) =>
      stripe.subscriptions
        .list({ customer, status: "all", limit: 100 })
        .then((list) => list.data)
        .catch((failure: { code?: string }) => {
          // A customer deleted in Stripe has nothing left to bill.
          if (failure?.code === "resource_missing") return [];
          throw failure;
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
  const own = open.filter((sub) => sub.metadata?.userId === user.id);
  // Bought through a payment link, or under an earlier account with this email. Junior is sold by
  // payment link too, so compare the product.
  const unclaimed = open.filter((sub) => sub.metadata?.userId !== user.id);
  if (!unclaimed.length) return { own, sameEmail: [] };
  const prices = await Promise.all(
    configuredIndividualPriceIds().map((id) => stripe.prices.retrieve(id)),
  );
  const products = new Set(prices.map((price) => idOf(price.product)));
  return {
    own,
    sameEmail: unclaimed.filter((sub) =>
      sub.items.data.some((item) => products.has(idOf(item.price.product))),
    ),
  };
}

/** Any course subscription that has not ended blocks a second one, even with a failed payment. */
export async function refuseSecondSubscription(stripe: Stripe, db: TeamDb, user: Learner) {
  const { own, sameEmail } = await openCourseSubscriptions(stripe, db, user);
  const found = own.length ? own : sameEmail;
  if (!found.length) return;
  if (!found.some(isWorking)) throw new TeamOperationError(PAYMENT_NEEDS_FIXING, 409);
  throw new TeamOperationError(own.length ? PLAN_NOT_UNLOCKED : PAID_WITH_THIS_EMAIL, 409);
}

/**
 * Leaves one payment page open per learner, so two tabs cannot both be paid. False means this page
 * must not be handed over: another one is newer, or is being paid right now.
 */
export async function keepOnlyThisCheckout(
  stripe: Stripe,
  userId: string,
  session: Stripe.Checkout.Session,
) {
  const others: Stripe.Checkout.Session[] = [];
  for await (const other of stripe.checkout.sessions.list({ status: "open", limit: 100 }))
    if (
      other.id !== session.id &&
      other.client_reference_id === userId &&
      other.mode === "subscription" &&
      !other.metadata?.organizationId &&
      !other.metadata?.documentPurchase
    )
      others.push(other);
  // `created` is in whole seconds and ids are random, so the id only breaks ties. What matters is
  // that both tabs agree which page stays open.
  const newerExists = others.some(
    (other) =>
      other.created > session.created ||
      (other.created === session.created && other.id > session.id),
  );
  if (newerExists) {
    // The newer tab may have closed it already. Either way this page is never handed over.
    await stripe.checkout.sessions.expire(session.id).catch(() => undefined);
    return false;
  }
  const closed = await Promise.all(
    others.map(async (other) => {
      const now = await stripe.checkout.sessions
        .expire(other.id)
        // The other tab may have closed it first, which is just as good.
        .catch(() => stripe.checkout.sessions.retrieve(other.id));
      return now.status === "expired";
    }),
  );
  return closed.every(Boolean);
}
