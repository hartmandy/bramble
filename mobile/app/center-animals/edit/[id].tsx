import { Colors } from "@/constants/Colors";
import { useAuth } from "@/contexts/AuthContext";
import { useColorScheme } from "@/hooks/useColorScheme";
import { getCenterAnimals, updateCenterAnimal } from "@/services/database";
import { generateCenterAnimalPath, uploadImage } from "@/services/storage";
import { CenterAnimal } from "@/types/database";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { router, Stack, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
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

export default function EditCenterAnimalScreen() {
  const { id } = useLocalSearchParams();
  const [animal, setAnimal] = useState<CenterAnimal | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    species: "",
    location: "",
    medicationNeeded: "",
    primaryCaretaker: "",
    carePlan: "",
    photoUri: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const { user } = useAuth();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  useEffect(() => {
    loadAnimal();
  }, [id, user]);

  const loadAnimal = async () => {
    if (!user?.centerId || !id) return;

    try {
      const animals = await getCenterAnimals(user.centerId);
      const currentAnimal = animals.find((a) => a.id === id);

      if (currentAnimal) {
        setAnimal(currentAnimal);
        setFormData({
          name: currentAnimal.name,
          species: currentAnimal.species,
          location: currentAnimal.location || "",
          medicationNeeded: currentAnimal.medicationNeeded || "",
          primaryCaretaker: currentAnimal.primaryCaretaker || "",
          carePlan: currentAnimal.carePlan || "",
          photoUri: currentAnimal.photoUrl || "",
        });
      } else {
        Alert.alert("Error", "Animal not found");
        router.back();
      }
    } catch (error) {
      console.error("Error loading center animal:", error);
      Alert.alert("Error", "Failed to load animal data");
      router.back();
    } finally {
      setLoading(false);
    }
  };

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
        setFormData((prev) => ({ ...prev, photoUri: result.assets[0].uri }));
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
        setFormData((prev) => ({ ...prev, photoUri: result.assets[0].uri }));
      }
    } catch (error) {
      console.error("Camera error:", error);
      Alert.alert("Error", "Failed to take photo");
    }
  };

  const handleSubmit = async () => {
    if (!animal) return;

    if (!formData.name.trim() || !formData.species.trim()) {
      Alert.alert("Missing Information", "Please enter name and species.");
      return;
    }

    setSaving(true);
    try {
      const updateData: any = {
        name: formData.name.trim(),
        species: formData.species.trim(),
        medicationNeeded: formData.medicationNeeded.trim(),
        carePlan: formData.carePlan.trim(),
      };

      if (formData.location.trim()) {
        updateData.location = formData.location.trim();
      }
      if (formData.primaryCaretaker.trim()) {
        updateData.primaryCaretaker = formData.primaryCaretaker.trim();
      }

      if (formData.photoUri !== (animal.photoUrl || "")) {
        if (formData.photoUri && formData.photoUri.startsWith("file://")) {
          try {
            const imagePath = generateCenterAnimalPath(user?.centerId!);
            const uploadedUrl = await uploadImage(formData.photoUri, imagePath);
            updateData.photoUrl = uploadedUrl;
          } catch (uploadError) {
            console.warn("Image upload failed:", uploadError);
            Alert.alert(
              "Image Upload Failed",
              "The image couldn't be uploaded due to permissions, but we'll continue updating the animal information.",
              [{ text: "OK" }],
            );
          }
        } else if (formData.photoUri) {
          updateData.photoUrl = formData.photoUri;
        }
      }

      await updateCenterAnimal(animal.id, updateData);

      Alert.alert("Success", "Animal updated successfully!", [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (error) {
      console.error("Error updating center animal:", error);

      const errorMessage: string | undefined =
        typeof error === "object" && error !== null && "message" in error
          ? (error as { message?: string }).message
          : undefined;

      if (errorMessage && errorMessage.includes("permissions")) {
        Alert.alert(
          "Permission Error",
          "There was a permissions issue. This might be resolved by signing out and back in, or the center admin may need to update your permissions.",
          [{ text: "OK", style: "default" }],
        );
      } else {
        Alert.alert("Error", "Failed to update animal. Please try again.");
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Stack.Screen options={{ title: "Loading..." }} />
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.tint} />
          <Text style={[styles.loadingText, { color: colors.text }]}>
            Loading animal data...
          </Text>
        </View>
      </View>
    );
  }

  if (!animal) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Stack.Screen options={{ title: "Animal Not Found" }} />
        <View style={styles.centered}>
          <Text style={[styles.errorText, { color: colors.text }]}>
            Animal not found
          </Text>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <Stack.Screen options={{ title: `Edit ${animal.name}` }} />

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.form}>
          <View style={styles.photoSection}>
            <TouchableOpacity
              style={[styles.photoPlaceholder, { borderColor: colors.border }]}
              onPress={pickImage}
            >
              {formData.photoUri ? (
                <Image
                  source={{ uri: formData.photoUri }}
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
                    {animal.photoUrl ? "Change Photo" : "Add Photo"}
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
                style={[styles.photoButton, { backgroundColor: colors.accent }]}
                onPress={takePhoto}
              >
                <Ionicons name="camera" size={20} color="white" />
                <Text style={styles.photoButtonText}>Camera</Text>
              </TouchableOpacity>

              {formData.photoUri && (
                <TouchableOpacity
                  style={[styles.photoButton, { backgroundColor: "#F44336" }]}
                  onPress={() =>
                    setFormData((prev) => ({ ...prev, photoUri: "" }))
                  }
                >
                  <Ionicons name="trash" size={20} color="white" />
                  <Text style={styles.photoButtonText}>Remove</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>

          <View style={styles.inputGroup}>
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
              maxLength={50}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.text }]}>
              Species *
            </Text>
            <TextInput
              style={[
                styles.input,
                { borderColor: colors.border, color: colors.text },
              ]}
              placeholder="e.g., Squirrel, Robin, Turtle, etc."
              placeholderTextColor={colors.tabIconDefault}
              value={formData.species}
              onChangeText={(value) => updateFormData("species", value)}
              autoCapitalize="words"
              maxLength={100}
            />
          </View>

          <View style={styles.inputGroup}>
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
            />
          </View>

          <View style={styles.inputGroup}>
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
              maxLength={100}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.text }]}>
              Primary Caretaker
            </Text>
            <TextInput
              style={[
                styles.input,
                { borderColor: colors.border, color: colors.text },
              ]}
              placeholder="Name of main caretaker (optional)"
              placeholderTextColor={colors.tabIconDefault}
              value={formData.primaryCaretaker}
              onChangeText={(value) =>
                updateFormData("primaryCaretaker", value)
              }
              maxLength={100}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.text }]}>
              Care Plan
            </Text>
            <TextInput
              style={[
                styles.textArea,
                { borderColor: colors.border, color: colors.text },
              ]}
              placeholder="Care plan and treatment notes..."
              placeholderTextColor={colors.tabIconDefault}
              value={formData.carePlan}
              onChangeText={(value) => updateFormData("carePlan", value)}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              maxLength={500}
            />
          </View>

          <TouchableOpacity
            style={[styles.submitButton, { backgroundColor: colors.tint }]}
            onPress={handleSubmit}
            disabled={saving}
          >
            <Text style={styles.submitButtonText}>
              {saving ? "Updating..." : "Update Animal"}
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
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
  },
  loadingText: {
    fontSize: 16,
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
  photoSection: {
    alignItems: "center",
    gap: 16,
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
  textArea: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 16,
    fontSize: 16,
    height: 100,
  },
  submitButton: {
    padding: 16,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 20,
  },
  submitButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
});
