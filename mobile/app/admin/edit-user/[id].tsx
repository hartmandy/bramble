import { Colors } from "@/constants/Colors";
import { useAuth } from "@/contexts/AuthContext";
import { useColorScheme } from "@/hooks/useColorScheme";
import { getUser, updateUser } from "@/services/database";
import { User } from "@/types/database";
import { deleteField } from "@/firebase.config";
import { router, Stack, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export default function EditUserScreen() {
  const { id } = useLocalSearchParams();
  const [userData, setUserData] = useState<User | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phoneNumber: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const { user } = useAuth();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  useEffect(() => {
    loadUser();
  }, [id]);

  const loadUser = async () => {
    if (!id || typeof id !== "string") {
      Alert.alert("Error", "Invalid user ID");
      router.back();
      return;
    }

    try {
      const userToEdit = await getUser(id);
      if (!userToEdit) {
        Alert.alert("Error", "User not found");
        router.back();
        return;
      }

      if (userToEdit.centerId !== user?.centerId) {
        Alert.alert("Error", "You can only edit users from your center");
        router.back();
        return;
      }

      setUserData(userToEdit);
      setFormData({
        name: userToEdit.name || "",
        email: userToEdit.email || "",
        phoneNumber: userToEdit.phoneNumber || "",
      });
    } catch (error) {
      console.error("Error loading user:", error);
      Alert.alert("Error", "Failed to load user data");
      router.back();
    } finally {
      setLoading(false);
    }
  };

  const updateFormData = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    if (!userData) return;

    if (!formData.name.trim() || !formData.email.trim()) {
      Alert.alert("Error", "Name and email are required");
      return;
    }

    setSaving(true);
    try {
      const updateData: Partial<User> = {
        name: formData.name.trim(),
        email: formData.email.trim(),
        phoneNumber: formData.phoneNumber.trim(),
      };

      await updateUser(userData.id, updateData);

      Alert.alert("Success", "User updated successfully", [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (error) {
      console.error("Error updating user:", error);
      Alert.alert("Error", "Failed to update user");
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = () => {
    if (!userData) return;

    Alert.alert(
      "Delete User",
      `Are you sure you want to remove ${userData.name} from your center?\n\nThis will revoke their access but will not delete their account.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove from Center",
          style: "destructive",
          onPress: handleRemoveFromCenter,
        },
      ]
    );
  };

  const handleRemoveFromCenter = async () => {
    if (!userData) return;

    setSaving(true);
    try {
      await updateUser(userData.id, {
        centerId: deleteField(),
        role: deleteField(),
        subscriptionType: "individual",
      } as unknown as Partial<User>);

      Alert.alert("Success", "User removed from center", [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (error) {
      console.error("Error removing user from center:", error);
      Alert.alert("Error", "Failed to remove user from center");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <>
        <Stack.Screen options={{ title: "Loading..." }} />
        <View style={[styles.centered, { backgroundColor: colors.background }]}>
          <ActivityIndicator size="large" color={colors.tint} />
          <Text style={[styles.loadingText, { color: colors.text }]}>
            Loading user data...
          </Text>
        </View>
      </>
    );
  }

  if (!userData) {
    return (
      <>
        <Stack.Screen options={{ title: "Error" }} />
        <View style={[styles.centered, { backgroundColor: colors.background }]}>
          <Text style={[styles.errorText, { color: colors.text }]}>
            User not found
          </Text>
        </View>
      </>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <Stack.Screen
        options={{
          title: `Edit ${userData.name}`,
          headerBackTitle: "Admin",
        }}
      />

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.form}>
          {/* Name */}
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.text }]}>Name *</Text>
            <TextInput
              style={[
                styles.input,
                { borderColor: colors.border, color: colors.text },
              ]}
              placeholder="Enter full name"
              placeholderTextColor={colors.tabIconDefault}
              value={formData.name}
              onChangeText={(value) => updateFormData("name", value)}
              autoCapitalize="words"
            />
          </View>

          {/* Email */}
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.text }]}>Email *</Text>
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
            />
          </View>

          {/* Phone Number */}
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.text }]}>
              Phone Number
            </Text>
            <TextInput
              style={[
                styles.input,
                { borderColor: colors.border, color: colors.text },
              ]}
              placeholder="Enter phone number"
              placeholderTextColor={colors.tabIconDefault}
              value={formData.phoneNumber}
              onChangeText={(value) => updateFormData("phoneNumber", value)}
              keyboardType="phone-pad"
            />
          </View>
        </View>
      </ScrollView>

      {/* Action Buttons */}
      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={[styles.deleteButton, { borderColor: "#F44336" }]}
          onPress={confirmDelete}
          disabled={saving}
        >
          <Text style={[styles.deleteButtonText, { color: "#F44336" }]}>
            Remove
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.saveButton, { backgroundColor: colors.tint }]}
          onPress={handleSave}
          disabled={saving}
        >
          <Text style={styles.saveButtonText}>
            {saving ? "Saving..." : "Save"}
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 16,
  },
  loadingText: {
    fontSize: 16,
    fontWeight: "500",
  },
  errorText: {
    fontSize: 16,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  form: {
    gap: 20,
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
  buttonContainer: {
    flexDirection: "row",
    padding: 16,
    gap: 12,
  },
  deleteButton: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    padding: 16,
    alignItems: "center",
  },
  deleteButtonText: {
    fontSize: 16,
    fontWeight: "600",
  },
  saveButton: {
    flex: 1,
    borderRadius: 8,
    padding: 16,
    alignItems: "center",
  },
  saveButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
});
