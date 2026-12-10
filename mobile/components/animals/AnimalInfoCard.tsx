import { styles } from "@/components/animals/AnimalDetail.styles";
import { Animal } from "@/types/database";
import { ThemeColors } from "@/types/theme";
import { formatDate } from "@/utils/animalFormat";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Image, Text, View } from "react-native";

type AnimalInfoCardProps = {
  animal: Animal;
  colors: ThemeColors;
  getStatusColor: (status: string) => string;
  getStatusText: (status: string) => string;
};

/** Top card on the personal animal detail screen: photo, name, status, location, notes. */
export function AnimalInfoCard({
  animal,
  colors,
  getStatusColor,
  getStatusText,
}: AnimalInfoCardProps) {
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
                { color: colors.textSecondary },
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
              name="location-outline"
              size={16}
              color={colors.icon}
            />
            <Text
              style={[styles.infoText, { color: colors.textSecondary }]}
            >
              {animal.location}
            </Text>
          </View>
        )}

        {animal.medicalNotes && (
          <View style={styles.medicalNotesContainer}>
            <View style={styles.infoRow}>
              <Ionicons
                name="medical-outline"
                size={16}
                color={colors.icon}
              />
              <Text
                style={[
                  styles.infoLabel,
                  { color: colors.textSecondary },
                ]}
              >
                Medical Notes:
              </Text>
            </View>
            <Text style={[styles.medicalNotes, { color: colors.text }]}>
              {animal.medicalNotes}
            </Text>
          </View>
        )}

        <Text style={[styles.dateText, { color: colors.textSecondary }]}>
          Added {formatDate(animal.createdAt)}
        </Text>
      </View>
    </View>
  );
}
