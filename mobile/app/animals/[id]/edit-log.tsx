import { UnitConverter } from "@/components/UnitConverter";
import { Colors } from "@/constants/Colors";
import { useAuth } from "@/contexts/AuthContext";
import { useColorScheme } from "@/hooks/useColorScheme";
import { getAnimalLogs, updateAnimalLog } from "@/services/database";
import { generatePersonalAnimalLogPhotoPath, uploadImage } from "@/services/storage";
import { Ionicons } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { router, Stack, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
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

export default function EditLogScreen() {
  const { id, logId } = useLocalSearchParams();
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
  const [initialLoading, setInitialLoading] = useState(true);

  const { user } = useAuth();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  useEffect(() => {
    loadLogData();
  }, [logId, user]);

  const loadLogData = async () => {
    if (!user || !id || !logId) return;

    try {
      const logs = await getAnimalLogs(id as string, user.id);
      const currentLog = logs.find((log) => log.id === logId);

      if (currentLog) {
        setFormData({
          date: currentLog.date,
          time: currentLog.time,
          weight: currentLog.weight?.toString() || "",
          bathroomHabits: currentLog.bathroomHabits || "",
          feedingAmount: currentLog.feedingAmount || "",
          medication: currentLog.medication || "",
          medicationStrength: currentLog.medicationStrength || "",
          notes: currentLog.notes || "",
        });
        if (currentLog.observationPhotos) {
          setObservationPhotos(currentLog.observationPhotos);
        }
      } else {
        Alert.alert("Error", "Log not found", [
          { text: "OK", onPress: () => router.back() },
        ]);
      }
    } catch (error) {
      Alert.alert("Error", "Failed to load log data", [
        { text: "OK", onPress: () => router.back() },
      ]);
    } finally {
      setInitialLoading(false);
    }
  };

  const updateFormData = (field: string, value: string | Date) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleDateChange = (event: any, selectedDate?: Date) => {
    if (selectedDate) {
      updateFormData("date", selectedDate);
    }
  };

  const handleTimeChange = (event: any, selectedTime?: Date) => {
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
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        quality: 0.8,
      });

      if (!result.canceled && result.assets) {
        const newPhotos = result.assets.map(asset => asset.uri);
        setObservationPhotos(prev => [...prev, ...newPhotos]);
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
          "Please allow camera access in your device settings to take photos."
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        setObservationPhotos(prev => [...prev, result.assets[0].uri]);
      }
    } catch (error) {
      console.error("Error taking photo:", error);
      Alert.alert("Error", "Failed to take photo");
    }
  };

  const removePhoto = (index: number) => {
    setObservationPhotos(prev => prev.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    // Validate weight if provided
    if (formData.weight.trim()) {
      const weightNum = parseFloat(formData.weight);
      if (isNaN(weightNum) || weightNum <= 0) {
        Alert.alert("Invalid Weight", "Please enter a valid weight.");
        return;
      }
    }

    if (!user || !id || !logId) {
      Alert.alert("Error", "Missing required information");
      return;
    }

    setLoading(true);
    try {
      const updateData: any = {
        date: formData.date,
        time: formData.time,
      };

      // Add optional fields only if they have values
      if (formData.weight.trim()) {
        updateData.weight = parseFloat(formData.weight);
      }
      if (formData.bathroomHabits.trim()) {
        updateData.bathroomHabits = formData.bathroomHabits.trim();
      }
      if (formData.feedingAmount.trim()) {
        updateData.feedingAmount = formData.feedingAmount.trim();
      }
      if (formData.medication.trim()) {
        updateData.medication = formData.medication.trim();
      }
      if (formData.medicationStrength.trim()) {
        updateData.medicationStrength = formData.medicationStrength.trim();
      }
      if (formData.notes.trim()) {
        updateData.notes = formData.notes.trim();
      }

      // Handle observation photos - upload new ones and keep existing URLs
      if (observationPhotos.length > 0) {
        const photoUrls: string[] = [];
        for (const photo of observationPhotos) {
          // Check if it's a local URI (new photo) or existing URL (already uploaded)
          if (photo.startsWith('http://') || photo.startsWith('https://')) {
            // Already uploaded, keep the URL
            photoUrls.push(photo);
          } else {
            // New local photo, upload it
            try {
              const path = generatePersonalAnimalLogPhotoPath(user.id, id as string, photo);
              const downloadUrl = await uploadImage(photo, path);
              photoUrls.push(downloadUrl);
            } catch (uploadError) {
              console.error("Error uploading photo:", uploadError);
              // Continue with other photos even if one fails
            }
          }
        }
        if (photoUrls.length > 0) {
          updateData.observationPhotos = photoUrls;
        }
      }

      await updateAnimalLog(logId as string, updateData);

      // Navigate back to the animal detail page
      router.back();

      // Show success toast or alert after navigation
      setTimeout(() => {
        Alert.alert("Success", "Log entry updated successfully");
      }, 100);
    } catch (error: any) {
      Alert.alert("Error", error.message || "Failed to update log entry");
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
    return (
      <>
        <Stack.Screen
          options={{
            title: "Edit Log Entry",
            headerShown: true,
            headerBackTitle: "Back",
          }}
        />
        <View style={[styles.centered, { backgroundColor: colors.background }]}>
          <ActivityIndicator size="large" color={colors.tint} />
          <Text style={{ color: colors.text, marginTop: 10 }}>
            Loading log data...
          </Text>
        </View>
      </>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: "Edit Log Entry",
          headerShown: true,
          headerBackTitle: "Back",
        }}
      />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View
          style={[styles.container, { backgroundColor: colors.background }]}
        >
          <ScrollView
            style={styles.content}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.section}>
              <Text style={[styles.label, { color: colors.text }]}>
                Date & Time
              </Text>

              <View style={styles.dateTimeContainer}>
                <TouchableOpacity
                  style={[
                    styles.dateTimeButton,
                    { borderColor: colors.border },
                  ]}
                  onPress={() => setShowDatePicker(true)}
                >
                  <Ionicons
                    name="calendar-outline"
                    size={20}
                    color={colors.tabIconDefault}
                  />
                  <Text style={[styles.dateTimeText, { color: colors.text }]}>
                    {formatDate(formData.date)}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.dateTimeButton,
                    { borderColor: colors.border },
                  ]}
                  onPress={() => setShowTimePicker(true)}
                >
                  <Ionicons
                    name="time-outline"
                    size={20}
                    color={colors.tabIconDefault}
                  />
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
                        style={[styles.removePhotoButton, { backgroundColor: colors.tint }]}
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
                {loading ? "Updating..." : "Update Log"}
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
            <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
              <View style={{ backgroundColor: colors.card }}>
                <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
                  <Text style={[styles.modalTitle, { color: colors.text }]}>Select Date</Text>
                  <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                    <Text style={[styles.modalDone, { color: colors.tint }]}>Done</Text>
                  </TouchableOpacity>
                </View>
                <View style={{ backgroundColor: colors.card, paddingVertical: 10 }}>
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
            <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
              <View style={{ backgroundColor: colors.card }}>
                <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
                  <Text style={[styles.modalTitle, { color: colors.text }]}>Select Time</Text>
                  <TouchableOpacity onPress={() => setShowTimePicker(false)}>
                    <Text style={[styles.modalDone, { color: colors.tint }]}>Done</Text>
                  </TouchableOpacity>
                </View>
                <View style={{ backgroundColor: colors.card, paddingVertical: 10 }}>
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
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  content: {
    flex: 1,
    padding: 16,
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
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalBackdrop: {
    flex: 1,
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '600',
  },
  modalDone: {
    fontSize: 17,
    fontWeight: '600',
  },
  picker: {
    height: 200,
  },
});
