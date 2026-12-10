import { styles } from "@/components/center-animals/CenterAnimalDetail.styles";
import { CenterAnimal } from "@/types/database";
import { ThemeColors } from "@/types/theme";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Text, View } from "react-native";

type CenterAnimalCarePlanCardProps = {
  animal: CenterAnimal;
  colors: ThemeColors;
};

/** Care plan card for a center animal (render only when `animal.carePlan` is set). */
export function CenterAnimalCarePlanCard({
  animal,
  colors,
}: CenterAnimalCarePlanCardProps) {
  return (
    <View
      style={[
        styles.carePlanCard,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}
    >
      <View style={styles.carePlanHeader}>
        <Ionicons
          name="clipboard-outline"
          size={20}
          color={colors.tint}
        />
        <Text style={[styles.carePlanTitle, { color: colors.text }]}>
          Care Plan
        </Text>
      </View>
      <Text style={[styles.carePlanText, { color: colors.text }]}>
        {animal.carePlan}
      </Text>
    </View>
  );
}
