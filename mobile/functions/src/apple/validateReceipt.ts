/**
 * Callable function: validateAppleReceipt
 *
 * Called by the iOS app immediately after a successful purchase, and on
 * app launch / restore flow to confirm the server has the latest state.
 *
 * Input:  { transactionId: string }   (the raw transactionId from react-native-iap)
 * Auth:   required — uid is taken from request.auth.uid
 * Output: { status, expiresAt, type }
 *
 * Side effect: writes users/{uid}.subscription via the normalized writer,
 * and indexes the originalTransactionId → uid in subscriptionLinks so V2
 * notifications can resolve the user later.
 */

import { HttpsError, onCall } from "firebase-functions/v2/https";
import * as logger from "firebase-functions/logger";
import { APPLE_SECRETS } from "./config";
import {
  getDecodedRenewalInfo,
  getDecodedTransaction,
  getSubscriptionStatuses,
} from "./appleClient";
import { buildWriteFromAppleStatus, pickPrimaryTransaction } from "./mapper";
import {
  indexProviderSubId,
  writeSubscription,
} from "../lib/subscriptionWriter";

export const validateAppleReceipt = onCall(
  {
    region: "us-central1",
    secrets: APPLE_SECRETS,
    enforceAppCheck: false, // turn on once App Check is rolled out on the client
  },
  async (request) => {
    const uid = request.auth?.uid;
    if (!uid) {
      throw new HttpsError("unauthenticated", "Sign-in required.");
    }

    const transactionId = request.data?.transactionId;
    if (!transactionId || typeof transactionId !== "string") {
      throw new HttpsError("invalid-argument", "transactionId is required.");
    }

    let response;
    try {
      ({ response } = await getSubscriptionStatuses(transactionId));
    } catch (err) {
      logger.error("Apple status lookup failed", { uid, transactionId, err });
      throw new HttpsError(
        "internal",
        "Could not verify purchase with Apple. Please try again.",
      );
    }

    const group = response.data?.[0];
    if (!group) {
      throw new HttpsError("not-found", "No subscription data returned.");
    }

    const primary = pickPrimaryTransaction(group.lastTransactions ?? []);
    if (!primary || !primary.signedTransactionInfo || !primary.signedRenewalInfo) {
      throw new HttpsError("not-found", "No active transaction found.");
    }

    const [transaction, renewal] = await Promise.all([
      getDecodedTransaction(primary.signedTransactionInfo),
      getDecodedRenewalInfo(primary.signedRenewalInfo),
    ]);

    const write = buildWriteFromAppleStatus(
      primary.status as number,
      transaction,
      renewal,
    );
    if (!write) {
      throw new HttpsError(
        "failed-precondition",
        "Unrecognized product or transaction shape.",
      );
    }

    await writeSubscription(uid, write);
    await indexProviderSubId(write.providerSubId, uid, "apple");

    logger.info("validateAppleReceipt success", {
      uid,
      productId: write.productId,
      status: write.status,
    });

    return {
      status: write.status,
      type: write.type,
      expiresAt: write.expiresAt.toISOString(),
      willRenew: write.willRenew,
    };
  },
);
