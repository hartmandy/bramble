import type { CustomerInfo, Offering, Package } from "@revenuecat/purchases-js";
import { DEFAULT_OFFERING_ID, INDIVIDUAL_ENTITLEMENT_ID } from "~/constants/revenueCat";
import { hasRevenueCatIndividualEntitlement } from "~/utils/entitlement";

declare global {
  interface Window {
    __REVENUECAT_CONFIG__?: { apiKey: string };
  }
}

let configuredAppUserId: string | null = null;

async function getPurchasesModule() {
  return import("@revenuecat/purchases-js");
}

export function getRevenueCatWebApiKey(): string | undefined {
  if (typeof window === "undefined") {
    return undefined;
  }
  const key = window.__REVENUECAT_CONFIG__?.apiKey?.trim();
  return key || undefined;
}

export class RevenueCatNotConfiguredError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RevenueCatNotConfiguredError";
  }
}

/** Configure (or re-identify) the SDK for a Firebase uid. Required before paywall/purchase. */
export async function ensureRevenueCatConfigured(
  appUserId: string
): Promise<CustomerInfo> {
  const apiKey = getRevenueCatWebApiKey();
  if (!apiKey) {
    throw new RevenueCatNotConfiguredError(
      "RevenueCat web API key is missing. Set REVENUECAT_WEB_API_KEY in .env and restart the dev server."
    );
  }

  const { Purchases } = await getPurchasesModule();

  try {
    if (!Purchases.isConfigured()) {
      Purchases.configure({ apiKey, appUserId });
      configuredAppUserId = appUserId;
      return Purchases.getSharedInstance().getCustomerInfo();
    }

    if (configuredAppUserId !== appUserId) {
      const info = await Purchases.getSharedInstance().changeUser(appUserId);
      configuredAppUserId = appUserId;
      return info;
    }

    return Purchases.getSharedInstance().getCustomerInfo();
  } catch (error) {
    console.error("[RevenueCat] Failed to configure:", error);
    throw error;
  }
}

export async function syncRevenueCatUser(
  appUserId: string
): Promise<CustomerInfo | null> {
  try {
    return await ensureRevenueCatConfigured(appUserId);
  } catch (error) {
    if (error instanceof RevenueCatNotConfiguredError) {
      console.warn(error.message);
      return null;
    }
    console.error("[RevenueCat] Failed to sync user:", error);
    return null;
  }
}

export async function resetRevenueCat(): Promise<void> {
  const { Purchases } = await getPurchasesModule();

  if (!Purchases.isConfigured()) {
    configuredAppUserId = null;
    return;
  }

  try {
    Purchases.getSharedInstance().close();
  } catch (error) {
    console.error("[RevenueCat] Failed to reset:", error);
  }
  configuredAppUserId = null;
}

export async function refreshRevenueCatCustomerInfo(): Promise<CustomerInfo | null> {
  const { Purchases } = await getPurchasesModule();

  if (!Purchases.isConfigured()) {
    return null;
  }
  try {
    return await Purchases.getSharedInstance().getCustomerInfo();
  } catch (error) {
    console.error("[RevenueCat] Failed to refresh customer info:", error);
    return null;
  }
}

function resolveIndividualPackage(
  offering: Offering,
  monthlyPackageType: string
): Package {
  const pkg =
    offering.monthly ??
    offering.availablePackages.find(
      (p) =>
        p.packageType === monthlyPackageType ||
        p.identifier === "$rc_monthly" ||
        p.identifier.toLowerCase().includes("monthly")
    ) ??
    offering.availablePackages[0];

  if (!pkg) {
    throw new Error(
      'No package found in your RevenueCat offering. Add a monthly package to the "default" offering.'
    );
  }

  return pkg;
}

/** Opens Web Billing checkout for the individual monthly package (no RC Paywall UI required). */
export async function purchaseIndividualPackage(
  htmlTarget: HTMLElement,
  appUserId: string,
  customerEmail?: string
): Promise<CustomerInfo> {
  await ensureRevenueCatConfigured(appUserId);

  const { Purchases, ErrorCode, PackageType } = await getPurchasesModule();
  const offerings = await Purchases.getSharedInstance().getOfferings();

  const offering =
    offerings.current ??
    offerings.all[DEFAULT_OFFERING_ID] ??
    Object.values(offerings.all)[0];

  if (!offering) {
    throw new Error(
      'No offering found in RevenueCat. Set a current offering or create one named "default" with a web monthly product.'
    );
  }

  const pkg = resolveIndividualPackage(offering, PackageType.Monthly);

  try {
    const result = await Purchases.getSharedInstance().purchase({
      rcPackage: pkg,
      htmlTarget,
      customerEmail,
    });
    return result.customerInfo;
  } catch (error) {
    const rcError = error as { errorCode?: number };
    if (rcError.errorCode === ErrorCode.UserCancelledError) {
      throw new UserCancelledPurchaseError();
    }
    throw error;
  }
}

export class UserCancelledPurchaseError extends Error {
  constructor() {
    super("Purchase cancelled");
    this.name = "UserCancelledPurchaseError";
  }
}

export { INDIVIDUAL_ENTITLEMENT_ID };

/** Sync RC for this uid and return customer info if the individual entitlement is active. */
export async function checkIndividualEntitlement(
  appUserId: string
): Promise<CustomerInfo | null> {
  const info = await syncRevenueCatUser(appUserId);
  if (info && hasRevenueCatIndividualEntitlement(info)) {
    return info;
  }
  return null;
}

export async function pollForIndividualEntitlement(
  appUserId: string,
  options?: { maxAttempts?: number; intervalMs?: number }
): Promise<CustomerInfo | null> {
  const maxAttempts = options?.maxAttempts ?? 30;
  const intervalMs = options?.intervalMs ?? 2000;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    await ensureRevenueCatConfigured(appUserId);
    const info = await refreshRevenueCatCustomerInfo();
    if (info && hasRevenueCatIndividualEntitlement(info)) {
      return info;
    }
    if (attempt < maxAttempts - 1) {
      await new Promise((resolve) => setTimeout(resolve, intervalMs));
    }
  }

  return null;
}
