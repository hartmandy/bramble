/**
 * Stripe → normalized SubscriptionWrite shape.
 *
 * Stripe statuses we care about (https://stripe.com/docs/api/subscriptions/object#subscription_object-status):
 *   trialing, active                → "active"
 *   past_due                        → "on_hold"  (payment failed, retrying)
 *   unpaid                          → "expired"  (retries exhausted)
 *   canceled                        → "canceled"
 *   incomplete, incomplete_expired  → "inactive"
 *   paused                          → "inactive"
 */

import Stripe from "stripe";
import { SubscriptionStatus, SubscriptionWrite } from "../lib/types";
import { typeForPriceId } from "./config";

export function mapStripeStatus(
  status: Stripe.Subscription.Status,
): SubscriptionStatus {
  switch (status) {
    case "trialing":
    case "active":
      return "active";
    case "past_due":
      return "on_hold";
    case "unpaid":
      return "expired";
    case "canceled":
      return "canceled";
    case "incomplete":
    case "incomplete_expired":
    case "paused":
    default:
      return "inactive";
  }
}

/**
 * Build a SubscriptionWrite from a Stripe.Subscription object.
 * Returns null if the subscription's price isn't one we recognize.
 */
export function buildWriteFromStripeSubscription(
  sub: Stripe.Subscription,
): SubscriptionWrite | null {
  const priceId = sub.items.data[0]?.price?.id;
  if (!priceId) return null;

  const type = typeForPriceId(priceId);
  if (!type) return null;

  // Stripe uses Unix seconds; convert to ms for Date constructor.
  // current_period_end is on the subscription item in newer API versions.
  const item = sub.items.data[0];
  const periodEndSec =
    (item as any).current_period_end ??
    (sub as any).current_period_end ??
    0;
  const startSec = sub.start_date ?? sub.created ?? 0;

  return {
    status: mapStripeStatus(sub.status),
    type,
    provider: "stripe",
    providerSubId: sub.id,
    productId: priceId,
    expiresAt: new Date(periodEndSec * 1000),
    willRenew: !sub.cancel_at_period_end && sub.status !== "canceled",
    startedAt: new Date(startSec * 1000),
    cancelAtPeriodEnd: sub.cancel_at_period_end,
  };
}
