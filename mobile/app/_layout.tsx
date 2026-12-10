// react-native-get-random-values must be imported before any code that uses
// uuid/crypto. It polyfills crypto.getRandomValues for RN.
import "react-native-get-random-values";

import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
} from "@react-navigation/native";
import { useFonts } from "expo-font";
import { Stack, router, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, useState } from "react";
import "react-native-reanimated";

import SplashScreen from "@/components/SplashScreen";
import { Colors } from "@/constants/Colors";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { BadgeProvider } from "@/contexts/BadgeContext";
import {
  ThemeProvider as BrambleThemeProvider,
  useTheme,
} from "@/contexts/ThemeContext";
import { hasDevEntitlementBypass } from "@/services/devEntitlement";
import { subscriptionService } from "@/services/subscriptions";
import { hasActiveEntitlementFromUser } from "@/utils/entitlement";

function isCenterRouteBlockedForLaunch(segments: string[]): boolean {
  const [root, child] = segments;

  if (!root) return false;

  if (
    root === "center" ||
    root === "center-admin" ||
    root === "center-animals" ||
    root === "admin" ||
    root === "foster-posts"
  ) {
    return true;
  }

  if (root === "schedule" && child === "center") {
    return true;
  }

  if (
    root === "(tabs)" &&
    (child === "chat" || child === "foster-posts" || child === "admin")
  ) {
    return true;
  }

  if (
    root === "auth" &&
    (child === "join-center" ||
      child === "accept-invitation" ||
      child === "accept-foster-invitation")
  ) {
    return true;
  }

  return false;
}

function AppContent() {
  const { isLoading: themeLoading } = useTheme();

  if (themeLoading) {
    return <SplashScreen />;
  }

  return (
    <AuthProvider>
      <BadgeProvider>
        <RootLayoutNav />
      </BadgeProvider>
    </AuthProvider>
  );
}

function RootLayoutNav() {
  const { activeTheme } = useTheme();
  const { user, loading } = useAuth();
  const segments = useSegments();
  const lastRestoredUidRef = useRef<string | null>(null);
  const [revenueCatEntitled, setRevenueCatEntitled] = useState(false);
  const [devEntitlementBypass, setDevEntitlementBypass] = useState(false);

  useEffect(() => {
    subscriptionService.initialize().catch(console.error);
    return subscriptionService.addEntitlementListener(setRevenueCatEntitled);
  }, []);

  useEffect(() => {
    if (!__DEV__) return;
    hasDevEntitlementBypass().then(setDevEntitlementBypass);
  }, []);

  useEffect(() => {
    if (!__DEV__) return;
    hasDevEntitlementBypass().then(setDevEntitlementBypass);
  }, [user?.id, segments]);

  useEffect(() => {
    if (!user?.id) return;
    if (lastRestoredUidRef.current === user.id) return;

    lastRestoredUidRef.current = user.id;
    subscriptionService
      .syncUser(user.id)
      .then(() => subscriptionService.restorePurchases())
      .catch((error) => {
        console.warn("[Entitlement] Post-auth RevenueCat sync failed:", error);
      });
  }, [user?.id]);

  useEffect(() => {
    if (loading) return;

    let cancelled = false;

    (async () => {
      // Re-read bypass each navigation pass so "Skip for now" isn't beaten by stale state.
      let bypass = devEntitlementBypass;
      if (__DEV__) {
        bypass = await hasDevEntitlementBypass();
        if (!cancelled && bypass !== devEntitlementBypass) {
          setDevEntitlementBypass(bypass);
        }
      }

      if (cancelled) return;

      const inAuthGroup = segments[0] === "auth";
      const inSubscriptionSelection =
        segments[0] === "auth" && segments[1] === "subscription-selection";
      const userHasActiveEntitlement =
        hasActiveEntitlementFromUser(user) ||
        revenueCatEntitled ||
        bypass;
      const blockedCenterRoute = isCenterRouteBlockedForLaunch(segments);

      if (blockedCenterRoute) {
        if (!user) {
          router.replace("/auth/login");
        } else if (!userHasActiveEntitlement) {
          router.replace({
            pathname: "/auth/subscription-selection",
            params: { userId: user.id },
          });
        } else {
          router.replace("/(tabs)");
        }
      } else if (!user && !inAuthGroup) {
        router.replace("/auth/login");
      } else if (user && !userHasActiveEntitlement && !inSubscriptionSelection) {
        router.replace({
          pathname: "/auth/subscription-selection",
          params: { userId: user.id },
        });
      } else if (user && userHasActiveEntitlement && inAuthGroup) {
        router.replace("/(tabs)");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user, loading, segments, revenueCatEntitled, devEntitlementBypass]);

  if (loading) {
    return <SplashScreen />;
  }

  // Create custom theme with proper header colors
  const colors = Colors[activeTheme];
  const navigationTheme =
    activeTheme === "dark"
      ? {
          ...DarkTheme,
          colors: {
            ...DarkTheme.colors,
            primary: colors.tint,
            background: colors.background,
            card: colors.tint,
            text: "#FFFFFF",
            border: colors.border,
          },
          dark: true,
        }
      : {
          ...DefaultTheme,
          colors: {
            ...DefaultTheme.colors,
            primary: colors.tint,
            background: colors.background,
            card: colors.tint,
            text: "#FFFFFF",
            border: colors.border,
          },
          dark: false,
        };

  return (
    <ThemeProvider value={navigationTheme}>
      <Stack
        screenOptions={{
          headerStyle: {
            backgroundColor: colors.tint,
          },
          headerTintColor: "#FFFFFF",
          headerTitleStyle: {
            fontWeight: "600",
          },
          headerTransparent: false,
          headerShadowVisible: false,
          headerBlurEffect: "none",
          presentation: "card",
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="auth/login" options={{ headerShown: false }} />
        <Stack.Screen name="auth/signup" options={{ headerShown: false }} />
        <Stack.Screen
          name="auth/subscription-selection"
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="auth/profile-setup"
          options={{ headerShown: false }}
        />
        <Stack.Screen name="+not-found" />
      </Stack>
      <StatusBar style={activeTheme === "dark" ? "light" : "dark"} />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  const [loaded] = useFonts({
    SpaceMono: require("../assets/fonts/SpaceMono-Regular.ttf"),
    AveriaSerifLibre: require("../assets/fonts/AveriaSerifLibre-Bold.ttf"),
    "AveriaSerifLibre-Regular": require("../assets/fonts/AveriaSerifLibre-Regular.ttf"),
  });
  const [firebaseInitialized, setFirebaseInitialized] = useState(false);

  useEffect(() => {
    const initializeFirebase = async () => {
      try {
        await import("@/firebase.config");
        await new Promise((resolve) => setTimeout(resolve, 1000));

        setFirebaseInitialized(true);
      } catch (error) {
        console.error("[App] Firebase initialization error:", error);
        setFirebaseInitialized(true);
      }
    };

    initializeFirebase();
  }, []);

  if (!loaded || !firebaseInitialized) {
    return <SplashScreen />;
  }

  return (
    <BrambleThemeProvider>
      <AppContent />
    </BrambleThemeProvider>
  );
}
