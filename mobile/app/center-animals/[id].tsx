import JuniperAdBanner from "@/components/JuniperAdBanner";
import { CenterAnimalCarePlanCard } from "@/components/center-animals/CenterAnimalCarePlanCard";
import { CenterAnimalDeleteModal } from "@/components/center-animals/CenterAnimalDeleteModal";
import { styles } from "@/components/center-animals/CenterAnimalDetail.styles";
import { CenterAnimalInfoCard } from "@/components/center-animals/CenterAnimalInfoCard";
import { CenterAnimalLogsSection } from "@/components/center-animals/CenterAnimalLogsSection";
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
import { buildCenterAnimalLogsCSV } from "@/utils/centerAnimalLogsCsv";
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
      const csvContent = buildCenterAnimalLogsCSV(logs);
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
          <CenterAnimalInfoCard
            animal={animal}
            colors={colors}
            getStatusColor={getStatusColor}
            getStatusText={getStatusText}
          />

          {/* Care Plan Card */}
          {animal.carePlan && (
            <CenterAnimalCarePlanCard
              animal={animal}
              colors={colors}
            />
          )}

          <CenterAnimalLogsSection
            animal={animal}
            logs={logs}
            logsLoading={logsLoading}
            colors={colors}
          />

          {/* Juniper Ad Banner */}
          <JuniperAdBanner animalType={animal.species} />
        </ScrollView>

        {/* Enhanced Delete Confirmation Modal */}
        <CenterAnimalDeleteModal
          showDeleteModal={showDeleteModal}
          setShowDeleteModal={setShowDeleteModal}
          animal={animal}
          colors={colors}
          handleDelete={handleDelete}
        />
      </View>
    </>
  );
}
