import JuniperAdBanner from "@/components/JuniperAdBanner";
import { AnimalActionModal } from "@/components/animals/AnimalActionModal";
import { AnimalCarePlanCard } from "@/components/animals/AnimalCarePlanCard";
import { styles } from "@/components/animals/AnimalDetail.styles";
import { AnimalInfoCard } from "@/components/animals/AnimalInfoCard";
import { AnimalLogsSection } from "@/components/animals/AnimalLogsSection";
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
import { generateAnimalLogsCSV } from "@/utils/animalLogsCsv";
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
  Alert,
  Platform,
  RefreshControl,
  ScrollView,
  Share,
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

  const generateCSVContent = () => generateAnimalLogsCSV(animal, logs);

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
          <AnimalInfoCard
            animal={animal}
            colors={colors}
            getStatusColor={getStatusColor}
            getStatusText={getStatusText}
          />

          {animal.carePlan && (
            <AnimalCarePlanCard animal={animal} colors={colors} />
          )}

          <AnimalLogsSection
            animal={animal}
            logs={logs}
            logsLoading={logsLoading}
            colors={colors}
          />

          {/* Juniper Ad Banner */}
          <JuniperAdBanner animalType={animal.species} />
        </ScrollView>

        {/* Action Menu Modal for Android */}
        <AnimalActionModal
          showActionModal={showActionModal}
          setShowActionModal={setShowActionModal}
          colors={colors}
          exportToPDF={exportToPDF}
          exportToCSV={exportToCSV}
          showTransferOptions={showTransferOptions}
          confirmStatusUpdate={confirmStatusUpdate}
          confirmArchive={confirmArchive}
          handleDelete={handleDelete}
        />
      </View>
    </>
  );
}
