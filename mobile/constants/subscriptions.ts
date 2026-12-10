export const SUBSCRIPTION_PRODUCTS = {
  INDIVIDUAL_MONTHLY: {
    ios: "bramble_individual_monthly",
    android: "bramble-individual-monthly",
    price: "$4.99",
    period: "month",
    type: "individual" as const,
  },
} as const;

export const FEATURES = {
  individual: [
    "Animals in Care tracking",
    "Schedule management",
    "Care logs & weight tracking",
    "Photo uploads",
    "Export data",
  ],
} as const;

export type SubscriptionProduct = keyof typeof SUBSCRIPTION_PRODUCTS;
// Kept "center" because users invited to a paid center retain type="center"
// even though Center isn't a directly-purchasable plan at launch.
export type SubscriptionType = "individual" | "center";
