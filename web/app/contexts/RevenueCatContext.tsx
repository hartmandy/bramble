import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { CustomerInfo } from "@revenuecat/purchases-js";
import { AuthContext } from "./AuthContext";
import { isUserEntitled } from "~/utils/entitlement";

interface RevenueCatContextType {
  customerInfo: CustomerInfo | null;
  rcLoading: boolean;
  isConfigured: boolean;
  configError: string | null;
  isEntitled: boolean;
  refreshCustomerInfo: (appUserId?: string) => Promise<CustomerInfo | null>;
  confirmEntitlement: (appUserId: string) => Promise<boolean>;
  waitForEntitlement: (
    appUserId: string,
    options?: { maxAttempts?: number; intervalMs?: number }
  ) => Promise<boolean>;
  startCheckout: (
    htmlTarget: HTMLElement,
    appUserId: string,
    customerEmail?: string
  ) => Promise<boolean>;
  openManagementUrl: () => Promise<boolean>;
}

const defaultContext: RevenueCatContextType = {
  customerInfo: null,
  rcLoading: true,
  isConfigured: false,
  configError: null,
  isEntitled: false,
  refreshCustomerInfo: async () => null,
  confirmEntitlement: async () => false,
  waitForEntitlement: async () => false,
  startCheckout: async () => false,
  openManagementUrl: async () => false,
};

const RevenueCatContext = createContext<RevenueCatContextType>(defaultContext);

export function useRevenueCat() {
  return useContext(RevenueCatContext);
}

