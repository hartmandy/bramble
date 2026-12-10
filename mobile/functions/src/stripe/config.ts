/**
 * Stripe configuration. Five values, all set via:
 *   firebase functions:secrets:set STRIPE_SECRET_KEY
 *   firebase functions:secrets:set STRIPE_WEBHOOK_SECRET
 *   firebase functions:secrets:set STRIPE_PRICE_INDIVIDUAL_MONTHLY
 *   firebase functions:secrets:set STRIPE_SUCCESS_URL
 *   firebase functions:secrets:set STRIPE_CANCEL_URL
 *
 * STRIPE_SECRET_KEY:    sk_live_... (or sk_test_... for sandbox)
 * STRIPE_WEBHOOK_SECRET: whsec_... — created when you register the webhook in Stripe Dashboard
 * STRIPE_PRICE_INDIVIDUAL_MONTHLY: Price ID (price_xxx) from Stripe Dashboard → Products
 * STRIPE_SUCCESS_URL:   absolute URL the user is redirected to after successful checkout
 *                       e.g. https://bramblerehab.com/checkout-success?session_id={CHECKOUT_SESSION_ID}
 * STRIPE_CANCEL_URL:    absolute URL the user is redirected to after canceling checkout
 *                       e.g. https://bramblerehab.com/?canceled=true
 *
 * Center plan is not a directly-purchasable product at launch, so there's
 * only one Stripe price configured.
 */

import { defineSecret } from "firebase-functions/params";

export const STRIPE_SECRET_KEY = defineSecret("STRIPE_SECRET_KEY");
export const STRIPE_WEBHOOK_SECRET = defineSecret("STRIPE_WEBHOOK_SECRET");
export const STRIPE_PRICE_INDIVIDUAL_MONTHLY = defineSecret(
  "STRIPE_PRICE_INDIVIDUAL_MONTHLY",
);
export const STRIPE_SUCCESS_URL = defineSecret("STRIPE_SUCCESS_URL");
export const STRIPE_CANCEL_URL = defineSecret("STRIPE_CANCEL_URL");

export const STRIPE_SECRETS = [
  STRIPE_SECRET_KEY,
  STRIPE_WEBHOOK_SECRET,
  STRIPE_PRICE_INDIVIDUAL_MONTHLY,
  STRIPE_SUCCESS_URL,
  STRIPE_CANCEL_URL,
];

import { SubscriptionType } from "../lib/types";

/**
 * Map a Stripe Price ID to one of our subscription types.
 * Only Individual is recognized at launch. Reads the secret at call time
 * so test/live keys can swap without redeploy.
 */
export function typeForPriceId(priceId: string): SubscriptionType | null {
  if (priceId === STRIPE_PRICE_INDIVIDUAL_MONTHLY.value()) return "individual";
  return null;
}

export function priceIdForType(type: SubscriptionType): string {
  if (type === "individual") {
    return STRIPE_PRICE_INDIVIDUAL_MONTHLY.value();
  }
  throw new Error(
    `No Stripe price configured for subscription type "${type}". ` +
      `Only Individual is purchasable at launch.`,
  );
}
