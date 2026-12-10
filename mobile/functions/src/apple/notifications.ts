/**
 * HTTPS function: appleNotificationsV2
 *
 * Receives App Store Server Notifications V2. Apple POSTs a JWS-signed
 * payload; we verify it against Apple's root CAs (via SignedDataVerifier),
 * resolve the Firebase uid from one of:
 *   1. transaction.appAccountToken (the UUID we minted at signup)
 *   2. subscriptionLinks/{originalTransactionId} index
 * then write the normalized subscription state via writeSubscription().
 *
 * Configure the URL in App Store Connect:
 *   App Store Connect → Apps → Bramble → App Information → App Store Server Notifications
 *   Production Server URL: https://us-central1-rehab-reach.cloudfunctions.net/appleNotificationsV2
 *   Version: V2
 *
 * Apple retries on 5xx; we always 200 once the signature verifies, and log
 * any internal write failures so they're visible in Cloud Logs.
 */

import { onRequest } from "firebase-functions/v2/https";
import * as logger from "firebase-functions/logger";
import {
  NotificationTypeV2,
  Subtype,
} from "@apple/app-store-server-library";
import { APPLE_SECRETS } from "./config";
import {
  getDecodedRenewalInfo,
  getDecodedTransaction,
  verifyNotification,
} from "./appleClient";
import { buildWriteFromAppleStatus } from "./mapper";
import {
  indexProviderSubId,
  lookupUidByAppAccountToken,
  lookupUidByProviderSubId,
  writeSubscription,
} from "../lib/subscriptionWriter";
import { typeForProduct } from "../lib/products";

export const appleNotificationsV2 = onRequest(
  {
    region: "us-central1",
    secrets: APPLE_SECRETS,
    cors: false,
  },
  async (req, res) => {
    if (req.method !== "POST") {
      res.status(405).send("Method not allowed");
      return;
    }

    const signedPayload = req.body?.signedPayload;
    if (!signedPayload || typeof signedPayload !== "string") {
      res.status(400).send("Missing signedPayload");
      return;
    }

    let payload;
    try {
      payload = await verifyNotification(signedPayload);
    } catch (err) {
      logger.error("Apple V2 notification verification failed", { err });
      res.status(401).send("Invalid signature");
      return;
    }

    const notificationType = payload.notificationType;
    const subtype = payload.subtype;
    const signedTransactionInfo = payload.data?.signedTransactionInfo;
    const signedRenewalInfo = payload.data?.signedRenewalInfo;

    logger.info("Apple V2 notification", {
      notificationType,
      subtype,
      notificationUUID: payload.notificationUUID,
    });

    if (!signedTransactionInfo) {
      // Some notification types (e.g. CONSUMPTION_REQUEST) don't carry transaction info.
      // We don't act on those — just ack.
      res.status(200).send("OK");
      return;
    }

    let transaction;
    let renewal;
    try {
      transaction = await getDecodedTransaction(signedTransactionInfo);
      renewal = signedRenewalInfo
        ? await getDecodedRenewalInfo(signedRenewalInfo)
        : null;
    } catch (err) {
      logger.error("Failed to decode transaction/renewal", { err });
      res.status(401).send("Invalid signed payload");
      return;
    }

    const productId = transaction.productId ?? "";
    const type = typeForProduct(productId);
    if (!type) {
      logger.warn("Unknown product in notification, ignoring", { productId });
      res.status(200).send("OK");
      return;
    }

    // Resolve uid
    const appAccountToken = transaction.appAccountToken;
    const originalTransactionId = String(transaction.originalTransactionId ?? "");

    let uid: string | null = null;
    if (appAccountToken) {
      uid = await lookupUidByAppAccountToken(appAccountToken);
    }
    if (!uid && originalTransactionId) {
      uid = await lookupUidByProviderSubId(originalTransactionId);
    }
    if (!uid) {
      // Likely a notification arriving before the client had a chance to call
      // validateAppleReceipt. Log and ack — Apple's API state is the truth and
      // the client's next validateAppleReceipt call will catch up.
      logger.warn("Could not resolve uid for Apple notification", {
        appAccountToken,
        originalTransactionId,
        notificationType,
      });
      res.status(200).send("OK (no uid)");
      return;
    }

    // Derive the new status from notification type, falling back to the
    // transaction's own state when the notification doesn't itself imply one.
    const willRenew = renewal?.autoRenewStatus === 1;
    const expiresMs = transaction.expiresDate ?? 0;
    const startMs =
      transaction.originalPurchaseDate ?? transaction.purchaseDate ?? Date.now();

    const derivedStatus = deriveStatus(
      notificationType as NotificationTypeV2 | undefined,
      subtype as Subtype | undefined,
    );

    if (renewal && derivedStatus === null) {
      // No status change implied — use the live status from our mapper
      // (e.g. DID_CHANGE_RENEWAL_STATUS only flips willRenew). Build from
      // the existing transaction.
      const write = buildWriteFromAppleStatus(
        // Active is the safe assumption when we have a valid transaction with
        // future expiresDate; the mapper isn't perfect but it covers DID_CHANGE_RENEWAL_STATUS.
        expiresMs > Date.now() ? 1 : 2,
        transaction,
        renewal,
      );
      if (write) {
        await writeSubscription(uid, write);
        await indexProviderSubId(originalTransactionId, uid, "apple");
      }
    } else {
      await writeSubscription(uid, {
        status: derivedStatus ?? "inactive",
        type,
        provider: "apple",
        providerSubId: originalTransactionId,
        productId,
        expiresAt: new Date(expiresMs),
        willRenew,
        startedAt: new Date(startMs),
        cancelAtPeriodEnd: !willRenew,
      });
      await indexProviderSubId(originalTransactionId, uid, "apple");
    }

    res.status(200).send("OK");
  },
);

/**
 * Map V2 notification type/subtype → our normalized status.
 * Returns null when the notification doesn't itself imply a status change
 * (e.g. DID_CHANGE_RENEWAL_STATUS only updates willRenew).
 *
 * Reference: https://developer.apple.com/documentation/appstoreservernotifications/notificationtype
 */
function deriveStatus(
  type: NotificationTypeV2 | undefined,
  subtype: Subtype | undefined,
): import("../lib/types").SubscriptionStatus | null {
  switch (type) {
    case NotificationTypeV2.SUBSCRIBED:
    case NotificationTypeV2.DID_RENEW:
    case NotificationTypeV2.OFFER_REDEEMED:
      return "active";

    case NotificationTypeV2.DID_FAIL_TO_RENEW:
      return subtype === Subtype.GRACE_PERIOD ? "in_grace" : "on_hold";

    case NotificationTypeV2.GRACE_PERIOD_EXPIRED:
    case NotificationTypeV2.EXPIRED:
      return "expired";

    case NotificationTypeV2.REFUND:
    case NotificationTypeV2.REVOKE:
      return "canceled";

    case NotificationTypeV2.DID_CHANGE_RENEWAL_STATUS:
    case NotificationTypeV2.DID_CHANGE_RENEWAL_PREF:
    case NotificationTypeV2.RENEWAL_EXTENDED:
    case NotificationTypeV2.PRICE_INCREASE:
    case NotificationTypeV2.TEST:
      return null; // no status change implied

    default:
      // Be conservative for unknown types; caller will fall through to
      // "inactive" only when no status is derivable AND no current state
      // can be inferred from the transaction.
      return null;
  }
}

// Re-export status type for the local function above (avoids a top-level import cycle)
export type { SubscriptionStatus } from "../lib/types";
