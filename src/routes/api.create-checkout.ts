import { applePlan } from "@/lib/apple-billing/access";
import { configuredIndividualPriceIds, INDIVIDUAL_PRICES } from "@/lib/individual-pricing";
import { createFileRoute } from "@tanstack/react-router";
import Stripe from "stripe";
import { adultOfferAccount } from "@/lib/resource-offer";
import { resourceOfferService } from "@/lib/resource-offer-server";
import { resourceOfferRepo } from "@/lib/resource-offer-repo";
import { ownerServiceFetch } from "@/lib/owner-service-fetch";
import { consumeServerRequestBudget } from "@/lib/speaking-security";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { prepareTeamJson, MAX_TEAM_WORKFLOW_BYTES } from "@/lib/team-request";
import {
  authenticatedTeamUser,
  teamAdminClient,
  json,
  scopedTeamError,
  TeamOperationError,
  requireCurrentTeamRequest,
} from "@/lib/team-server";
const schema = z.object({
  priceId: z.string().min(1).max(100),
  userId: z.string().uuid(),
  userEmail: z.string().email().optional(),
});
export const Route = createFileRoute("/api/create-checkout")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const prepared = await prepareTeamJson(request, schema, MAX_TEAM_WORKFLOW_BYTES);
        if (prepared.response) return prepared.response;
        try {
          const db = teamAdminClient(undefined, request),
            user = await authenticatedTeamUser(request, db);
          if (prepared.data.userId !== user.id)
            throw new TeamOperationError("Sign in with the account purchasing this plan.", 403);
          if (await applePlan(db, user.id))
            throw new TeamOperationError(
              "Your account already has an active Apple subscription. Manage it in your Apple account.",
              409,
            );
          const prices = configuredIndividualPriceIds();
          if (!prices.includes(prepared.data.priceId))
            throw new TeamOperationError("This plan is not available. Refresh the pricing page.");
          const key = process.env.STRIPE_SECRET_KEY;
          if (!key) throw new TeamOperationError("Stripe is not configured.", 503);
          requireCurrentTeamRequest(db);
          const stripe = new Stripe(key, {
            apiVersion: "2026-04-22.dahlia",
            maxNetworkRetries: 0,
            timeout: 15000,
          });
          if (prepared.data.priceId === INDIVIDUAL_PRICES.familyMonthly) {
            const [monthly, annual] = await Promise.all([
              stripe.prices.retrieve(prepared.data.priceId),
              stripe.prices.retrieve(INDIVIDUAL_PRICES.family),
            ]);
            const productId = (price: Stripe.Price) =>
              typeof price.product === "string" ? price.product : price.product.id;
            if (
              !monthly.active ||
              monthly.currency !== "usd" ||
              monthly.unit_amount !== 3500 ||
              monthly.recurring?.interval !== "month" ||
              productId(monthly) !== productId(annual)
            ) {
              throw new TeamOperationError("Family monthly checkout is not configured yet.", 503);
            }
          }
          const familyPlan =
            prepared.data.priceId === INDIVIDUAL_PRICES.family
              ? "family"
              : prepared.data.priceId === INDIVIDUAL_PRICES.familyMonthly
                ? "family-monthly"
                : null;
          if (
            familyPlan &&
            (process.env.RESOURCE_OFFER_FAMILY_GUARDS_ENABLED === "true" ||
              process.env.RESOURCE_OFFER_JUNIOR_ENABLED === "true")
          ) {
            if (process.env.RESOURCE_OFFER_FAMILY_GUARDS_ENABLED !== "true")
              throw new TeamOperationError(
                "Family checkout is waiting for its reviewed upgrade guard. No purchase was created.",
                503,
              );
            if (!adultOfferAccount(user))
              throw new TeamOperationError(
                "A confirmed parent or adult purchaser is required.",
                403,
              );
            if (
              !(await consumeServerRequestBudget(
                "lt-family-checkout",
                user.id,
                10,
                3600,
                request.signal,
              ))
            )
              throw new TeamOperationError(
                "Please wait before opening another Family checkout.",
                429,
              );
            const journal = teamAdminClient(ownerServiceFetch(AbortSignal.timeout(120000)));
            return json(
              await resourceOfferService({
                stripe,
                repo: resourceOfferRepo(journal),
                active: () => request.signal.throwIfAborted(),
              }).familyCheckout({ id: user.id, email: user.email! }, familyPlan),
            );
          }
          const origin = new URL(request.url).origin;
          const session = await stripe.checkout.sessions.create({
            mode: "subscription",
            allow_promotion_codes: true,
            integration_identifier: `lt-individual-${randomBytes(4).toString("hex")}`,
            branding_settings: { display_name: "Language Threshold" },
            line_items: [{ price: prepared.data.priceId, quantity: 1 }],
            subscription_data: { trial_period_days: 7, metadata: { userId: user.id } },
            client_reference_id: user.id,
            customer_email: user.email,
            success_url: `${origin}/subscribe/success?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${origin}/pricing`,
            metadata: { userId: user.id },
          });
          return json({ url: session.url });
        } catch (error) {
          return scopedTeamError(error);
        }
      },
    },
  },
});
