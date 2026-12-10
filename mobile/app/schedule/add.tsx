import { AddScheduleDateTimePickers } from "@/components/schedule/AddScheduleDateTimePickers";
import { styles } from "@/components/schedule/AddScheduleEvent.styles";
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
  getAnimals,
  getCenterAnimals,
  updateScheduleEvent,
} from "@/services/database";
import {
  scheduleEventNotification,
  scheduleRecurringEventNotifications,
} from "@/services/scheduleNotifications";
import {
  EventType,
  eventTypes,
  recurrenceOptions,
  reminderOptions,
} from "@/utils/scheduleOptions";
import { router, Stack } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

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
          <ScheduleTitleTypeFields
            title={title}
            setTitle={setTitle}
            type={type}
            typeLabel="Reminder Type"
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
            onPress={handleSubmit}
            disabled={submitting}
          >
            <Text style={styles.submitButtonText}>
              {submitting ? "Creating..." : "Schedule Event"}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <AddScheduleDateTimePickers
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