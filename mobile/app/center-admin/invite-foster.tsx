import { Colors } from "@/constants/Colors";
import { useAuth } from "@/contexts/AuthContext";
import { useColorScheme } from "@/hooks/useColorScheme";
import {
  createFosterBoardInvitation,
  getFosterBoardInvitationById,
} from "@/services/database";
import { Ionicons } from "@expo/vector-icons";
import { router, Stack } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export default function InviteFosterScreen() {
  const [formData, setFormData] = useState({
    email: "",
  });
  const [loading, setLoading] = useState(false);

  const { user } = useAuth();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const updateFormData = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleInvite = async () => {
    if (!formData.email.trim()) {
      Alert.alert("Error", "Email address is required");
      return;
    }

    if (!user?.centerId || !user?.centerName) {
      Alert.alert("Error", "Center information not found");
      return;
    }

    setLoading(true);
    try {
      const invitationId = await createFosterBoardInvitation(
        user.centerId,
        user.centerName,
        user.id,
        formData.email.trim(),
      );

      const invitation = await getFosterBoardInvitationById(invitationId);
      const invitationCode = invitation?.code || "Unknown";

      const shareMessage = `You're invited to access ${user.centerName}'s Animals in Need Board on Bramble!\n\nYour invitation code: ${invitationCode}\n\nDownload App: https://bramblewild.app\n\nCode expires in 30 days.`;

      try {
        const result = await Share.share({
          message: shareMessage,
          title: `Access ${user.centerName}'s Animals in Need Board`,
        });

        if (result.action === Share.sharedAction) {
          router.back();
        } else if (result.action === Share.dismissedAction) {
          router.back();
        }
      } catch (error) {
        console.error("Error sharing invitation:", error);
        Alert.alert(
          "Invitation Created",
          `Invitation code for ${formData.email}:\n\n${invitationCode}\n\nShare this code with them so they can access your Animals in Need Board.\n\nCode expires in 30 days.`,
          [{ text: "Done", onPress: () => router.back() }],
        );
      }
    } catch (error) {
      console.error("Error creating invitation:", error);
      Alert.alert("Error", "Failed to create invitation");
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={100}
    >
      <Stack.Screen
        options={{
          title: "Invite to Animals in Need Board",
          headerBackTitle: "Admin",
        }}
      />

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.form}>
          <View style={styles.header}>
            <Ionicons name="heart" size={48} color={colors.tint} />
            <Text style={[styles.title, { color: colors.text }]}>
              Invite to Animals in Need Board
            </Text>
            <Text style={[styles.subtitle, { color: colors.tabIconDefault }]}>
              Give an individual rehabber access to view and respond to your
              Animals in Need posts
            </Text>
          </View>

          {/* Email */}
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.text }]}>
              Email Address *
            </Text>
            <TextInput
              style={[
                styles.input,
                { borderColor: colors.border, color: colors.text },
              ]}
              placeholder="Enter email address"
              placeholderTextColor={colors.tabIconDefault}
              value={formData.email}
              onChangeText={(value) => updateFormData("email", value)}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          <View style={styles.infoBox}>
            <Ionicons name="information-circle" size={20} color={colors.tint} />
            <Text style={[styles.infoText, { color: colors.tabIconDefault }]}>
              The invited user will receive an invitation code that allows them
              to view and respond to your Animals in Need posts while keeping
              their own individual account. The invitation expires in 30 days.
            </Text>
          </View>

          {/* Action Buttons */}
          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={[styles.cancelButton, { borderColor: colors.border }]}
              onPress={() => router.back()}
              disabled={loading}
            >
              <Text style={[styles.cancelButtonText, { color: colors.text }]}>
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.inviteButton, { backgroundColor: colors.tint }]}
              onPress={handleInvite}
              disabled={loading}
            >
              <Text style={styles.inviteButtonText}>
                {loading ? "Creating..." : "Create Code"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  form: {
    gap: 24,
  },
  header: {
    alignItems: "center",
    gap: 8,
    paddingVertical: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
  },
  subtitle: {
    fontSize: 16,
    textAlign: "center",
    lineHeight: 22,
  },
  inputGroup: {
    gap: 6,
  },
  label: {
    fontSize: 16,
    fontWeight: "600",
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 16,
    fontSize: 16,
  },
  infoBox: {
    flexDirection: "row",
    padding: 16,
    borderRadius: 8,
    backgroundColor: "rgba(0, 122, 255, 0.1)",
    gap: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  buttonContainer: {
    flexDirection: "row",
    padding: 16,
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    padding: 16,
    alignItems: "center",
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: "600",
  },
  inviteButton: {
    flex: 2,
    borderRadius: 8,
    padding: 16,
    alignItems: "center",
  },
  inviteButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
});
