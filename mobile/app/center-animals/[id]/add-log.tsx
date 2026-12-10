import { UnitConverter } from "@/components/UnitConverter";
import { Colors } from "@/constants/Colors";
import { useAuth } from "@/contexts/AuthContext";
import { useColorScheme } from "@/hooks/useColorScheme";
import { createCenterAnimalLog } from "@/services/database";
import {
  generateCenterAnimalLogPhotoPath,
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

export default function AddCenterAnimalLogScreen() {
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
    feedingAmount: "",
    bathroomHabits: "",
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

  const updateFormData = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleDateChange = (event: any, selectedDate?: Date) => {
    if (Platform.OS === "android") {
      setShowDatePicker(false);
    }
    if (selectedDate) {
      setFormData((prev) => ({ ...prev, date: selectedDate }));
    }
  };

  const handleTimeChange = (event: any, selectedTime?: Date) => {
    if (Platform.OS === "android") {
      setShowTimePicker(false);
    }
    if (selectedTime) {
      setFormData((prev) => ({ ...prev, time: selectedTime }));
    }
  };

  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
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
        mediaTypes: ["images"],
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

  const handleSubmit = async () => {
    if (!user?.centerId || !id) {
      Alert.alert("Error", "Missing required information");
      return;
    }

    if (
      !formData.weight &&
      !formData.feedingAmount &&
      !formData.bathroomHabits &&
      !formData.notes
    ) {
      Alert.alert("Error", "Please fill in at least one field");
      return;
    }

    setLoading(true);
    try {
      const logData: any = {
        centerAnimalId: id as string,
        centerId: user.centerId,
        userId: user.id,
        userName: user.name,
        date: formData.date,
        time: formData.time,
      };

      if (formData.weight) {
        logData.weight = parseFloat(formData.weight);
      }
      if (formData.feedingAmount.trim()) {
        logData.feedingAmount = formData.feedingAmount.trim();
      }
      if (formData.bathroomHabits.trim()) {
        logData.bathroomHabits = formData.bathroomHabits.trim();
      }
      if (formData.medication.trim()) {
        logData.medication = formData.medication.trim();
      }
      if (formData.medicationStrength.trim()) {
        logData.medicationStrength = formData.medicationStrength.trim();
      }

      if (observationPhotos.length > 0) {
        const uploadedPhotoUrls: string[] = [];
        for (const photoUri of observationPhotos) {
          try {
            const path = generateCenterAnimalLogPhotoPath(
              user.centerId,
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

      if (formData.notes.trim()) {
        logData.notes = formData.notes.trim();

        const { parseMentions, findUsersByNames } =
          await import("@/services/notifications");
        const mentionedNames = parseMentions(formData.notes);

        if (mentionedNames.length > 0) {
          const userMap = await findUsersByNames(mentionedNames, user.centerId);
          const mentions = Object.values(userMap);
          if (mentions.length > 0) {
            logData.mentions = mentions;
          }
        }
      }

      await createCenterAnimalLog(logData);
      router.back();

      setTimeout(() => {
        Alert.alert("Success", "Care log added successfully!");
      }, 100);
    } catch (error) {
      console.error("Error creating center animal log:", error);
      Alert.alert("Error", "Failed to add care log. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(date);
  };

  const formatTime = (time: Date) => {
    return new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(time);
  };

  const calculateFivePercent = (weight: string) => {
    const weightNum = parseFloat(weight);
    if (isNaN(weightNum) || weightNum <= 0) return "";
    return (weightNum * 0.05).toFixed(1);
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={100}
    >
      <Stack.Screen options={{ title: "Add Care Log" }} />

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.form}>
          {/* Date and Time Section */}
          <View style={styles.dateTimeSection}>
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
                setFormData((prev) => ({ ...prev, date: new Date(prev.date) }));
                setShowDatePicker(true);
              }}
            >
              <Ionicons name="calendar" size={20} color={colors.tint} />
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
                setFormData((prev) => ({ ...prev, time: new Date(prev.time) }));
                setShowTimePicker(true);
              }}
            >
              <Ionicons name="time" size={20} color={colors.tint} />
              <Text style={[styles.dateTimeText, { color: colors.text }]}>
                {formatTime(formData.time)}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Weight Input */}
          <View style={styles.inputGroup}>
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
          </View>

          {/* Feeding Amount Input */}
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.text }]}>
              Feeding Amount
            </Text>
            <TextInput
              style={[
                styles.input,
                { borderColor: colors.border, color: colors.text },
              ]}
              placeholder="e.g., 5ml formula, 2 crickets, refused food"
              placeholderTextColor={colors.tabIconDefault}
              value={formData.feedingAmount}
              onChangeText={(value) => updateFormData("feedingAmount", value)}
              multiline
            />
            {formData.weight && calculateFivePercent(formData.weight) && (
              <Text style={[styles.percentageHelper, { color: colors.text }]}>
                5% of body weight = {calculateFivePercent(formData.weight)}g
              </Text>
            )}
          </View>

          {/* Bathroom Habits Input */}
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.text }]}>
              Bathroom Habits
            </Text>
            <TextInput
              style={[
                styles.input,
                { borderColor: colors.border, color: colors.text },
              ]}
              placeholder="e.g., normal, diarrhea, constipated, no movement"
              placeholderTextColor={colors.tabIconDefault}
              value={formData.bathroomHabits}
              onChangeText={(value) => updateFormData("bathroomHabits", value)}
              multiline
            />
          </View>

          {/* Medication Input */}
          <View style={styles.inputGroup}>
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

          {/* Medication Strength Input */}
          <View style={styles.inputGroup}>
            <View style={styles.labelRow}>
              <Text style={[styles.label, { color: colors.text }]}>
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

          {/* Observation Photos */}
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.text }]}>
              Observation Photos
            </Text>

            <View style={styles.photoButtonsContainer}>
              <TouchableOpacity
                style={[styles.photoButton, { borderColor: colors.border }]}
                onPress={takePhoto}
              >
                <Ionicons name="camera" size={20} color={colors.tint} />
                <Text style={[styles.photoButtonText, { color: colors.text }]}>
                  Take Photo
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.photoButton, { borderColor: colors.border }]}
                onPress={pickImage}
              >
                <Ionicons name="images" size={20} color={colors.tint} />
                <Text style={[styles.photoButtonText, { color: colors.text }]}>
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

          {/* Notes Input */}
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.text }]}>
              Additional Notes
            </Text>
            <TextInput
              style={[
                styles.textArea,
                { borderColor: colors.border, color: colors.text },
              ]}
              placeholder="Behavioral observations, health concerns, progress notes..."
              placeholderTextColor={colors.tabIconDefault}
              value={formData.notes}
              onChangeText={(value) => updateFormData("notes", value)}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
          </View>

          <TouchableOpacity
            style={[styles.submitButton, { backgroundColor: colors.tint }]}
            onPress={handleSubmit}
            disabled={loading}
          >
            <Text style={styles.submitButtonText}>
              {loading ? "Adding Log..." : "Add Care Log"}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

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
  dateTimeSection: {
    flexDirection: "row",
    gap: 12,
  },
  dateTimeButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderWidth: 1,
    borderRadius: 8,
    gap: 12,
  },
  dateTimeText: {
    fontSize: 16,
    flex: 1,
  },
  inputGroup: {
    gap: 6,
  },
  label: {
    fontSize: 16,
    fontWeight: "600",
  },
  labelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  converterBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 16,
    fontSize: 16,
    minHeight: 50,
  },
  textArea: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 16,
    fontSize: 16,
    minHeight: 100,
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
  },
});
