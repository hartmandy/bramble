import { styles } from "@/components/center-animals/CenterAnimalDetail.styles";
import { CenterAnimal } from "@/types/database";
import { ThemeColors } from "@/types/theme";
import { formatDate } from "@/utils/animalFormat";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Image, Text, View } from "react-native";

type CenterAnimalInfoCardProps = {
  animal: CenterAnimal;
  colors: ThemeColors;
  getStatusColor: (status: string) => string;
  getStatusText: (status: string) => string;
};

/** Top card on the center animal detail screen: photo, name, status, location. */
export function CenterAnimalInfoCard({
  animal,
  colors,
  getStatusColor,
  getStatusText,
}: CenterAnimalInfoCardProps) {
  return (
    <View
      style={[
        styles.animalCard,
        {
          backgroundColor: colors.background,
          borderColor: colors.border,
        },
      ]}
    >
      {animal.photoUrl && (
        <Image
          source={{ uri: animal.photoUrl }}
          style={styles.animalImage}
        />
      )}

      <View style={styles.animalInfo}>
        <View style={styles.animalHeader}>
          <View style={styles.animalNameSection}>
            <Text style={[styles.animalName, { color: colors.text }]}>
              {animal.name}
            </Text>
            <Text
              style={[
                styles.animalSpecies,
                { color: colors.tabIconDefault },
              ]}
            >
              {animal.species}
            </Text>
          </View>
          <View style={styles.statusContainer}>
            <View
              style={[
                styles.statusDot,
                { backgroundColor: getStatusColor(animal.status) },
              ]}
            />
            <Text
              style={[
                styles.statusText,
                { color: getStatusColor(animal.status) },
              ]}
            >
              {getStatusText(animal.status)}
            </Text>
          </View>
        </View>

        {animal.location && (
          <View style={styles.infoRow}>
            <Ionicons
              name="location"
              size={16}
              color={colors.tabIconDefault}
            />
            <Text
              style={[styles.infoText, { color: colors.tabIconDefault }]}
            >
              {animal.location}
            </Text>
          </View>
        )}

        <Text style={[styles.dateText, { color: colors.tabIconDefault }]}>
          Added {formatDate(animal.createdAt)}
        </Text>
      </View>
    </View>
  );
}
