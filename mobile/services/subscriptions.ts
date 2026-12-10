import { Alert, Platform } from "react-native";
import { REVENUECAT_ENTITLEMENT_INDIVIDUAL } from "../constants/revenueCat";
import { SUBSCRIPTION_PRODUCTS } from "../constants/subscriptions";
import { db, doc, getDoc } from "../firebase.config";
import { hasIndividualEntitlementFromCustomerInfo } from "../utils/entitlement";
import { revenueCatService } from "./revenueCat";

class SubscriptionService {
  async initialize() {
    if (Platform.OS !== "ios" && Platform.OS !== "android") return;
    await revenueCatService.initialize();
  }

  async syncUser(firebaseUid: string | null) {
    return revenueCatService.syncFirebaseUser(firebaseUid);
  }

  addEntitlementListener(listener: (entitled: boolean) => void) {
    return revenueCatService.addEntitlementListener(listener);
  }

  async purchaseSubscription(
    _productKey: keyof typeof SUBSCRIPTION_PRODUCTS,
    userId: string
  ): Promise<void> {
    try {
      if (!userId || userId.startsWith("temp_")) {
        throw new Error(
          "Sign in before subscribing so your purchase links to your account."
        );
      }

      await revenueCatService.syncFirebaseUser(userId);
      await revenueCatService.purchaseIndividualSubscription();
    } catch (err: unknown) {
      if (!revenueCatService.isPurchaseCancelledError(err)) {
        const message =
          err instanceof Error ? err.message : "Purchase failed. Please try again.";
        Alert.alert("Purchase Failed", message);
      }
      throw err;
    }
  }

  async restorePurchases(): Promise<boolean> {
    try {
      const customerInfo = await revenueCatService.restorePurchases();
      return hasIndividualEntitlementFromCustomerInfo(customerInfo);
    } catch (err) {
      console.warn("[RevenueCat] Restore purchases error:", err);
      return false;
    }
  }

  async getSubscriptionStatus(userId: string): Promise<{
    isActive: boolean;
    subscriptionType?: "individual" | "center";
    expirationDate?: string;
  }> {
    try {
      const rcEntitled = await revenueCatService.hasIndividualEntitlement();
      if (rcEntitled) {
        const info = await revenueCatService.getCustomerInfo();
        const entitlement =
          info?.entitlements.active[REVENUECAT_ENTITLEMENT_INDIVIDUAL];
        const expiresAt = entitlement?.expirationDate ?? undefined;
        return {
          isActive: true,
          subscriptionType: "individual",
          expirationDate: expiresAt,
        };
      }

      const snap = await getDoc(doc(db, "users", userId));
      const sub = snap.exists() ? snap.data()?.subscription : null;
      if (!sub) return { isActive: false };

      const isActive = sub.status === "active" || sub.status === "in_grace";
      const expiresAt =
        sub.expiresAt?.toDate?.()?.toISOString?.() ?? undefined;

      return {
        isActive,
        subscriptionType: sub.type,
        expirationDate: expiresAt,
      };
    } catch (err) {
      console.error("Error reading subscription status:", err);
      return { isActive: false };
    }
  }
}

export const subscriptionService = new SubscriptionService();
