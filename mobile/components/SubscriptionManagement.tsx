import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Colors } from "../constants/Colors";
import { FEATURES } from "../constants/subscriptions";
import { useColorScheme } from "../hooks/useColorScheme";
import { subscriptionService } from "../services/subscriptions";
import { User } from "../types/database";

interface SubscriptionManagementProps {
  user: User;
}

export default function SubscriptionManagement({
  user,
}: SubscriptionManagementProps) {
  const [loading, setLoading] = useState(false);
  const [showManageModal, setShowManageModal] = useState(false);
  const [subscriptionDetails, setSubscriptionDetails] = useState<{
    isActive: boolean;
    subscriptionType?: "individual" | "center";
    expirationDate?: string;
  }>({ isActive: false });
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];
  const effectiveStatus =
    user.subscription?.status === "active" || user.subscription?.status === "in_grace"
      ? "active"
      : user.subscriptionStatus === "active"
        ? "active"
        : "inactive";
  const effectivePurchasePlatform =
    user.subscription?.provider === "apple"
      ? "ios"
      : user.subscription?.provider === "google"
        ? "android"
        : user.subscription?.provider === "stripe"
          ? "web"
          : user.purchasePlatform;

  useEffect(() => {
    checkSubscriptionStatus();
  }, []);

  const checkSubscriptionStatus = async () => {
    try {
      const status = await subscriptionService.getSubscriptionStatus(user.id);
      setSubscriptionDetails(status);
    } catch (error) {
      console.error("Error checking subscription:", error);
    }
  };

  const handleUpgrade = () => {
    router.push({
      pathname: "/auth/subscription-selection",
      params: { userId: user.id, isNewUser: "false" },
    });
  };

  const handleRestore = async () => {
    setLoading(true);
    try {
      const restored = await subscriptionService.restorePurchases();
      if (restored) {
        Alert.alert("Success", "Purchases restored successfully!");
        checkSubscriptionStatus();
      } else {
        Alert.alert("No Purchases", "No previous purchases found.");
      }
    } catch (error) {
      Alert.alert("Error", "Failed to restore purchases. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleManageSubscription = () => {
    // Check if subscription was purchased on a different platform
    if (effectivePurchasePlatform && effectivePurchasePlatform !== Platform.OS) {
      setShowManageModal(true);
    } else if (effectivePurchasePlatform === "web") {
      // Web subscription - show modal
      setShowManageModal(true);
    } else {
      // Same platform - open native subscription settings
      openSubscriptionSettings();
    }
  };

  const openSubscriptionSettings = async () => {
    if (Platform.OS === "ios") {
      await Linking.openURL("https://apps.apple.com/account/subscriptions");
    } else if (Platform.OS === "android") {
      await Linking.openURL(
        "https://play.google.com/store/account/subscriptions",
      );
    }
  };

  const getPlatformDisplayName = (platform?: string) => {
    switch (platform) {
      case "ios":
        return "iOS App Store";
      case "android":
        return "Google Play Store";
      case "web":
        return "the web";
      default:
        return "the original platform";
    }
  };

  const getStatusColor = () => {
    if (effectiveStatus === "active") return colors.tint; // Forest Green
    return colors.accent; // Mauve for inactive
  };

  const getStatusText = () => {
    if (effectiveStatus === "active") {
      return user.isPrimaryAccount ? "Active" : "Active (Team Member)";
    }
    return "Inactive";
  };

  // Don't show subscription management for team members (non-primary accounts)
  if (effectiveStatus === "active" && !user.isPrimaryAccount) {
    return (
      <View
        style={[
          styles.container,
          { backgroundColor: colors.background, borderColor: colors.border },
        ]}
      >
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>
            Subscription
          </Text>
          <View
            style={[styles.statusBadge, { backgroundColor: getStatusColor() }]}
          >
            <Text style={styles.statusText}>{getStatusText()}</Text>
          </View>
        </View>
        <Text style={[styles.freeText, { color: colors.tabIconDefault }]}>
          Your access is provided by {user.centerName}
        </Text>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.background, borderColor: colors.border },
      ]}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Subscription</Text>
        <View
          style={[styles.statusBadge, { backgroundColor: getStatusColor() }]}
        >
          <Text style={styles.statusText}>{getStatusText()}</Text>
        </View>
      </View>

      {effectiveStatus === "active" &&
        subscriptionDetails.expirationDate && (
          <View style={styles.detailsContainer}>
            <Text style={[styles.planName, { color: colors.text }]}>
              {user.subscriptionType === "individual" ? "Individual" : "Center"}{" "}
              Plan
            </Text>
            <Text
              style={[styles.expirationText, { color: colors.tabIconDefault }]}
            >
              Renews on{" "}
              {new Date(
                subscriptionDetails.expirationDate,
              ).toLocaleDateString()}
            </Text>
          </View>
        )}

      {effectiveStatus !== "active" && (
        <View style={styles.upgradeContainer}>
          <Text style={[styles.upgradeTitle, { color: colors.text }]}>
            Unlock Full Access
          </Text>
          <View style={styles.featuresPreview}>
            {FEATURES.individual
              .slice(0, 3)
              .map((feature: string, index: number) => (
                <View key={index} style={styles.featureRow}>
                  <Ionicons name="checkmark" size={16} color={colors.tint} />
                  <Text
                    style={[
                      styles.featureText,
                      { color: colors.tabIconDefault },
                    ]}
                    numberOfLines={1}
                  >
                    {feature}
                  </Text>
                </View>
              ))}
          </View>
          <TouchableOpacity
            style={[styles.upgradeButton, { backgroundColor: colors.tint }]}
            onPress={handleUpgrade}
          >
            <Text style={styles.upgradeButtonText}>View Plans</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.actionsContainer}>
        {effectiveStatus === "active" && (
          <TouchableOpacity
            style={[styles.actionButton, { borderColor: colors.border }]}
            onPress={handleManageSubscription}
          >
            <Text style={[styles.actionButtonText, { color: colors.tint }]}>
              Manage Subscription
            </Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={[styles.actionButton, { borderColor: colors.border }]}
          onPress={handleRestore}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={colors.tint} />
          ) : (
            <Text style={[styles.actionButtonText, { color: colors.tint }]}>
              Restore Purchases
            </Text>
          )}
        </TouchableOpacity>

        <Text
          style={[styles.platformInfoText, { color: colors.tabIconDefault }]}
        >
          Subscriptions must be managed from the platform of purchase (Apple App
          Store for iOS, Google Play Store for Android, or web browser if
          purchased on the web).
        </Text>
      </View>

      {/* Manage Subscription Modal */}
      <Modal
        visible={showManageModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowManageModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalContent,
              { backgroundColor: colors.background },
            ]}
          >
            <View style={styles.modalHeader}>
              <Ionicons
                name="information-circle"
                size={48}
                color={colors.tint}
              />
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                Manage Subscription
              </Text>
            </View>

            <Text style={[styles.modalText, { color: colors.text }]}>
              Your subscription was purchased on{" "}
              {getPlatformDisplayName(effectivePurchasePlatform)}.
            </Text>

            <Text style={[styles.modalText, { color: colors.text }]}>
              To manage or cancel your subscription, please use{" "}
              {getPlatformDisplayName(effectivePurchasePlatform)}.
            </Text>

            {effectivePurchasePlatform === "web" && (
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: colors.tint }]}
                onPress={() => {
                  setShowManageModal(false);
                  Linking.openURL("https://bramblerehab.com");
                }}
              >
                <Text style={styles.modalButtonText}>Go to Web App</Text>
              </TouchableOpacity>
            )}

            {effectivePurchasePlatform === "ios" && Platform.OS !== "ios" && (
              <Text
                style={[styles.modalHelpText, { color: colors.tabIconDefault }]}
              >
                Open this app on your iPhone or iPad to manage your
                subscription.
              </Text>
            )}

            {effectivePurchasePlatform === "android" &&
              Platform.OS !== "android" && (
                <Text
                  style={[
                    styles.modalHelpText,
                    { color: colors.tabIconDefault },
                  ]}
                >
                  Open this app on your Android device to manage your
                  subscription.
                </Text>
              )}

            <TouchableOpacity
              style={[
                styles.modalButton,
                styles.modalCloseButton,
                { borderColor: colors.border },
              ]}
              onPress={() => setShowManageModal(false)}
            >
              <Text
                style={[styles.modalCloseButtonText, { color: colors.text }]}
              >
                Close
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    marginBottom: 16,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: "bold",
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
  },
  freeText: {
    fontSize: 14,
  },
  detailsContainer: {
    marginBottom: 16,
  },
  planName: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
  },
  expirationText: {
    fontSize: 14,
  },
  upgradeContainer: {
    marginVertical: 16,
  },
  upgradeTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 12,
  },
  featuresPreview: {
    gap: 8,
    marginBottom: 16,
  },
  featureRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  featureText: {
    fontSize: 14,
    flex: 1,
  },
  upgradeButton: {
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  upgradeButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  actionsContainer: {
    gap: 12,
  },
  actionButton: {
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: "600",
  },
  platformInfoText: {
    fontSize: 12,
    lineHeight: 18,
    textAlign: "center",
    marginTop: 4,
    fontStyle: "italic",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContent: {
    borderRadius: 16,
    padding: 24,
    width: "100%",
    maxWidth: 400,
  },
  modalHeader: {
    alignItems: "center",
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "600",
    marginTop: 12,
    textAlign: "center",
  },
  modalText: {
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 12,
    textAlign: "center",
  },
  modalHelpText: {
    fontSize: 14,
    lineHeight: 20,
    marginTop: 12,
    marginBottom: 12,
    textAlign: "center",
    fontStyle: "italic",
  },
  modalButton: {
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 16,
  },
  modalButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  modalCloseButton: {
    backgroundColor: "transparent",
    borderWidth: 1,
  },
  modalCloseButtonText: {
    fontSize: 16,
    fontWeight: "600",
  },
});
