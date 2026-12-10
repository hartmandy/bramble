import { ScheduleFormStyles } from "@/components/schedule/scheduleFormStyles";
import { ThemeColors } from "@/types/theme";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { recurrenceOptions, reminderOptions } from "@/utils/scheduleOptions";
import { Switch, Text, TextInput, TouchableOpacity, View } from "react-native";

interface ScheduleOptionsFieldsProps {
  description: string;
  setDescription: React.Dispatch<React.SetStateAction<string>>;
  reminderEnabled: boolean;
  setReminderEnabled: React.Dispatch<React.SetStateAction<boolean>>;
  reminderTime: number;
  setShowReminderPicker: React.Dispatch<React.SetStateAction<boolean>>;
  isRecurring: boolean;
  setIsRecurring: React.Dispatch<React.SetStateAction<boolean>>;
  recurrenceFrequency: "daily" | "weekly" | "monthly";
  setShowRecurrencePicker: React.Dispatch<React.SetStateAction<boolean>>;
  recurrenceInterval: number;
  setRecurrenceInterval: React.Dispatch<React.SetStateAction<number>>;
  colors: ThemeColors;
  styles: ScheduleFormStyles;
}

/** Notes input plus reminder and recurrence settings. */
export function ScheduleOptionsFields({
  description,
  setDescription,
  reminderEnabled,
  setReminderEnabled,
  reminderTime,
  setShowReminderPicker,
  isRecurring,
  setIsRecurring,
  recurrenceFrequency,
  setShowRecurrencePicker,
  recurrenceInterval,
  setRecurrenceInterval,
  colors,
  styles,
}: ScheduleOptionsFieldsProps) {
  return (
    <>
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
    </>
  );
}
