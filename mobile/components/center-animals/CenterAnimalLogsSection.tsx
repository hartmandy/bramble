import { styles } from "@/components/center-animals/CenterAnimalDetail.styles";
import { CenterAnimal, CenterAnimalLog } from "@/types/database";
import { ThemeColors } from "@/types/theme";
import { formatDate, formatTime } from "@/utils/animalFormat";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import { ActivityIndicator, Text, TouchableOpacity, View } from "react-native";

type CenterAnimalLogsSectionProps = {
  animal: CenterAnimal;
  logs: CenterAnimalLog[];
  logsLoading: boolean;
  colors: ThemeColors;
};

/** "Care Logs" section: header with Add Log button, and the latest five logs. */
export function CenterAnimalLogsSection({
  animal,
  logs,
  logsLoading,
  colors,
}: CenterAnimalLogsSectionProps) {
  return (
    <View style={styles.logsSection}>
      <View style={styles.logsSectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          Care Logs ({logs.length})
        </Text>
        {animal.status !== "archived" && (
          <TouchableOpacity
            style={[
              styles.addLogButton,
              { backgroundColor: colors.accent },
            ]}
            onPress={() =>
              router.push(`/center-animals/${animal.id}/add-log`)
            }
          >
            <Ionicons name="add" size={16} color="white" />
            <Text style={styles.addLogButtonText}>Add Log</Text>
          </TouchableOpacity>
        )}
      </View>

      {logsLoading ? (
        <View style={styles.logsLoadingContainer}>
          <ActivityIndicator size="large" color={colors.tint} />
          <Text style={[styles.logsLoadingText, { color: colors.text }]}>
            Loading logs...
          </Text>
        </View>
      ) : logs.length > 0 ? (
        logs.slice(0, 5).map((log, index) => (
          <TouchableOpacity
            key={log.id}
            style={[styles.logCard, { borderColor: colors.border }]}
            onPress={() =>
              animal.status !== "archived" &&
              router.push(
                `/center-animals/${animal.id}/edit-log?logId=${log.id}`,
              )
            }
            disabled={animal.status === "archived"}
          >
            <View style={styles.logHeader}>
              <View style={styles.logHeaderLeft}>
                <Text style={[styles.logDate, { color: colors.text }]}>
                  {formatDate(log.date)}
                </Text>
                <Text
                  style={[
                    styles.logTime,
                    { color: colors.tabIconDefault },
                  ]}
                >
                  {formatTime(log.time)}
                </Text>
              </View>
              {animal.status !== "archived" && (
                <Ionicons
                  name="pencil"
                  size={16}
                  color={colors.tabIconDefault}
                />
              )}
            </View>

            <View style={styles.logDetails}>
              {log.weight && (
                <View style={styles.logDetail}>
                  <Ionicons
                    name="scale-outline"
                    size={16}
                    color={colors.tabIconDefault}
                  />
                  <Text
                    style={[styles.logDetailText, { color: colors.text }]}
                  >
                    {log.weight}g
                  </Text>
                </View>
              )}

              {log.feedingAmount && (
                <View style={styles.logDetail}>
                  <Ionicons
                    name="nutrition-outline"
                    size={16}
                    color={colors.tabIconDefault}
                  />
                  <Text
                    style={[styles.logDetailText, { color: colors.text }]}
                  >
                    {log.feedingAmount}
                  </Text>
                </View>
              )}

              {log.medication && (
                <View style={styles.logDetail}>
                  <Ionicons
                    name="medical-outline"
                    size={16}
                    color={colors.tabIconDefault}
                  />
                  <Text
                    style={[styles.logDetailText, { color: colors.text }]}
                  >
                    {log.medication}
                  </Text>
                </View>
              )}
            </View>

            {log.carePlan && (
              <Text
                style={[
                  styles.logCarePlan,
                  { color: colors.tabIconDefault },
                ]}
                numberOfLines={2}
              >
                Care: {log.carePlan}
              </Text>
            )}

            {log.notes ? (
              <>
                <Text
                  style={[
                    styles.logNotes,
                    { color: colors.tabIconDefault },
                  ]}
                >
                  {log.notes}
                </Text>
                <Text
                  style={[
                    styles.logCaretaker,
                    { color: colors.tabIconDefault },
                  ]}
                >
                  — {log.userName || "Unknown"}
                </Text>
              </>
            ) : (
              <Text
                style={[
                  styles.logCaretaker,
                  { color: colors.tabIconDefault, marginTop: 4 },
                ]}
              >
                — {log.userName || "Unknown"}
              </Text>
            )}

            {log.observationPhotos &&
              log.observationPhotos.length > 0 && (
                <View style={styles.logPhotosRow}>
                  <Ionicons
                    name="images"
                    size={14}
                    color={colors.tabIconDefault}
                  />
                  <Text
                    style={[
                      styles.logPhotosText,
                      { color: colors.tabIconDefault },
                    ]}
                  >
                    {log.observationPhotos.length} photo
                    {log.observationPhotos.length !== 1 ? "s" : ""}
                  </Text>
                </View>
              )}
          </TouchableOpacity>
        ))
      ) : (
        <View style={styles.emptyLogs}>
          <Ionicons
            name="document-text-outline"
            size={48}
            color={colors.tabIconDefault}
          />
          <Text style={[styles.emptyLogsText, { color: colors.text }]}>
            No care logs yet
          </Text>
          <Text
            style={[
              styles.emptyLogsSubtext,
              { color: colors.tabIconDefault },
            ]}
          >
            Add the first log to track this animal's care
          </Text>
        </View>
      )}
    </View>
  );
}
