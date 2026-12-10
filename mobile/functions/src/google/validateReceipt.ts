import { HttpsError, onCall } from "firebase-functions/v2/https";
import * as logger from "firebase-functions/logger";
import { google } from "googleapis";
import { GOOGLE_SECRETS, GOOGLE_PACKAGE_NAME } from "./config";
import { indexProviderSubId, writeSubscription } from "../lib/subscriptionWriter";
import { typeForProduct } from "../lib/products";
import { SubscriptionStatus } from "../lib/types";

function mapGoogleSubscriptionState(state?: string | null): SubscriptionStatus {
  switch (state) {
    case "SUBSCRIPTION_STATE_ACTIVE":
      return "active";
    case "SUBSCRIPTION_STATE_IN_GRACE_PERIOD":
      return "in_grace";
    case "SUBSCRIPTION_STATE_ON_HOLD":
      return "on_hold";
    case "SUBSCRIPTION_STATE_CANCELED":
      return "canceled";
    case "SUBSCRIPTION_STATE_EXPIRED":
      return "expired";
    default:
      return "inactive";
  }
}

export const validateGoogleReceipt = onCall(
  {
    region: "us-central1",
    secrets: GOOGLE_SECRETS,
    enforceAppCheck: false,
  },
  async (request) => {
    const uid = request.auth?.uid;
    if (!uid) {
      throw new HttpsError("unauthenticated", "Sign-in required.");
    }

    const purchaseToken = request.data?.purchaseToken;
    const productIdFromClient = request.data?.productId;

    if (!purchaseToken || typeof purchaseToken !== "string") {
      throw new HttpsError("invalid-argument", "purchaseToken is required.");
    }

    try {
      const auth = await google.auth.getClient({
        scopes: ["https://www.googleapis.com/auth/androidpublisher"],
      });
      const androidpublisher = google.androidpublisher({
        version: "v3",
        auth,
      });

      const { data } = await androidpublisher.purchases.subscriptionsv2.get({
        packageName: GOOGLE_PACKAGE_NAME.value(),
        token: purchaseToken,
      });

      const lineItem = data.lineItems?.[0];
      const productId = lineItem?.productId ?? productIdFromClient;
      if (!productId || typeof productId !== "string") {
        throw new HttpsError(
          "failed-precondition",
          "Google response missing product id.",
        );
      }

      const type = typeForProduct(productId);
      if (!type) {
        throw new HttpsError(
          "failed-precondition",
          `Unrecognized Google product id: ${productId}`,
        );
      }

      const status = mapGoogleSubscriptionState(data.subscriptionState);
      const expiresAtIso = lineItem?.expiryTime;
      const willRenew = lineItem?.autoRenewingPlan?.autoRenewEnabled ?? false;
      const providerSubId = data.latestOrderId ?? purchaseToken;

      const expiresAt = expiresAtIso ? new Date(expiresAtIso) : new Date(0);
      const startedAt = new Date();

      await writeSubscription(uid, {
        status,
        type,
        provider: "google",
        providerSubId,
        productId,
        expiresAt,
        willRenew,
        startedAt,
        cancelAtPeriodEnd: !willRenew,
      });
      await indexProviderSubId(providerSubId, uid, "google");

      logger.info("validateGoogleReceipt success", {
        uid,
        productId,
        status,
      });

      return {
        status,
        type,
        expiresAt: expiresAt.toISOString(),
        willRenew,
      };
    } catch (err: any) {
      logger.error("Google receipt validation failed", {
        uid,
        purchaseToken,
        message: err?.message,
      });
      if (err instanceof HttpsError) throw err;
      throw new HttpsError(
        "internal",
        "Could not verify purchase with Google Play. Please try again.",
      );
    }
  },
);
