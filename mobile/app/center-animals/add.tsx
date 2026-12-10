import { Colors } from "@/constants/Colors";
import { useAuth } from "@/contexts/AuthContext";
import { useColorScheme } from "@/hooks/useColorScheme";
import { createCenterAnimal, getCenterUsers } from "@/services/database";
import { generateCenterAnimalPath, uploadImage } from "@/services/storage";
import { User } from "@/types/database";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { router, Stack } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export default function AddCenterAnimalScreen() {
  const [formData, setFormData] = useState({
    name: "",
    animalId: "",
    species: "",
    location: "",
    medicationNeeded: "",
    carePlan: "",
    primaryCaretaker: "",
    primaryCaretakerName: "",
    photoUri: "",
  });
  const [loading, setLoading] = useState(false);
  const [centerUsers, setCenterUsers] = useState<User[]>([]);
  const [showUserPicker, setShowUserPicker] = useState(false);

  const { user } = useAuth();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  useEffect(() => {
    const loadCenterUsers = async () => {
      if (user?.centerId) {
        try {
          const users = await getCenterUsers(user.centerId);
          setCenterUsers(users);

          if (user && !formData.primaryCaretaker) {
            setFormData((prev) => ({
              ...prev,
              primaryCaretaker: user.id,
              primaryCaretakerName: user.name,
            }));
          }
        } catch (error) {
          console.error("Error loading center users:", error);
        }
      }
    };
    loadCenterUsers();
  }, [user?.centerId, user?.id, user?.name]);

  const updateFormData = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const selectPrimaryCaretaker = (selectedUser: any) => {
    setFormData((prev) => ({
      ...prev,
      primaryCaretaker: selectedUser.id,
      primaryCaretakerName: selectedUser.name,
    }));
    setShowUserPicker(false);
  };

  const clearPrimaryCaretaker = () => {
    setFormData((prev) => ({
      ...prev,
      primaryCaretaker: "",
      primaryCaretakerName: "",
    }));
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
    if (!formData.name.trim() || !formData.species.trim()) {
      Alert.alert("Missing Information", "Please enter name and species.");
      return;
    }

    if (!user?.centerId) {
      Alert.alert("Error", "Center ID not found");
      return;
    }

    setLoading(true);
    try {
      const animalData: any = {
        centerId: user.centerId,
        name: formData.name.trim(),
        species: formData.species.trim(),
        medicationNeeded: formData.medicationNeeded.trim(),
        primaryCaretaker: formData.primaryCaretaker || user.id,
        status: "in_care" as const,
      };

      if (formData.animalId.trim()) {
        animalData.animalId = formData.animalId.trim();
      }
      if (formData.location.trim()) {
        animalData.location = formData.location.trim();
      }
      if (formData.medicationNeeded.trim()) {
        animalData.medicationNeeded = formData.medicationNeeded.trim();
      }
      if (formData.carePlan.trim()) {
        animalData.carePlan = formData.carePlan.trim();
      }

      if (formData.photoUri && formData.photoUri.startsWith("file://")) {
        try {
          const imagePath = generateCenterAnimalPath(user.centerId);
          const uploadedUrl = await uploadImage(formData.photoUri, imagePath);
          animalData.photoUrl = uploadedUrl;
        } catch (uploadError) {
          console.warn("Image upload failed:", uploadError);
        }
      } else if (formData.photoUri) {
        animalData.photoUrl = formData.photoUri;
      }

      const animalId = await createCenterAnimal(animalData);

      Alert.alert("Success", "Animal added to center successfully!", [
        {
          text: "OK",
          onPress: () => router.replace(`/center-animals/${animalId}`),
        },
      ]);
    } catch (error) {
      console.error("Error creating center animal:", error);
      Alert.alert("Error", "Failed to add animal. Please try again.");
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
          title: "Add Center Animal",
          headerShown: true,
          headerBackTitle: "Back",
        }}
      />

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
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
                style={[styles.photoButton, { backgroundColor: colors.accent }]}
                onPress={takePhoto}
              >
                <Ionicons name="camera" size={20} color="white" />
                <Text style={styles.photoButtonText}>Camera</Text>
              </TouchableOpacity>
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
              placeholder="e.g., Squirrel, Robin, Hawk, Turtle, etc."
              placeholderTextColor={colors.tabIconDefault}
              value={formData.species}
              onChangeText={(value) => updateFormData("species", value)}
              autoCapitalize="words"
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

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.text }]}>
              Primary Caretaker
            </Text>
            <TouchableOpacity
              style={[
                styles.pickerButton,
                {
                  borderColor: colors.border,
                  backgroundColor: colors.background,
                },
              ]}
              onPress={() => setShowUserPicker(true)}
            >
              <Text
                style={[
                  styles.pickerButtonText,
                  {
                    color: formData.primaryCaretakerName
                      ? colors.text
                      : colors.tabIconDefault,
                  },
                ]}
              >
                {formData.primaryCaretakerName ||
                  "Select primary caretaker (optional)"}
              </Text>
              <Ionicons
                name="chevron-down"
                size={20}
                color={colors.tabIconDefault}
              />
            </TouchableOpacity>
            {formData.primaryCaretakerName && (
              <TouchableOpacity
                style={styles.clearButton}
                onPress={clearPrimaryCaretaker}
              >
                <Text
                  style={[styles.clearButtonText, { color: colors.accent }]}
                >
                  Clear selection
                </Text>
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            style={[styles.submitButton, { backgroundColor: colors.tint }]}
            onPress={handleSubmit}
            disabled={loading}
          >
            <Text style={styles.submitButtonText}>
              {loading ? "Adding..." : "Add Animal"}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* User Picker Modal */}
      <Modal
        visible={showUserPicker}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowUserPicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                Select Primary Caretaker
              </Text>
              <TouchableOpacity
                onPress={() => setShowUserPicker(false)}
                style={styles.modalCloseButton}
              >
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <FlatList
              data={centerUsers}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.userPickerItem,
                    { borderBottomColor: colors.border },
                  ]}
                  onPress={() => selectPrimaryCaretaker(item)}
                >
                  <Text style={[styles.userPickerName, { color: colors.text }]}>
                    {item.name}
                  </Text>
                  <Text
                    style={[
                      styles.userPickerRole,
                      { color: colors.tabIconDefault },
                    ]}
                  >
                    {item.role?.toUpperCase() || "VOLUNTEER"}
                  </Text>
                </TouchableOpacity>
              )}
              style={styles.userPickerList}
            />
          </View>
        </View>
      </Modal>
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
    paddingBottom: 100,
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
    minHeight: 100,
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
  pickerButton: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 8,
    padding: 16,
  },
  pickerButtonText: {
    fontSize: 16,
    flex: 1,
  },
  clearButton: {
    alignSelf: "flex-start",
    marginTop: 4,
  },
  clearButtonText: {
    fontSize: 14,
    fontWeight: "500",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: "70%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#333",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "600",
  },
  modalCloseButton: {
    padding: 4,
  },
  userPickerList: {
    maxHeight: 400,
  },
  userPickerItem: {
    padding: 16,
    borderBottomWidth: 1,
  },
  userPickerName: {
    fontSize: 16,
    fontWeight: "500",
    marginBottom: 2,
  },
  userPickerRole: {
    fontSize: 12,
    fontWeight: "600",
  },
});
