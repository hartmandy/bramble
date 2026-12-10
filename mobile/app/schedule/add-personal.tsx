import { Colors } from "@/constants/Colors";
import { useAuth } from "@/contexts/AuthContext";
import { useColorScheme } from "@/hooks/useColorScheme";
import { createScheduleEvent } from "@/services/database";
import { Ionicons } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import { router, Stack } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export default function AddPersonalEventScreen() {
  const { user } = useAuth();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const [title, setTitle] = useState("");
  const [date, setDate] = useState(new Date());
  const [time, setTime] = useState(new Date());
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Date/time picker state
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  const handleSubmit = async () => {
    if (!title.trim()) {
      Alert.alert("Error", "Please enter a title");
      return;
    }

    if (!user) {
      Alert.alert("Error", "User not found");
      return;
    }

    setSubmitting(true);

    try {
      await createScheduleEvent({
        userId: user.id,
        title: title.trim(),
        type: "custom",
        date,
        time,
        reminderEnabled,
        isRecurring: false,
        isRecurringInstance: false,
        completed: false,
      });

      Alert.alert("Success", "Event created successfully", [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (error) {
      console.error("Error creating event:", error);
      Alert.alert("Error", "Failed to create event");
    } finally {
      setSubmitting(false);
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

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <Stack.Screen
        options={{
          title: "Add Reminder",
          headerStyle: { backgroundColor: colors.tint },
          headerTintColor: "#FFFFFF",
        }}
      />

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Title Section */}
        <View
          style={[
            styles.section,
            { backgroundColor: colors.background, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Reminder Details
          </Text>

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.text }]}>Title</Text>
            <TextInput
              style={[
                styles.textInput,
                { color: colors.text, borderColor: colors.border },
              ]}
              value={title}
              onChangeText={setTitle}
              placeholder="e.g., Feed baby squirrels"
              placeholderTextColor={colors.tabIconDefault}
              maxLength={100}
            />
          </View>
        </View>

        {/* Date & Time Section */}
        <View
          style={[
            styles.section,
            { backgroundColor: colors.background, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            When
          </Text>

          <TouchableOpacity
            style={[styles.dateTimeButton, { borderColor: colors.border }]}
            onPress={() => setShowDatePicker(true)}
          >
            <View style={styles.dateTimeContent}>
              <Ionicons name="calendar-outline" size={20} color={colors.tint} />
              <View style={styles.dateTimeText}>
                <Text
                  style={[
                    styles.dateTimeLabel,
                    { color: colors.tabIconDefault },
                  ]}
                >
                  Date
                </Text>
                <Text style={[styles.dateTimeValue, { color: colors.text }]}>
                  {formatDate(date)}
                </Text>
              </View>
            </View>
            <Ionicons
              name="chevron-forward"
              size={20}
              color={colors.tabIconDefault}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.dateTimeButton, { borderColor: colors.border }]}
            onPress={() => setShowTimePicker(true)}
          >
            <View style={styles.dateTimeContent}>
              <Ionicons name="time-outline" size={20} color={colors.tint} />
              <View style={styles.dateTimeText}>
                <Text
                  style={[
                    styles.dateTimeLabel,
                    { color: colors.tabIconDefault },
                  ]}
                >
                  Time
                </Text>
                <Text style={[styles.dateTimeValue, { color: colors.text }]}>
                  {formatTime(time)}
                </Text>
              </View>
            </View>
            <Ionicons
              name="chevron-forward"
              size={20}
              color={colors.tabIconDefault}
            />
          </TouchableOpacity>
        </View>

        {/* Reminder Section */}
        <View
          style={[
            styles.section,
            { backgroundColor: colors.background, borderColor: colors.border },
          ]}
        >
          <View style={styles.switchRow}>
            <View style={styles.switchLabel}>
              <Ionicons
                name="notifications-outline"
                size={20}
                color={colors.tint}
              />
              <Text style={[styles.label, { color: colors.text }]}>
                Reminder
              </Text>
            </View>
            <Switch
              value={reminderEnabled}
              onValueChange={setReminderEnabled}
              trackColor={{ false: colors.border, true: colors.tint }}
              thumbColor="#fff"
            />
          </View>
        </View>

        {/* Create Button */}
        <TouchableOpacity
          style={[
            styles.createButton,
            { backgroundColor: colors.tint },
            (!title.trim() || submitting) && styles.createButtonDisabled,
          ]}
          onPress={handleSubmit}
          disabled={!title.trim() || submitting}
        >
          <Text style={styles.createButtonText}>
            {submitting ? "Creating..." : "Create Event"}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Date Picker Modal for iOS */}
      {showDatePicker && Platform.OS === "ios" && (
        <View style={styles.pickerModal}>
          <View style={styles.pickerHeader}>
            <TouchableOpacity onPress={() => setShowDatePicker(false)}>
              <Text style={[styles.pickerButton, { color: "#FF3B30" }]}>
                Cancel
              </Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setShowDatePicker(false)}>
              <Text style={[styles.pickerButton, { color: colors.tint }]}>
                Done
              </Text>
            </TouchableOpacity>
          </View>
          <DateTimePicker
            value={date}
            mode="date"
            display="spinner"
            onChange={(event, selectedDate) => {
              if (selectedDate) {
                setDate(selectedDate);
              }
            }}
          />
        </View>
      )}

      {/* Time Picker Modal for iOS */}
      {showTimePicker && Platform.OS === "ios" && (
        <View style={styles.pickerModal}>
          <View style={styles.pickerHeader}>
            <TouchableOpacity onPress={() => setShowTimePicker(false)}>
              <Text style={[styles.pickerButton, { color: "#FF3B30" }]}>
                Cancel
              </Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setShowTimePicker(false)}>
              <Text style={[styles.pickerButton, { color: colors.tint }]}>
                Done
              </Text>
            </TouchableOpacity>
          </View>
          <DateTimePicker
            value={time}
            mode="time"
            display="spinner"
            onChange={(event, selectedTime) => {
              if (selectedTime) {
                setTime(selectedTime);
              }
            }}
          />
        </View>
      )}

      {/* Android Date Picker Modal */}
      {showDatePicker && Platform.OS === "android" && (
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
                    value={date}
                    mode="date"
                    display="spinner"
                    onChange={(event, selectedDate) => {
                      if (selectedDate) {
                        setDate(selectedDate);
                      }
                    }}
                    themeVariant={colorScheme}
                    textColor={colors.text}
                    style={styles.picker}
                  />
                </View>
              </View>
            </View>
          </View>
        </Modal>
      )}

      {/* Android Time Picker Modal */}
      {showTimePicker && Platform.OS === "android" && (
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
                    value={time}
                    mode="time"
                    display="spinner"
                    onChange={(event, selectedTime) => {
                      if (selectedTime) {
                        setTime(selectedTime);
                      }
                    }}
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
      )}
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
  section: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 16,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 16,
    fontWeight: "500",
    marginBottom: 8,
  },
  textInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  dateTimeButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
  },
  dateTimeContent: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  dateTimeText: {
    marginLeft: 12,
    flex: 1,
  },
  dateTimeLabel: {
    fontSize: 14,
    marginBottom: 2,
  },
  dateTimeValue: {
    fontSize: 16,
    fontWeight: "500",
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  switchLabel: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  createButton: {
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    marginTop: 24,
  },
  createButtonDisabled: {
    opacity: 0.5,
  },
  createButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
  pickerModal: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "white",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 5,
  },
  pickerHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E0E0E0",
  },
  pickerButton: {
    fontSize: 17,
    fontWeight: "600",
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  modalBackdrop: {
    flex: 1,
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    overflow: "hidden",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: "600",
  },
  modalDone: {
    fontSize: 17,
    fontWeight: "600",
  },
  picker: {
    height: 200,
  },
});
