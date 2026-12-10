/**
 * Maps Apple's subscription/transaction shapes into our normalized
 * SubscriptionWrite shape.
 *
 * Apple's status enum (from getAllSubscriptionStatuses):
 *   1 = Active
 *   2 = Expired
 *   3 = In billing retry period
 *   4 = In grace period
 *   5 = Revoked / Refunded
 *
 * Notification types we care about (V2):
 *   SUBSCRIBED, DID_RENEW            → active
 *   DID_FAIL_TO_RENEW                → on_hold (or in_grace if grace period)
 *   EXPIRED                          → expired
 *   GRACE_PERIOD_EXPIRED             → expired
 *   REFUND, REVOKE                   → canceled
 *   DID_CHANGE_RENEWAL_STATUS        → keep current status, update willRenew/cancelAtPeriodEnd
 */

import {
  JWSRenewalInfoDecodedPayload,
  JWSTransactionDecodedPayload,
  LastTransactionsItem,
  Status,
} from "@apple/app-store-server-library";
import { SubscriptionStatus, SubscriptionType, SubscriptionWrite } from "../lib/types";
import { typeForProduct } from "../lib/products";

export function mapAppleStatus(
  status: Status | undefined,
): SubscriptionStatus {
  switch (status) {
    case Status.ACTIVE:
      return "active";
    case Status.EXPIRED:
      return "expired";
    case Status.BILLING_RETRY:
      return "on_hold";
    case Status.BILLING_GRACE_PERIOD:
      return "in_grace";
    case Status.REVOKED:
      return "canceled";
    default:
      return "inactive";
  }
}

/**
 * Build a SubscriptionWrite from a decoded transaction + renewal info pair.
 * This is the canonical shape Apple returns from getAllSubscriptionStatuses.
 */
export function buildWriteFromAppleStatus(
  status: Status,
  transaction: JWSTransactionDecodedPayload,
  renewal: JWSRenewalInfoDecodedPayload,
): SubscriptionWrite | null {
  const productId = transaction.productId;
  if (!productId) return null;

  const type: SubscriptionType | null = typeForProduct(productId);
  if (!type) return null;

  const expiresMs = transaction.expiresDate ?? 0;
  const startMs =
    transaction.originalPurchaseDate ?? transaction.purchaseDate ?? Date.now();

  const willRenew = renewal.autoRenewStatus === 1;

  return {
    status: mapAppleStatus(status),
    type,
    provider: "apple",
    providerSubId: String(transaction.originalTransactionId ?? ""),
    productId,
    expiresAt: new Date(expiresMs),
    willRenew,
    startedAt: new Date(startMs),
    cancelAtPeriodEnd: !willRenew,
  };
}

/**
 * Pick the most relevant LastTransactionsItem from a status response —
 * Apple may return multiple (active + expired) for the same group.
 * We prefer ACTIVE > GRACE_PERIOD > BILLING_RETRY > EXPIRED > REVOKED.
 */
const STATUS_PRIORITY: Status[] = [
  Status.ACTIVE,
  Status.BILLING_GRACE_PERIOD,
  Status.BILLING_RETRY,
  Status.EXPIRED,
  Status.REVOKED,
];

export function pickPrimaryTransaction(
  items: LastTransactionsItem[],
): LastTransactionsItem | null {
  if (!items || items.length === 0) return null;
  for (const status of STATUS_PRIORITY) {
    const found = items.find((i) => i.status === status);
    if (found) return found;
  }
  return items[0];
}
