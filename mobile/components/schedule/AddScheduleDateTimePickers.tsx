import { styles } from "@/components/schedule/AddScheduleEvent.styles";
import { ThemeColors } from "@/types/theme";
import DateTimePicker from "@react-native-community/datetimepicker";
import React from "react";
import { Modal, Platform, Text, TouchableOpacity, View } from "react-native";

interface AddScheduleDateTimePickersProps {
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

/** Date/time picker modals (iOS) and inline pickers (Android) for the add screen. */
export function AddScheduleDateTimePickers({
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
}: AddScheduleDateTimePickersProps) {
  return (
    <>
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
    </>
  );
}
