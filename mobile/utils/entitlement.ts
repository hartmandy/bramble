import type { CustomerInfo } from "react-native-purchases";
import { REVENUECAT_ENTITLEMENT_INDIVIDUAL } from "../constants/revenueCat";
import { User } from "../types/database";

export function hasIndividualEntitlementFromCustomerInfo(
  customerInfo: CustomerInfo | null | undefined
): boolean {
  if (!customerInfo) return false;

  if (
    customerInfo.entitlements.active[REVENUECAT_ENTITLEMENT_INDIVIDUAL] !==
    undefined
  ) {
    return true;
  }

  // RevenueCat Test Store / misconfigured offerings often grant a different
  // entitlement id (e.g. "premium"). In dev, treat any active entitlement as access.
  if (__DEV__) {
    const activeEntitlementIds = Object.keys(customerInfo.entitlements.active);
    if (activeEntitlementIds.length > 0) {
      console.warn(
        "[Entitlement] Active RC entitlements:",
        activeEntitlementIds.join(", "),
        `(expected "${REVENUECAT_ENTITLEMENT_INDIVIDUAL}")`
      );
      return true;
    }

    if (customerInfo.activeSubscriptions.length > 0) {
      return true;
    }
  }

  return false;
}

/** Firestore / legacy user fields used for navigation and team members. */
export function hasActiveEntitlementFromUser(user: User | null): boolean {
  if (!user) return false;

  if (user.subscriptionType === "center" && user.isPrimaryAccount === false) {
    return true;
  }

  const normalizedStatus = user.subscription?.status;
  if (normalizedStatus) {
    return normalizedStatus === "active" || normalizedStatus === "in_grace";
  }

  return user.subscriptionStatus === "active";
}
