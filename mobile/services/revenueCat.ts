import Constants from "expo-constants";
import { Platform } from "react-native";
import Purchases, {
  CustomerInfo,
  LOG_LEVEL,
  PurchasesOfferings,
  PurchasesPackage,
  PURCHASES_ERROR_CODE,
} from "react-native-purchases";
import {
  getRevenueCatIndividualProductId,
  REVENUECAT_OFFERING_IDS,
} from "../constants/revenueCat";
import { hasIndividualEntitlementFromCustomerInfo } from "../utils/entitlement";

type RevenueCatExtra = {
  revenueCatApiKey?: string;
  revenueCatIosApiKey?: string;
  revenueCatAndroidApiKey?: string;
};

function getRevenueCatApiKey(): string {
  const extra = Constants.expoConfig?.extra as RevenueCatExtra | undefined;

  if (Platform.OS === "android") {
    return (
      extra?.revenueCatAndroidApiKey ??
      process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY ??
      process.env.REVENUECAT_ANDROID_API_KEY ??
      ""
    );
  }

  if (Platform.OS === "ios") {
    return (
      extra?.revenueCatIosApiKey ??
      extra?.revenueCatApiKey ??
      process.env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY ??
      process.env.EXPO_PUBLIC_REVENUECAT_API_KEY ??
      process.env.REVENUECAT_API_KEY ??
      ""
    );
  }

  return "";
}

function getStoreLabel(): string {
  return Platform.OS === "android" ? "Google Play" : "App Store";
}

function isNativeStorePlatform(): boolean {
  return Platform.OS === "ios" || Platform.OS === "android";
}

class RevenueCatService {
  private configured = false;
  private initPromise: Promise<void> | null = null;
  private entitlementListeners = new Set<(entitled: boolean) => void>();
  private customerInfoListenerAttached = false;

  private notifyEntitlementListeners(customerInfo: CustomerInfo) {
    const entitled = hasIndividualEntitlementFromCustomerInfo(customerInfo);
    this.entitlementListeners.forEach((listener) => listener(entitled));
  }

  private attachCustomerInfoListener() {
    if (this.customerInfoListenerAttached || !isNativeStorePlatform()) return;
    this.customerInfoListenerAttached = true;
    Purchases.addCustomerInfoUpdateListener((info) => {
      this.notifyEntitlementListeners(info);
    });
  }

