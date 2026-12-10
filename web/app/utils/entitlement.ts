import type { CustomerInfo } from "@revenuecat/purchases-js";
import type { User } from "~/types/database";
import { INDIVIDUAL_ENTITLEMENT_IDS } from "~/constants/revenueCat";

/** Skip subscription checks locally so dev login goes straight to the dashboard. */
function isDevEntitlementBypass(): boolean {
  return import.meta.env.DEV;
}

export function hasRevenueCatIndividualEntitlement(
  customerInfo: CustomerInfo
): boolean {
  const active = customerInfo.entitlements.active;
  return INDIVIDUAL_ENTITLEMENT_IDS.some((id) => active[id] !== undefined);
}

/** Firestore mirror / fallback — aligned with bramble-mobile `utils/entitlement.ts`. */
export function isEntitledFromFirestore(user: User): boolean {
  if (isDevEntitlementBypass()) {
    return true;
  }

  const status = user.subscription?.status;
  if (status === "active" || status === "in_grace") {
    return true;
  }

  if (user.subscriptionStatus === "active") {
    return true;
  }

  if (user.subscriptionType === "center" && user.isPrimaryAccount === false) {
    return true;
  }

  return false;
}

export function isUserEntitled(
  user: User | null,
  customerInfo: CustomerInfo | null
): boolean {
  if (isDevEntitlementBypass()) {
    return true;
  }

  if (customerInfo && hasRevenueCatIndividualEntitlement(customerInfo)) {
    return true;
  }
  if (user && isEntitledFromFirestore(user)) {
    return true;
  }
  return false;
}
