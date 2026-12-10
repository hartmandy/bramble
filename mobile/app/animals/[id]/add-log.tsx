import { UnitConverter } from "@/components/UnitConverter";
import { Colors } from "@/constants/Colors";
import { useAuth } from "@/contexts/AuthContext";
import { useColorScheme } from "@/hooks/useColorScheme";
import { createAnimalLog } from "@/services/database";
import {
  generatePersonalAnimalLogPhotoPath,
  uploadImage,
} from "@/services/storage";
import { Ionicons } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { router, Stack, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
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

export default function AddLogScreen() {
  const params = useLocalSearchParams();
  const id =
    typeof params.id === "string"
      ? params.id
      : Array.isArray(params.id)
        ? params.id[0]
        : undefined;

  const [formData, setFormData] = useState({
    date: new Date(),
    time: new Date(),
    weight: "",
    bathroomHabits: "",
    feedingAmount: "",
    medication: "",
    medicationStrength: "",
    notes: "",
  });
  const [observationPhotos, setObservationPhotos] = useState<string[]>([]);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [showConverter, setShowConverter] = useState(false);
  const [loading, setLoading] = useState(false);

  const { user } = useAuth();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  if (!id) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <Text>Error: Animal ID not found</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={{ color: "blue", marginTop: 10 }}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const updateFormData = (field: string, value: string | Date) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleDateChange = (event: any, selectedDate?: Date) => {
    if (Platform.OS === "android") {
      setShowDatePicker(false);
    }
    if (selectedDate) {
      updateFormData("date", selectedDate);
    }
  };

  const handleTimeChange = (event: any, selectedTime?: Date) => {
    if (Platform.OS === "android") {
      setShowTimePicker(false);
    }
    if (selectedTime) {
      updateFormData("time", selectedTime);
    }
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(date);
  };

  const formatTime = (date: Date) => {
    return new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(date);
  };

  const calculateFivePercent = (weight: string) => {
    const weightNum = parseFloat(weight);
    if (isNaN(weightNum) || weightNum <= 0) return "";
    return (weightNum * 0.05).toFixed(1);
  };

  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsMultipleSelection: true,
        quality: 0.8,
      });

      if (!result.canceled && result.assets) {
        const newPhotos = result.assets.map((asset) => asset.uri);
        setObservationPhotos((prev) => [...prev, ...newPhotos]);
      }
    } catch (error) {
      console.error("Error picking image:", error);
      Alert.alert("Error", "Failed to pick image");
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
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        setObservationPhotos((prev) => [...prev, result.assets[0].uri]);
      }
    } catch (error) {
      console.error("Error taking photo:", error);
      Alert.alert("Error", "Failed to take photo");
    }
  };

  const removePhoto = (index: number) => {
    setObservationPhotos((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    if (!user || !id) {
      Alert.alert("Error", "Missing required information");
      return;
    }

    if (formData.weight.trim()) {
      const weightNum = parseFloat(formData.weight);
      if (isNaN(weightNum) || weightNum <= 0) {
        Alert.alert("Invalid Weight", "Please enter a valid weight.");
        return;
      }
    }

    setLoading(true);
    try {
      let mentions: string[] = [];
      if (formData.notes.trim()) {
        try {
          const { parseMentions, findUsersByNames } =
            await import("@/services/notifications");
          const mentionedNames = parseMentions(formData.notes);

          if (mentionedNames.length > 0) {
            const userMap = await findUsersByNames(mentionedNames);
            mentions = Object.values(userMap);
          }
        } catch (mentionError) {
          console.warn("Error parsing mentions:", mentionError);
        }
      }

      const logData: any = {
        animalId: id as string,
        userId: user.id,
        date: formData.date,
        time: formData.time,
      };

      if (formData.weight.trim()) {
        logData.weight = parseFloat(formData.weight);
      }
      if (formData.bathroomHabits.trim()) {
        logData.bathroomHabits = formData.bathroomHabits.trim();
      }
      if (formData.feedingAmount.trim()) {
        logData.feedingAmount = formData.feedingAmount.trim();
      }
      if (formData.medication.trim()) {
        logData.medication = formData.medication.trim();
      }
      if (formData.medicationStrength.trim()) {
        logData.medicationStrength = formData.medicationStrength.trim();
      }
      if (formData.notes.trim()) {
        logData.notes = formData.notes.trim();
      }
      if (mentions.length > 0) {
        logData.mentions = mentions;
      }

      if (observationPhotos.length > 0) {
        const uploadedPhotoUrls: string[] = [];
        for (const photoUri of observationPhotos) {
          try {
            const path = generatePersonalAnimalLogPhotoPath(
              user.id,
              id as string,
              photoUri,
            );
            const downloadUrl = await uploadImage(photoUri, path);
            uploadedPhotoUrls.push(downloadUrl);
          } catch (uploadError) {
            console.error("Error uploading photo:", uploadError);
          }
        }
        if (uploadedPhotoUrls.length > 0) {
          logData.observationPhotos = uploadedPhotoUrls;
        }
      }

      await createAnimalLog(logData);

      Alert.alert("Success", "Log entry added successfully!", [
        {
          text: "OK",
          onPress: () => router.back(),
        },
      ]);
    } catch (error: any) {
      console.error("Error creating animal log:", error);
      console.error("Error details:", {
        message: error.message,
        code: error.code,
        stack: error.stack,
      });

      let errorMessage =
        error.message || "Failed to add log entry. Please try again.";

      if (error.code === "permission-denied") {
        errorMessage =
          "Permission denied. Please check your Firestore security rules for the 'animalLogs' collection.";
      } else if (error.message?.includes("timeout")) {
        errorMessage =
          "Request timed out. Please check your internet connection and try again.";
      } else if (error.code === "not-found") {
        errorMessage = "Animal not found. Please try again.";
      }

      Alert.alert(
        "Error Creating Log",
        errorMessage +
          "\n\nTechnical details: " +
          (error.code || error.message),
        [{ text: "OK" }],
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: "Add Log Entry",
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
            <View style={styles.section}>
              <Text style={[styles.label, { color: colors.text }]}>
                Date & Time
              </Text>

              <View style={styles.dateTimeContainer}>
                <TouchableOpacity
                  style={[
                    styles.dateTimeButton,
                    {
                      borderColor: colors.border,
                      backgroundColor:
                        colorScheme === "dark" ? "#1C1C1E" : "#F2F2F7",
                    },
                  ]}
                  onPress={() => {
                    // Close time picker if open and show date picker
                    setShowTimePicker(false);
                    setFormData((prev) => ({
                      ...prev,
                      date: new Date(prev.date),
                    }));
                    setShowDatePicker(true);
                  }}
                >
                  <Ionicons
                    name="calendar-outline"
                    size={20}
                    color={colors.tint}
                  />
                  <Text style={[styles.dateTimeText, { color: colors.text }]}>
                    {formatDate(formData.date)}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.dateTimeButton,
                    {
                      borderColor: colors.border,
                      backgroundColor:
                        colorScheme === "dark" ? "#1C1C1E" : "#F2F2F7",
                    },
                  ]}
                  onPress={() => {
                    // Close date picker if open and show time picker
                    setShowDatePicker(false);
                    setFormData((prev) => ({
                      ...prev,
                      time: new Date(prev.time),
                    }));
                    setShowTimePicker(true);
                  }}
                >
                  <Ionicons name="time-outline" size={20} color={colors.tint} />
                  <Text style={[styles.dateTimeText, { color: colors.text }]}>
                    {formatTime(formData.time)}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.section}>
              <Text style={[styles.label, { color: colors.text }]}>
                Weight (grams)
              </Text>
              <TextInput
                style={[
                  styles.input,
                  { borderColor: colors.border, color: colors.text },
                ]}
                placeholder="Enter weight in grams"
                placeholderTextColor={colors.tabIconDefault}
                value={formData.weight}
                onChangeText={(value) => updateFormData("weight", value)}
                keyboardType="numeric"
              />
              {formData.weight && calculateFivePercent(formData.weight) && (
                <Text style={[styles.percentageHelper, { color: colors.text }]}>
                  5% of body weight = {calculateFivePercent(formData.weight)}g
                </Text>
              )}
            </View>

            <View style={styles.section}>
              <Text style={[styles.label, { color: colors.text }]}>
                Bathroom Habits
              </Text>
              <TextInput
                style={[
                  styles.input,
                  { borderColor: colors.border, color: colors.text },
                ]}
                placeholder="e.g., Normal, Diarrhea, Constipated"
                placeholderTextColor={colors.tabIconDefault}
                value={formData.bathroomHabits}
                onChangeText={(value) =>
                  updateFormData("bathroomHabits", value)
                }
              />
            </View>

            <View style={styles.section}>
              <Text style={[styles.label, { color: colors.text }]}>
                Feeding Amount
              </Text>
              <TextInput
                style={[
                  styles.input,
                  { borderColor: colors.border, color: colors.text },
                ]}
                placeholder="e.g., 10ml, 2 pieces, refused"
                placeholderTextColor={colors.tabIconDefault}
                value={formData.feedingAmount}
                onChangeText={(value) => updateFormData("feedingAmount", value)}
              />
            </View>

            <View style={styles.section}>
              <Text style={[styles.label, { color: colors.text }]}>
                Medication
              </Text>
              <TextInput
                style={[
                  styles.input,
                  { borderColor: colors.border, color: colors.text },
                ]}
                placeholder="e.g., Amoxicillin, Meloxicam"
                placeholderTextColor={colors.tabIconDefault}
                value={formData.medication}
                onChangeText={(value) => updateFormData("medication", value)}
              />
            </View>

            <View style={styles.section}>
              <View style={styles.labelRow}>
                <Text style={[styles.label, { color: colors.text, marginBottom: 0 }]}>
                  Medication Strength/Dosage
                </Text>
                <TouchableOpacity
                  style={styles.converterBtn}
                  onPress={() => setShowConverter(true)}
                  accessibilityLabel="Open unit converter"
                >
                  <Ionicons name="calculator-outline" size={18} color={colors.tint} />
                  <Text style={{ color: colors.tint, fontSize: 13, fontWeight: "600" }}>
                    Convert
                  </Text>
                </TouchableOpacity>
              </View>
              <TextInput
                style={[
                  styles.input,
                  { borderColor: colors.border, color: colors.text },
                ]}
                placeholder="e.g., 10mg twice daily, 0.5ml"
                placeholderTextColor={colors.tabIconDefault}
                value={formData.medicationStrength}
                onChangeText={(value) =>
                  updateFormData("medicationStrength", value)
                }
              />
            </View>

            <View style={styles.section}>
              <Text style={[styles.label, { color: colors.text }]}>
                Observation Photos
              </Text>

              <View style={styles.photoButtonsContainer}>
                <TouchableOpacity
                  style={[styles.photoButton, { borderColor: colors.border }]}
                  onPress={takePhoto}
                >
                  <Ionicons name="camera" size={20} color={colors.tint} />
                  <Text
                    style={[styles.photoButtonText, { color: colors.text }]}
                  >
                    Take Photo
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.photoButton, { borderColor: colors.border }]}
                  onPress={pickImage}
                >
                  <Ionicons name="images" size={20} color={colors.tint} />
                  <Text
                    style={[styles.photoButtonText, { color: colors.text }]}
                  >
                    Choose from Library
                  </Text>
                </TouchableOpacity>
              </View>

              {observationPhotos.length > 0 && (
                <View style={styles.photosContainer}>
                  {observationPhotos.map((photo, index) => (
                    <View key={index} style={styles.photoWrapper}>
                      <Image
                        source={{ uri: photo }}
                        style={styles.photo}
                        contentFit="cover"
                      />
                      <TouchableOpacity
                        style={[
                          styles.removePhotoButton,
                          { backgroundColor: colors.tint },
                        ]}
                        onPress={() => removePhoto(index)}
                      >
                        <Ionicons name="close" size={16} color="white" />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}
            </View>

            <View style={styles.section}>
              <Text style={[styles.label, { color: colors.text }]}>Notes</Text>
              <TextInput
                style={[
                  styles.textArea,
                  { borderColor: colors.border, color: colors.text },
                ]}
                placeholder="Additional observations or notes..."
                placeholderTextColor={colors.tabIconDefault}
                value={formData.notes}
                onChangeText={(value) => updateFormData("notes", value)}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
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
                {loading ? "Adding..." : "Add Log"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>

      {/* Date Picker Modal */}
      {Platform.OS === "ios" ? (
        <Modal
          visible={showDatePicker}
          transparent
          animationType="slide"
          onRequestClose={() => setShowDatePicker(false)}
        >
          <View style={styles.modalOverlay}>
            <TouchableOpacity
              style={styles.modalBackdrop}
              activeOpacity={1}
              onPress={() => setShowDatePicker(false)}
            />
            <View
              style={[styles.modalContent, { backgroundColor: colors.card }]}
            >
              <View style={{ backgroundColor: colors.card }}>
                <View
                  style={[
                    styles.modalHeader,
                    { borderBottomColor: colors.border },
                  ]}
                >
                  <Text style={[styles.modalTitle, { color: colors.text }]}>
                    Select Date
                  </Text>
                  <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                    <Text style={[styles.modalDone, { color: colors.tint }]}>
                      Done
                    </Text>
                  </TouchableOpacity>
                </View>
                <View
                  style={{ backgroundColor: colors.card, paddingVertical: 10 }}
                >
                  <DateTimePicker
                    testID="dateTimePicker"
                    value={formData.date}
                    mode="date"
                    display="spinner"
                    onChange={handleDateChange}
                    maximumDate={new Date()}
                    themeVariant={colorScheme}
                    textColor={colors.text}
                    style={styles.picker}
                  />
                </View>
              </View>
            </View>
          </View>
        </Modal>
      ) : (
        showDatePicker && (
          <DateTimePicker
            testID="dateTimePicker"
            value={formData.date}
            mode="date"
            display="default"
            onChange={handleDateChange}
            maximumDate={new Date()}
          />
        )
      )}

      {/* Time Picker Modal */}
      {Platform.OS === "ios" ? (
        <Modal
          visible={showTimePicker}
          transparent
          animationType="slide"
          onRequestClose={() => setShowTimePicker(false)}
        >
          <View style={styles.modalOverlay}>
            <TouchableOpacity
              style={styles.modalBackdrop}
              activeOpacity={1}
              onPress={() => setShowTimePicker(false)}
            />
            <View
              style={[styles.modalContent, { backgroundColor: colors.card }]}
            >
              <View style={{ backgroundColor: colors.card }}>
                <View
                  style={[
                    styles.modalHeader,
                    { borderBottomColor: colors.border },
                  ]}
                >
                  <Text style={[styles.modalTitle, { color: colors.text }]}>
                    Select Time
                  </Text>
                  <TouchableOpacity onPress={() => setShowTimePicker(false)}>
                    <Text style={[styles.modalDone, { color: colors.tint }]}>
                      Done
                    </Text>
                  </TouchableOpacity>
                </View>
                <View
                  style={{ backgroundColor: colors.card, paddingVertical: 10 }}
                >
                  <DateTimePicker
                    testID="timePicker"
                    value={formData.time}
                    mode="time"
                    display="spinner"
                    onChange={handleTimeChange}
                    themeVariant={colorScheme}
                    textColor={colors.text}
                    minuteInterval={1}
                    style={styles.picker}
                  />
                </View>
              </View>
            </View>
          </View>
        </Modal>
      ) : (
        showTimePicker && (
          <DateTimePicker
            testID="timePicker"
            value={formData.time}
            mode="time"
            display="default"
            onChange={handleTimeChange}
            minuteInterval={1}
          />
        )
      )}

      <UnitConverter
        visible={showConverter}
        onClose={() => setShowConverter(false)}
        onApply={(value) => updateFormData("medicationStrength", value)}
      />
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
  label: {
    fontSize: 16,
    fontWeight: "500",
    marginBottom: 8,
  },
  labelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  converterBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  dateTimeContainer: {
    flexDirection: "row",
    gap: 12,
  },
  dateTimeButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 8,
    padding: 16,
    gap: 12,
  },
  dateTimeText: {
    fontSize: 16,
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
  percentageHelper: {
    marginTop: 6,
    fontSize: 14,
    fontWeight: "500",
  },
  comingSoon: {
    fontSize: 14,
    fontStyle: "italic",
    marginTop: 4,
  },
  photoButtonsContainer: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 12,
  },
  photoButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    gap: 8,
  },
  photoButtonText: {
    fontSize: 14,
    fontWeight: "500",
  },
  photosContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  photoWrapper: {
    position: "relative",
    width: 100,
    height: 100,
  },
  photo: {
    width: "100%",
    height: "100%",
    borderRadius: 8,
  },
  removePhotoButton: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonContainer: {
    flexDirection: "row",
    padding: 24,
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
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: Platform.OS === "ios" ? 34 : 20,
    overflow: "hidden",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "600",
  },
  modalDone: {
    fontSize: 16,
    fontWeight: "600",
  },
  picker: {
    height: 200,
    width: "100%",
    backgroundColor: "transparent",
  },
});
