import { ScheduleFormStyles } from "@/components/schedule/scheduleFormStyles";
import { ThemeColors } from "@/types/theme";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Text, TouchableOpacity, View } from "react-native";

interface ScheduleAnimalFieldProps {
  selectedAnimal: any;
  setSelectedAnimal: React.Dispatch<React.SetStateAction<any>>;
  setShowAnimalPicker: React.Dispatch<React.SetStateAction<boolean>>;
  colors: ThemeColors;
  styles: ScheduleFormStyles;
}

/** Optional animal selector (render only when animals exist). */
export function ScheduleAnimalField({
  selectedAnimal,
  setSelectedAnimal,
  setShowAnimalPicker,
  colors,
  styles,
}: ScheduleAnimalFieldProps) {
  return (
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
  );
}
