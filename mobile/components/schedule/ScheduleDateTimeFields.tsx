import { ScheduleFormStyles } from "@/components/schedule/scheduleFormStyles";
import { ThemeColors } from "@/types/theme";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { formatDate, formatTime } from "@/utils/scheduleFormat";
import { Text, TouchableOpacity, View } from "react-native";

interface ScheduleDateTimeFieldsProps {
  date: Date;
  time: Date;
  endTime: Date | undefined;
  setEndTime: React.Dispatch<React.SetStateAction<Date | undefined>>;
  setShowDatePicker: React.Dispatch<React.SetStateAction<boolean>>;
  setShowTimePicker: React.Dispatch<React.SetStateAction<boolean>>;
  setShowEndTimePicker: React.Dispatch<React.SetStateAction<boolean>>;
  colors: ThemeColors;
  styles: ScheduleFormStyles;
}

/** Date, start time and optional end time picker buttons. */
export function ScheduleDateTimeFields({
  date,
  time,
  endTime,
  setEndTime,
  setShowDatePicker,
  setShowTimePicker,
  setShowEndTimePicker,
  colors,
  styles,
}: ScheduleDateTimeFieldsProps) {
  return (
    <>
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
    </>
  );
}
