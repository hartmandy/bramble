import JuniperAdBanner from "@/components/JuniperAdBanner";
import { Colors } from "@/constants/Colors";
import { useAuth } from "@/contexts/AuthContext";
import { useColorScheme } from "@/hooks/useColorScheme";
import {
  archiveAnimal,
  createCenterAnimal,
  createCenterAnimalLog,
  deleteAnimal,
  getAnimal,
  getAnimalLogs,
  getAnimals,
  updateAnimal,
} from "@/services/database";
import { generateAnimalPDF } from "@/services/pdfExport";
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

export default function AnimalDetailScreen() {
  const { id } = useLocalSearchParams();
  const [animal, setAnimal] = useState<Animal | null>(null);
  const [logs, setLogs] = useState<AnimalLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [logsLoading, setLogsLoading] = useState(false);
  const [showActionModal, setShowActionModal] = useState(false);

  const { user } = useAuth();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const loadData = async () => {
    if (!user || !id) {
      setLoading(false);
      return;
    }

    try {
      const loadPromise = async () => {
        const currentAnimal = await getAnimal(id as string, user.id);

        if (currentAnimal) {
          setAnimal(currentAnimal);

          try {
            const animalLogs = await getAnimalLogs(currentAnimal.id, user.id);
            setLogs(animalLogs);
          } catch (logError) {
            console.error("Failed to load logs, but continuing:", logError);
            setLogs([]);
          }
        } else {
          throw new Error("Animal not found");
        }
      };

      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(
          () => reject(new Error("Loading timeout after 15 seconds")),
          15000,
        ),
      );

      await Promise.race([loadPromise(), timeoutPromise]);
    } catch (error: any) {
      console.error("Error loading animal:", error);

      if (error.message === "Animal not found") {
        Alert.alert("Error", "Animal not found", [
          { text: "OK", onPress: () => router.back() },
        ]);
      } else if (error.message.includes("timeout")) {
        Alert.alert(
          "Connection Timeout",
          "Unable to load animal details. Please check your connection and try again.",
          [
            {
              text: "Try Again",
              onPress: () => {
                setLoading(true);
                loadData();
              },
            },
            { text: "Go Back", onPress: () => router.back() },
          ],
        );
      } else {
        Alert.alert(
          "Error",
          "Failed to load animal details. Please try again.",
          [
            {
              text: "Try Again",
              onPress: () => {
                setLoading(true);
                loadData();
              },
            },
            { text: "Go Back", onPress: () => router.back() },
          ],
        );
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLogsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id, user]);

  useFocusEffect(
    useCallback(() => {
      if (user && id && !loading) {
        const refreshData = async () => {
          setLogsLoading(true);
          try {
            const animals = await getAnimals(user.id);
            const currentAnimal = animals.find((a) => a.id === id);
            if (currentAnimal) {
              setAnimal(currentAnimal);

              const animalLogs = await getAnimalLogs(currentAnimal.id, user.id);
              setLogs(animalLogs);
            }
          } catch (error) {
            console.error("Error refreshing animal data:", error);
            console.error("Error code:", (error as any)?.code);
            console.error("Error message:", (error as any)?.message);
          } finally {
            setLogsLoading(false);
          }
        };
        const timeoutId = setTimeout(() => {
          refreshData();
        }, 100);

        return () => clearTimeout(timeoutId);
      }
    }, [user, id, loading]),
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "in_care":
        return colorScheme === "dark" ? "#FFFFFF" : colors.accent;
      case "transferred":
        return "#FF9800";
      case "deceased":
        return "#F44336";
      case "released":
        return "#4CAF50";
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
        // Update status FIRST before deleting so it can be tracked
        await updateAnimal(animal.id, { status: newStatus });

        // Now delete (which will track the outcome)
        await deleteAnimal(animal.id);

        let message = `${animal.name} has been marked as ${getStatusText(
          newStatus,
        ).toLowerCase()} and removed from your care list.`;

        // Show special message for deceased animals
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
          // Show celebratory message for released animals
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
        // For other status updates, just update the status
        const updateData: any = { status: newStatus };
        await updateAnimal(animal.id, updateData);
        setAnimal((prev) => (prev ? { ...prev, status: newStatus } : null));

        Alert.alert(
          "Success",
          `Animal status updated to ${getStatusText(newStatus)}`,
        );
      }
    } catch (error) {
      Alert.alert("Error", "Failed to update status");
    }
  };

  const updateStatusAndArchive = async (
    newStatus: "transferred" | "deceased" | "released",
    keepPhotos: boolean,
  ) => {
    if (!animal || !user) return;

    try {
      // Update status first
      await updateAnimal(animal.id, { status: newStatus });

      // Then archive
      await archiveAnimal(animal.id, user.id, keepPhotos);

      const statusText = getStatusText(newStatus);
      let message = `${animal.name} has been marked as ${statusText.toLowerCase()} and archived.`;

      // Show special message for deceased animals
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
        // Show celebratory message for released animals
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

  const generateCSVContent = () => {
    if (!animal || logs.length === 0) {
      return null;
    }

    // Create CSV header
    const csvHeader =
      "Date,Time,Weight (g),Feeding Amount,Bathroom Habits,Medication,Medication Strength/Dosage,Care Plan,Notes,Photo Count\n";

    // Create CSV rows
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

        // Escape quotes and handle commas in text fields
        const escapeField = (field: string) =>
          `\"${field.replace(/\"/g, '""')}\"`;

        const photoCount = log.observationPhotos?.length || 0;

        return `${date},${time},${log.weight || ""},${escapeField(
          log.feedingAmount || "",
        )},${escapeField(log.bathroomHabits || "")},${escapeField(
          log.medication || "",
        )},${escapeField(log.medicationStrength || "")},${escapeField(
          log.carePlan || "",
        )},${escapeField(log.notes || "")},${photoCount}`;
      })
      .join("\n");

    return csvHeader + csvRows;
  };

  const exportToCSV = async () => {
    const csvContent = generateCSVContent();
    if (!csvContent) {
      Alert.alert("No Data", "No logs available to export");
      return;
    }

    try {
      await Share.share({
        message: csvContent,
        title: `Care logs for ${animal?.name}`,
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
        isCenterAnimal: false,
      });
    } catch (error) {
      console.error("PDF export error:", error);
      Alert.alert("Error", "Failed to generate PDF");
    }
  };

  const showActionMenu = () => {
    if (Platform.OS === "ios") {
      const options = [
        "Export PDF",
        "Export CSV",
        "Transfer Animal",
        "Mark as Deceased",
        "Mark as Released",
        "Archive Animal",
        "Delete Animal",
        "Cancel",
      ];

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
          if (buttonIndex === 2) showTransferOptions();
          if (buttonIndex === 3) confirmStatusUpdate("deceased");
          if (buttonIndex === 4) confirmStatusUpdate("released");
          if (buttonIndex === 5) confirmArchive();
          if (buttonIndex === 6) handleDelete();
        },
      );
    } else {
      setShowActionModal(true);
    }
  };

  const showTransferOptions = () => {
    const isCenterUser = user?.subscriptionType === "center" && user?.centerId;

    let options = ["To Another Rehabber", "Other", "Cancel"];
    let transferActions = [
      () => confirmStatusUpdate("transferred"),
      () => confirmStatusUpdate("transferred"),
    ];

    if (isCenterUser) {
      options = ["To Center", "To Another Rehabber", "Other", "Cancel"];
      transferActions = [
        () => confirmTransferToCenter(),
        () => confirmStatusUpdate("transferred"),
        () => confirmStatusUpdate("transferred"),
      ];
    }

    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options,
          cancelButtonIndex: options.length - 1,
          title: "Transfer Animal To",
        },
        (buttonIndex) => {
          if (buttonIndex < transferActions.length) {
            transferActions[buttonIndex]();
          }
        },
      );
    } else {
      const alertOptions: {
        text: string;
        onPress?: () => void;
        style?: "default" | "cancel" | "destructive";
      }[] = transferActions.map((action, index) => ({
        text: options[index],
        onPress: action,
      }));
      alertOptions.push({ text: "Cancel", style: "cancel" as const });

      Alert.alert(
        "Transfer Animal To",
        "Choose transfer destination:",
        alertOptions,
      );
    }
  };

  const confirmTransferToCenter = () => {
    if (!animal || !user?.centerId) return;

    Alert.alert(
      "Transfer to Center",
      `Are you sure you want to transfer ${animal.name} to ${
        user.centerName || "the center"
      }?\n\nThe animal will be moved from your personal care to the center's care.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Transfer to Center",
          onPress: () => transferToCenter(),
        },
      ],
    );
  };

  const transferToCenter = async () => {
    if (!animal || !user?.centerId) {
      Alert.alert(
        "Error",
        "Missing required information to transfer to center",
      );
      return;
    }

    try {
      // Create the center animal record
      const centerAnimalData = {
        centerId: user.centerId,
        name: animal.name,
        species: animal.species,
        photoUrl: animal.photoUrl,
        status: animal.status,
        location: animal.location,
      };

      const centerAnimalId = await createCenterAnimal(centerAnimalData);

      // Transfer existing care logs to center animal logs
      if (logs.length > 0) {
        try {
          for (const log of logs) {
            const centerLogData = {
              centerAnimalId: centerAnimalId,
              centerId: user.centerId,
              userId: user.id,
              userName: user.name,
              date: log.date,
              time: log.time,
              weight: log.weight,
              feedingAmount: log.feedingAmount,
              bathroomHabits: log.bathroomHabits,
              notes: log.notes,
            };
            await createCenterAnimalLog(centerLogData);
          }
        } catch (logError) {
          console.error("Error transferring logs:", logError);
        }
      }

      if (animal.medicalNotes) {
        try {
          const medicalLogData = {
            centerAnimalId: centerAnimalId,
            centerId: user.centerId,
            userId: user.id,
            userName: user.name,
            date: new Date(),
            time: new Date(),
            weight: 0,
            feedingAmount: "",
            bathroomHabits: "",
            notes: `Medical Notes from Transfer: ${animal.medicalNotes}`,
          };
          await createCenterAnimalLog(medicalLogData);
        } catch (medicalLogError) {
          console.error("Error adding medical notes log:", medicalLogError);
        }
      }
      await deleteAnimal(animal.id);
      router.replace(`/center-animals/${centerAnimalId}`);

      Alert.alert(
        "Transfer Complete",
        `${animal.name} has been successfully transferred to the center.${
          logs.length > 0
            ? ` ${logs.length} care logs were also transferred.`
            : ""
        }`,
      );
    } catch (error) {
      console.error("Error transferring to center:", error);
      Alert.alert(
        "Error",
        "Failed to transfer animal to center. Please try again.",
      );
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
      await archiveAnimal(animal.id, user.id, keepPhotos);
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

  const handleDelete = () => {
    Alert.alert(
      "Delete Animal",
      "Are you sure you want to delete this animal? This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            if (animal) {
              try {
                await deleteAnimal(animal.id);
                router.back();
                Alert.alert("Success", "Animal deleted successfully");
              } catch (error) {
                Alert.alert("Error", "Failed to delete animal");
              }
            }
          },
        },
      ],
    );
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

  if (loading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.text }}>Loading animal details...</Text>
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
          title:
            animal?.status === "archived"
              ? "Archived Record"
              : animal
                ? animal.name
                : "Animal Details",
          headerShown: true,
          headerBackTitle:
            animal?.status === "archived" ? "Archived" : "Animals",
          headerRight:
            animal?.status === "archived"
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
                      onPress={() => router.push(`/animals/edit/${animal.id}`)}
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
                  onPress={() => router.push(`/animals/${animal.id}/add-log`)}
                >
                  <Ionicons name="add" size={16} color="white" />
                  <Text style={styles.addLogButtonText}>Add Log</Text>
                </TouchableOpacity>
              )}
            </View>

            {logsLoading ? (
              <View style={styles.logsLoadingContainer}>
                <ActivityIndicator size="small" color={colors.tint} />
                <Text
                  style={[
                    styles.logsLoadingText,
                    { color: colors.tabIconDefault },
                  ]}
                >
                  Refreshing logs...
                </Text>
              </View>
            ) : logs.length === 0 ? (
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
                {logs.slice(0, 3).map((log) => (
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
                      animal.status !== "archived" &&
                      router.push(
                        `/animals/${animal.id}/edit-log?logId=${log.id}`,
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
                            style={[
                              styles.logDetailText,
                              { color: colors.text },
                            ]}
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
                            style={[
                              styles.logDetailText,
                              { color: colors.text },
                            ]}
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
                            style={[
                              styles.logDetailText,
                              { color: colors.text },
                            ]}
                          >
                            {log.bathroomHabits}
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
                            style={[
                              styles.logDetailText,
                              { color: colors.text },
                            ]}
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

                    {log.notes && (
                      <Text
                        style={[
                          styles.logNotes,
                          { color: colors.tabIconDefault },
                        ]}
                        numberOfLines={2}
                      >
                        {log.notes}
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
                ))}

                {logs.length > 3 && (
                  <TouchableOpacity
                    style={styles.viewAllButton}
                    onPress={() =>
                      router.push(`/animals/${animal.id}/all-logs`)
                    }
                  >
                    <Text style={[styles.viewAllText, { color: colors.text }]}>
                      View All →
                    </Text>
                  </TouchableOpacity>
                )}
              </>
            )}
          </View>

          {/* Juniper Ad Banner */}
          <JuniperAdBanner animalType={animal.species} />
        </ScrollView>

        {/* Action Menu Modal for Android */}
        <Modal
          visible={showActionModal}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setShowActionModal(false)}
        >
          <TouchableOpacity
            style={styles.modalOverlay}
            activeOpacity={1}
            onPress={() => setShowActionModal(false)}
          >
            <View
              style={[
                styles.actionModalContent,
                { backgroundColor: colors.background },
              ]}
            >
              <View style={styles.actionModalHeader}>
                <Text style={[styles.actionModalTitle, { color: colors.text }]}>
                  Animal Actions
                </Text>
              </View>

              <TouchableOpacity
                style={styles.actionMenuItem}
                onPress={() => {
                  setShowActionModal(false);
                  exportToPDF();
                }}
              >
                <Ionicons
                  name="document-text-outline"
                  size={20}
                  color={colors.text}
                />
                <Text style={[styles.actionMenuText, { color: colors.text }]}>
                  Export PDF
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionMenuItem}
                onPress={() => {
                  setShowActionModal(false);
                  exportToCSV();
                }}
              >
                <Ionicons
                  name="download-outline"
                  size={20}
                  color={colors.text}
                />
                <Text style={[styles.actionMenuText, { color: colors.text }]}>
                  Export CSV
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionMenuItem}
                onPress={() => {
                  setShowActionModal(false);
                  showTransferOptions();
                }}
              >
                <Ionicons
                  name="arrow-forward-outline"
                  size={20}
                  color={colors.text}
                />
                <Text style={[styles.actionMenuText, { color: colors.text }]}>
                  Transfer Animal
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionMenuItem}
                onPress={() => {
                  setShowActionModal(false);
                  confirmStatusUpdate("released");
                }}
              >
                <Ionicons
                  name="checkmark-circle-outline"
                  size={20}
                  color="#4CAF50"
                />
                <Text style={[styles.actionMenuText, { color: "#4CAF50" }]}>
                  Mark as Released
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionMenuItem}
                onPress={() => {
                  setShowActionModal(false);
                  confirmStatusUpdate("deceased");
                }}
              >
                <Ionicons
                  name="close-circle-outline"
                  size={20}
                  color="#F44336"
                />
                <Text style={[styles.actionMenuText, { color: "#F44336" }]}>
                  Mark as Deceased
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionMenuItem}
                onPress={() => {
                  setShowActionModal(false);
                  confirmArchive();
                }}
              >
                <Ionicons
                  name="archive-outline"
                  size={20}
                  color={colors.text}
                />
                <Text style={[styles.actionMenuText, { color: colors.text }]}>
                  Archive Animal
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionMenuItem}
                onPress={() => {
                  setShowActionModal(false);
                  handleDelete();
                }}
              >
                <Ionicons name="trash-outline" size={20} color="#F44336" />
                <Text style={[styles.actionMenuText, { color: "#F44336" }]}>
                  Delete Animal
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.actionMenuItem, styles.actionMenuCancel]}
                onPress={() => setShowActionModal(false)}
              >
                <Text style={[styles.actionMenuText, { color: colors.text }]}>
                  Cancel
                </Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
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
  content: {
    flex: 1,
  },
  animalCard: {
    margin: 16,
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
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
  animalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  animalNameSection: {
    flex: 1,
  },
  animalName: {
    fontSize: 24,
    fontWeight: "bold",
  },
  animalSpecies: {
    fontSize: 18,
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
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  infoText: {
    fontSize: 14,
  },
  infoLabel: {
    fontSize: 14,
    fontWeight: "500",
  },
  medicalNotesContainer: {
    gap: 4,
  },
  medicalNotes: {
    fontSize: 14,
    lineHeight: 20,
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
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  logsSectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
  },
  viewAllText: {
    fontSize: 16,
    fontWeight: "500",
  },
  emptyLogs: {
    alignItems: "center",
    paddingVertical: 40,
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
  logsLoadingContainer: {
    alignItems: "center",
    paddingVertical: 40,
    gap: 12,
  },
  logsLoadingText: {
    fontSize: 14,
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
    fontSize: 14,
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
  },
  logCarePlan: {
    fontSize: 14,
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
  viewAllButton: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: "center",
    marginTop: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  actionModalContent: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 20,
    paddingBottom: 40,
    maxHeight: "70%",
  },
  actionModalHeader: {
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.1)",
    marginBottom: 8,
  },
  actionModalTitle: {
    fontSize: 18,
    fontWeight: "600",
    textAlign: "center",
  },
  actionMenuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
    gap: 16,
  },
  actionMenuText: {
    fontSize: 16,
  },
  actionMenuCancel: {
    justifyContent: "center",
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.1)",
    paddingTop: 20,
  },
});
