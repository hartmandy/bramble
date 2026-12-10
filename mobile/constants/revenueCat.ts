import { Platform } from "react-native";

import { SUBSCRIPTION_PRODUCTS } from "./subscriptions";

/** RevenueCat entitlement configured in the dashboard. */
export const REVENUECAT_ENTITLEMENT_INDIVIDUAL = "individual";

/** iOS App Store product id (not the same as offering id). */
export const REVENUECAT_PRODUCT_INDIVIDUAL_MONTHLY_IOS =
  SUBSCRIPTION_PRODUCTS.INDIVIDUAL_MONTHLY.ios;

/** Google Play product id (not the same as offering id). */
export const REVENUECAT_PRODUCT_INDIVIDUAL_MONTHLY_ANDROID =
  SUBSCRIPTION_PRODUCTS.INDIVIDUAL_MONTHLY.android;

/** Platform-specific store product id for the individual monthly plan. */
export function getRevenueCatIndividualProductId(): string {
  return Platform.OS === "android"
    ? REVENUECAT_PRODUCT_INDIVIDUAL_MONTHLY_ANDROID
    : REVENUECAT_PRODUCT_INDIVIDUAL_MONTHLY_IOS;
}

/** @deprecated Use getRevenueCatIndividualProductId() */
export const REVENUECAT_PRODUCT_INDIVIDUAL_MONTHLY =
  REVENUECAT_PRODUCT_INDIVIDUAL_MONTHLY_IOS;

/**
 * Offering identifiers to try, in order (dashboard → Offerings).
 * Offering id ≠ product id — each offering must contain at least one package.
 */
export const REVENUECAT_OFFERING_IDS = [
  "default",
  "bramble_individual_monthly",
] as const;
