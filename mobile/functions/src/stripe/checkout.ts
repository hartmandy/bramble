/**
 * Callables: createStripeCheckoutSession and createStripePortalSession.
 *
 * createStripeCheckoutSession({ productKey })
 *   → returns { url } — frontend redirects browser to this URL.
 *   The session has client_reference_id = uid AND metadata.uid for redundancy,
 *   so the webhook can resolve the Firebase uid from the resulting subscription.
 *
 * createStripePortalSession()
 *   → returns { url } — frontend redirects browser to Stripe's customer portal
 *   so the user can manage / cancel their subscription.
 *   Requires the user already has a stripeCustomerId on their user doc
 *   (set by the webhook on first subscription event).
 */

import { HttpsError, onCall } from "firebase-functions/v2/https";
import * as logger from "firebase-functions/logger";
import { firestore } from "firebase-admin";
import {
  STRIPE_CANCEL_URL,
  STRIPE_SECRETS,
  STRIPE_SUCCESS_URL,
  priceIdForType,
} from "./config";
import { getStripe } from "./stripeClient";
import { SubscriptionType } from "../lib/types";

type ProductKey = "INDIVIDUAL_MONTHLY";

const TYPE_FOR_KEY: Record<ProductKey, SubscriptionType> = {
  INDIVIDUAL_MONTHLY: "individual",
};

export const createStripeCheckoutSession = onCall(
  {
    region: "us-central1",
    secrets: STRIPE_SECRETS,
    cors: true,
  },
  async (request) => {
    const uid = request.auth?.uid;
    if (!uid) {
      throw new HttpsError("unauthenticated", "Sign-in required.");
    }

    const productKey = request.data?.productKey as ProductKey | undefined;
    if (!productKey || !(productKey in TYPE_FOR_KEY)) {
      throw new HttpsError(
        "invalid-argument",
        "productKey must be INDIVIDUAL_MONTHLY.",
      );
    }

    const type = TYPE_FOR_KEY[productKey];
    const priceId = priceIdForType(type);

    const userSnap = await firestore().collection("users").doc(uid).get();
    const user = userSnap.data() ?? {};

    const stripe = getStripe();

    // Reuse existing customer if we have one on file.
    const existingCustomerId = user.stripeCustomerId as string | undefined;

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: STRIPE_SUCCESS_URL.value(),
      cancel_url: STRIPE_CANCEL_URL.value(),
      client_reference_id: uid,
      metadata: { uid, type },
      subscription_data: { metadata: { uid, type } },
      ...(existingCustomerId
        ? { customer: existingCustomerId }
        : {
            customer_email: user.email,
            customer_creation: "always",
          }),
      allow_promotion_codes: true,
    });

    if (!session.url) {
      throw new HttpsError("internal", "Stripe did not return a checkout URL.");
    }

    logger.info("Stripe checkout session created", {
      uid,
      productKey,
      sessionId: session.id,
    });

    return { url: session.url, sessionId: session.id };
  },
);

export const createStripePortalSession = onCall(
  {
    region: "us-central1",
    secrets: STRIPE_SECRETS,
    cors: true,
  },
  async (request) => {
    const uid = request.auth?.uid;
    if (!uid) {
      throw new HttpsError("unauthenticated", "Sign-in required.");
    }

    const userSnap = await firestore().collection("users").doc(uid).get();
    const user = userSnap.data() ?? {};
    const customerId = user.stripeCustomerId as string | undefined;

    if (!customerId) {
      throw new HttpsError(
        "failed-precondition",
        "No Stripe customer on file. The portal is only available for users who subscribed via web.",
      );
    }

    const returnUrl = request.data?.returnUrl as string | undefined;

    const stripe = getStripe();
    const session = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: returnUrl ?? STRIPE_SUCCESS_URL.value(),
    });

    return { url: session.url };
  },
);
