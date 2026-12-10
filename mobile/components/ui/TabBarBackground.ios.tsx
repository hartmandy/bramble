import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { BlurView } from "expo-blur";
import { StyleSheet, View } from "react-native";

export default function BlurTabBarBackground() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  // For dark mode, use solid black background instead of blur
  if (colorScheme === "dark") {
    return (
      <View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: colors.tabBarBackground },
        ]}
      />
    );
  }

  // For light mode, use solid background to respect app theme setting
  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        { backgroundColor: colors.tabBarBackground },
      ]}
    />
  );
}

export function useBottomTabOverflow() {
  return useBottomTabBarHeight();
}
