import { Colors } from "@/constants/Colors";
import { useAuth } from "@/contexts/AuthContext";
import { useColorScheme } from "@/hooks/useColorScheme";
import { createAnimal } from "@/services/database";
import { generatePersonalAnimalPath, uploadImage } from "@/services/storage";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { router, Stack } from "expo-router";
import React, { useState } from "react";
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

export default function AddAnimalScreen() {
  const [formData, setFormData] = useState({
    name: "",
    animalId: "",
    species: "",
    medicationNeeded: "",
    location: "",
    medicalNotes: "",
    carePlan: "",
    photoUrl: null as string | null,
  });
  const [loading, setLoading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState("");

  const { user } = useAuth();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const updateFormData = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setFormData((prev) => ({ ...prev, photoUrl: result.assets[0].uri }));
      }
    } catch (error) {
      console.error("Image picker error:", error);
      Alert.alert("Error", "Failed to select image");
    }
  };

  const takePhoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();

      if (status !== "granted") {
        Alert.alert(
          "Camera Permission Required",
          "Please allow camera access in your device settings to take photos.",
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setFormData((prev) => ({ ...prev, photoUrl: result.assets[0].uri }));
      }
    } catch (error) {
      console.error("Camera error:", error);
      Alert.alert("Error", "Failed to take photo");
    }
  };

  const handleSave = async () => {
    if (!formData.name.trim() || !formData.species.trim()) {
      Alert.alert("Missing Information", "Please enter name and species.");
      return;
    }

    if (!user) {
      Alert.alert("Error", "User not authenticated");
      return;
    }

    setLoading(true);
    try {
      const animalData: any = {
        name: formData.name.trim(),
        species: formData.species.trim(),
        userId: user.id,
        status: "in_care",
      };

      if (formData.animalId.trim()) {
        animalData.animalId = formData.animalId.trim();
      }
      if (formData.medicationNeeded.trim()) {
        animalData.medicationNeeded = formData.medicationNeeded.trim();
      }
      if (formData.location.trim()) {
        animalData.location = formData.location.trim();
      }
      if (formData.medicalNotes.trim()) {
        animalData.medicalNotes = formData.medicalNotes.trim();
      }
      if (formData.carePlan.trim()) {
        animalData.carePlan = formData.carePlan.trim();
      }

      if (formData.photoUrl && formData.photoUrl.startsWith("file://")) {
        setUploadStatus("Uploading photo...");
        try {
          const imagePath = generatePersonalAnimalPath(user.id);
          const uploadedUrl = await uploadImage(formData.photoUrl, imagePath);
          animalData.photoUrl = uploadedUrl;
        } catch (uploadError) {
          console.error("Image upload failed:", uploadError);
        }
      }
      setUploadStatus("Creating animal...");

      await createAnimal(animalData);

      Alert.alert("Success", "Animal added successfully", [
        {
          text: "OK",
          onPress: () => router.back(),
        },
      ]);
    } catch (error: any) {
      console.error("Error creating animal:", error);
      Alert.alert("Error", error.message || "Failed to add animal");
    } finally {
      setLoading(false);
      setUploadStatus("");
    }
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: "Add Animal",
          headerShown: true,
          headerBackTitle: "Back",
        }}
      />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={100}
      >
        <View
          style={[styles.container, { backgroundColor: colors.background }]}
        >
          <ScrollView
            style={styles.content}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.photoSection}>
              <TouchableOpacity
                style={[
                  styles.photoPlaceholder,
                  { borderColor: colors.border },
                ]}
                onPress={pickImage}
              >
                {formData.photoUrl ? (
                  <Image
                    source={{ uri: formData.photoUrl }}
                    style={styles.photoPreview}
                  />
                ) : (
                  <View style={styles.photoPlaceholderContent}>
                    <Ionicons
                      name="camera"
                      size={40}
                      color={colors.tabIconDefault}
                    />
                    <Text
                      style={[
                        styles.photoPlaceholderText,
                        { color: colors.tabIconDefault },
                      ]}
                    >
                      Add Photo
                    </Text>
                  </View>
                )}
              </TouchableOpacity>

              <View style={styles.photoButtons}>
                <TouchableOpacity
                  style={[styles.photoButton, { backgroundColor: colors.tint }]}
                  onPress={pickImage}
                >
                  <Ionicons name="images" size={20} color="white" />
                  <Text style={styles.photoButtonText}>Gallery</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.photoButton,
                    { backgroundColor: colors.accent },
                  ]}
                  onPress={takePhoto}
                >
                  <Ionicons name="camera" size={20} color="white" />
                  <Text style={styles.photoButtonText}>Camera</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.section}>
              <Text style={[styles.label, { color: colors.text }]}>
                Name / Identifier *
              </Text>
              <TextInput
                style={[
                  styles.input,
                  { borderColor: colors.border, color: colors.text },
                ]}
                placeholder="Enter animal name or identifier"
                placeholderTextColor={colors.tabIconDefault}
                value={formData.name}
                onChangeText={(value) => updateFormData("name", value)}
                autoCapitalize="words"
              />
            </View>

            <View style={styles.section}>
              <Text style={[styles.label, { color: colors.text }]}>
                Unique ID (Band #, Tag #, etc.)
              </Text>
              <TextInput
                style={[
                  styles.input,
                  { borderColor: colors.border, color: colors.text },
                ]}
                placeholder="e.g., Band #1234, Tag A-5"
                placeholderTextColor={colors.tabIconDefault}
                value={formData.animalId}
                onChangeText={(value) => updateFormData("animalId", value)}
                autoCapitalize="characters"
              />
            </View>

            <View style={styles.section}>
              <Text style={[styles.label, { color: colors.text }]}>
                Species *
              </Text>
              <TextInput
                style={[
                  styles.input,
                  { borderColor: colors.border, color: colors.text },
                ]}
                placeholder="e.g., Squirrel, Red-tailed Hawk, Raccoon"
                placeholderTextColor={colors.tabIconDefault}
                value={formData.species}
                onChangeText={(value) => updateFormData("species", value)}
                autoCapitalize="words"
              />
            </View>

            <View style={styles.section}>
              <Text style={[styles.label, { color: colors.text }]}>
                Medication Needed
              </Text>
              <TextInput
                style={[
                  styles.input,
                  { borderColor: colors.border, color: colors.text },
                ]}
                placeholder="e.g., Antibiotics, Pain medication"
                placeholderTextColor={colors.tabIconDefault}
                value={formData.medicationNeeded}
                onChangeText={(value) =>
                  updateFormData("medicationNeeded", value)
                }
                autoCapitalize="sentences"
              />
            </View>

            <View style={styles.section}>
              <Text style={[styles.label, { color: colors.text }]}>
                Location / Cage Number
              </Text>
              <TextInput
                style={[
                  styles.input,
                  { borderColor: colors.border, color: colors.text },
                ]}
                placeholder="e.g., Cage 5, Room A, Enclosure 2"
                placeholderTextColor={colors.tabIconDefault}
                value={formData.location}
                onChangeText={(value) => updateFormData("location", value)}
              />
            </View>

            <View style={styles.section}>
              <Text style={[styles.label, { color: colors.text }]}>
                Medical Notes
              </Text>
              <TextInput
                style={[
                  styles.textArea,
                  { borderColor: colors.border, color: colors.text },
                ]}
                placeholder="Medical observations, treatments, special care instructions..."
                placeholderTextColor={colors.tabIconDefault}
                value={formData.medicalNotes}
                onChangeText={(value) => updateFormData("medicalNotes", value)}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
            </View>

            <View style={styles.section}>
              <Text style={[styles.label, { color: colors.text }]}>
                Care Plan
              </Text>
              <TextInput
                style={[
                  styles.textArea,
                  { borderColor: colors.border, color: colors.text },
                ]}
                placeholder="Overall care plan, treatment goals, release plan..."
                placeholderTextColor={colors.tabIconDefault}
                value={formData.carePlan}
                onChangeText={(value) => updateFormData("carePlan", value)}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
            </View>

            <View
              style={[
                styles.infoBox,
                { backgroundColor: colors.accent + "20" },
              ]}
            >
              <Ionicons
                name="information-circle"
                size={20}
                color={colors.accent}
              />
              <Text style={[styles.infoText, { color: colors.text }]}>
                Animal will be marked as &ldquo;In Care&rdquo; by default. You
                can change the status later from the animal profile.
              </Text>
            </View>
          </ScrollView>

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
              style={[styles.saveButton, { backgroundColor: colors.tint }]}
              onPress={handleSave}
              disabled={loading}
            >
              <Text style={styles.saveButtonText}>
                {loading ? uploadStatus || "Adding..." : "Add Animal"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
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
  scrollContent: {
    padding: 16,
    paddingBottom: 100,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 12,
  },
  photoSection: {
    alignItems: "center",
    gap: 16,
    marginBottom: 24,
  },
  photoPlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 2,
    borderStyle: "dashed",
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  photoPlaceholderContent: {
    alignItems: "center",
    gap: 8,
  },
  photoPlaceholderText: {
    fontSize: 14,
    fontWeight: "500",
  },
  photoPreview: {
    width: "100%",
    height: "100%",
  },
  photoButtons: {
    flexDirection: "row",
    gap: 12,
  },
  photoButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },
  photoButtonText: {
    color: "white",
    fontSize: 14,
    fontWeight: "500",
  },
  label: {
    fontSize: 16,
    fontWeight: "500",
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 16,
    fontSize: 16,
  },
  textArea: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 16,
    fontSize: 16,
    height: 100,
  },
  infoBox: {
    flexDirection: "row",
    padding: 16,
    borderRadius: 8,
    marginTop: 8,
  },
  infoText: {
    flex: 1,
    marginLeft: 12,
    fontSize: 14,
    lineHeight: 20,
  },
  buttonContainer: {
    flexDirection: "row",
    padding: 16,
    paddingBottom: 34,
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
  saveButton: {
    flex: 2,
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