  async initialize(): Promise<void> {
    if (!isNativeStorePlatform()) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      const apiKey = getRevenueCatApiKey();
      if (!apiKey) {
        if (__DEV__) {
          console.warn(
            `[RevenueCat] API key missing — IAP disabled. Set ${
              Platform.OS === "android"
                ? "REVENUECAT_ANDROID_API_KEY"
                : "REVENUECAT_API_KEY"
            } in .env or use Skip for now on the subscription screen.`
          );
          return;
        }
        throw new Error(
          `RevenueCat API key missing. Set ${
            Platform.OS === "android"
              ? "REVENUECAT_ANDROID_API_KEY (goog_...)"
              : "REVENUECAT_API_KEY (appl_...)"
          } in .env / EAS env (loaded via app.config.ts extra).`
        );
      }

      if (__DEV__) {
        Purchases.setLogLevel(LOG_LEVEL.DEBUG);
      }

      Purchases.configure({ apiKey });
      this.configured = true;
      this.attachCustomerInfoListener();

      const info = await Purchases.getCustomerInfo();
      this.notifyEntitlementListeners(info);
    })();

    return this.initPromise;
  }

  addEntitlementListener(listener: (entitled: boolean) => void): () => void {
    this.entitlementListeners.add(listener);
    return () => this.entitlementListeners.delete(listener);
  }

  async syncFirebaseUser(firebaseUid: string | null): Promise<CustomerInfo | null> {
    if (!isNativeStorePlatform()) return null;

    await this.initialize();

    if (!firebaseUid) {
      try {
        const appUserId = await Purchases.getAppUserID();
        if (appUserId.startsWith("$RCAnonymousID")) {
          const info = await Purchases.getCustomerInfo();
          this.notifyEntitlementListeners(info);
          return info;
        }

        const info = await Purchases.logOut();
        this.notifyEntitlementListeners(info);
        return info;
      } catch (error) {
        console.warn("[RevenueCat] logOut skipped:", error);
        try {
          const info = await Purchases.getCustomerInfo();
          this.notifyEntitlementListeners(info);
          return info;
        } catch {
          return null;
        }
      }
    }

    const { customerInfo } = await Purchases.logIn(firebaseUid);
    this.notifyEntitlementListeners(customerInfo);
    return customerInfo;
  }

  async getCustomerInfo(): Promise<CustomerInfo | null> {
    if (!isNativeStorePlatform()) return null;
    await this.initialize();
    return Purchases.getCustomerInfo();
  }

  async hasIndividualEntitlement(): Promise<boolean> {
    const info = await this.getCustomerInfo();
    return hasIndividualEntitlementFromCustomerInfo(info);
  }

  private pickPackage(offerings: PurchasesOfferings): PurchasesPackage | null {
    const productId = getRevenueCatIndividualProductId();
    const byProduct = (pkg: PurchasesPackage) =>
      pkg.product.identifier === productId;

    const pickFromOffering = (
      offering: PurchasesOfferings["current"]
    ): PurchasesPackage | null => {
      if (!offering) return null;

      const fromProduct = offering.availablePackages.find(byProduct);
      if (fromProduct) return fromProduct;

      const monthly =
        offering.monthly ??
        offering.availablePackages.find((pkg) => pkg.packageType === "MONTHLY");

      return monthly ?? offering.availablePackages[0] ?? null;
    };

    const candidates: (PurchasesOfferings["current"])[] = [];

    if (offerings.current) {
      candidates.push(offerings.current);
    }

    for (const offeringId of REVENUECAT_OFFERING_IDS) {
      const offering = offerings.all[offeringId];
      if (offering && !candidates.includes(offering)) {
        candidates.push(offering);
      }
    }

    for (const offering of Object.values(offerings.all)) {
      if (!candidates.includes(offering)) {
        candidates.push(offering);
      }
    }

    for (const offering of candidates) {
      const selected = pickFromOffering(offering);
      if (selected) return selected;
    }

    return null;
  }

  async getOfferings(): Promise<PurchasesOfferings> {
    await this.initialize();
    const offerings = await Purchases.getOfferings();

    if (__DEV__) {
      const apiKey = getRevenueCatApiKey();
      const keyLabel = apiKey.startsWith("test_")
        ? "Test Store (fake checkout — may not load store packages)"
        : apiKey.startsWith("appl_")
          ? "iOS App Store"
          : apiKey.startsWith("goog_")
            ? "Google Play"
            : apiKey.slice(0, 8) + "...";
      console.log("[RevenueCat] SDK key type:", keyLabel);

      for (const [offeringId, offering] of Object.entries(offerings.all)) {
        const packages = offering.availablePackages.map((pkg) => ({
          packageId: pkg.identifier,
          productId: pkg.product.identifier,
          type: pkg.packageType,
        }));
        console.log(
          `[RevenueCat] Offering "${offeringId}"${offerings.current?.identifier === offeringId ? " (current)" : ""}:`,
          packages.length
            ? packages
            : `NO PACKAGES — ${Platform.OS} app cannot purchase from this offering`
        );
      }
    }

    if (!this.pickPackage(offerings)) {
      const offeringKeys = Object.keys(offerings.all);
      const productId = getRevenueCatIndividualProductId();
      throw new Error(
        `No subscription package found. In RevenueCat, open your offering (e.g. "default") and add a package linked to ${getStoreLabel()} product "${productId}". ` +
          `Available offerings: ${offeringKeys.length ? offeringKeys.join(", ") : "(none)"}.`
      );
    }
    return offerings;
  }

  async purchaseIndividualSubscription(): Promise<CustomerInfo> {
    await this.initialize();
    const offerings = await this.getOfferings();
    const selectedPackage = this.pickPackage(offerings);
    if (!selectedPackage) {
      throw new Error("No subscription package available.");
    }

    const { customerInfo } = await Purchases.purchasePackage(selectedPackage);
    this.notifyEntitlementListeners(customerInfo);
    return customerInfo;
  }

  async restorePurchases(): Promise<CustomerInfo> {
    await this.initialize();
    const customerInfo = await Purchases.restorePurchases();
    this.notifyEntitlementListeners(customerInfo);
    return customerInfo;
  }

  isPurchaseCancelledError(error: unknown): boolean {
    const code = (error as { code?: string })?.code;
    return (
      code === PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR ||
      code === "E_USER_CANCELLED"
    );
  }

  isConfigured(): boolean {
    return this.configured;
  }
}

export const revenueCatService = new RevenueCatService();
