import { Ionicons } from "@expo/vector-icons";
import { Stack, router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Colors } from "../../constants/Colors";
import { useAuth } from "../../contexts/AuthContext";
import { db, doc, updateDoc } from "../../firebase.config";
import { useColorScheme } from "../../hooks/useColorScheme";
import { getInvitationByCode, useInvitation } from "../../services/database";

export default function JoinCenterScreen() {
  const { code: urlCode } = useLocalSearchParams<{ code?: string }>();
  const [inviteCode, setInviteCode] = useState(urlCode || "");
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(false);
  const [invitation, setInvitation] = useState<any>(null);

  const { user, refreshPermissions } = useAuth();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];
  // Migration fallback: once all users have canonical subscription objects,
  // this can rely solely on user.subscription.status.
  const hasActiveEntitlement =
    user?.subscription?.status === "active" ||
    user?.subscription?.status === "in_grace" ||
    user?.subscriptionStatus === "active";

  useEffect(() => {
    if (urlCode) {
      checkInvitation(urlCode);
    }
  }, [urlCode]);

  const checkInvitation = async (code: string) => {
    if (code.length !== 8) return;

    setChecking(true);
    try {
      const invite = await getInvitationByCode(code.toUpperCase());

      if (!invite) {
        Alert.alert("Invalid Code", "This invitation code is not valid.");
        return;
      }

      if (invite.used) {
        Alert.alert(
          "Code Already Used",
          "This invitation has already been used.",
        );
        return;
      }

      if (new Date(invite.expiresAt) < new Date()) {
        Alert.alert("Code Expired", "This invitation has expired.");
        return;
      }

      if (invite.email && invite.email !== user?.email) {
        Alert.alert(
          "Invalid Email",
          "This invitation is for a different email address.",
        );
        return;
      }

      setInvitation(invite);
    } catch (error) {
      console.error("Error checking invitation:", error);
      Alert.alert("Error", "Failed to check invitation code.");
    } finally {
      setChecking(false);
    }
  };

  const handleJoinCenter = async () => {
    if (!invitation || !user) return;

    if (hasActiveEntitlement || user.isPrimaryAccount) {
      Alert.alert(
        "Active Subscription",
        "You already have an active subscription. To join a center as a team member, you would need to cancel your current subscription first.\n\nContact support if you need assistance.",
      );
      return;
    }

    setLoading(true);
    try {
      await updateDoc(doc(db, "users", user.id), {
        centerId: invitation.centerId,
        centerName: invitation.centerName,
        role: invitation.role,
        subscriptionType: "center",
        isPrimaryAccount: false,
        isAdmin: invitation.role === "admin",
      });

      await useInvitation(invitation.id, user.id);
      await refreshPermissions();

      Alert.alert(
        "Success!",
        `You've joined ${invitation.centerName} as a ${invitation.role}.`,
        [
          {
            text: "OK",
            onPress: () => router.replace("/(tabs)"),
          },
        ],
      );
    } catch (error) {
      console.error("Error joining center:", error);
      Alert.alert("Error", "Failed to join center. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Stack.Screen options={{ title: "Join Center" }} />
        <View style={styles.centered}>
          <Text style={[styles.errorText, { color: colors.text }]}>
            Please sign in to join a center
          </Text>
          <TouchableOpacity
            style={[styles.button, { backgroundColor: colors.tint }]}
            onPress={() => router.push("/auth/login")}
          >
            <Text style={styles.buttonText}>Sign In</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (user.centerId) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Stack.Screen options={{ title: "Join Center" }} />
        <View style={styles.centered}>
          <Ionicons name="checkmark-circle" size={64} color={colors.accent} />
          <Text style={[styles.successText, { color: colors.text }]}>
            You're already part of a center!
          </Text>
          <TouchableOpacity
            style={[styles.button, { backgroundColor: colors.tint }]}
            onPress={() => router.replace("/(tabs)")}
          >
            <Text style={styles.buttonText}>Go to Home</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <Stack.Screen options={{ title: "Join Center" }} />

      <View style={styles.content}>
        <View style={styles.header}>
          <Ionicons name="people" size={64} color={colors.tint} />
          <Text style={[styles.title, { color: colors.text }]}>
            Join a Rehabilitation Center
          </Text>
          <Text style={[styles.subtitle, { color: colors.icon }]}>
            Enter the invitation code provided by your center admin
          </Text>
        </View>

        <View style={styles.form}>
          <TextInput
            style={[
              styles.codeInput,
              { borderColor: colors.border, color: colors.text },
            ]}
            placeholder="XXXXXXXX"
            placeholderTextColor={colors.icon}
            value={inviteCode}
            onChangeText={(text) => {
              setInviteCode(text.toUpperCase());
              if (text.length === 8) {
                checkInvitation(text);
              }
            }}
            maxLength={8}
            autoCapitalize="characters"
            autoCorrect={false}
          />

          {checking && (
            <View style={styles.checking}>
              <ActivityIndicator size="small" color={colors.tint} />
              <Text style={[styles.checkingText, { color: colors.text }]}>
                Checking code...
              </Text>
            </View>
          )}

          {invitation && !checking && (
            <View
              style={[
                styles.inviteDetails,
                {
                  backgroundColor: colors.tint + "20",
                  borderColor: colors.tint,
                },
              ]}
            >
              <Text style={[styles.centerName, { color: colors.text }]}>
                {invitation.centerName}
              </Text>
              <Text style={[styles.roleText, { color: colors.text }]}>
                Role: {invitation.role}
              </Text>

              <TouchableOpacity
                style={[styles.joinButton, { backgroundColor: colors.tint }]}
                onPress={handleJoinCenter}
                disabled={loading}
              >
                <Text style={styles.joinButtonText}>
                  {loading ? "Joining..." : "Join Center"}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: colors.icon }]}>
            Don't have a code?
          </Text>
          <Text style={[styles.footerText, { color: colors.icon }]}>
            Ask your center administrator to send you an invitation
          </Text>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    padding: 24,
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    gap: 16,
  },
  header: {
    alignItems: "center",
    marginBottom: 32,
    gap: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: "600",
    textAlign: "center",
  },
  subtitle: {
    fontSize: 16,
    textAlign: "center",
  },
  form: {
    gap: 16,
  },
  codeInput: {
    borderWidth: 2,
    borderRadius: 12,
    padding: 16,
    fontSize: 24,
    fontWeight: "600",
    textAlign: "center",
    letterSpacing: 4,
  },
  checking: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  checkingText: {
    fontSize: 14,
  },
  inviteDetails: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 20,
    gap: 12,
    alignItems: "center",
  },
  centerName: {
    fontSize: 20,
    fontWeight: "600",
  },
  roleText: {
    fontSize: 16,
  },
  joinButton: {
    borderRadius: 8,
    padding: 16,
    paddingHorizontal: 32,
    marginTop: 8,
  },
  joinButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
  button: {
    borderRadius: 8,
    padding: 16,
    paddingHorizontal: 32,
  },
  buttonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
  errorText: {
    fontSize: 16,
    textAlign: "center",
  },
  successText: {
    fontSize: 18,
    fontWeight: "600",
    textAlign: "center",
    marginTop: 16,
  },
  footer: {
    marginTop: "auto",
    alignItems: "center",
    gap: 4,
  },
  footerText: {
    fontSize: 14,
    textAlign: "center",
  },
});
