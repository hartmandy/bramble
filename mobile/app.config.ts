import { ConfigContext } from "expo/config";

export default ({ config }: ConfigContext) => ({
  ...config,
  extra: {
    ...config.extra,
    // Legacy single-key fallback (iOS). Prefer platform-specific keys below.
    revenueCatApiKey:
      process.env.REVENUECAT_API_KEY ??
      process.env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY ??
      process.env.EXPO_PUBLIC_REVENUECAT_API_KEY,
    revenueCatIosApiKey:
      process.env.REVENUECAT_API_KEY ??
      process.env.REVENUECAT_IOS_API_KEY ??
      process.env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY ??
      process.env.EXPO_PUBLIC_REVENUECAT_API_KEY,
    revenueCatAndroidApiKey:
      process.env.REVENUECAT_ANDROID_API_KEY ??
      process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY,
  },
});
