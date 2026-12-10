import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Colors } from "../../constants/Colors";
import { FEATURES, SUBSCRIPTION_PRODUCTS } from "../../constants/subscriptions";
import { useAuth } from "../../contexts/AuthContext";
import { useColorScheme } from "../../hooks/useColorScheme";
import {
  hasDevEntitlementBypass,
  setDevEntitlementBypass,
} from "../../services/devEntitlement";
import {
  hasActiveEntitlementFromUser,
  hasIndividualEntitlementFromCustomerInfo,
} from "../../utils/entitlement";
import { updateUser } from "../../services/database";
import { revenueCatService } from "../../services/revenueCat";
import { subscriptionService } from "../../services/subscriptions";

type PlanType = "individual" | "center";

export default function SubscriptionSelectionScreen() {
  const { userId, isNewUser } = useLocalSearchParams<{
    userId: string;
    isNewUser?: string;
  }>();
  // hidden for individual-only launch; restore the setSelectedPlan picker / centerName input to re-enable
  const [selectedPlan, setSelectedPlan] = useState<PlanType>("individual");
  const [centerName, setCenterName] = useState("");
  const [loading, setLoading] = useState(false);
  const { user, refreshPermissions, logout } = useAuth();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme as keyof typeof Colors];

  const resolvedUserId = Array.isArray(userId) ? userId[0] : userId || user?.id;
  const isEntitledFromProfile = hasActiveEntitlementFromUser(user);

  useEffect(() => {
    if (__DEV__) {
      hasDevEntitlementBypass().then((bypass) => {
        if (bypass) router.replace("/(tabs)");
      });
    }

    return subscriptionService.addEntitlementListener((entitled) => {
      if (entitled) {
        router.replace("/(tabs)");
      }
    });
  }, []);

  const TERMS_URL = "https://www.virtu-studios.com/work/bramble";
  const PRIVACY_URL = "https://www.virtu-studios.com/work/bramble";

  const openURL = async (url: string) => {
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        Alert.alert("Error", "Unable to open link");
      }
    } catch (error) {
      Alert.alert("Error", "Failed to open link");
    }
  };

  const handleSubscribe = async () => {
    /* hidden for individual-only launch; uncomment to re-enable
    if (selectedPlan === "center" && !centerName.trim()) {
      Alert.alert("Error", "Please enter your center name");
      return;
    }
    */

    const authUserId = user?.id ?? resolvedUserId;
    if (!authUserId) {
      Alert.alert("Error", "No signed-in user found. Please sign in and try again.");
      return;
    }

    setLoading(true);
    try {
      const productKey =
        "INDIVIDUAL_MONTHLY" as keyof typeof SUBSCRIPTION_PRODUCTS;

      await subscriptionService.purchaseSubscription(productKey, authUserId);
      await subscriptionService.restorePurchases();

      const customerInfo = await revenueCatService.getCustomerInfo();
      if (!hasIndividualEntitlementFromCustomerInfo(customerInfo)) {
        throw new Error(
          "Purchase completed but entitlement is not active. In RevenueCat, link your product to the \"individual\" entitlement."
        );
      }

      try {
        await updateUser(authUserId, {
          subscriptionType: "individual",
          isAdmin: false,
          isPrimaryAccount: true,
        });
      } catch (profileError) {
        console.warn(
          "[SubscriptionSelection] Profile update after purchase failed:",
          profileError
        );
      }

      await refreshPermissions();
      router.replace("/(tabs)");
    } catch (error: unknown) {
      if (!revenueCatService.isPurchaseCancelledError(error)) {
        Alert.alert(
          "Error",
          error instanceof Error
            ? error.message
            : "Failed to process subscription. Please try again."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSkip = async () => {
    // For testing/development ONLY
    if (!__DEV__) {
      Alert.alert(
        "Subscription Required",
        "A subscription is required to use Bramble. Please select a plan or use an invite code during signup.",
      );
      return;
    }

    const authUserId = user?.id;
    if (!authUserId) {
      Alert.alert("Error", "No signed-in user found. Please sign in and try again.");
      return;
    }

    setLoading(true);
    try {
      await setDevEntitlementBypass(true);

      try {
        await updateUser(authUserId, {
          subscriptionType: "individual",
          isPrimaryAccount: true,
          isAdmin: false,
        });
      } catch (profileError) {
        console.warn(
          "[SubscriptionSelection] Dev skip profile update failed:",
          profileError
        );
      }

      await refreshPermissions();
      router.replace("/(tabs)");
    } catch (error: unknown) {
      console.error("[SubscriptionSelection] Dev skip failed:", error);
      Alert.alert(
        "Error",
        error instanceof Error
          ? error.message
          : "Failed to update account. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const renderPlanCard = (type: PlanType) => {
    const isSelected = selectedPlan === type;
    // Only Individual is purchasable at launch — Center plan is not in the catalog.
    const product = SUBSCRIPTION_PRODUCTS.INDIVIDUAL_MONTHLY;

    return (
      <TouchableOpacity
        style={[
          styles.planCard,
          {
            backgroundColor: colors.card,
            borderColor: isSelected ? colors.tint : colors.border,
            borderWidth: isSelected ? 2 : 1,
          },
        ]}
        onPress={() => setSelectedPlan(type)}
        activeOpacity={0.7}
      >
        {/* hidden for individual-only launch; uncomment to re-enable
        {type === "center" && (
          <View style={[styles.popularBadge, { backgroundColor: colors.tint }]}>
            <Text style={styles.popularText}>MOST POPULAR</Text>
          </View>
        )}
        */}

        <View style={styles.planHeader}>
          <View style={styles.planTitleRow}>
            <Text style={[styles.planTitle, { color: colors.text }]}>
              {type === "individual" ? "Individual" : "Center"} Plan
            </Text>
            {isSelected && (
              <Ionicons name="checkmark-circle" size={28} color={colors.tint} />
            )}
          </View>
          <Text style={[styles.planPrice, { color: colors.tint }]}>
            {product.price}
          </Text>
          <Text style={[styles.planPeriod, { color: colors.textSecondary }]}>
            per {product.period}
          </Text>
        </View>

        <View style={styles.featuresContainer}>
          {FEATURES.individual.map((feature, index) => (
            <View key={index} style={styles.featureRow}>
              <Ionicons
                name="checkmark-circle"
                size={20}
                color={colors.success}
                style={styles.featureIcon}
              />
              <Text style={[styles.featureText, { color: colors.text }]}>
                {feature}
              </Text>
            </View>
          ))}
        </View>
      </TouchableOpacity>
    );
  };

  const handleSignOut = async () => {
    setLoading(true);
    try {
      await setDevEntitlementBypass(false);
      await logout();
      router.replace("/auth/login");
    } catch (error) {
      console.error("[SubscriptionSelection] Sign out failed:", error);
      Alert.alert("Error", "Could not sign out. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <View style={styles.content}>
        {isEntitledFromProfile ? (
          <TouchableOpacity
            style={styles.closeButton}
            onPress={() => router.replace("/(tabs)")}
          >
            <Ionicons name="close" size={28} color={colors.text} />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.closeButton}
            onPress={handleSignOut}
            disabled={loading}
          >
            <Text style={[styles.signOutLink, { color: colors.textSecondary }]}>
              Sign out
            </Text>
          </TouchableOpacity>
        )}

        <Text style={[styles.title, { color: colors.text }]}>
          Subscribe to Bramble
        </Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Get started today. Cancel anytime. Tap Subscribe to open the App Store
          checkout (via RevenueCat).
        </Text>

        {/* Plan Card - single individual plan for individual-only launch */}
        <View style={styles.plansContainer}>
          {renderPlanCard("individual")}
          {/* hidden for individual-only launch; uncomment to re-enable
          {renderPlanCard("center")}
          */}
        </View>

        {/* hidden for individual-only launch; uncomment to re-enable center-name input
        {selectedPlan === "center" && (
          <TextInput
            style={[
              styles.centerNameInput,
              {
                borderColor: colors.border,
                color: colors.text,
                backgroundColor: colors.card,
              },
            ]}
            placeholder="Enter your center name *"
            placeholderTextColor={colors.textSecondary}
            value={centerName}
            onChangeText={setCenterName}
            autoComplete="organization"
          />
        )}
        */}

        {/* Subscribe Button */}
        <TouchableOpacity
          style={[styles.subscribeButton, { backgroundColor: colors.tint }]}
          onPress={handleSubscribe}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.subscribeButtonText}>Subscribe Now</Text>
          )}
        </TouchableOpacity>

        {/* Skip for now - DEV ONLY */}
        {__DEV__ && (
          <TouchableOpacity
            style={styles.skipButton}
            onPress={handleSkip}
            disabled={loading}
          >
            <Text
              style={[styles.skipButtonText, { color: colors.textSecondary }]}
            >
              Skip for now (Dev Only)
            </Text>
          </TouchableOpacity>
        )}

        {/* Subscription Info */}
        <View style={styles.subscriptionInfo}>
          <Text style={[styles.infoTitle, { color: colors.text }]}>
            {/* hidden for individual-only launch; restore `selectedPlan === "individual" ? "Individual Plan" : "Center Plan"` to re-enable */}
            Individual Plan
          </Text>
          <Text style={[styles.infoText, { color: colors.textSecondary }]}>
            • Auto-renewing subscription
          </Text>
          <Text style={[styles.infoText, { color: colors.textSecondary }]}>
            {/* hidden for individual-only launch; restore conditional pricing to re-enable */}
            • Price: $4.99/month
          </Text>
          <Text style={[styles.infoText, { color: colors.textSecondary }]}>
            • Cancel anytime in Settings
          </Text>
          <Text style={[styles.infoText, { color: colors.textSecondary }]}>
            • One subscription works across mobile and web with the same account
          </Text>
        </View>

        {/* Legal Links */}
        <View style={styles.legalLinks}>
          <TouchableOpacity onPress={() => openURL(PRIVACY_URL)}>
            <Text style={[styles.linkText, { color: colors.tint }]}>
              Privacy Policy
            </Text>
          </TouchableOpacity>
          <Text style={[styles.linkSeparator, { color: colors.textSecondary }]}>
            {" "}
            •{" "}
          </Text>
          <TouchableOpacity onPress={() => openURL(TERMS_URL)}>
            <Text style={[styles.linkText, { color: colors.tint }]}>
              Terms of Use (EULA)
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={[styles.disclaimer, { color: colors.textSecondary }]}>
          By subscribing, you agree to our Terms of Use and Privacy Policy.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingTop: 60,
  },
  closeButton: {
    position: "absolute",
    top: 20,
    right: 20,
    zIndex: 10,
    padding: 8,
  },
  signOutLink: {
    fontSize: 15,
    fontWeight: "500",
  },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    marginBottom: 10,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 16,
    marginBottom: 30,
    textAlign: "center",
  },
  plansContainer: {
    marginBottom: 20,
  },
  planCard: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    position: "relative",
    overflow: "hidden",
  },
  popularBadge: {
    position: "absolute",
    top: 12,
    right: 12,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  popularText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "bold",
  },
  planHeader: {
    marginBottom: 20,
  },
  planTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  planTitle: {
    fontSize: 24,
    fontWeight: "bold",
  },
  planPrice: {
    fontSize: 32,
    fontWeight: "bold",
  },
  planPeriod: {
    fontSize: 16,
  },
  featuresContainer: {
    gap: 12,
  },
  featureRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  featureIcon: {
    marginRight: 10,
  },
  featureText: {
    fontSize: 16,
    flex: 1,
  },
  centerNameInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 16,
    fontSize: 16,
    marginBottom: 20,
  },
  subscribeButton: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 16,
  },
  subscribeButtonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
  skipButton: {
    paddingVertical: 12,
    alignItems: "center",
    marginBottom: 20,
  },
  skipButtonText: {
    fontSize: 16,
  },
  subscriptionInfo: {
    marginBottom: 16,
    paddingVertical: 12,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 4,
  },
  legalLinks: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  linkText: {
    fontSize: 14,
    textDecorationLine: "underline",
  },
  linkSeparator: {
    fontSize: 14,
  },
  disclaimer: {
    fontSize: 12,
    textAlign: "center",
    lineHeight: 18,
  },
});
