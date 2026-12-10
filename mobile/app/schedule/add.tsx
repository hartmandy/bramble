import { Colors } from "@/constants/Colors";
import { useAuth } from "@/contexts/AuthContext";
import { useColorScheme } from "@/hooks/useColorScheme";
import {
  createScheduleEvent,
  getAnimals,
  getCenterAnimals,
  updateScheduleEvent,
} from "@/services/database";
import {
  scheduleEventNotification,
  scheduleRecurringEventNotifications,
} from "@/services/scheduleNotifications";
import { ScheduleEvent } from "@/types/database";
import { Ionicons } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import { router, Stack } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Alert,
  FlatList,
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

type EventType = ScheduleEvent["type"];

export default function AddScheduleEventScreen() {
  const { user } = useAuth();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<EventType>("feeding");
  const [date, setDate] = useState(new Date());
  const [time, setTime] = useState(new Date());
  const [endTime, setEndTime] = useState<Date | undefined>();
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [reminderTime, setReminderTime] = useState(15);
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurrenceFrequency, setRecurrenceFrequency] = useState<
    "daily" | "weekly" | "monthly"
  >("daily");
  const [recurrenceInterval, setRecurrenceInterval] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  // Animal selection
  const [animals, setAnimals] = useState<any[]>([]);
  const [selectedAnimal, setSelectedAnimal] = useState<any>(null);
  const [showAnimalPicker, setShowAnimalPicker] = useState(false);

  // Date/time picker state
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [showEndTimePicker, setShowEndTimePicker] = useState(false);
  const [showTypePicker, setShowTypePicker] = useState(false);
  const [showReminderPicker, setShowReminderPicker] = useState(false);
  const [showRecurrencePicker, setShowRecurrencePicker] = useState(false);

  const eventTypes: { value: EventType; label: string; icon: string }[] = [
    { value: "feeding", label: "Feeding", icon: "restaurant" },
    { value: "medication", label: "Medication", icon: "medical" },
    { value: "cleaning", label: "Cleaning", icon: "brush" },
    { value: "exercise", label: "Exercise", icon: "walk" },
    { value: "appointment", label: "Appointment", icon: "calendar" },
    { value: "custom", label: "Custom", icon: "create" },
  ];

  const reminderOptions = [
    { value: 5, label: "5 minutes before" },
    { value: 10, label: "10 minutes before" },
    { value: 15, label: "15 minutes before" },
    { value: 30, label: "30 minutes before" },
    { value: 60, label: "1 hour before" },
  ];

  const recurrenceOptions = [
    { value: "daily", label: "Daily" },
    { value: "weekly", label: "Weekly" },
    { value: "monthly", label: "Monthly" },
  ];

  useEffect(() => {
    loadAnimals();
  }, [user]);

  const loadAnimals = async () => {
    if (!user) return;
    try {
      let allAnimals: any[] = [];

      const personalAnimals = await getAnimals(user.id);
      allAnimals = [...personalAnimals];

      if (user.centerId) {
        const centerAnimals = await getCenterAnimals(user.centerId);
        allAnimals = [
          ...allAnimals,
          ...centerAnimals.map((a) => ({ ...a, isCenter: true })),
        ];
      }

      setAnimals(allAnimals);
    } catch (error) {
      console.error("Error loading animals:", error);
    }
  };

  const handleSubmit = async () => {
    if (!user || !title.trim()) {
      Alert.alert("Error", "Please enter a title");
      return;
    }

    setSubmitting(true);
    try {
      const eventData: any = {
        userId: user.id,
        title: title.trim(),
        type,
        date,
        time,
        reminderEnabled,
        isRecurring,
        isRecurringInstance: false,
        completed: false,
      };

      if (endTime) {
        eventData.endTime = endTime;
      }
      if (description.trim()) {
        eventData.description = description.trim();
      }
      if (reminderEnabled && reminderTime) {
        eventData.reminderTime = reminderTime;
      }
      if (isRecurring && recurrenceFrequency && recurrenceInterval) {
        eventData.recurrence = {
          frequency: recurrenceFrequency,
          interval: recurrenceInterval,
        };
      }
      if (selectedAnimal && !selectedAnimal.isCenter) {
        eventData.animalId = selectedAnimal.id;
      }
      if (selectedAnimal && selectedAnimal.isCenter) {
        eventData.centerAnimalId = selectedAnimal.id;
      }

      const eventId = await createScheduleEvent(eventData);

      if (isRecurring && recurrenceFrequency && recurrenceInterval) {
        try {
          const numInstances = 12;

          for (let i = 1; i <= numInstances; i++) {
            const instanceDate = new Date(date);

            switch (recurrenceFrequency) {
              case "daily":
                instanceDate.setDate(
                  instanceDate.getDate() + i * recurrenceInterval,
                );
                break;
              case "weekly":
                instanceDate.setDate(
                  instanceDate.getDate() + i * 7 * recurrenceInterval,
                );
                break;
              case "monthly":
                instanceDate.setMonth(
                  instanceDate.getMonth() + i * recurrenceInterval,
                );
                break;
            }

            const instanceData: any = {
              userId: user.id,
              title: title.trim(),
              type,
              date: instanceDate,
              time,
              reminderEnabled,
              isRecurring: true,
              isRecurringInstance: true,
              completed: false,
              recurrence: {
                frequency: recurrenceFrequency,
                interval: recurrenceInterval,
              },
            };

            if (endTime) instanceData.endTime = endTime;
            if (description.trim())
              instanceData.description = description.trim();
            if (reminderEnabled && reminderTime)
              instanceData.reminderTime = reminderTime;
            if (selectedAnimal && !selectedAnimal.isCenter)
              instanceData.animalId = selectedAnimal.id;
            if (selectedAnimal && selectedAnimal.isCenter)
              instanceData.centerAnimalId = selectedAnimal.id;

            await createScheduleEvent(instanceData);
          }

          console.log(`Created ${numInstances} recurring event instances`);
        } catch (error) {
          console.error("Error creating recurring instances:", error);
        }
      }

      let notificationMessage = "Event scheduled successfully!";
      if (reminderEnabled && reminderTime) {
        let notificationIds: string[] = [];

        if (isRecurring && recurrenceFrequency && recurrenceInterval) {
          const ids = await scheduleRecurringEventNotifications({
            eventId,
            title: title.trim(),
            date,
            time,
            reminderMinutes: reminderTime,
            description: description.trim(),
            recurrence: {
              frequency: recurrenceFrequency,
              interval: recurrenceInterval,
            },
          });
          notificationIds = ids;
          if (ids.length > 0) {
            notificationMessage = `Event and ${ids.length} reminders scheduled successfully!`;
          } else {
            notificationMessage =
              "Event scheduled, but reminders could not be scheduled (check console for details).";
          }
        } else {
          const notificationId = await scheduleEventNotification({
            eventId,
            title: title.trim(),
            date,
            time,
            reminderMinutes: reminderTime,
            description: description.trim(),
          });
          if (notificationId) {
            notificationIds = [notificationId];
            const eventDateTime = new Date(
              date.getFullYear(),
              date.getMonth(),
              date.getDate(),
              time.getHours(),
              time.getMinutes(),
              0,
              0,
            );
            const reminderDateTime = new Date(
              eventDateTime.getTime() - reminderTime * 60 * 1000,
            );
            notificationMessage = `Event scheduled with reminder at ${reminderDateTime.toLocaleString(
              "en-US",
              {
                month: "short",
                day: "numeric",
                hour: "numeric",
                minute: "2-digit",
                hour12: true,
              },
            )}!`;
          } else {
            notificationMessage =
              "Event scheduled, but reminder could not be scheduled (may be in the past).";
          }
        }

        if (notificationIds.length > 0) {
          await updateScheduleEvent(eventId, { notificationIds });
        }
      }

      Alert.alert("Success", notificationMessage, [
        {
          text: "OK",
          onPress: () => router.back(),
        },
      ]);
    } catch (error) {
      console.error("Error creating event:", error);
      Alert.alert("Error", "Failed to create event. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  };

  const renderPicker = (
    visible: boolean,
    onClose: () => void,
    title: string,
    data: any[],
    onSelect: (item: any) => void,
    keyExtractor: (item: any) => string,
    renderItem: (item: any) => string,
  ) => (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.modalOverlay}>
        <View
          style={[styles.modalContent, { backgroundColor: colors.background }]}
        >
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              {title}
            </Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={colors.text} />
            </TouchableOpacity>
          </View>
          <FlatList
            data={data}
            keyExtractor={keyExtractor}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[
                  styles.pickerItem,
                  { borderBottomColor: colors.border },
                ]}
                onPress={() => {
                  onSelect(item);
                  onClose();
                }}
              >
                <Text style={[styles.pickerItemText, { color: colors.text }]}>
                  {renderItem(item)}
                </Text>
              </TouchableOpacity>
            )}
          />
        </View>
      </View>
    </Modal>
  );

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <Stack.Screen
        options={{
          title: "Schedule Reminder",
          headerBackTitle: "Reminders",
        }}
      />

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.form}>
          {/* Title */}
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.text }]}>Title *</Text>
            <TextInput
              style={[
                styles.input,
                { borderColor: colors.border, color: colors.text },
              ]}
              placeholder="e.g., Morning feeding, Medicine dose"
              placeholderTextColor={colors.tabIconDefault}
              value={title}
              onChangeText={setTitle}
              maxLength={100}
            />
          </View>

          {/* Event Type */}
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.text }]}>
              Reminder Type
            </Text>
            <TouchableOpacity
              style={[
                styles.input,
                styles.pickerButton,
                { borderColor: colors.border },
              ]}
              onPress={() => setShowTypePicker(true)}
            >
              <View style={styles.pickerContent}>
                <Ionicons
                  name={eventTypes.find((t) => t.value === type)?.icon as any}
                  size={20}
                  color={colors.text}
                />
                <Text style={[styles.pickerText, { color: colors.text }]}>
                  {eventTypes.find((t) => t.value === type)?.label}
                </Text>
              </View>
              <Ionicons
                name="chevron-down"
                size={20}
                color={colors.tabIconDefault}
              />
            </TouchableOpacity>
          </View>

          {/* Animal Selection */}
          {animals.length > 0 && (
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.text }]}>
                Animal (Optional)
              </Text>
              <TouchableOpacity
                style={[
                  styles.input,
                  styles.pickerButton,
                  { borderColor: colors.border },
                ]}
                onPress={() => setShowAnimalPicker(true)}
              >
                <Text
                  style={[
                    styles.pickerText,
                    {
                      color: selectedAnimal
                        ? colors.text
                        : colors.tabIconDefault,
                    },
                  ]}
                >
                  {selectedAnimal
                    ? `${selectedAnimal.name} (${selectedAnimal.isCenter ? "Center" : "Personal"})`
                    : "Select an animal"}
                </Text>
                <Ionicons
                  name="chevron-down"
                  size={20}
                  color={colors.tabIconDefault}
                />
              </TouchableOpacity>
              {selectedAnimal && (
                <TouchableOpacity
                  style={styles.clearButton}
                  onPress={() => setSelectedAnimal(null)}
                >
                  <Text
                    style={[styles.clearButtonText, { color: colors.accent }]}
                  >
                    Clear selection
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* Date */}
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.text }]}>Date *</Text>
            <TouchableOpacity
              style={[
                styles.input,
                styles.pickerButton,
                { borderColor: colors.border },
              ]}
              onPress={() => setShowDatePicker(true)}
            >
              <Text style={[styles.pickerText, { color: colors.text }]}>
                {formatDate(date)}
              </Text>
              <Ionicons
                name="calendar"
                size={20}
                color={colors.tabIconDefault}
              />
            </TouchableOpacity>
          </View>

          {/* Time */}
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.text }]}>
              Start Time *
            </Text>
            <TouchableOpacity
              style={[
                styles.input,
                styles.pickerButton,
                { borderColor: colors.border },
              ]}
              onPress={() => setShowTimePicker(true)}
            >
              <Text style={[styles.pickerText, { color: colors.text }]}>
                {formatTime(time)}
              </Text>
              <Ionicons name="time" size={20} color={colors.tabIconDefault} />
            </TouchableOpacity>
          </View>

          {/* End Time (Optional) */}
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.text }]}>
              End Time (Optional)
            </Text>
            <TouchableOpacity
              style={[
                styles.input,
                styles.pickerButton,
                { borderColor: colors.border },
              ]}
              onPress={() => setShowEndTimePicker(true)}
            >
              <Text
                style={[
                  styles.pickerText,
                  { color: endTime ? colors.text : colors.tabIconDefault },
                ]}
              >
                {endTime ? formatTime(endTime) : "No end time set"}
              </Text>
              <Ionicons name="time" size={20} color={colors.tabIconDefault} />
            </TouchableOpacity>
            {endTime && (
              <TouchableOpacity
                style={styles.clearButton}
                onPress={() => setEndTime(undefined)}
              >
                <Text
                  style={[styles.clearButtonText, { color: colors.accent }]}
                >
                  Clear end time
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Description */}
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.text }]}>Notes</Text>
            <TextInput
              style={[
                styles.input,
                styles.textArea,
                { borderColor: colors.border, color: colors.text },
              ]}
              placeholder="Additional notes or instructions..."
              placeholderTextColor={colors.tabIconDefault}
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={3}
              maxLength={500}
            />
          </View>

          {/* Reminder */}
          <View style={styles.inputGroup}>
            <View style={styles.switchRow}>
              <Text style={[styles.label, { color: colors.text }]}>
                Reminder
              </Text>
              <Switch
                value={reminderEnabled}
                onValueChange={setReminderEnabled}
                trackColor={{ false: undefined, true: "#486B3D" }}
                ios_backgroundColor={undefined}
              />
            </View>
            {reminderEnabled && (
              <TouchableOpacity
                style={[
                  styles.input,
                  styles.pickerButton,
                  { borderColor: colors.border },
                ]}
                onPress={() => setShowReminderPicker(true)}
              >
                <Text style={[styles.pickerText, { color: colors.text }]}>
                  {reminderOptions.find((r) => r.value === reminderTime)?.label}
                </Text>
                <Ionicons
                  name="chevron-down"
                  size={20}
                  color={colors.tabIconDefault}
                />
              </TouchableOpacity>
            )}
          </View>

          {/* Recurring */}
          <View style={styles.inputGroup}>
            <View style={styles.switchRow}>
              <Text style={[styles.label, { color: colors.text }]}>
                Recurring Event
              </Text>
              <Switch
                value={isRecurring}
                onValueChange={setIsRecurring}
                trackColor={{ false: undefined, true: "#486B3D" }}
                ios_backgroundColor={undefined}
              />
            </View>
            {isRecurring && (
              <>
                <TouchableOpacity
                  style={[
                    styles.input,
                    styles.pickerButton,
                    { borderColor: colors.border },
                  ]}
                  onPress={() => setShowRecurrencePicker(true)}
                >
                  <Text style={[styles.pickerText, { color: colors.text }]}>
                    {
                      recurrenceOptions.find(
                        (r) => r.value === recurrenceFrequency,
                      )?.label
                    }
                  </Text>
                  <Ionicons
                    name="chevron-down"
                    size={20}
                    color={colors.tabIconDefault}
                  />
                </TouchableOpacity>
                <View style={styles.intervalRow}>
                  <Text style={[styles.label, { color: colors.text }]}>
                    Every
                  </Text>
                  <TextInput
                    style={[
                      styles.intervalInput,
                      { borderColor: colors.border, color: colors.text },
                    ]}
                    value={recurrenceInterval.toString()}
                    onChangeText={(text) => {
                      const num = parseInt(text) || 1;
                      setRecurrenceInterval(Math.max(1, Math.min(30, num)));
                    }}
                    keyboardType="numeric"
                    maxLength={2}
                  />
                  <Text style={[styles.label, { color: colors.text }]}>
                    {recurrenceFrequency === "daily" &&
                      (recurrenceInterval === 1 ? "day" : "days")}
                    {recurrenceFrequency === "weekly" &&
                      (recurrenceInterval === 1 ? "week" : "weeks")}
                    {recurrenceFrequency === "monthly" &&
                      (recurrenceInterval === 1 ? "month" : "months")}
                  </Text>
                </View>
              </>
            )}
          </View>

          {/* Submit Button */}
          <TouchableOpacity
            style={[styles.submitButton, { backgroundColor: colors.tint }]}
            onPress={handleSubmit}
            disabled={submitting}
          >
            <Text style={styles.submitButtonText}>
              {submitting ? "Creating..." : "Schedule Event"}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Date Picker */}
      {showDatePicker && Platform.OS === "ios" && (
        <Modal visible={true} transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <View
              style={[
                styles.pickerModalContent,
                { backgroundColor: colors.background },
              ]}
            >
              <View style={styles.pickerHeader}>
                <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                  <Text
                    style={[styles.pickerDoneButton, { color: colors.tint }]}
                  >
                    Done
                  </Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                value={date}
                mode="date"
                display="spinner"
                themeVariant={colorScheme}
                onChange={(event, selectedDate) => {
                  if (selectedDate) {
                    setDate(selectedDate);
                  }
                }}
              />
            </View>
          </View>
        </Modal>
      )}
      {showDatePicker && Platform.OS === "android" && (
        <DateTimePicker
          value={date}
          mode="date"
          display="default"
          onChange={(event, selectedDate) => {
            setShowDatePicker(false);
            if (event.type === "set" && selectedDate) {
              setDate(selectedDate);
            }
          }}
        />
      )}

      {/* Time Picker */}
      {showTimePicker && Platform.OS === "ios" && (
        <Modal visible={true} transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <View
              style={[
                styles.pickerModalContent,
                { backgroundColor: colors.background },
              ]}
            >
              <View style={styles.pickerHeader}>
                <TouchableOpacity onPress={() => setShowTimePicker(false)}>
                  <Text
                    style={[styles.pickerDoneButton, { color: colors.tint }]}
                  >
                    Done
                  </Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                value={time}
                mode="time"
                display="spinner"
                themeVariant={colorScheme}
                onChange={(event, selectedTime) => {
                  if (selectedTime) {
                    setTime(selectedTime);
                  }
                }}
              />
            </View>
          </View>
        </Modal>
      )}
      {showTimePicker && Platform.OS === "android" && (
        <DateTimePicker
          value={time}
          mode="time"
          display="default"
          onChange={(event, selectedTime) => {
            setShowTimePicker(false);
            if (event.type === "set" && selectedTime) {
              setTime(selectedTime);
            }
          }}
        />
      )}

      {/* End Time Picker */}
      {showEndTimePicker && Platform.OS === "ios" && (
        <Modal visible={true} transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <View
              style={[
                styles.pickerModalContent,
                { backgroundColor: colors.background },
              ]}
            >
              <View style={styles.pickerHeader}>
                <TouchableOpacity onPress={() => setShowEndTimePicker(false)}>
                  <Text
                    style={[styles.pickerDoneButton, { color: colors.tint }]}
                  >
                    Done
                  </Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                value={endTime || new Date()}
                mode="time"
                display="spinner"
                themeVariant={colorScheme}
                onChange={(event, selectedTime) => {
                  if (selectedTime) {
                    setEndTime(selectedTime);
                  }
                }}
              />
            </View>
          </View>
        </Modal>
      )}
      {showEndTimePicker && Platform.OS === "android" && (
        <DateTimePicker
          value={endTime || new Date()}
          mode="time"
          display="default"
          onChange={(event, selectedTime) => {
            setShowEndTimePicker(false);
            if (event.type === "set" && selectedTime) {
              setEndTime(selectedTime);
            }
          }}
        />
      )}

      {/* Type Picker */}
      {renderPicker(
        showTypePicker,
        () => setShowTypePicker(false),
        "Reminder Type",
        eventTypes,
        (item) => setType(item.value),
        (item) => item.value,
        (item) => item.label,
      )}

      {/* Animal Picker */}
      {renderPicker(
        showAnimalPicker,
        () => setShowAnimalPicker(false),
        "Select Animal",
        animals,
        (item) => setSelectedAnimal(item),
        (item) => item.id,
        (item) => `${item.name} (${item.isCenter ? "Center" : "Personal"})`,
      )}

      {/* Reminder Picker */}
      {renderPicker(
        showReminderPicker,
        () => setShowReminderPicker(false),
        "Reminder Time",
        reminderOptions,
        (item) => setReminderTime(item.value),
        (item) => item.value.toString(),
        (item) => item.label,
      )}

      {/* Recurrence Picker */}
      {renderPicker(
        showRecurrencePicker,
        () => setShowRecurrencePicker(false),
        "Recurrence",
        recurrenceOptions,
        (item) => setRecurrenceFrequency(item.value),
        (item) => item.value,
        (item) => item.label,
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
  textArea: {
    minHeight: 80,
    textAlignVertical: "top",
  },
  pickerButton: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  pickerContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  pickerText: {
    fontSize: 16,
  },
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 4,
  },
  intervalRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  intervalInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 8,
    fontSize: 16,
    width: 60,
    textAlign: "center",
  },
  clearButton: {
    alignSelf: "flex-start",
    marginTop: 4,
  },
  clearButtonText: {
    fontSize: 14,
    fontWeight: "500",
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
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: "70%",
    paddingBottom: 34,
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
  pickerModalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 20,
  },
  pickerHeader: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#ddd",
  },
  pickerDoneButton: {
    fontSize: 17,
    fontWeight: "600",
  },
  pickerItem: {
    padding: 16,
    borderBottomWidth: 1,
  },
  pickerItemText: {
    fontSize: 16,
  },
  datePickerModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  datePickerModalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 20,
  },
  datePickerHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#333",
  },
  datePickerTitle: {
    fontSize: 18,
    fontWeight: "600",
  },
  datePickerButton: {
    fontSize: 16,
    fontWeight: "500",
  },
});
