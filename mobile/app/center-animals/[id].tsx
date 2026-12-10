import JuniperAdBanner from "@/components/JuniperAdBanner";
import { Colors } from "@/constants/Colors";
import { useAuth } from "@/contexts/AuthContext";
import { useColorScheme } from "@/hooks/useColorScheme";
import {
  archiveCenterAnimal,
  deleteCenterAnimal,
  getCenterAnimal,
  getCenterAnimalLogs,
  updateCenterAnimal,
} from "@/services/database";
import { generateAnimalPDF } from "@/services/pdfExport";
import { CenterAnimal, CenterAnimalLog } from "@/types/database";
import { Ionicons } from "@expo/vector-icons";
import {
  router,
  Stack,
  useFocusEffect,
  useLocalSearchParams,
} from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActionSheetIOS,
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

export default function CenterAnimalDetailScreen() {
  const { id } = useLocalSearchParams();
  const [animal, setAnimal] = useState<CenterAnimal | null>(null);
  const [logs, setLogs] = useState<CenterAnimalLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [logsLoading, setLogsLoading] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const { user } = useAuth();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const loadData = async () => {
    if (!user?.centerId || !id || typeof id !== "string") {
      setLoading(false);
      return;
    }

    try {
      const currentAnimal = await getCenterAnimal(id);

      if (currentAnimal) {
        if (currentAnimal.centerId !== user.centerId) {
          Alert.alert("Error", "You don't have permission to view this animal");
          router.back();
          return;
        }

        setAnimal(currentAnimal);

        const animalLogs = await getCenterAnimalLogs(currentAnimal.id);

        setLogs(
          animalLogs.sort(
            (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
          ),
        );
      } else {
        Alert.alert("Error", "Animal not found");
        router.back();
      }
    } catch (error) {
      console.error("Error loading center animal data:", error);
      console.error(
        "[CenterAnimalDetail] Error stack:",
        error instanceof Error ? error.stack : "No stack",
      );
      const errorMessage =
        error instanceof Error ? error.message : "Failed to load animal data";
      Alert.alert(
        "Error",
        errorMessage +
          "\n\nPlease check your internet connection and try again.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id, user?.centerId]);

  useFocusEffect(
    useCallback(() => {
      if (animal && user?.centerId && id && !loading) {
        const refreshLogs = async () => {
          setLogsLoading(true);
          try {
            const animalLogs = await getCenterAnimalLogs(animal.id);
            const sortedLogs = animalLogs.sort(
              (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
            );
            setLogs(sortedLogs);
          } catch (error) {
            console.error("Error refreshing logs:", error);
          } finally {
            setLogsLoading(false);
          }
        };
        refreshLogs();
      }
    }, [animal?.id, user?.centerId, id, loading]),
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "in_care":
        return colors.accent;
      case "transferred":
        return "#FF9800";
      case "deceased":
        return "#F44336";
      case "released":
        return "#4CAF50";
      case "archived":
        return "#9E9E9E";
      default:
        return colors.text;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case "in_care":
        return "In Care";
      case "transferred":
        return "Transferred";
      case "deceased":
        return "Deceased";
      case "released":
        return "Released";
      case "archived":
        return "ARCHIVED";
      default:
        return status;
    }
  };

  const updateStatus = async (
    newStatus: "in_care" | "transferred" | "deceased" | "released",
    shouldDelete: boolean = true,
  ) => {
    if (!animal) return;

    try {
      if (
        shouldDelete &&
        (newStatus === "transferred" ||
          newStatus === "deceased" ||
          newStatus === "released")
      ) {
        await updateCenterAnimal(animal.id, { status: newStatus });

        await deleteCenterAnimal(animal.id);

        let message = `${animal.name} has been marked as ${getStatusText(
          newStatus,
        ).toLowerCase()} and removed from your care list.`;

        if (newStatus === "deceased") {
          Alert.alert("Success", message, [
            {
              text: "OK",
              onPress: () => {
                router.back();
                setTimeout(() => {
                  Alert.alert(
                    "Our Condolences 💙",
                    "We know you've done everything you could. Sometimes despite our best efforts and biggest hearts, we can't save them all. Your dedication to wildlife care makes a difference, and this little one was lucky to have you. Take care of yourself.",
                    [{ text: "Thank you", style: "default" }],
                  );
                }, 500);
              },
            },
          ]);
        } else if (newStatus === "released") {
          Alert.alert(
            "Success! 🎉",
            `${animal.name} has been released! Your care helped this animal return to the wild. That's a job well done!`,
            [
              {
                text: "Celebrate",
                style: "default",
                onPress: () => router.back(),
              },
            ],
          );
        } else {
          Alert.alert("Success", message, [
            { text: "OK", onPress: () => router.back() },
          ]);
        }
      } else {
        const updateData: any = { status: newStatus };
        await updateCenterAnimal(animal.id, updateData);

        setAnimal((prev) => (prev ? { ...prev, status: newStatus } : null));

        Alert.alert(
          "Success",
          `Animal status updated to ${getStatusText(newStatus)}`,
        );
      }
    } catch (error) {
      console.error("Error updating animal status:", error);
      Alert.alert("Error", "Failed to update animal status");
    }
  };

  const updateStatusAndArchive = async (
    newStatus: "transferred" | "deceased" | "released",
    keepPhotos: boolean,
  ) => {
    if (!animal || !user) return;

    try {
      await updateCenterAnimal(animal.id, { status: newStatus });

      await archiveCenterAnimal(animal.id, user.id, keepPhotos);

      const statusText = getStatusText(newStatus);
      let message = `${animal.name} has been marked as ${statusText.toLowerCase()} and archived.`;

      if (newStatus === "deceased") {
        Alert.alert("Success", message, [
          {
            text: "OK",
            onPress: () => {
              router.back();
              setTimeout(() => {
                Alert.alert(
                  "Our Condolences 💙",
                  "We know you've done everything you could. Sometimes despite our best efforts and biggest hearts, we can't save them all. Your dedication to wildlife care makes a difference, and this little one was lucky to have you. Take care of yourself.",
                  [{ text: "Thank you", style: "default" }],
                );
              }, 500);
            },
          },
        ]);
      } else if (newStatus === "released") {
        Alert.alert(
          "Success! 🎉",
          `${animal.name} has been released and archived! Your care helped this animal return to the wild. That's a job well done!`,
          [
            {
              text: "Celebrate",
              style: "default",
              onPress: () => router.back(),
            },
          ],
        );
      } else {
        Alert.alert("Success", message, [
          { text: "OK", onPress: () => router.back() },
        ]);
      }
    } catch (error) {
      console.error("Error updating status and archiving:", error);
      Alert.alert("Error", "Failed to update status and archive animal");
    }
  };

  const showActionMenu = () => {
    const options = [
      "Export PDF",
      "Export CSV",
      "Mark as Transferred",
      "Mark as Deceased",
      "Mark as Released",
      "Archive Animal",
      "Delete Animal",
      "Cancel",
    ];

    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options,
          cancelButtonIndex: 7,
          destructiveButtonIndex: 6,
          title: "Animal Actions",
        },
        (buttonIndex) => {
          if (buttonIndex === 0) exportToPDF();
          if (buttonIndex === 1) exportToCSV();
          if (buttonIndex === 2) confirmStatusUpdate("transferred");
          if (buttonIndex === 3) confirmStatusUpdate("deceased");
          if (buttonIndex === 4) confirmStatusUpdate("released");
          if (buttonIndex === 5) confirmArchive();
          if (buttonIndex === 6) confirmDelete();
        },
      );
    } else {
      Alert.alert("Animal Actions", "Choose an action:", [
        { text: "Export PDF", onPress: () => exportToPDF() },
        { text: "Export CSV", onPress: () => exportToCSV() },
        {
          text: "Mark as Transferred",
          onPress: () => confirmStatusUpdate("transferred"),
        },
        {
          text: "Mark as Deceased",
          onPress: () => confirmStatusUpdate("deceased"),
          style: "destructive",
        },
        {
          text: "Mark as Released",
          onPress: () => confirmStatusUpdate("released"),
        },
        {
          text: "Archive Animal",
          onPress: () => confirmArchive(),
        },
        {
          text: "Delete Animal",
          onPress: () => confirmDelete(),
          style: "destructive",
        },
        { text: "Cancel", style: "cancel" },
      ]);
    }
  };

  const confirmStatusUpdate = (
    status: "transferred" | "deceased" | "released",
  ) => {
    const statusText = getStatusText(status);
    const message = `Mark ${animal?.name} as ${statusText.toLowerCase()}?\n\nWould you like to export and archive, or permanently delete?`;

    const buttons: any[] = [
      { text: "Cancel", style: "cancel" },
      {
        text: "Archive",
        onPress: () => updateStatusAndArchive(status, true),
      },
      {
        text: "Delete",
        onPress: () => updateStatus(status, true),
        style: "destructive",
      },
      {
        text: "Download PDF & Archive",
        onPress: async () => {
          await exportToPDF();
          setTimeout(() => updateStatusAndArchive(status, true), 500);
        },
      },
      {
        text: "Download CSV & Archive",
        onPress: async () => {
          await exportToCSV();
          setTimeout(() => updateStatusAndArchive(status, true), 500);
        },
      },
      {
        text: "Download PDF & Delete",
        onPress: async () => {
          await exportToPDF();
          setTimeout(() => updateStatus(status, true), 500);
        },
      },
      {
        text: "Download CSV & Delete",
        onPress: async () => {
          await exportToCSV();
          setTimeout(() => updateStatus(status, true), 500);
        },
      },
    ];

    Alert.alert(`Mark as ${statusText}`, message, buttons);
  };

  const showStatusOptions = () => {
    const options = [
      "Mark as In Care",
      "Mark as Transferred",
      "Mark as Deceased",
      "Mark as Released",
      "Cancel",
    ];

    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options,
          cancelButtonIndex: 4,
          destructiveButtonIndex: 2,
          title: "Update Animal Status",
        },
        (buttonIndex) => {
          if (buttonIndex === 0) updateStatus("in_care");
          if (buttonIndex === 1) updateStatus("transferred");
          if (buttonIndex === 2) updateStatus("deceased");
          if (buttonIndex === 3) updateStatus("released");
        },
      );
    } else {
      Alert.alert("Update Status", "Choose new status:", [
        { text: "In Care", onPress: () => updateStatus("in_care") },
        { text: "Transferred", onPress: () => updateStatus("transferred") },
        {
          text: "Deceased",
          onPress: () => updateStatus("deceased"),
          style: "destructive",
        },
        { text: "Released", onPress: () => updateStatus("released") },
        { text: "Cancel", style: "cancel" },
      ]);
    }
  };

  const exportToCSV = async () => {
    if (!animal || logs.length === 0) {
      Alert.alert("No Data", "No care logs available to export");
      return;
    }

    try {
      const csvHeader =
        "Date,Time,Weight (g),Feeding Amount,Bathroom Habits,Medication,Medication Strength/Dosage,Care Plan,Notes,Photo Count,Caretaker\n";

      const csvRows = logs
        .map((log) => {
          const date = new Intl.DateTimeFormat("en-US", {
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
          }).format(log.date);

          const time = new Intl.DateTimeFormat("en-US", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
          }).format(log.time);

          const escapeField = (field: string) =>
            `"${field.replace(/"/g, '""')}"`;

          const photoCount = log.observationPhotos?.length || 0;

          return `${date},${time},${log.weight || ""},${escapeField(
            log.feedingAmount || "",
          )},${escapeField(log.bathroomHabits || "")},${escapeField(
            log.medication || "",
          )},${escapeField(log.medicationStrength || "")},${escapeField(
            log.carePlan || "",
          )},${escapeField(log.notes || "")},${photoCount},${escapeField(
            log.userName || "",
          )}`;
        })
        .join("\n");

      const csvContent = csvHeader + csvRows;
      const fileName = `${animal.name}_center_care_logs.csv`;

      await Share.share({
        message: csvContent,
        title: `Care logs for ${animal.name}`,
      });
    } catch (error) {
      console.error("Export error:", error);
      Alert.alert("Error", "Failed to export data");
    }
  };

  const exportToPDF = async () => {
    if (!animal) {
      Alert.alert("Error", "No animal data available");
      return;
    }

    try {
      await generateAnimalPDF({
        animal,
        logs,
        isCenterAnimal: true,
      });
    } catch (error) {
      console.error("PDF export error:", error);
      Alert.alert("Error", "Failed to generate PDF");
    }
  };

  const confirmArchive = () => {
    if (!animal || !user) return;

    Alert.alert(
      "Archive Animal",
      `Archive ${animal.name}? This will remove them from your active animals list but preserve all records for future reference.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Keep Photos & Archive",
          onPress: () => handleArchive(true),
        },
        {
          text: "Delete Photos & Archive",
          onPress: () => handleArchive(false),
          style: "destructive",
        },
      ],
    );
  };

  const handleArchive = async (keepPhotos: boolean) => {
    if (!animal || !user) return;

    try {
      await archiveCenterAnimal(animal.id, user.id, keepPhotos);
      router.back();
      Alert.alert(
        "Success",
        `${animal.name} has been archived${keepPhotos ? " with photos" : ""}`,
      );
    } catch (error) {
      console.error("Error archiving animal:", error);
      Alert.alert("Error", "Failed to archive animal");
    }
  };

  const confirmDelete = () => {
    setShowDeleteModal(true);
  };

  const handleDelete = async () => {
    if (!animal) return;

    try {
      await deleteCenterAnimal(animal.id);
      setShowDeleteModal(false);
      router.back();
      Alert.alert("Success", "Animal deleted successfully");
    } catch (error) {
      console.error("Error deleting animal:", error);
      Alert.alert("Error", "Failed to delete animal");
    }
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(date);
  };

  const formatTime = (time: Date) => {
    return new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(time);
  };

  if (loading || !animal) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Stack.Screen options={{ title: "Loading..." }} />
        <View style={styles.centered}>
          <Text style={[styles.loadingText, { color: colors.text }]}>
            {loading ? "Loading animal data..." : "Animal not found"}
          </Text>
        </View>
      </View>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: animal.status === "archived" ? "Archived Record" : animal.name,
          headerShown: true,
          headerBackTitle:
            animal.status === "archived" ? "Archived" : "Center Care",
          headerRight:
            animal.status === "archived"
              ? undefined
              : () => (
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 12,
                    }}
                  >
                    <TouchableOpacity
                      onPress={() =>
                        router.push(`/center-animals/edit/${animal.id}`)
                      }
                      style={{ marginRight: 4 }}
                    >
                      <Ionicons name="pencil" size={22} color="white" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={showActionMenu}
                      style={{ marginRight: -8 }}
                    >
                      <Ionicons
                        name="ellipsis-horizontal"
                        size={22}
                        color="white"
                      />
                    </TouchableOpacity>
                  </View>
                ),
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

          {/* Care Plan Card */}
          {animal.carePlan && (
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
          )}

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

          {/* Juniper Ad Banner */}
          <JuniperAdBanner animalType={animal.species} />
        </ScrollView>

        {/* Enhanced Delete Confirmation Modal */}
        <Modal
          visible={showDeleteModal}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setShowDeleteModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View
              style={[
                styles.modalContent,
                { backgroundColor: colors.background },
              ]}
            >
              <View style={styles.modalHeader}>
                <Ionicons name="warning" size={48} color="#F44336" />
                <Text style={[styles.modalTitle, { color: colors.text }]}>
                  Delete Animal Record
                </Text>
              </View>

              <Text style={[styles.modalText, { color: colors.text }]}>
                Are you sure you want to permanently delete {animal.name}'s
                record?
              </Text>

              <Text style={[styles.modalWarning, { color: "#F44336" }]}>
                This action cannot be undone and will delete all care logs.
              </Text>

              <Text
                style={[styles.modalNote, { color: colors.tabIconDefault }]}
              >
                Note: Consider using "Transferred", "Released", or "Deceased"
                status instead of deleting.
              </Text>

              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={[
                    styles.modalButton,
                    { backgroundColor: colors.border },
                  ]}
                  onPress={() => setShowDeleteModal(false)}
                >
                  <Text
                    style={[styles.modalButtonText, { color: colors.text }]}
                  >
                    Cancel
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.modalButton, { backgroundColor: "#F44336" }]}
                  onPress={handleDelete}
                >
                  <Text style={[styles.modalButtonText, { color: "white" }]}>
                    Delete
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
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
  loadingText: {
    fontSize: 16,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  animalCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  animalImage: {
    width: "100%",
    height: 200,
    borderRadius: 8,
    marginBottom: 16,
  },
  carePlanCard: {
    marginHorizontal: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
  },
  carePlanHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  carePlanTitle: {
    fontSize: 18,
    fontWeight: "600",
  },
  carePlanText: {
    fontSize: 15,
    lineHeight: 22,
  },
  animalInfo: {
    gap: 8,
  },
  animalName: {
    fontSize: 24,
    fontWeight: "bold",
  },
  animalSpecies: {
    fontSize: 18,
    marginBottom: 8,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  infoText: {
    fontSize: 16,
  },
  animalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  animalNameSection: {
    flex: 1,
  },
  statusContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
  },
  statusText: {
    fontSize: 16,
    fontWeight: "600",
  },
  dateText: {
    fontSize: 14,
    marginTop: 8,
  },
  addLogButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    gap: 4,
  },
  addLogButtonText: {
    color: "white",
    fontSize: 12,
    fontWeight: "600",
  },
  logsSection: {
    marginBottom: 20,
  },
  logsSectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
  },
  logCard: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  logHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  logHeaderLeft: {
    flexDirection: "row",
    gap: 12,
  },
  logDate: {
    fontSize: 16,
    fontWeight: "500",
  },
  logTime: {
    fontSize: 14,
  },
  logDetails: {
    flexDirection: "row",
    gap: 16,
    marginBottom: 8,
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
  },
  logCarePlan: {
    fontSize: 14,
    fontStyle: "italic",
    marginTop: 4,
  },
  logCaretaker: {
    fontSize: 12,
    fontStyle: "italic",
    marginTop: 4,
  },
  logPhotosRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 8,
  },
  logPhotosText: {
    fontSize: 12,
    fontWeight: "500",
  },
  emptyLogs: {
    alignItems: "center",
    padding: 40,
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
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContent: {
    borderRadius: 16,
    padding: 24,
    width: "100%",
    maxWidth: 400,
  },
  modalHeader: {
    alignItems: "center",
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "600",
    marginTop: 12,
    textAlign: "center",
  },
  modalText: {
    fontSize: 16,
    lineHeight: 24,
    textAlign: "center",
    marginBottom: 12,
  },
  modalWarning: {
    fontSize: 14,
    textAlign: "center",
    marginBottom: 12,
    fontWeight: "500",
  },
  modalNote: {
    fontSize: 12,
    textAlign: "center",
    marginBottom: 24,
    fontStyle: "italic",
  },
  modalButtons: {
    flexDirection: "row",
    gap: 12,
  },
  modalButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  modalButtonText: {
    fontSize: 16,
    fontWeight: "600",
  },
  logsLoadingContainer: {
    padding: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  logsLoadingText: {
    marginTop: 16,
    fontSize: 16,
  },
});
