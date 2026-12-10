/**
 * HTTPS function: stripeWebhook
 *
 * Receives webhook events from Stripe. Verifies the Stripe-Signature header
 * using STRIPE_WEBHOOK_SECRET (from your endpoint config in Stripe Dashboard),
 * resolves the Firebase uid, and writes the normalized subscription state.
 *
 * Configure in Stripe Dashboard:
 *   Developers → Webhooks → Add endpoint
 *   URL: https://us-central1-rehab-reach.cloudfunctions.net/stripeWebhook
 *   Events to send:
 *     - customer.subscription.created
 *     - customer.subscription.updated
 *     - customer.subscription.deleted
 *     - checkout.session.completed   (for storing stripeCustomerId)
 *
 * Save the resulting "Signing secret" (whsec_...) into STRIPE_WEBHOOK_SECRET.
 *
 * Note: Stripe webhooks need the RAW request body to verify the signature.
 * Firebase Functions v2 onRequest exposes this as req.rawBody.
 */

import { onRequest } from "firebase-functions/v2/https";
import * as logger from "firebase-functions/logger";
import { firestore } from "firebase-admin";
import Stripe from "stripe";
import { STRIPE_SECRETS, STRIPE_WEBHOOK_SECRET } from "./config";
import { getStripe } from "./stripeClient";
import { buildWriteFromStripeSubscription } from "./mapper";
import {
  indexProviderSubId,
  writeSubscription,
} from "../lib/subscriptionWriter";

export const stripeWebhook = onRequest(
  {
    region: "us-central1",
    secrets: STRIPE_SECRETS,
    cors: false,
  },
  async (req, res) => {
    if (req.method !== "POST") {
      res.status(405).send("Method not allowed");
      return;
    }

    const signature = req.headers["stripe-signature"];
    if (!signature || typeof signature !== "string") {
      res.status(400).send("Missing Stripe-Signature header");
      return;
    }

    let event: Stripe.Event;
    try {
      const stripe = getStripe();
      event = stripe.webhooks.constructEvent(
        req.rawBody,
        signature,
        STRIPE_WEBHOOK_SECRET.value(),
      );
    } catch (err) {
      logger.error("Stripe signature verification failed", { err });
      res.status(401).send("Invalid signature");
      return;
    }

    logger.info("Stripe event received", { type: event.type, id: event.id });

    try {
      switch (event.type) {
        case "checkout.session.completed":
          await handleCheckoutCompleted(event.data.object as Stripe.Checkout.Session);
          break;

        case "customer.subscription.created":
        case "customer.subscription.updated":
        case "customer.subscription.deleted":
          await handleSubscriptionEvent(event.data.object as Stripe.Subscription);
          break;

        default:
          // Unhandled event type — ack so Stripe stops retrying.
          break;
      }
    } catch (err) {
      logger.error("Stripe webhook handler error", {
        type: event.type,
        id: event.id,
        err,
      });
      // Still 200 — we logged it, and retrying won't help if our handler is buggy.
      // For genuinely transient failures we could 5xx to trigger Stripe retry, but
      // that's a per-handler call — wrap individual writes if you add idempotency keys.
    }

    res.status(200).send("OK");
  },
);

/**
 * Stash stripeCustomerId on the user doc the first time we see one for this uid.
 * The Checkout Session has both client_reference_id (uid) and customer (cus_xxx).
 */
async function handleCheckoutCompleted(session: Stripe.Checkout.Session) {
  const uid =
    session.client_reference_id ??
    (session.metadata?.uid as string | undefined);
  const customerId =
    typeof session.customer === "string"
      ? session.customer
      : session.customer?.id;

  if (!uid || !customerId) {
    logger.warn("checkout.session.completed missing uid or customer", {
      sessionId: session.id,
    });
    return;
  }

  await firestore()
    .collection("users")
    .doc(uid)
    .set({ stripeCustomerId: customerId }, { merge: true });

  logger.info("Linked Stripe customer to uid", { uid, customerId });
}

async function handleSubscriptionEvent(sub: Stripe.Subscription) {
  // Resolve uid: prefer subscription metadata, fall back to customer-side metadata.
  const uid = await resolveUid(sub);
  if (!uid) {
    logger.warn("Could not resolve uid for Stripe subscription", {
      subId: sub.id,
      customer: sub.customer,
    });
    return;
  }

  const write = buildWriteFromStripeSubscription(sub);
  if (!write) {
    logger.warn("Unrecognized Stripe price on subscription, skipping", {
      subId: sub.id,
    });
    return;
  }

  await writeSubscription(uid, write);
  await indexProviderSubId(write.providerSubId, uid, "stripe");

  // Also keep legacy fields in sync for any web-side reads still using them.
  await firestore()
    .collection("users")
    .doc(uid)
    .set(
      {
        stripeCustomerId:
          typeof sub.customer === "string" ? sub.customer : sub.customer?.id,
        stripeSubscriptionId: sub.id,
      },
      { merge: true },
    );
}

async function resolveUid(sub: Stripe.Subscription): Promise<string | null> {
  // 1. Subscription metadata (we set this on Checkout Session creation)
  if (sub.metadata?.uid) return sub.metadata.uid;

  // 2. Customer metadata (in case it was set on a customer.update)
  const customerId =
    typeof sub.customer === "string" ? sub.customer : sub.customer?.id;
  if (customerId) {
    const stripe = getStripe();
    const customer = await stripe.customers.retrieve(customerId);
    if (!("deleted" in customer) && customer.metadata?.uid) {
      return customer.metadata.uid;
    }

    // 3. Reverse-lookup by stripeCustomerId on user docs
    const snap = await firestore()
      .collection("users")
      .where("stripeCustomerId", "==", customerId)
      .limit(1)
      .get();
    if (!snap.empty) return snap.docs[0].id;
  }

  return null;
}
