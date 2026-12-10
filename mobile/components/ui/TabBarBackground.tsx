import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import { StyleSheet, View } from "react-native";

export default function TabBarBackground() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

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
  return 0;
}