export function RevenueCatProvider({ children }: { children: ReactNode }) {
  const auth = useContext(AuthContext);
  const firebaseUser = auth?.firebaseUser ?? null;
  const user = auth?.user ?? null;
  const authLoading = auth?.loading ?? true;
  const appUserId = firebaseUser?.uid ?? user?.id ?? null;

  const [customerInfo, setCustomerInfo] = useState<CustomerInfo | null>(null);
  const [rcLoading, setRcLoading] = useState(true);
  const [isConfigured, setIsConfigured] = useState(false);
  const [configError, setConfigError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined" || authLoading) {
      return;
    }

    let cancelled = false;

    const sync = async () => {
      const {
        syncRevenueCatUser,
        resetRevenueCat,
        RevenueCatNotConfiguredError,
      } = await import("~/services/revenueCat.sdk.client");

      if (!appUserId) {
        await resetRevenueCat();
        if (!cancelled) {
          setCustomerInfo(null);
          setIsConfigured(false);
          setConfigError(null);
          setRcLoading(false);
        }
        return;
      }

      setRcLoading(true);
      setConfigError(null);

      try {
        const info = await syncRevenueCatUser(appUserId);
        if (!cancelled) {
          setCustomerInfo(info);
          setIsConfigured(!!info);
          setConfigError(
            info
              ? null
              : "Could not connect to RevenueCat. Check your web API key and restart the dev server."
          );
        }
      } catch (error) {
        if (!cancelled) {
          setCustomerInfo(null);
          setIsConfigured(false);
          setConfigError(
            error instanceof RevenueCatNotConfiguredError
              ? error.message
              : "Could not connect to RevenueCat."
          );
        }
      } finally {
        if (!cancelled) {
          setRcLoading(false);
        }
      }
    };

    sync();

    return () => {
      cancelled = true;
    };
  }, [appUserId, authLoading]);

  const refreshCustomerInfo = useCallback(
    async (overrideAppUserId?: string) => {
      const resolvedUserId =
        overrideAppUserId ?? firebaseUser?.uid ?? user?.id ?? null;
      if (!resolvedUserId) {
        return null;
      }

      const {
        ensureRevenueCatConfigured,
        refreshRevenueCatCustomerInfo,
      } = await import("~/services/revenueCat.sdk.client");

      try {
        const info =
          (await refreshRevenueCatCustomerInfo()) ??
          (await ensureRevenueCatConfigured(resolvedUserId));
        setCustomerInfo(info);
        setIsConfigured(true);
        setConfigError(null);
        return info;
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Could not refresh subscription.";
        setConfigError(message);
        return null;
      }
    },
    [firebaseUser?.uid, user?.id]
  );

  const confirmEntitlement = useCallback(
    async (targetUserId: string): Promise<boolean> => {
      const {
        checkIndividualEntitlement,
        pollForIndividualEntitlement,
      } = await import("~/services/revenueCat.sdk.client");
      const { isPostCheckoutPending, clearPostCheckoutPending } = await import(
        "~/utils/postCheckout.client"
      );

      let info = await checkIndividualEntitlement(targetUserId);
      if (!info && isPostCheckoutPending()) {
        info = await pollForIndividualEntitlement(targetUserId, {
          maxAttempts: 15,
          intervalMs: 2000,
        });
      }

      if (info) {
        setCustomerInfo(info);
        setIsConfigured(true);
        setConfigError(null);
        clearPostCheckoutPending();
        return true;
      }

      return false;
    },
    []
  );

  const waitForEntitlement = useCallback(
    async (
      appUserId: string,
      options?: { maxAttempts?: number; intervalMs?: number }
    ): Promise<boolean> => {
      const { pollForIndividualEntitlement } = await import(
        "~/services/revenueCat.sdk.client"
      );
      const { clearPostCheckoutPending } = await import(
        "~/utils/postCheckout.client"
      );

      const info = await pollForIndividualEntitlement(appUserId, options);
      if (info) {
        setCustomerInfo(info);
        setIsConfigured(true);
        setConfigError(null);
        clearPostCheckoutPending();
        return true;
      }
      return false;
    },
    []
  );

  const startCheckout = useCallback(
    async (
      htmlTarget: HTMLElement,
      appUserId: string,
      customerEmail?: string
    ): Promise<boolean> => {
      const {
        purchaseIndividualPackage,
        UserCancelledPurchaseError,
        RevenueCatNotConfiguredError,
        pollForIndividualEntitlement,
      } = await import("~/services/revenueCat.sdk.client");
      const { markPostCheckoutPending, clearPostCheckoutPending } =
        await import("~/utils/postCheckout.client");
      const { hasRevenueCatIndividualEntitlement } = await import(
        "~/utils/entitlement"
      );

      try {
        const info = await purchaseIndividualPackage(
          htmlTarget,
          appUserId,
          customerEmail
        );
        setCustomerInfo(info);
        setIsConfigured(true);
        setConfigError(null);
        markPostCheckoutPending();

        if (hasRevenueCatIndividualEntitlement(info)) {
          clearPostCheckoutPending();
          return true;
        }

        const polled = await pollForIndividualEntitlement(appUserId);
        if (polled) {
          setCustomerInfo(polled);
          clearPostCheckoutPending();
          return true;
        }

        return false;
      } catch (error) {
        if (error instanceof UserCancelledPurchaseError) {
          return false;
        }
        if (error instanceof RevenueCatNotConfiguredError) {
          setConfigError(error.message);
          throw error;
        }
        throw error;
      }
    },
    []
  );

  const openManagementUrl = useCallback(async (): Promise<boolean> => {
    const info = (await refreshCustomerInfo()) ?? customerInfo;
    const url = info?.managementURL;
    if (!url) {
      return false;
    }
    window.open(url, "_blank", "noopener,noreferrer");
    return true;
  }, [customerInfo, refreshCustomerInfo]);

  const isEntitled = useMemo(
    () => isUserEntitled(user, customerInfo),
    [user, customerInfo]
  );

  const value = useMemo(
    () => ({
      customerInfo,
      rcLoading,
      isConfigured,
      configError,
      isEntitled,
      refreshCustomerInfo,
      confirmEntitlement,
      waitForEntitlement,
      startCheckout,
      openManagementUrl,
    }),
    [
      customerInfo,
      rcLoading,
      isConfigured,
      configError,
      isEntitled,
      refreshCustomerInfo,
      confirmEntitlement,
      waitForEntitlement,
      startCheckout,
      openManagementUrl,
    ]
  );

  return (
    <RevenueCatContext.Provider value={value}>
      {children}
    </RevenueCatContext.Provider>
  );
}
