/**
 * Cloud Functions entry point.
 *
 * Phase 1: scaffold + healthCheck.
 * Phase 2: Apple validators + V2 notifications webhook.
 * Phase 3: Stripe (TBD).
 * Phase 4: Google (TBD).
 */

import { initializeApp } from "firebase-admin/app";
import { onRequest } from "firebase-functions/v2/https";
import * as logger from "firebase-functions/logger";

initializeApp();

export const healthCheck = onRequest(
  { region: "us-central1", cors: false },
  (_req, res) => {
    logger.info("healthCheck pinged");
    res.status(200).json({ ok: true, ts: Date.now() });
  },
);

export { validateAppleReceipt } from "./apple/validateReceipt";
export { appleNotificationsV2 } from "./apple/notifications";
export { validateGoogleReceipt } from "./google/validateReceipt";

export {
  createStripeCheckoutSession,
  createStripePortalSession,
} from "./stripe/checkout";
export { stripeWebhook } from "./stripe/webhook";

export {
  previewInvitation,
  redeemCenterInvitation,
  redeemFosterBoardInvitation,
} from "./invitations";
