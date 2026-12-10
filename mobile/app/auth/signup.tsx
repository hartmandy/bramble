import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Colors } from "../../constants/Colors";
import { SUBSCRIPTION_PRODUCTS } from "../../constants/subscriptions";
import { useAuth } from "../../contexts/AuthContext";
import { useColorScheme } from "../../hooks/useColorScheme";
import { createUser } from "../../services/database";
import { revenueCatService } from "../../services/revenueCat";
import { subscriptionService } from "../../services/subscriptions";

export default function SignupScreen() {
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    confirmPassword: "",
    name: "",
    // hidden for individual-only launch; subscriptionType is hardcoded "individual" and centerName retained for shape compat. Restore the union type / centerName editing to re-enable.
    subscriptionType: "individual" as "individual" | "center",
    centerName: "",
  });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const { signUp, refreshPermissions } = useAuth();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme as keyof typeof Colors];

  const completeSignup = async (
    signupData: any,
    options?: { devBypass?: boolean },
  ): Promise<string> => {
    const userCredential = await signUp(signupData.email, signupData.password);

    if (!userCredential || !userCredential.user) {
      throw new Error("Failed to create Firebase user.");
    }

    const userData: any = {
      id: userCredential.user.uid,
      email: signupData.email,
      name: signupData.name,
      // hidden for individual-only launch; restore `signupData.subscriptionType` to re-enable
      subscriptionType: "individual",
      isPrimaryAccount: true,
      // hidden for individual-only launch; restore `signupData.subscriptionType === "center"` to re-enable
      isAdmin: false,
      notificationSettings: {
        chatMentions: true,
        fosterPosts: true,
        fosterMentions: true,
        careLogs: true,
        schedule: true,
      },
    };

    if (__DEV__ && options?.devBypass) {
      userData.subscriptionStatus = "active";
    }

    /* hidden for individual-only launch; uncomment to re-enable
    if (signupData.subscriptionType === "center") {
      userData.centerName = signupData.centerName;
      userData.role = "admin" as const;
    }
    */

    await createUser(userData);
    console.log("[Signup] User document created");

    // After auth user exists, replay purchases so iOS server-side validation
    // can bind canonical subscription state to the real uid.
    try {
      await subscriptionService.restorePurchases();
    } catch (restoreError) {
      console.warn("[Signup] Restore/validation after signup failed:", restoreError);
    }

    /* hidden for individual-only launch; uncomment to re-enable
    if (signupData.subscriptionType === "center") {
      const centerId = await createCenter({
        name: signupData.centerName,
        adminUserId: userCredential.user.uid,
        subscriptionStatus: "active",
      });
      console.log("[Signup] Center created with ID:", centerId);
      await updateUser(userCredential.user.uid, { centerId });
      console.log("[Signup] User updated with centerId");
    }
    */

    await AsyncStorage.setItem("userId", userCredential.user.uid);
    await AsyncStorage.removeItem("pendingSignup");
    return userCredential.user.uid;
  };

  useEffect(() => {
    const cleanup = async () => {
      await AsyncStorage.removeItem("pendingSignup");
      console.log("[Signup] Cleaned up old AsyncStorage data");
    };
    cleanup();
  }, []);

  const handleSignup = async () => {
    if (
      !formData.email ||
      !formData.password ||
      !formData.name
      // hidden for individual-only launch; restore `|| (formData.subscriptionType === "center" && !formData.centerName)` to re-enable
    ) {
      Alert.alert("Error", "Please fill in all required fields");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      Alert.alert("Error", "Passwords do not match");
      return;
    }

    if (formData.password.length < 6) {
      Alert.alert("Error", "Password must be at least 6 characters");
      return;
    }

    setLoading(true);

    try {
      const pendingPayload = { ...formData };
      await AsyncStorage.setItem(
        "pendingSignup",
        JSON.stringify(pendingPayload),
      );

      const uid = await completeSignup(pendingPayload);

      const productKey =
        "INDIVIDUAL_MONTHLY" as keyof typeof SUBSCRIPTION_PRODUCTS;

      try {
        await subscriptionService.purchaseSubscription(productKey, uid);
        await refreshPermissions();
      } catch (purchaseError: unknown) {
        await AsyncStorage.removeItem("pendingSignup");
        setLoading(false);

        if (revenueCatService.isPurchaseCancelledError(purchaseError)) {
          Alert.alert(
            "Subscription Required",
            "A subscription is required to use Bramble. You can subscribe from the next screen.",
          );
          router.replace({
            pathname: "/auth/subscription-selection",
            params: { userId: uid, isNewUser: "true" },
          });
          return;
        }

        if (__DEV__) {
          Alert.alert(
            "Purchase Unavailable",
            `${purchaseError instanceof Error ? purchaseError.message : "Purchase could not start."}\n\nContinue without purchase for local testing?`,
            [
              { text: "Cancel", style: "cancel" },
              {
                text: "Continue (Dev)",
                onPress: () => router.replace("/(tabs)"),
              },
            ],
          );
          return;
        }

        Alert.alert(
          "Subscription Failed",
          purchaseError instanceof Error
            ? purchaseError.message
            : "Unable to complete subscription.",
        );
        router.replace({
          pathname: "/auth/subscription-selection",
          params: { userId: uid },
        });
        return;
      }

      await AsyncStorage.removeItem("pendingSignup");
      setLoading(false);
      router.replace("/(tabs)");
    } catch (error: any) {
      console.error("[Signup] Signup failed:", error);

      await AsyncStorage.removeItem("pendingSignup");
      setLoading(false);

      Alert.alert(
        "Signup Error",
        error.message || "Failed to create account. Please try again.",
      );
    }
  };

  const updateFormData = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.logoContainer}>
          <Image
            source={require("../../assets/images/logo.png")}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>
        <Text style={[styles.subtitle, { color: colors.text }]}>
          Create your account
        </Text>

        <View style={styles.form}>
          <TextInput
            style={[
              styles.input,
              { borderColor: colors.text, color: colors.text },
            ]}
            placeholder="Full Name"
            placeholderTextColor={colors.text}
            value={formData.name}
            onChangeText={(value) => updateFormData("name", value)}
            autoComplete="name"
          />

          <TextInput
            style={[
              styles.input,
              { borderColor: colors.text, color: colors.text },
            ]}
            placeholder="Email"
            placeholderTextColor={colors.text}
            value={formData.email}
            onChangeText={(value) => updateFormData("email", value)}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
          />

          <View style={styles.passwordContainer}>
            <TextInput
              style={[
                styles.passwordInput,
                { borderColor: colors.text, color: colors.text },
              ]}
              placeholder="Password"
              placeholderTextColor={colors.text}
              value={formData.password}
              onChangeText={(value) => updateFormData("password", value)}
              secureTextEntry={!showPassword}
              autoComplete="new-password"
            />
            <TouchableOpacity
              style={styles.eyeIcon}
              onPress={() => setShowPassword(!showPassword)}
            >
              <Ionicons
                name={showPassword ? "eye-off" : "eye"}
                size={20}
                color={colors.text}
              />
            </TouchableOpacity>
          </View>

          <View style={styles.passwordContainer}>
            <TextInput
              style={[
                styles.passwordInput,
                { borderColor: colors.text, color: colors.text },
              ]}
              placeholder="Confirm Password"
              placeholderTextColor={colors.text}
              value={formData.confirmPassword}
              onChangeText={(value) => updateFormData("confirmPassword", value)}
              secureTextEntry={!showConfirmPassword}
              autoComplete="new-password"
            />
            <TouchableOpacity
              style={styles.eyeIcon}
              onPress={() => setShowConfirmPassword(!showConfirmPassword)}
            >
              <Ionicons
                name={showConfirmPassword ? "eye-off" : "eye"}
                size={20}
                color={colors.text}
              />
            </TouchableOpacity>
          </View>

          {/* hidden for individual-only launch; uncomment to re-enable
          <View style={styles.subscriptionSection}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Subscription Type
            </Text>

            <TouchableOpacity
              style={[
                styles.subscriptionOption,
                { borderColor: colors.border },
                formData.subscriptionType === "individual" && {
                  borderColor: colors.icon,
                  backgroundColor: colors.tint,
                },
              ]}
              onPress={() => updateFormData("subscriptionType", "individual")}
            >
              <Text
                style={[
                  styles.subscriptionTitle,
                  {
                    color:
                      formData.subscriptionType === "individual"
                        ? "#fff"
                        : colors.text,
                  },
                ]}
              >
                Individual Plan - $4.99/month
              </Text>
              <Text
                style={[
                  styles.subscriptionDescription,
                  {
                    color:
                      formData.subscriptionType === "individual"
                        ? "#fff"
                        : colors.icon,
                  },
                ]}
              >
                Access to Schedule and Animals in Care features only
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.subscriptionOption,
                { borderColor: colors.border },
                formData.subscriptionType === "center" && {
                  borderColor: colors.icon,
                  backgroundColor: colors.tint,
                },
              ]}
              onPress={() => updateFormData("subscriptionType", "center")}
            >
              <Text
                style={[
                  styles.subscriptionTitle,
                  {
                    color:
                      formData.subscriptionType === "center"
                        ? "#fff"
                        : colors.text,
                  },
                ]}
              >
                Center Plan - $49.99/month
              </Text>
              <Text
                style={[
                  styles.subscriptionDescription,
                  {
                    color:
                      formData.subscriptionType === "center"
                        ? "#fff"
                        : colors.icon,
                  },
                ]}
              >
                Full access to all features including Chat, Documents, and
                Animal in Need Posts
              </Text>
            </TouchableOpacity>
          </View>

          {formData.subscriptionType === "center" && (
            <TextInput
              style={[
                styles.input,
                { borderColor: colors.text, color: colors.text },
              ]}
              placeholder="Center Name *"
              placeholderTextColor={colors.text}
              value={formData.centerName}
              onChangeText={(value) => updateFormData("centerName", value)}
              autoComplete="organization"
            />
          )}
          */}

          <TouchableOpacity
            style={[styles.button, { backgroundColor: colors.text }]}
            onPress={handleSignup}
            disabled={loading}
          >
            <Text style={[styles.buttonText, { color: colors.background }]}>
              {loading ? "Creating Account..." : "Create Account"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.linkButton}
            onPress={() => router.push("/auth/login")}
          >
            <Text style={[styles.linkText, { color: colors.text }]}>
              Already have an account? Sign in
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 24,
    paddingTop: 60,
  },
  logoContainer: {
    alignItems: "center",
    marginBottom: 24,
  },
  logo: {
    width: 300,
    height: 200,
  },
  subtitle: {
    fontSize: 28,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 32,
  },
  form: {
    gap: 16,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 16,
    fontSize: 16,
  },
  passwordContainer: {
    position: "relative",
  },
  passwordInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 16,
    fontSize: 16,
    paddingRight: 50,
  },
  eyeIcon: {
    position: "absolute",
    right: 16,
    top: "50%",
    transform: [{ translateY: -10 }],
  },
  subscriptionSection: {
    marginVertical: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 12,
  },
  subscriptionOption: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
  },
  subscriptionTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
  },
  subscriptionDescription: {
    fontSize: 14,
    lineHeight: 20,
  },
  button: {
    padding: 16,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 8,
  },
  buttonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
  linkButton: {
    padding: 8,
    alignItems: "center",
  },
  linkText: {
    fontSize: 14,
    fontWeight: "500",
  },
});
