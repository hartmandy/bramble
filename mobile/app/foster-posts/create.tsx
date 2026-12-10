import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { Stack, router } from "expo-router";
import React, { useState } from "react";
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
import { Colors } from "../../constants/Colors";
import { useAuth } from "../../contexts/AuthContext";
import { useColorScheme } from "../../hooks/useColorScheme";
import {
  createFosterPost,
  uploadFosterPostImage,
} from "../../services/fosterPosts";

export default function CreateFosterPostScreen() {
  const { user } = useAuth();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const [formData, setFormData] = useState({
    animalName: "",
    reporterName: "",
    phoneNumber: "",
    location: "",
    notes: "",
    hasMedicalNeed: false,
    transportNeeded: false,
    transportDestination: "",
    transportDestinationAddress: "",
  });
  const [imageUri, setImageUri] = useState<string>("");
  const [loading, setLoading] = useState(false);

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
        setImageUri(result.assets[0].uri);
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
        setImageUri(result.assets[0].uri);
      }
    } catch (error) {
      console.error("Camera error:", error);
      Alert.alert("Error", "Failed to take photo");
    }
  };

  const handleSubmit = async () => {
    if (!user?.centerId || !user?.id) {
      Alert.alert("Error", "User not properly authenticated");
      return;
    }

    if (
      !formData.animalName.trim() ||
      !formData.reporterName.trim() ||
      !formData.phoneNumber.trim() ||
      !formData.location.trim() ||
      !imageUri
    ) {
      Alert.alert(
        "Missing Information",
        "Please fill in all required fields and add a photo",
      );
      return;
    }

    if (
      formData.transportNeeded &&
      (!formData.transportDestination.trim() ||
        !formData.transportDestinationAddress.trim())
    ) {
      Alert.alert(
        "Missing Transport Info",
        "Please provide transport destination details",
      );
      return;
    }

    if (!/^\d{10}$/.test(formData.phoneNumber.replace(/\D/g, ""))) {
      Alert.alert(
        "Invalid Phone",
        "Please enter a valid 10-digit phone number",
      );
      return;
    }

    setLoading(true);
    try {
      const imageFile = {
        uri: imageUri,
        name: `${formData.animalName}_${Date.now()}.jpg`,
        type: "image/jpeg",
      };

      const imageUrl = await uploadFosterPostImage(
        imageFile,
        formData.animalName,
      );

      const centerName = user.centerName || "Unknown Center";

      const postData: any = {
        centerId: user.centerId,
        centerName,
        userId: user.id,
        animalName: formData.animalName.trim(),
        reporterName: formData.reporterName.trim(),
        imageUrl,
        phoneNumber: formData.phoneNumber.trim(),
        location: formData.location.trim(),
        hasMedicalNeed: formData.hasMedicalNeed,
        transportNeeded: formData.transportNeeded,
        status: "active",
      };

      if (formData.notes.trim()) {
        postData.notes = formData.notes.trim();
      }
      if (formData.transportNeeded && formData.transportDestination.trim()) {
        postData.transportDestination = formData.transportDestination.trim();
      }
      if (
        formData.transportNeeded &&
        formData.transportDestinationAddress.trim()
      ) {
        postData.transportDestinationAddress =
          formData.transportDestinationAddress.trim();
      }

      await createFosterPost(postData);

      Alert.alert("Success!", "Foster post created successfully", [
        {
          text: "OK",
          onPress: () => router.back(),
        },
      ]);
    } catch (error) {
      console.error("Error creating foster post:", error);
      Alert.alert("Error", "Failed to create foster post. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (!user?.centerId) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Stack.Screen
          options={{
            title: "Create Animal in Need Post",
            headerBackTitle: "Animal in Need Board",
          }}
        />
        <View style={styles.centered}>
          <Text style={[styles.errorText, { color: colors.text }]}>
            Animal in need posts are only available for center users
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
      <Stack.Screen
        options={{
          title: "Create Animal in Need Post",
          headerBackTitle: "Animal in Need Board",
          headerRight: () => (
            <TouchableOpacity onPress={handleSubmit} disabled={loading}>
              {loading ? (
                <ActivityIndicator size="small" color={colors.text} />
              ) : (
                <Text style={[styles.saveText, { color: colors.tint }]}>
                  Post
                </Text>
              )}
            </TouchableOpacity>
          ),
        }}
      />

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Image Section */}
        <View style={styles.photoSection}>
          <TouchableOpacity
            style={[styles.photoPlaceholder, { borderColor: colors.border }]}
            onPress={pickImage}
          >
            {imageUri ? (
              <Image
                source={{ uri: imageUri }}
                style={styles.photoPreview}
                contentFit="cover"
              />
            ) : (
              <View style={styles.photoPlaceholderContent}>
                <Ionicons name="camera" size={40} color={colors.icon} />
                <Text
                  style={[styles.photoPlaceholderText, { color: colors.icon }]}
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

        {/* Animal Name */}
        <View style={styles.section}>
          <Text style={[styles.label, { color: colors.text }]}>
            Animal Name *
          </Text>
          <TextInput
            style={[
              styles.input,
              { borderColor: colors.border, color: colors.text },
            ]}
            placeholder="e.g., Baby Squirrel"
            placeholderTextColor={colors.icon}
            value={formData.animalName}
            onChangeText={(value) => updateFormData("animalName", value)}
            autoCapitalize="words"
          />
        </View>

        {/* Reporter Name */}
        <View style={styles.section}>
          <Text style={[styles.label, { color: colors.text }]}>
            Reporter Name *
          </Text>
          <TextInput
            style={[
              styles.input,
              { borderColor: colors.border, color: colors.text },
            ]}
            placeholder="Name of person who found the animal"
            placeholderTextColor={colors.icon}
            value={formData.reporterName}
            onChangeText={(value) => updateFormData("reporterName", value)}
            autoCapitalize="words"
          />
        </View>

        {/* Phone Number */}
        <View style={styles.section}>
          <Text style={[styles.label, { color: colors.text }]}>
            Contact Phone *
          </Text>
          <TextInput
            style={[
              styles.input,
              { borderColor: colors.border, color: colors.text },
            ]}
            placeholder="(555) 123-4567"
            placeholderTextColor={colors.icon}
            value={formData.phoneNumber}
            onChangeText={(value) => updateFormData("phoneNumber", value)}
            keyboardType="phone-pad"
            autoComplete="tel"
          />
        </View>

        {/* Location */}
        <View style={styles.section}>
          <Text style={[styles.label, { color: colors.text }]}>Location *</Text>
          <TextInput
            style={[
              styles.input,
              { borderColor: colors.border, color: colors.text },
            ]}
            placeholder="e.g., Downtown, Near Park St"
            placeholderTextColor={colors.icon}
            value={formData.location}
            onChangeText={(value) => updateFormData("location", value)}
            autoCapitalize="words"
          />
        </View>

        {/* Notes */}
        <View style={styles.section}>
          <Text style={[styles.label, { color: colors.text }]}>
            Additional Notes
          </Text>
          <TextInput
            style={[
              styles.textArea,
              { borderColor: colors.border, color: colors.text },
            ]}
            placeholder="Any additional information about the situation, urgency, etc."
            placeholderTextColor={colors.icon}
            value={formData.notes}
            onChangeText={(value) => updateFormData("notes", value)}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
        </View>

        {/* Medical Need Toggle */}
        <View style={styles.section}>
          <TouchableOpacity
            style={styles.checkboxRow}
            onPress={() =>
              setFormData((prev) => ({
                ...prev,
                hasMedicalNeed: !prev.hasMedicalNeed,
              }))
            }
          >
            <View style={[styles.checkbox, { borderColor: colors.border }]}>
              {formData.hasMedicalNeed && (
                <Ionicons name="checkmark" size={16} color={colors.tint} />
              )}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { color: colors.text }]}>
                Medical Attention Needed
              </Text>
              <Text style={[styles.toggleDescription, { color: colors.icon }]}>
                Check if the animal needs immediate medical care
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Transport Toggle */}
        <View style={styles.section}>
          <TouchableOpacity
            style={styles.checkboxRow}
            onPress={() =>
              setFormData((prev) => ({
                ...prev,
                transportNeeded: !prev.transportNeeded,
              }))
            }
          >
            <View style={[styles.checkbox, { borderColor: colors.border }]}>
              {formData.transportNeeded && (
                <Ionicons name="checkmark" size={16} color={colors.tint} />
              )}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { color: colors.text }]}>
                Transport Needed
              </Text>
              <Text style={[styles.toggleDescription, { color: colors.icon }]}>
                Check if the animal needs transportation
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Transport Details (shown only when transport is needed) */}
        {formData.transportNeeded && (
          <>
            <View style={styles.section}>
              <Text style={[styles.label, { color: colors.text }]}>
                Transport Destination *
              </Text>
              <TextInput
                style={[
                  styles.input,
                  { borderColor: colors.border, color: colors.text },
                ]}
                placeholder="e.g., Wildlife Center, Vet Clinic Name"
                placeholderTextColor={colors.icon}
                value={formData.transportDestination}
                onChangeText={(value) =>
                  updateFormData("transportDestination", value)
                }
                autoCapitalize="words"
              />
            </View>

            <View style={styles.section}>
              <Text style={[styles.label, { color: colors.text }]}>
                Destination Address *
              </Text>
              <TextInput
                style={[
                  styles.input,
                  { borderColor: colors.border, color: colors.text },
                ]}
                placeholder="Full address for GPS navigation"
                placeholderTextColor={colors.icon}
                value={formData.transportDestinationAddress}
                onChangeText={(value) =>
                  updateFormData("transportDestinationAddress", value)
                }
                autoCapitalize="words"
              />
            </View>
          </>
        )}

        {/* Help Text */}
        <View
          style={[
            styles.helpSection,
            { backgroundColor: colors.tint + "20", borderColor: colors.tint },
          ]}
        >
          <Ionicons name="information-circle" size={20} color={colors.tint} />
          <Text style={[styles.helpText, { color: colors.text }]}>
            Animal in need posts help coordinate animal rescue efforts. Team
            members can update the status as they help with calls, transport,
            and getting the animal to care.
          </Text>
        </View>
      </ScrollView>

      {/* Bottom Button */}
      <View
        style={[
          styles.bottomSection,
          { backgroundColor: colors.background, borderColor: colors.border },
        ]}
      >
        <TouchableOpacity
          style={[styles.submitButton, { backgroundColor: colors.tint }]}
          onPress={handleSubmit}
          disabled={loading}
        >
          <Text style={styles.submitButtonText}>
            {loading ? "Creating Post..." : "Create Animal in Need Post"}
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
  content: {
    flex: 1,
    padding: 16,
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    gap: 16,
  },
  section: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: "500",
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  textArea: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    height: 100,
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
  helpSection: {
    flexDirection: "row",
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    gap: 12,
    marginTop: 8,
  },
  helpText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  bottomSection: {
    padding: 16,
    borderTopWidth: 1,
  },
  submitButton: {
    borderRadius: 8,
    padding: 16,
    alignItems: "center",
  },
  submitButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
  saveText: {
    fontSize: 16,
    fontWeight: "600",
  },
  errorText: {
    fontSize: 16,
    textAlign: "center",
  },
  backButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  backButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  toggleDescription: {
    fontSize: 14,
    marginTop: 4,
  },
  checkboxRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderWidth: 2,
    borderRadius: 4,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
});
