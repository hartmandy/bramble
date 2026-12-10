/** Must match RevenueCat dashboard and bramble-mobile. */
export const INDIVIDUAL_ENTITLEMENT_ID = "individual";

/** Legacy ids kept until existing subscribers are migrated in RevenueCat. */
export const INDIVIDUAL_ENTITLEMENT_IDS = [
  INDIVIDUAL_ENTITLEMENT_ID,
  "Bramble Pro",
] as const;

/** Mobile offering id; web uses current offering from RC dashboard. */
export const DEFAULT_OFFERING_ID = "default";

export const LEGAL_URL = "https://www.virtu-studios.com/work/bramble";
