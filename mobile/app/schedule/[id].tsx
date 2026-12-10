import { Colors } from "@/constants/Colors";
import { useAuth } from "@/contexts/AuthContext";
import { useColorScheme } from "@/hooks/useColorScheme";
import {
  createScheduleEvent,
  deleteScheduleEvent,
  getAnimals,
  getCenterAnimals,
  getScheduleEvents,
  updateScheduleEvent,
} from "@/services/database";
import {
  cancelAllEventNotifications,
  scheduleEventNotification,
  scheduleRecurringEventNotifications,
} from "@/services/scheduleNotifications";
import { ScheduleEvent } from "@/types/database";
import { Ionicons } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import { router, Stack, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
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

export default function EditScheduleEventScreen() {
  const params = useLocalSearchParams();
  const { id } = params;
  const { user } = useAuth();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const [event, setEvent] = useState<ScheduleEvent | null>(null);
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
  const [completed, setCompleted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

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
    loadEventData();
    loadAnimals();
  }, [id, user]);

  const loadEventData = async () => {
    if (!user || !id) return;

    try {
      const events = await getScheduleEvents(user.id);
      const currentEvent = events.find((e) => e.id === id);

      if (currentEvent) {
        setEvent(currentEvent);
        setTitle(currentEvent.title);
        setDescription(currentEvent.description || "");
        setType(currentEvent.type);
        setDate(currentEvent.date);
        setTime(currentEvent.time);
        setEndTime(currentEvent.endTime);
        setReminderEnabled(currentEvent.reminderEnabled);
        setReminderTime(currentEvent.reminderTime || 15);
        setIsRecurring(currentEvent.isRecurring);
        setCompleted(currentEvent.completed);

        if (currentEvent.recurrence) {
          setRecurrenceFrequency(currentEvent.recurrence.frequency);
          setRecurrenceInterval(currentEvent.recurrence.interval);
        }
      } else {
        Alert.alert("Error", "Event not found");
        router.back();
      }
    } catch (error) {
      console.error("Error loading event:", error);
      Alert.alert("Error", "Failed to load event data");
      router.back();
    } finally {
      setLoading(false);
    }
  };

  const loadAnimals = async () => {
    if (!user) return;
    try {
      let allAnimals: any[] = [];

      // Get personal animals
      const personalAnimals = await getAnimals(user.id);
      allAnimals = [...personalAnimals];

      // Get center animals if user is part of a center
      if (user.centerId) {
        const centerAnimals = await getCenterAnimals(user.centerId);
        allAnimals = [
          ...allAnimals,
          ...centerAnimals.map((a) => ({ ...a, isCenter: true })),
        ];
      }

      setAnimals(allAnimals);

      // Set selected animal if event has one
      if (event) {
        const linkedAnimal = allAnimals.find(
          (a) =>
            (event.animalId && !a.isCenter && a.id === event.animalId) ||
            (event.centerAnimalId &&
              a.isCenter &&
              a.id === event.centerAnimalId),
        );
        if (linkedAnimal) {
          setSelectedAnimal(linkedAnimal);
        }
      }
    } catch (error) {
      console.error("Error loading animals:", error);
    }
  };

  const handleUpdate = async () => {
    if (!user || !id || !title.trim()) {
      Alert.alert("Error", "Please enter a title");
      return;
    }

    // If turning off recurring, ask if user wants to delete future recurring instances
    if (event?.isRecurring && !isRecurring) {
      Alert.alert(
        "Stop Recurring Reminder",
        "Do you want to delete all future recurring instances of this reminder, or just stop this reminder from recurring?",
        [
          {
            text: "Cancel",
            style: "cancel",
            onPress: () => {},
          },
          {
            text: "Keep Future Reminders",
            onPress: () => performUpdate(false),
          },
          {
            text: "Delete Future Reminders",
            style: "destructive",
            onPress: () => performUpdate(true),
          },
        ],
      );
      return;
    }

    performUpdate(false);
  };

  const performUpdate = async (deleteFutureRecurring: boolean) => {
    if (!user || !id || !title.trim()) {
      return;
    }

    setSubmitting(true);
    try {
      // Cancel existing notifications if they exist
      if (event?.notificationIds && event.notificationIds.length > 0) {
        await cancelAllEventNotifications(event.notificationIds);
      }

      const updates: any = {
        title: title.trim(),
        type,
        date,
        time,
        reminderEnabled,
        isRecurring,
        completed,
        notificationIds: [], // Reset notification IDs
      };

      // Only add fields with actual values (Firestore doesn't accept undefined)
      if (endTime) {
        updates.endTime = endTime;
      } else {
        updates.endTime = null; // Clear end time if removed
      }

      if (description.trim()) {
        updates.description = description.trim();
      } else {
        updates.description = ""; // Clear description if empty
      }

      if (reminderEnabled && reminderTime) {
        updates.reminderTime = reminderTime;
      } else {
        updates.reminderTime = null; // Clear reminder time if disabled
      }

      if (isRecurring && recurrenceFrequency && recurrenceInterval) {
        updates.recurrence = {
          frequency: recurrenceFrequency,
          interval: recurrenceInterval,
        };
      } else {
        updates.recurrence = null; // Clear recurrence if turned off
      }

      // Clear any existing animal associations first
      updates.animalId = null;
      updates.centerAnimalId = null;

      // Then set the selected animal if any
      if (selectedAnimal && !selectedAnimal.isCenter) {
        updates.animalId = selectedAnimal.id;
      }
      if (selectedAnimal && selectedAnimal.isCenter) {
        updates.centerAnimalId = selectedAnimal.id;
      }
      if (completed && !event?.completed) {
        updates.completedAt = new Date();
      } else if (event?.completedAt) {
        updates.completedAt = event.completedAt;
      }

      await updateScheduleEvent(id as string, updates);

      // If recurring is enabled, check if instances need to be created
      if (isRecurring && recurrenceFrequency && recurrenceInterval) {
        console.log("Checking if recurring instances need to be created...");

        // Check if instances already exist
        const allEvents = await getScheduleEvents(user.id);
        const currentEventDate = new Date(date);
        const existingInstances = allEvents.filter(
          (e) =>
            e.id !== id && // Don't count the current event
            e.isRecurring && // Must be recurring
            e.isRecurringInstance && // Must be an instance
            e.title === title.trim() && // Same title
            new Date(e.date) > currentEventDate && // In the future
            e.recurrence?.frequency === recurrenceFrequency && // Same frequency
            e.recurrence?.interval === recurrenceInterval, // Same interval
        );

        console.log(
          `Found ${existingInstances.length} existing recurring instances`,
        );

        // Only create instances if none exist
        if (existingInstances.length === 0) {
          console.log("Creating recurring instances...", {
            recurrenceFrequency,
            recurrenceInterval,
          });
          try {
            const numInstances = 12; // Create 12 future instances
            let createdCount = 0;

            for (let i = 1; i <= numInstances; i++) {
              const instanceDate = new Date(date);

              // Calculate the future date based on recurrence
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

              console.log(
                `Creating instance ${i} for date:`,
                instanceDate.toLocaleDateString(),
              );

              // Create a new event instance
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

              const newEventId = await createScheduleEvent(instanceData);
              console.log(`Created instance ${i} with ID:`, newEventId);
              createdCount++;
            }

            console.log(
              `Successfully created ${createdCount} recurring event instances`,
            );
          } catch (error) {
            console.error("Error creating recurring instances:", error);
            Alert.alert(
              "Warning",
              "Event updated but some recurring instances may not have been created. Check console for details.",
            );
          }
        }
      }

      // If requested, delete future recurring instances
      if (deleteFutureRecurring && event?.isRecurring) {
        try {
          const allEvents = await getScheduleEvents(user.id);
          const currentEventDate = new Date(event.date);

          // Find and delete all future events that match this recurring event
          const futureRecurringEvents = allEvents.filter(
            (e) =>
              e.id !== id && // Don't delete the current event
              e.isRecurring && // Must be recurring
              e.title === event.title && // Same title
              new Date(e.date) > currentEventDate && // In the future
              e.recurrence?.frequency === event.recurrence?.frequency && // Same frequency
              e.recurrence?.interval === event.recurrence?.interval, // Same interval
          );

          // Delete each future recurring event
          for (const futureEvent of futureRecurringEvents) {
            await deleteScheduleEvent(futureEvent.id);
          }

          if (futureRecurringEvents.length > 0) {
            console.log(
              `Deleted ${futureRecurringEvents.length} future recurring instances`,
            );
          }
        } catch (error) {
          console.error("Error deleting future recurring events:", error);
          // Continue anyway - the current event was still updated
        }
      }

      // Schedule new notifications if reminder is enabled
      if (reminderEnabled && reminderTime) {
        let notificationIds: string[] = [];

        if (isRecurring && recurrenceFrequency && recurrenceInterval) {
          // Schedule recurring notifications
          const ids = await scheduleRecurringEventNotifications({
            eventId: id as string,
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
        } else {
          // Schedule single notification
          const notificationId = await scheduleEventNotification({
            eventId: id as string,
            title: title.trim(),
            date,
            time,
            reminderMinutes: reminderTime,
            description: description.trim(),
          });
          if (notificationId) {
            notificationIds = [notificationId];
          }
        }

        // Update event with new notification IDs
        if (notificationIds.length > 0) {
          await updateScheduleEvent(id as string, { notificationIds });
        }
      }

      Alert.alert("Success", "Event updated successfully!", [
        {
          text: "OK",
          onPress: () => router.back(),
        },
      ]);
    } catch (error) {
      console.error("Error updating event:", error);
      Alert.alert("Error", "Failed to update event. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    Alert.alert("Delete Event", "Are you sure you want to delete this event?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteScheduleEvent(id as string);
            Alert.alert("Success", "Event deleted successfully!", [
              {
                text: "OK",
                onPress: () => router.back(),
              },
            ]);
          } catch (error) {
            console.error("Error deleting event:", error);
            Alert.alert("Error", "Failed to delete event. Please try again.");
          }
        },
      },
    ]);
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

  if (loading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.tint} />
        <Text style={[styles.loadingText, { color: colors.text }]}>
          Loading event...
        </Text>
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
          title: "Edit Reminder",
          headerBackTitle: "Reminders",
          headerRight: () => (
            <TouchableOpacity
              onPress={handleDelete}
              style={styles.deleteButton}
            >
              <Ionicons name="trash" size={24} color="#F44336" />
            </TouchableOpacity>
          ),
        }}
      />

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.form}>
          {/* Completion Status */}
          <View style={styles.inputGroup}>
            <View style={styles.switchRow}>
              <Text style={[styles.label, { color: colors.text }]}>
                Mark as Completed
              </Text>
              <Switch
                value={completed}
                onValueChange={setCompleted}
                trackColor={{ false: undefined, true: "#486B3D" }}
                ios_backgroundColor={undefined}
              />
            </View>
          </View>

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
              Event Type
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
                    ? `${selectedAnimal.name} (${
                        selectedAnimal.isCenter ? "Center" : "Personal"
                      })`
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
            onPress={handleUpdate}
            disabled={submitting}
          >
            <Text style={styles.submitButtonText}>
              {submitting ? "Updating..." : "Update Event"}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Date Picker */}
      {showDatePicker && (
        <Modal visible={showDatePicker} transparent animationType="slide">
          <View style={styles.datePickerModalOverlay}>
            <View
              style={[
                styles.datePickerModalContent,
                { backgroundColor: colors.background },
              ]}
            >
              <View style={styles.datePickerHeader}>
                <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                  <Text
                    style={[styles.datePickerButton, { color: colors.accent }]}
                  >
                    Cancel
                  </Text>
                </TouchableOpacity>
                <Text style={[styles.datePickerTitle, { color: colors.text }]}>
                  Select Date
                </Text>
                <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                  <Text
                    style={[styles.datePickerButton, { color: colors.tint }]}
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
                textColor={colors.text}
                onChange={(event, selectedDate) => {
                  if (selectedDate) setDate(selectedDate);
                }}
              />
            </View>
          </View>
        </Modal>
      )}

      {/* Time Picker */}
      {showTimePicker && (
        <Modal visible={showTimePicker} transparent animationType="slide">
          <View style={styles.datePickerModalOverlay}>
            <View
              style={[
                styles.datePickerModalContent,
                { backgroundColor: colors.background },
              ]}
            >
              <View style={styles.datePickerHeader}>
                <TouchableOpacity onPress={() => setShowTimePicker(false)}>
                  <Text
                    style={[styles.datePickerButton, { color: colors.accent }]}
                  >
                    Cancel
                  </Text>
                </TouchableOpacity>
                <Text style={[styles.datePickerTitle, { color: colors.text }]}>
                  Select Time
                </Text>
                <TouchableOpacity onPress={() => setShowTimePicker(false)}>
                  <Text
                    style={[styles.datePickerButton, { color: colors.tint }]}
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
                textColor={colors.text}
                onChange={(event, selectedTime) => {
                  if (selectedTime) setTime(selectedTime);
                }}
              />
            </View>
          </View>
        </Modal>
      )}

      {/* End Time Picker */}
      {showEndTimePicker && (
        <Modal visible={showEndTimePicker} transparent animationType="slide">
          <View style={styles.datePickerModalOverlay}>
            <View
              style={[
                styles.datePickerModalContent,
                { backgroundColor: colors.background },
              ]}
            >
              <View style={styles.datePickerHeader}>
                <TouchableOpacity onPress={() => setShowEndTimePicker(false)}>
                  <Text
                    style={[styles.datePickerButton, { color: colors.accent }]}
                  >
                    Cancel
                  </Text>
                </TouchableOpacity>
                <Text style={[styles.datePickerTitle, { color: colors.text }]}>
                  Select End Time
                </Text>
                <TouchableOpacity onPress={() => setShowEndTimePicker(false)}>
                  <Text
                    style={[styles.datePickerButton, { color: colors.tint }]}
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
                textColor={colors.text}
                onChange={(event, selectedTime) => {
                  if (selectedTime) setEndTime(selectedTime);
                }}
              />
            </View>
          </View>
        </Modal>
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
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 16,
  },
  loadingText: {
    fontSize: 16,
    fontWeight: "500",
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
    flex: 1,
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
  deleteButton: {
    padding: 8,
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
