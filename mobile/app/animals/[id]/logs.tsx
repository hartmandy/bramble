import { Colors } from "@/constants/Colors";
import { useAuth } from "@/contexts/AuthContext";
import { db, deleteDoc, doc } from "@/firebase.config";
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
  Alert,
  RefreshControl,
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
  const [refreshing, setRefreshing] = useState(false);
  const [currentPage, setCurrentPage] = useState(0);

  const { user } = useAuth();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const LOGS_PER_PAGE = 10;

  const loadData = async () => {
    if (!user || !id) {
      setLoading(false);
      return;
    }

    try {
      const animals = await getAnimals(user.id);
      const currentAnimal = animals.find((a) => a.id === id);

      if (currentAnimal) {
        setAnimal(currentAnimal);
        const animalLogs = await getAnimalLogs(currentAnimal.id, user.id);
        setLogs(animalLogs);
        setCurrentPage(0);
      } else {
        throw new Error("Animal not found");
      }
    } catch (error: any) {
      console.error("Error loading logs:", error);
      Alert.alert("Error", "Failed to load logs");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const totalPages = Math.ceil(logs.length / LOGS_PER_PAGE);
  const startIndex = currentPage * LOGS_PER_PAGE;
  const endIndex = startIndex + LOGS_PER_PAGE;
  const currentLogs = logs.slice(startIndex, endIndex);

  useEffect(() => {
    loadData();
  }, [id, user]);

  useFocusEffect(
    useCallback(() => {
      if (animal && !loading) {
        loadData();
      }
    }, [id]),
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(date);
  };

  const formatTime = (date: Date) => {
    return new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(date);
  };

  const handleDeleteLog = async (logId: string) => {
    Alert.alert(
      "Delete Log",
      "Are you sure you want to delete this log entry?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteDoc(doc(db, "animalLogs", logId));
              setLogs((prev) => prev.filter((log) => log.id !== logId));
              Alert.alert("Success", "Log entry deleted");
            } catch (error) {
              Alert.alert("Error", "Failed to delete log entry");
            }
          },
        },
      ],
    );
  };

  if (loading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.text }}>Loading logs...</Text>
      </View>
    );
  }

  if (!animal) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.text }}>Animal not found</Text>
      </View>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: `${animal.name} - All Logs`,
          headerShown: true,
          headerBackTitle: "Back",
        }}
      />
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <ScrollView
          style={styles.content}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.tint}
            />
          }
        >
          {logs.length === 0 ? (
            <View style={styles.emptyLogs}>
              <Ionicons
                name="clipboard-outline"
                size={48}
                color={colors.tabIconDefault}
              />
              <Text style={[styles.emptyLogsText, { color: colors.text }]}>
                No logs yet
              </Text>
              <Text
                style={[
                  styles.emptyLogsSubtext,
                  { color: colors.tabIconDefault },
                ]}
              >
                Add your first log entry to track this animal's care
              </Text>
            </View>
          ) : (
            <>
              {currentLogs.map((log) => (
                <TouchableOpacity
                  key={log.id}
                  style={[
                    styles.logCard,
                    {
                      backgroundColor: colors.background,
                      borderColor: colors.border,
                    },
                  ]}
                  onPress={() =>
                    router.push(
                      `/animals/${animal.id}/edit-log?logId=${log.id}`,
                    )
                  }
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
                    <View style={styles.logActions}>
                      <TouchableOpacity
                        onPress={() =>
                          router.push(
                            `/animals/${animal.id}/edit-log?logId=${log.id}`,
                          )
                        }
                        style={styles.actionButton}
                      >
                        <Ionicons name="pencil" size={18} color={colors.tint} />
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => handleDeleteLog(log.id)}
                        style={styles.actionButton}
                      >
                        <Ionicons
                          name="trash-outline"
                          size={18}
                          color="#F44336"
                        />
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View style={styles.logContent}>
                    <View style={styles.logRow}>
                      <View style={styles.logItem}>
                        <Text
                          style={[
                            styles.logLabel,
                            { color: colors.tabIconDefault },
                          ]}
                        >
                          Weight:
                        </Text>
                        <Text style={[styles.logValue, { color: colors.text }]}>
                          {log.weight}g
                        </Text>
                      </View>
                      {log.feedingAmount && (
                        <View style={styles.logItem}>
                          <Text
                            style={[
                              styles.logLabel,
                              { color: colors.tabIconDefault },
                            ]}
                          >
                            Fed:
                          </Text>
                          <Text
                            style={[styles.logValue, { color: colors.text }]}
                          >
                            {log.feedingAmount}
                          </Text>
                        </View>
                      )}
                    </View>

                    {log.bathroomHabits && (
                      <View style={styles.logRow}>
                        <View style={styles.logItem}>
                          <Text
                            style={[
                              styles.logLabel,
                              { color: colors.tabIconDefault },
                            ]}
                          >
                            Bathroom:
                          </Text>
                          <Text
                            style={[styles.logValue, { color: colors.text }]}
                          >
                            {log.bathroomHabits}
                          </Text>
                        </View>
                      </View>
                    )}

                    {log.notes && (
                      <View style={styles.notesContainer}>
                        <Text
                          style={[
                            styles.logLabel,
                            { color: colors.tabIconDefault },
                          ]}
                        >
                          Notes:
                        </Text>
                        <Text style={[styles.logNotes, { color: colors.text }]}>
                          {log.notes}
                        </Text>
                      </View>
                    )}
                  </View>
                </TouchableOpacity>
              ))}

              {/* Pagination Controls */}
              {totalPages > 1 && (
                <View style={styles.paginationContainer}>
                  <TouchableOpacity
                    style={[
                      styles.paginationButton,
                      {
                        backgroundColor:
                          currentPage === 0 ? colors.border : colors.tint,
                      },
                    ]}
                    onPress={() =>
                      setCurrentPage((prev) => Math.max(0, prev - 1))
                    }
                    disabled={currentPage === 0}
                  >
                    <Ionicons
                      name="chevron-back"
                      size={20}
                      color={
                        currentPage === 0 ? colors.tabIconDefault : "white"
                      }
                    />
                  </TouchableOpacity>

                  <Text style={[styles.paginationText, { color: colors.text }]}>
                    Page {currentPage + 1} of {totalPages}
                  </Text>

                  <TouchableOpacity
                    style={[
                      styles.paginationButton,
                      {
                        backgroundColor:
                          currentPage === totalPages - 1
                            ? colors.border
                            : colors.tint,
                      },
                    ]}
                    onPress={() =>
                      setCurrentPage((prev) =>
                        Math.min(totalPages - 1, prev + 1),
                      )
                    }
                    disabled={currentPage === totalPages - 1}
                  >
                    <Ionicons
                      name="chevron-forward"
                      size={20}
                      color={
                        currentPage === totalPages - 1
                          ? colors.tabIconDefault
                          : "white"
                      }
                    />
                  </TouchableOpacity>
                </View>
              )}
            </>
          )}
        </ScrollView>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  content: {
    flex: 1,
    padding: 16,
  },
  emptyLogs: {
    alignItems: "center",
    paddingVertical: 60,
  },
  emptyLogsText: {
    fontSize: 18,
    fontWeight: "600",
    marginTop: 16,
    marginBottom: 8,
  },
  emptyLogsSubtext: {
    fontSize: 14,
    textAlign: "center",
  },
  logCard: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
  },
  logHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  logHeaderLeft: {
    flexDirection: "row",
    gap: 12,
  },
  logDate: {
    fontSize: 16,
    fontWeight: "600",
  },
  logTime: {
    fontSize: 16,
  },
  logActions: {
    flexDirection: "row",
    gap: 12,
  },
  actionButton: {
    padding: 4,
  },
  logContent: {
    gap: 8,
  },
  logRow: {
    flexDirection: "row",
    gap: 20,
  },
  logItem: {
    flexDirection: "row",
    gap: 6,
  },
  logLabel: {
    fontSize: 14,
    fontWeight: "500",
  },
  logValue: {
    fontSize: 14,
  },
  notesContainer: {
    marginTop: 4,
  },
  logNotes: {
    fontSize: 14,
    marginTop: 4,
    lineHeight: 20,
  },
  paginationContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 20,
    gap: 20,
  },
  paginationButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  paginationText: {
    fontSize: 16,
    fontWeight: "500",
  },
});
