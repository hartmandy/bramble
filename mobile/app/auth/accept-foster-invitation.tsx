import { Colors } from "@/constants/Colors";
import { useAuth } from "@/contexts/AuthContext";
import { useColorScheme } from "@/hooks/useColorScheme";
import {
  getFosterBoardInvitationByCode,
  updateUser,
  useFosterBoardInvitation,
} from "@/services/database";
import { Ionicons } from "@expo/vector-icons";
import { Stack, router } from "expo-router";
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

export default function AcceptFosterInvitationScreen() {
  const [invitationCode, setInvitationCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [invitation, setInvitation] = useState<any>(null);
  const [step, setStep] = useState<"enter_code" | "confirm_invitation">(
    "enter_code",
  );

  const { user } = useAuth();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const validateInvitationCode = async () => {
    if (!invitationCode.trim()) {
      Alert.alert("Error", "Please enter an invitation code");
      return;
    }

    setLoading(true);
    try {
      const invitationData = await getFosterBoardInvitationByCode(
        invitationCode.trim(),
      );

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

      if (
        invitationData.invitedEmail &&
        user?.email !== invitationData.invitedEmail
      ) {
        Alert.alert(
          "Invalid User",
          "This invitation is for a different email address",
        );
        return;
      }

      setInvitation(invitationData);
      setStep("confirm_invitation");
    } catch (error) {
      console.error("Error validating foster board invitation:", error);
      Alert.alert("Error", "Failed to validate invitation code");
    } finally {
      setLoading(false);
    }
  };

  const acceptInvitation = async () => {
    if (!invitation || !user?.id) return;

    setLoading(true);
    try {
      const currentAssociatedCenterIds = user.associatedCenterIds || [];
      if (!currentAssociatedCenterIds.includes(invitation.centerId)) {
        const updatedAssociatedCenterIds = [
          ...currentAssociatedCenterIds,
          invitation.centerId,
        ];

        await updateUser(user.id, {
          associatedCenterIds: updatedAssociatedCenterIds,
        });
      }

      await useFosterBoardInvitation(invitation.id, user.id);

      Alert.alert(
        "Success!",
        `You now have access to ${invitation.centerName}'s foster board. You can view and respond to their foster posts in the Foster tab.`,
        [{ text: "OK", onPress: () => router.replace("/(tabs)") }],
      );
    } catch (error: any) {
      console.error("Error accepting foster board invitation:", error);
      Alert.alert("Error", "Failed to accept invitation. Please try again.");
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
        <Ionicons name="heart-outline" size={64} color={colors.accent} />
        <Text style={[styles.title, { color: colors.text }]}>
          Join Animal in Need Board
        </Text>
        <Text style={[styles.subtitle, { color: colors.tabIconDefault }]}>
          Enter the animal in need board invitation code to get access to a
          center's foster posts
        </Text>
      </View>

      <View style={styles.form}>
        <Text style={[styles.label, { color: colors.text }]}>
          Animal in Need Board Invitation Code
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

        <View
          style={[
            styles.infoBox,
            {
              backgroundColor: "rgba(151, 178, 151, 0.1)",
              borderColor: colors.border,
            },
          ]}
        >
          <Text style={[styles.infoText, { color: colors.text }]}>
            Animal in need board invitations allow you to view and respond to
            animals in need requests from wildlife centers while keeping your
            individual account separate.
          </Text>
        </View>
      </View>
    </>
  );

  const renderConfirmInvitationStep = () => (
    <>
      <View style={styles.header}>
        <Ionicons name="checkmark-circle" size={64} color={colors.accent} />
        <Text style={[styles.title, { color: colors.text }]}>
          Animal in Need Board Access
        </Text>
        <Text style={[styles.subtitle, { color: colors.tabIconDefault }]}>
          You've been invited to access a animal in need board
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
            Access Type:
          </Text>
          <Text style={[styles.detailValue, { color: colors.text }]}>
            Animal in Need Board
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

        {invitation.invitedEmail && (
          <View style={styles.detailRow}>
            <Text
              style={[styles.detailLabel, { color: colors.tabIconDefault }]}
            >
              For:
            </Text>
            <Text style={[styles.detailValue, { color: colors.text }]}>
              {invitation.invitedEmail}
            </Text>
          </View>
        )}
      </View>

      <View
        style={[
          styles.accessInfo,
          {
            backgroundColor: "rgba(151, 178, 151, 0.1)",
            borderColor: colors.border,
          },
        ]}
      >
        <Text style={[styles.accessTitle, { color: colors.text }]}>
          What You'll Get Access To:
        </Text>
        <View style={styles.accessList}>
          <View style={styles.accessItem}>
            <Ionicons name="checkmark" size={16} color={colors.accent} />
            <Text style={[styles.accessItemText, { color: colors.text }]}>
              View animal in need requests from {invitation.centerName}
            </Text>
          </View>
          <View style={styles.accessItem}>
            <Ionicons name="checkmark" size={16} color={colors.accent} />
            <Text style={[styles.accessItemText, { color: colors.text }]}>
              Comment and respond to animal in need posts
            </Text>
          </View>
          <View style={styles.accessItem}>
            <Ionicons name="checkmark" size={16} color={colors.accent} />
            <Text style={[styles.accessItemText, { color: colors.text }]}>
              Update status on animal in need requests you're helping with
            </Text>
          </View>
        </View>
        <Text style={[styles.accessNote, { color: colors.tabIconDefault }]}>
          Your individual account remains separate and private.
        </Text>
      </View>

      <View style={styles.form}>
        <TouchableOpacity
          style={[styles.button, { backgroundColor: colors.accent }]}
          onPress={acceptInvitation}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text style={styles.buttonText}>Accept Invitation</Text>
          )}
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

  return (
    <>
      <Stack.Screen
        options={{
          title: "Join Animal in Need Board",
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
  infoBox: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    marginTop: 8,
  },
  infoText: {
    fontSize: 14,
    lineHeight: 20,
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
  accessInfo: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  accessTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 12,
  },
  accessList: {
    gap: 8,
    marginBottom: 12,
  },
  accessItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  accessItemText: {
    fontSize: 14,
    flex: 1,
  },
  accessNote: {
    fontSize: 12,
    fontStyle: "italic",
  },
});
