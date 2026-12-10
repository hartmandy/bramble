import { ScheduleFormStyles } from "@/components/schedule/scheduleFormStyles";
import { ThemeColors } from "@/types/theme";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { EventType, eventTypes } from "@/utils/scheduleOptions";
import { Text, TextInput, TouchableOpacity, View } from "react-native";

interface ScheduleTitleTypeFieldsProps {
  title: string;
  setTitle: React.Dispatch<React.SetStateAction<string>>;
  type: EventType;
  typeLabel: string;
  setShowTypePicker: React.Dispatch<React.SetStateAction<boolean>>;
  colors: ThemeColors;
  styles: ScheduleFormStyles;
}

/** Title input and event-type picker button. */
export function ScheduleTitleTypeFields({
  title,
  setTitle,
  type,
  typeLabel,
  setShowTypePicker,
  colors,
  styles,
}: ScheduleTitleTypeFieldsProps) {
  return (
    <>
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
          {typeLabel}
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
    </>
  );
}
