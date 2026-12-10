import { styles } from "@/components/schedule/EditScheduleEvent.styles";
import { ThemeColors } from "@/types/theme";
import DateTimePicker from "@react-native-community/datetimepicker";
import React from "react";
import { Modal, Text, TouchableOpacity, View } from "react-native";

interface EditScheduleDateTimePickersProps {
  showDatePicker: boolean;
  setShowDatePicker: React.Dispatch<React.SetStateAction<boolean>>;
  showTimePicker: boolean;
  setShowTimePicker: React.Dispatch<React.SetStateAction<boolean>>;
  showEndTimePicker: boolean;
  setShowEndTimePicker: React.Dispatch<React.SetStateAction<boolean>>;
  date: Date;
  setDate: React.Dispatch<React.SetStateAction<Date>>;
  time: Date;
  setTime: React.Dispatch<React.SetStateAction<Date>>;
  endTime: Date | undefined;
  setEndTime: React.Dispatch<React.SetStateAction<Date | undefined>>;
  colorScheme: "light" | "dark";
  colors: ThemeColors;
}

/** Date/time picker modals for the edit screen. */
export function EditScheduleDateTimePickers({
  showDatePicker,
  setShowDatePicker,
  showTimePicker,
  setShowTimePicker,
  showEndTimePicker,
  setShowEndTimePicker,
  date,
  setDate,
  time,
  setTime,
  endTime,
  setEndTime,
  colorScheme,
  colors,
}: EditScheduleDateTimePickersProps) {
  return (
    <>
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
    </>
  );
}
