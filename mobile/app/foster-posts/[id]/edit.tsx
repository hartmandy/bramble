import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { Stack, router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Colors } from "../../../constants/Colors";
import { useAuth } from "../../../contexts/AuthContext";
import { useColorScheme } from "../../../hooks/useColorScheme";
import {
  getFosterPost,
  updateFosterPost,
  uploadFosterPostImage,
} from "../../../services/fosterPosts";
import { FosterPost } from "../../../types/database";

export default function EditFosterPostScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [post, setPost] = useState<FosterPost | null>(null);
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
  const [imageChanged, setImageChanged] = useState(false);

  useEffect(() => {
    loadPost();
  }, [id]);

  const loadPost = async () => {
    if (!id) return;

    try {
      const postData = await getFosterPost(id);
      if (!postData) {
        Alert.alert("Error", "Foster post not found");
        router.back();
        return;
      }

      if (postData.userId !== user?.id && user?.role !== "admin") {
        Alert.alert("Error", "You can only edit your own posts");
        router.back();
        return;
      }

      setPost(postData);
      setFormData({
        animalName: postData.animalName,
        reporterName: postData.reporterName,
        phoneNumber: postData.phoneNumber,
        location: postData.location,
        notes: postData.notes || "",
        hasMedicalNeed: postData.hasMedicalNeed || false,
        transportNeeded: postData.transportNeeded || false,
        transportDestination: postData.transportDestination || "",
        transportDestinationAddress: postData.transportDestinationAddress || "",
      });
      setImageUri(postData.imageUrl);
    } catch (error) {
      console.error("Error loading post:", error);
      Alert.alert("Error", "Failed to load foster post");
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
      const { status } =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (status !== "granted") {
        Alert.alert(
          "Permission needed",
          "Please grant camera roll permissions to upload photos.",
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setImageUri(result.assets[0].uri);
        setImageChanged(true);
      }
    } catch (error) {
      console.error("Error picking image:", error);
      Alert.alert("Error", "Failed to select image");
    }
  };

  const handleSubmit = async () => {
    if (!post || !user?.id) {
      Alert.alert("Error", "Unable to save changes");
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

    setSaving(true);
    try {
      let imageUrl = imageUri;

      if (imageChanged && imageUri !== post.imageUrl) {
        const imageFile = {
          uri: imageUri,
          name: `${formData.animalName}_${Date.now()}.jpg`,
          type: "image/jpeg",
        };

        imageUrl = await uploadFosterPostImage(imageFile, formData.animalName);
      }

      await updateFosterPost(post.id, {
        animalName: formData.animalName.trim(),
        reporterName: formData.reporterName.trim(),
        imageUrl,
        phoneNumber: formData.phoneNumber.trim(),
        location: formData.location.trim(),
        notes: formData.notes.trim(),
        hasMedicalNeed: formData.hasMedicalNeed,
        transportNeeded: formData.transportNeeded,
        transportDestination: formData.transportDestination.trim(),
        transportDestinationAddress:
          formData.transportDestinationAddress.trim(),
      });

      Alert.alert("Success!", "Foster post updated successfully", [
        {
          text: "OK",
          onPress: () => router.back(),
        },
      ]);
    } catch (error) {
      console.error("Error updating foster post:", error);
      Alert.alert("Error", "Failed to update foster post. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Stack.Screen options={{ title: "Edit Foster Post" }} />
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.tint} />
        </View>
      </View>
    );
  }

  if (!post) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Stack.Screen options={{ title: "Edit Animal in Need Post" }} />
        <View style={styles.centered}>
          <Text style={[styles.errorText, { color: colors.text }]}>
            Animal in need post not found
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
          title: "Edit Animal in Need Post",
          headerRight: () => (
            <TouchableOpacity onPress={handleSubmit} disabled={saving}>
              {saving ? (
                <ActivityIndicator size="small" color={colors.text} />
              ) : (
                <Text style={[styles.saveText, { color: colors.tint }]}>
                  Save
                </Text>
              )}
            </TouchableOpacity>
          ),
        }}
      />

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Image Section */}
        <View style={styles.section}>
          <Text style={[styles.label, { color: colors.text }]}>
            Animal Photo *
          </Text>

          <TouchableOpacity
            style={[styles.imagePicker, { borderColor: colors.border }]}
            onPress={pickImage}
          >
            {imageUri ? (
              <Image
                source={{ uri: imageUri }}
                style={styles.selectedImage}
                contentFit="cover"
              />
            ) : (
              <View style={styles.imagePickerPlaceholder}>
                <Ionicons name="camera" size={32} color={colors.icon} />
                <Text style={[styles.imagePickerText, { color: colors.text }]}>
                  Tap to add photo
                </Text>
              </View>
            )}
          </TouchableOpacity>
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
          <View style={styles.toggleRow}>
            <View>
              <Text style={[styles.label, { color: colors.text }]}>
                Medical Attention Needed
              </Text>
              <Text style={[styles.toggleDescription, { color: colors.icon }]}>
                Check if the animal needs immediate medical care
              </Text>
            </View>
            <Switch
              value={formData.hasMedicalNeed}
              onValueChange={(value) =>
                setFormData((prev) => ({ ...prev, hasMedicalNeed: value }))
              }
              trackColor={{ false: colors.border, true: colors.tint }}
              thumbColor={formData.hasMedicalNeed ? "white" : colors.background}
            />
          </View>
        </View>

        {/* Transport Toggle */}
        <View style={styles.section}>
          <View style={styles.toggleRow}>
            <View>
              <Text style={[styles.label, { color: colors.text }]}>
                Transport Needed
              </Text>
              <Text style={[styles.toggleDescription, { color: colors.icon }]}>
                Check if the animal needs transportation
              </Text>
            </View>
            <Switch
              value={formData.transportNeeded}
              onValueChange={(value) =>
                setFormData((prev) => ({ ...prev, transportNeeded: value }))
              }
              trackColor={{ false: colors.border, true: colors.tint }}
              thumbColor={
                formData.transportNeeded ? "white" : colors.background
              }
            />
          </View>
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
            Foster posts help coordinate animal rescue efforts. Team members can
            update the status as they help with calls, transport, and
            completion.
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
          disabled={saving}
        >
          <Text style={styles.submitButtonText}>
            {saving ? "Saving Changes..." : "Save Changes"}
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
  imagePicker: {
    borderWidth: 2,
    borderStyle: "dashed",
    borderRadius: 8,
    height: 200,
    overflow: "hidden",
  },
  imagePickerPlaceholder: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  imagePickerText: {
    fontSize: 16,
    fontWeight: "500",
  },
  selectedImage: {
    width: "100%",
    height: "100%",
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
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  toggleDescription: {
    fontSize: 14,
    marginTop: 4,
  },
});
