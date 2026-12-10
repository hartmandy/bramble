import { Colors } from "@/constants/Colors";
import { useAuth } from "@/contexts/AuthContext";
import { useColorScheme } from "@/hooks/useColorScheme";
import {
  createUser,
  getInvitationByCode,
  useInvitation,
} from "@/services/database";
import { Ionicons } from "@expo/vector-icons";
import { Stack } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export default function AcceptInvitationScreen() {
  const [invitationCode, setInvitationCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [invitation, setInvitation] = useState<any>(null);
  const [step, setStep] = useState<
    "enter_code" | "confirm_invitation" | "create_account"
  >("enter_code");

  // User registration fields
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");

  const { signUp } = useAuth();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const validateInvitationCode = async () => {
    if (!invitationCode.trim()) {
      Alert.alert("Error", "Please enter an invitation code");
      return;
    }

    setLoading(true);
    try {
      const invitationData = await getInvitationByCode(invitationCode.trim());

      if (!invitationData) {
        Alert.alert(
          "Invalid Code",
          "The invitation code you entered is not valid",
        );
        return;
      }

      if (invitationData.used) {
        Alert.alert(
          "Code Already Used",
          "This invitation code has already been used",
        );
        return;
      }

      if (new Date() > invitationData.expiresAt) {
        Alert.alert("Code Expired", "This invitation code has expired");
        return;
      }

      setInvitation(invitationData);
      setStep("confirm_invitation");

      if (invitationData.email) {
        setEmail(invitationData.email);
      }
    } catch (error) {
      console.error("Error validating invitation:", error);
      Alert.alert("Error", "Failed to validate invitation code");
    } finally {
      setLoading(false);
    }
  };

  const proceedToSignup = () => {
    setStep("create_account");
  };

  const handleSignup = async () => {
    if (!name.trim() || !email.trim() || !password || !phoneNumber.trim()) {
      Alert.alert("Error", "Please fill in all required fields");
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert("Error", "Passwords do not match");
      return;
    }

    if (password.length < 6) {
      Alert.alert("Error", "Password must be at least 6 characters");
      return;
    }

    setLoading(true);
    try {
      const userCredential = await signUp(email.trim(), password);
      const userId = userCredential.user.uid;

      await createUser({
        id: userId,
        email: email.trim(),
        name: name.trim(),
        phoneNumber: phoneNumber.trim(),
        title: [],
        role: invitation.role,
        subscriptionType: "center",
        isPrimaryAccount: false,
        centerId: invitation.centerId,
        centerName: invitation.centerName,
        isAdmin: false,
      });

      await useInvitation(invitation.id, userId);

      Alert.alert(
        "Welcome!",
        `Your account has been created successfully. You've joined ${invitation.centerName} as a ${invitation.role}.`,
      );
    } catch (error: any) {
      console.error("Error creating account:", error);
      let errorMessage = "Failed to create account. Please try again.";

      if (error.code === "auth/email-already-in-use") {
        errorMessage = "An account with this email already exists.";
      } else if (error.code === "auth/invalid-email") {
        errorMessage = "Please enter a valid email address.";
      } else if (error.code === "auth/weak-password") {
        errorMessage =
          "Password is too weak. Please choose a stronger password.";
      }

      Alert.alert("Error", errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    }).format(date);
  };

  const renderEnterCodeStep = () => (
    <>
      <View style={styles.header}>
        <Ionicons name="mail-outline" size={64} color={colors.accent} />
        <Text style={[styles.title, { color: colors.text }]}>
          Join with Invitation
        </Text>
        <Text style={[styles.subtitle, { color: colors.tabIconDefault }]}>
          Enter the invitation code shared with you to create your free account
        </Text>
      </View>

      <View style={styles.form}>
        <Text style={[styles.label, { color: colors.text }]}>
          Invitation Code
        </Text>
        <TextInput
          style={[
            styles.input,
            { color: colors.text, borderColor: colors.border },
          ]}
          placeholder="Enter 8-character code"
          placeholderTextColor={colors.tabIconDefault}
          value={invitationCode}
          onChangeText={(text) => setInvitationCode(text.toUpperCase())}
          autoCapitalize="characters"
          maxLength={8}
          autoFocus
        />

        <TouchableOpacity
          style={[styles.button, { backgroundColor: colors.accent }]}
          onPress={validateInvitationCode}
          disabled={loading || !invitationCode.trim()}
        >
          {loading ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text style={styles.buttonText}>Validate Code</Text>
          )}
        </TouchableOpacity>
      </View>
    </>
  );

  const renderConfirmInvitationStep = () => (
    <>
      <View style={styles.header}>
        <Ionicons name="checkmark-circle" size={64} color={colors.accent} />
        <Text style={[styles.title, { color: colors.text }]}>
          Invitation Valid!
        </Text>
        <Text style={[styles.subtitle, { color: colors.tabIconDefault }]}>
          You've been invited to join as a team member
        </Text>
      </View>

      <View
        style={[
          styles.invitationDetails,
          { backgroundColor: colors.background, borderColor: colors.border },
        ]}
      >
        <View style={styles.detailRow}>
          <Text style={[styles.detailLabel, { color: colors.tabIconDefault }]}>
            Center:
          </Text>
          <Text style={[styles.detailValue, { color: colors.text }]}>
            {invitation.centerName}
          </Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={[styles.detailLabel, { color: colors.tabIconDefault }]}>
            Role:
          </Text>
          <Text style={[styles.detailValue, { color: colors.text }]}>
            {invitation.role === "rehabber" ? "Rehabber" : "Volunteer"}
          </Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={[styles.detailLabel, { color: colors.tabIconDefault }]}>
            Expires:
          </Text>
          <Text style={[styles.detailValue, { color: colors.text }]}>
            {formatDate(invitation.expiresAt)}
          </Text>
        </View>

        {invitation.email && (
          <View style={styles.detailRow}>
            <Text
              style={[styles.detailLabel, { color: colors.tabIconDefault }]}
            >
              Email:
            </Text>
            <Text style={[styles.detailValue, { color: colors.text }]}>
              {invitation.email}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.form}>
        <TouchableOpacity
          style={[styles.button, { backgroundColor: colors.accent }]}
          onPress={proceedToSignup}
        >
          <Text style={styles.buttonText}>Create Account</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.backButton, { borderColor: colors.border }]}
          onPress={() => setStep("enter_code")}
        >
          <Text style={[styles.backButtonText, { color: colors.text }]}>
            Use Different Code
          </Text>
        </TouchableOpacity>
      </View>
    </>
  );

  const renderCreateAccountStep = () => (
    <>
      <View style={styles.header}>
        <Ionicons name="person-add" size={64} color={colors.accent} />
        <Text style={[styles.title, { color: colors.text }]}>
          Create Your Account
        </Text>
        <Text style={[styles.subtitle, { color: colors.tabIconDefault }]}>
          Set up your profile to join {invitation.centerName}
        </Text>
      </View>

      <View style={styles.form}>
        <Text style={[styles.label, { color: colors.text }]}>Full Name *</Text>
        <TextInput
          style={[
            styles.input,
            { color: colors.text, borderColor: colors.border },
          ]}
          placeholder="Enter your full name"
          placeholderTextColor={colors.tabIconDefault}
          value={name}
          onChangeText={setName}
          autoCapitalize="words"
        />

        <Text style={[styles.label, { color: colors.text }]}>
          Email Address *
        </Text>
        <TextInput
          style={[
            styles.input,
            { color: colors.text, borderColor: colors.border },
          ]}
          placeholder="Enter your email"
          placeholderTextColor={colors.tabIconDefault}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          editable={!invitation.email} // Don't allow editing if email was provided in invitation
        />

        <Text style={[styles.label, { color: colors.text }]}>
          Phone Number *
        </Text>
        <TextInput
          style={[
            styles.input,
            { color: colors.text, borderColor: colors.border },
          ]}
          placeholder="Enter your phone number"
          placeholderTextColor={colors.tabIconDefault}
          value={phoneNumber}
          onChangeText={setPhoneNumber}
          keyboardType="phone-pad"
        />

        <Text style={[styles.label, { color: colors.text }]}>Password *</Text>
        <TextInput
          style={[
            styles.input,
            { color: colors.text, borderColor: colors.border },
          ]}
          placeholder="Create a password (min 6 characters)"
          placeholderTextColor={colors.tabIconDefault}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        <Text style={[styles.label, { color: colors.text }]}>
          Confirm Password *
        </Text>
        <TextInput
          style={[
            styles.input,
            { color: colors.text, borderColor: colors.border },
          ]}
          placeholder="Confirm your password"
          placeholderTextColor={colors.tabIconDefault}
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          secureTextEntry
        />

        <TouchableOpacity
          style={[styles.button, { backgroundColor: colors.accent }]}
          onPress={handleSignup}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text style={styles.buttonText}>Create Account</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.backButton, { borderColor: colors.border }]}
          onPress={() => setStep("confirm_invitation")}
        >
          <Text style={[styles.backButtonText, { color: colors.text }]}>
            Back
          </Text>
        </TouchableOpacity>
      </View>
    </>
  );

  return (
    <>
      <Stack.Screen
        options={{
          title: "Accept Invitation",
          headerShown: true,
          headerBackTitle: "Back",
        }}
      />

      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.contentContainer}
          keyboardShouldPersistTaps="handled"
        >
          {step === "enter_code" && renderEnterCodeStep()}
          {step === "confirm_invitation" && renderConfirmInvitationStep()}
          {step === "create_account" && renderCreateAccountStep()}
        </ScrollView>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 24,
    minHeight: "100%",
    justifyContent: "center",
  },
  header: {
    alignItems: "center",
    marginBottom: 32,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginTop: 16,
    marginBottom: 8,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 16,
    textAlign: "center",
    lineHeight: 24,
  },
  form: {
    gap: 16,
  },
  label: {
    fontSize: 16,
    fontWeight: "500",
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 16,
    fontSize: 16,
  },
  button: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 8,
  },
  buttonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
  backButton: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
    borderWidth: 1,
    backgroundColor: "transparent",
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: "500",
  },
  invitationDetails: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 20,
    marginBottom: 24,
    gap: 12,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  detailLabel: {
    fontSize: 14,
    fontWeight: "500",
  },
  detailValue: {
    fontSize: 14,
    fontWeight: "600",
    textAlign: "right",
    flex: 1,
    marginLeft: 16,
  },
});
