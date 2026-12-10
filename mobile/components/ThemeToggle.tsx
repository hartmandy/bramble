import { Colors } from "@/constants/Colors";
import { useTheme } from "@/contexts/ThemeContext";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useColorScheme } from "@/hooks/useColorScheme";

export default function ThemeToggle() {
  const { themeMode, setThemeMode } = useTheme();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const options: { mode: "light" | "dark" | "auto"; icon: string; label: string }[] = [
    { mode: "light", icon: "sunny", label: "Light" },
    { mode: "dark", icon: "moon", label: "Dark" },
    { mode: "auto", icon: "phone-portrait", label: "Auto" },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Text style={[styles.title, { color: colors.text }]}>Theme</Text>
      <View style={styles.optionsContainer}>
        {options.map((option) => (
          <TouchableOpacity
            key={option.mode}
            style={[
              styles.option,
              {
                backgroundColor: themeMode === option.mode ? colors.tint : colors.input,
                borderColor: themeMode === option.mode ? colors.tint : colors.inputBorder,
              },
            ]}
            onPress={() => setThemeMode(option.mode)}
          >
            <Ionicons
              name={option.icon as any}
              size={24}
              color={themeMode === option.mode ? "#FFFFFF" : colors.text}
            />
            <Text
              style={[
                styles.optionLabel,
                { color: themeMode === option.mode ? "#FFFFFF" : colors.text },
              ]}
            >
              {option.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 16,
  },
  title: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 12,
  },
  optionsContainer: {
    flexDirection: "row",
    gap: 12,
  },
  option: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  optionLabel: {
    fontSize: 12,
    fontWeight: "500",
  },
});
