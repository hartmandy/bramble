import { Colors } from "@/constants/Colors";
import { useAuth } from "@/contexts/AuthContext";
import { useColorScheme } from "@/hooks/useColorScheme";
import { getAnimalLogs, getAnimals } from "@/services/database";
import { Animal, AnimalLog } from "@/types/database";
import { Ionicons } from "@expo/vector-icons";
import {
  router,
  Stack,
  useFocusEffect,
  useLocalSearchParams,
} from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

export default function AllLogsScreen() {
  const { id } = useLocalSearchParams();
  const [animal, setAnimal] = useState<Animal | null>(null);
  const [logs, setLogs] = useState<AnimalLog[]>([]);
  const [loading, setLoading] = useState(true);

  const { user } = useAuth();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  useEffect(() => {
    loadData();
  }, [id, user]);

  useFocusEffect(
    useCallback(() => {
      if (!loading && user && id) {
        loadData();
      }
    }, []),
  );

  const loadData = async () => {
    if (!user || !id) return;

    try {
      const animals = await getAnimals(user.id);
      const currentAnimal = animals.find((a) => a.id === id);

      if (currentAnimal) {
        setAnimal(currentAnimal);
        const animalLogs = await getAnimalLogs(currentAnimal.id, user.id);
        setLogs(animalLogs);
      }
    } catch (error) {
      console.error("Error loading logs:", error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(date);
  };

  const formatTime = (time?: Date) => {
    if (!time) return "";
    const hour = time.getHours();
    const minutes = time.getMinutes().toString().padStart(2, "0");
    const ampm = hour >= 12 ? "PM" : "AM";
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Stack.Screen
          options={{
            title: "All Logs",
            headerBackTitle: "Back",
          }}
        />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.tint} />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen
        options={{
          title: `${animal?.name || "Animal"} - All Logs`,
          headerBackTitle: "Back",
        }}
      />

      <ScrollView style={styles.content}>
        {logs.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons
              name="clipboard-outline"
              size={64}
              color={colors.tabIconDefault}
            />
            <Text style={[styles.emptyText, { color: colors.text }]}>
              No logs yet
            </Text>
          </View>
        ) : (
          <View style={styles.logsContainer}>
            {logs.map((log) => (
              <TouchableOpacity
                key={log.id}
                style={[
                  styles.logCard,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                  },
                ]}
                onPress={() =>
                  router.push(`/animals/${id}/edit-log?logId=${log.id}`)
                }
              >
                <View style={styles.logHeader}>
                  <View style={styles.logHeaderLeft}>
                    <Text style={[styles.logDate, { color: colors.text }]}>
                      {formatDate(log.date)}
                    </Text>
                    {log.time && (
                      <Text
                        style={[
                          styles.logTime,
                          { color: colors.tabIconDefault },
                        ]}
                      >
                        {formatTime(log.time)}
                      </Text>
                    )}
                  </View>
                  <Ionicons
                    name="pencil"
                    size={16}
                    color={colors.tabIconDefault}
                  />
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
                        name="restaurant-outline"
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

                  {log.bathroomHabits && (
                    <View style={styles.logDetail}>
                      <Ionicons
                        name="water-outline"
                        size={16}
                        color={colors.tabIconDefault}
                      />
                      <Text
                        style={[styles.logDetailText, { color: colors.text }]}
                      >
                        {log.bathroomHabits}
                      </Text>
                    </View>
                  )}
                </View>

                {log.notes && (
                  <Text
                    style={[styles.logNotes, { color: colors.tabIconDefault }]}
                    numberOfLines={3}
                  >
                    {log.notes}
                  </Text>
                )}
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: "500",
    marginTop: 16,
  },
  logsContainer: {
    padding: 16,
    gap: 12,
  },
  logCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
  },
  logHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  logHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  logDate: {
    fontSize: 16,
    fontWeight: "600",
  },
  logTime: {
    fontSize: 14,
  },
  logDetails: {
    flexDirection: "row",
    gap: 16,
    marginBottom: 8,
    flexWrap: "wrap",
  },
  logDetail: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  logDetailText: {
    fontSize: 14,
  },
  logNotes: {
    fontSize: 14,
    fontStyle: "italic",
    marginTop: 8,
  },
});
