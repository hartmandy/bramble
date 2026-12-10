import { EditScheduleDateTimePickers } from "@/components/schedule/EditScheduleDateTimePickers";
import { styles } from "@/components/schedule/EditScheduleEvent.styles";
import { ScheduleAnimalField } from "@/components/schedule/ScheduleAnimalField";
import { ScheduleDateTimeFields } from "@/components/schedule/ScheduleDateTimeFields";
import { ScheduleOptionsFields } from "@/components/schedule/ScheduleOptionsFields";
import { SchedulePickerModal } from "@/components/schedule/SchedulePickerModal";
import { ScheduleTitleTypeFields } from "@/components/schedule/ScheduleTitleTypeFields";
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
import {
  EventType,
  eventTypes,
  recurrenceOptions,
  reminderOptions,
} from "@/utils/scheduleOptions";
import { Ionicons } from "@expo/vector-icons";
import { router, Stack, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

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


        // Only create instances if none exist
        if (existingInstances.length === 0) {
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
              createdCount++;
            }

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

          <ScheduleTitleTypeFields
            title={title}
            setTitle={setTitle}
            type={type}
            typeLabel="Event Type"
            setShowTypePicker={setShowTypePicker}
            colors={colors}
            styles={styles}
          />

          {/* Animal Selection */}
          {animals.length > 0 && (
            <ScheduleAnimalField
              selectedAnimal={selectedAnimal}
              setSelectedAnimal={setSelectedAnimal}
              setShowAnimalPicker={setShowAnimalPicker}
              colors={colors}
              styles={styles}
            />
          )}

          <ScheduleDateTimeFields
            date={date}
            time={time}
            endTime={endTime}
            setEndTime={setEndTime}
            setShowDatePicker={setShowDatePicker}
            setShowTimePicker={setShowTimePicker}
            setShowEndTimePicker={setShowEndTimePicker}
            colors={colors}
            styles={styles}
          />

          <ScheduleOptionsFields
            description={description}
            setDescription={setDescription}
            reminderEnabled={reminderEnabled}
            setReminderEnabled={setReminderEnabled}
            reminderTime={reminderTime}
            setShowReminderPicker={setShowReminderPicker}
            isRecurring={isRecurring}
            setIsRecurring={setIsRecurring}
            recurrenceFrequency={recurrenceFrequency}
            setShowRecurrencePicker={setShowRecurrencePicker}
            recurrenceInterval={recurrenceInterval}
            setRecurrenceInterval={setRecurrenceInterval}
            colors={colors}
            styles={styles}
          />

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

      <EditScheduleDateTimePickers
        showDatePicker={showDatePicker}
        setShowDatePicker={setShowDatePicker}
        showTimePicker={showTimePicker}
        setShowTimePicker={setShowTimePicker}
        showEndTimePicker={showEndTimePicker}
        setShowEndTimePicker={setShowEndTimePicker}
        date={date}
        setDate={setDate}
        time={time}
        setTime={setTime}
        endTime={endTime}
        setEndTime={setEndTime}
        colorScheme={colorScheme}
        colors={colors}
      />

      {/* Type Picker */}
      <SchedulePickerModal
        visible={showTypePicker}
        onClose={() => setShowTypePicker(false)}
        title="Reminder Type"
        data={eventTypes}
        onSelect={(item) => setType(item.value)}
        keyExtractor={(item) => item.value}
        renderItem={(item) => item.label}
        colors={colors}
      />

      {/* Animal Picker */}
      <SchedulePickerModal
        visible={showAnimalPicker}
        onClose={() => setShowAnimalPicker(false)}
        title="Select Animal"
        data={animals}
        onSelect={(item) => setSelectedAnimal(item)}
        keyExtractor={(item) => item.id}
        renderItem={(item) => `${item.name} (${item.isCenter ? "Center" : "Personal"})`}
        colors={colors}
      />

      {/* Reminder Picker */}
      <SchedulePickerModal
        visible={showReminderPicker}
        onClose={() => setShowReminderPicker(false)}
        title="Reminder Time"
        data={reminderOptions}
        onSelect={(item) => setReminderTime(item.value)}
        keyExtractor={(item) => item.value.toString()}
        renderItem={(item) => item.label}
        colors={colors}
      />

      {/* Recurrence Picker */}
      <SchedulePickerModal
        visible={showRecurrencePicker}
        onClose={() => setShowRecurrencePicker(false)}
        title="Recurrence"
        data={recurrenceOptions}
        onSelect={(item) => setRecurrenceFrequency(item.value)}
        keyExtractor={(item) => item.value}
        renderItem={(item) => item.label}
        colors={colors}
      />
    </KeyboardAvoidingView>
  );
}