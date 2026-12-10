import AsyncStorage from "@react-native-async-storage/async-storage";

const DEV_ENTITLEMENT_BYPASS_KEY = "devEntitlementBypass";

/** Dev-only: bypass paywall without writing server-managed subscription fields. */
export async function setDevEntitlementBypass(enabled: boolean): Promise<void> {
  if (!__DEV__) return;
  if (enabled) {
    await AsyncStorage.setItem(DEV_ENTITLEMENT_BYPASS_KEY, "1");
  } else {
    await AsyncStorage.removeItem(DEV_ENTITLEMENT_BYPASS_KEY);
  }
}

export async function hasDevEntitlementBypass(): Promise<boolean> {
  if (!__DEV__) return false;
  return (await AsyncStorage.getItem(DEV_ENTITLEMENT_BYPASS_KEY)) === "1";
}
