import { Colors } from "@/constants/Colors";
import { useAuth } from "@/contexts/AuthContext";
import { useBadge } from "@/contexts/BadgeContext";
import { useColorScheme } from "@/hooks/useColorScheme";
import {
  getAnimals,
  getArchivedAnimals,
  getArchivedCenterAnimals,
  getCenterAnimals,
} from "@/services/database";
import { clearOfflineMode } from "@/services/localStorage";
import { Animal, CenterAnimal } from "@/types/database";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  Image,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

type DisplayAnimal = CenterAnimal | (Animal & { isPersonal?: boolean });

export default function AnimalsScreen() {
  const [animals, setAnimals] = useState<DisplayAnimal[]>([]);
  const [filteredAnimals, setFilteredAnimals] = useState<DisplayAnimal[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isOffline, setIsOffline] = useState(false);
  const [viewMode, setViewMode] = useState<"personal" | "center">("personal");
  const [archiveFilter, setArchiveFilter] = useState<
    "active" | "archived" | "all"
  >("active");

  const { user } = useAuth();
  const { markAnimalsAsRead } = useBadge();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const isIndividual = user?.subscriptionType === "individual";
  const isCenter = user?.subscriptionType === "center";
  const isAdmin = user?.role === "admin";
  const isVolunteer = user?.role === "volunteer";
  const isRehabber = user?.role === "rehabber";
  const hasRehabTitle = user?.title?.includes("rehab");

  const canSeePersonalAnimals = isIndividual || hasRehabTitle;
  const canSeeCenterAnimals =
    isCenter && (isAdmin || isVolunteer || isRehabber);

  const showToggle = isCenter;

  const loadAnimals = async () => {
    if (!user) {
      return;
    }
    try {
      const offlineMode = await AsyncStorage.getItem("offline_mode");
      setIsOffline(offlineMode === "true");

      let animalData: DisplayAnimal[] = [];

      if (isIndividual) {
        if (archiveFilter === "active") {
          const personalAnimals = await getAnimals(user.id);
          animalData = personalAnimals;
        } else if (archiveFilter === "archived") {
          const archivedAnimals = await getArchivedAnimals(user.id);
          animalData = archivedAnimals;
        } else {
          const [activeAnimals, archivedAnimals] = await Promise.all([
            getAnimals(user.id),
            getArchivedAnimals(user.id),
          ]);
          animalData = [...activeAnimals, ...archivedAnimals];
        }
      } else if (isCenter && user.centerId) {
        if (showToggle) {
          if (viewMode === "personal") {
            if (archiveFilter === "active") {
              const personalAnimals = await getAnimals(user.id);
              animalData = personalAnimals;
            } else if (archiveFilter === "archived") {
              const archivedAnimals = await getArchivedAnimals(user.id);
              animalData = archivedAnimals;
            } else {
              const [activeAnimals, archivedAnimals] = await Promise.all([
                getAnimals(user.id),
                getArchivedAnimals(user.id),
              ]);
              animalData = [...activeAnimals, ...archivedAnimals];
            }
          } else {
            if (archiveFilter === "active") {
              const centerAnimals = await getCenterAnimals(user.centerId);
              animalData = centerAnimals;
            } else if (archiveFilter === "archived") {
              const archivedCenterAnimals = await getArchivedCenterAnimals(
                user.centerId,
              );
              animalData = archivedCenterAnimals;
            } else {
              const [activeCenterAnimals, archivedCenterAnimals] =
                await Promise.all([
                  getCenterAnimals(user.centerId),
                  getArchivedCenterAnimals(user.centerId),
                ]);
              animalData = [...activeCenterAnimals, ...archivedCenterAnimals];
            }
          }
        } else {
          if (canSeeCenterAnimals) {
            if (archiveFilter === "active") {
              const centerAnimals = await getCenterAnimals(user.centerId);
              animalData = centerAnimals;
            } else if (archiveFilter === "archived") {
              const archivedCenterAnimals = await getArchivedCenterAnimals(
                user.centerId,
              );
              animalData = archivedCenterAnimals;
            } else {
              const [activeCenterAnimals, archivedCenterAnimals] =
                await Promise.all([
                  getCenterAnimals(user.centerId),
                  getArchivedCenterAnimals(user.centerId),
                ]);
              animalData = [...activeCenterAnimals, ...archivedCenterAnimals];
            }
          } else if (canSeePersonalAnimals) {
            if (archiveFilter === "active") {
              const personalAnimals = await getAnimals(user.id);
              animalData = personalAnimals;
            } else if (archiveFilter === "archived") {
              const archivedAnimals = await getArchivedAnimals(user.id);
              animalData = archivedAnimals;
            } else {
              const [activeAnimals, archivedAnimals] = await Promise.all([
                getAnimals(user.id),
                getArchivedAnimals(user.id),
              ]);
              animalData = [...activeAnimals, ...archivedAnimals];
            }
          }
        }
      } else if (isCenter && !user.centerId) {
        console.error("[AnimalsScreen] Center user missing centerId");
        Alert.alert(
          "Error",
          "Your account is not associated with a center. Please contact support.",
        );
      }

      setAnimals(animalData);
      setFilteredAnimals(animalData);

      const updatedOfflineMode = await AsyncStorage.getItem("offline_mode");
      setIsOffline(updatedOfflineMode === "true");

      if (animalData && updatedOfflineMode === "true") {
        await clearOfflineMode();
        setIsOffline(false);
      }
    } catch (error) {
      console.error("Error loading animals:", error);
      const errorMessage =
        error instanceof Error ? error.message : "Failed to load animals";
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
    const setDefaultView = async () => {
      if (!user || !showToggle) return;

      try {
        const personalAnimals = await getAnimals(user.id);
        if (personalAnimals.length > 0) {
          setViewMode("personal");
        } else {
          setViewMode("center");
        }
      } catch (error) {
        setViewMode("center");
      }
    };

    setDefaultView();
  }, [user?.id, showToggle]);

  useEffect(() => {
    if (!user) {
      setAnimals([]);
      setFilteredAnimals([]);
      setLoading(false);
      return;
    }
    loadAnimals();
  }, [user, viewMode, archiveFilter]);

  useFocusEffect(
    useCallback(() => {
      if (user) {
        loadAnimals();
        markAnimalsAsRead();
      }
    }, [
      user,
      viewMode,
      archiveFilter,
      isIndividual,
      isCenter,
      showToggle,
      canSeeCenterAnimals,
      canSeePersonalAnimals,
    ]),
  );

  useEffect(() => {
    let filtered = animals;

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((animal) => {
        const nameMatch = animal.name.toLowerCase().includes(query);
        const speciesMatch = animal.species.toLowerCase().includes(query);

        const animalId = animal.animalId || "";
        const idMatch = animalId.toLowerCase().includes(query);

        const location = animal.location || "";
        const locationMatch = location.toLowerCase().includes(query);

        const carePlan = animal.carePlan || "";
        const carePlanMatch = carePlan.toLowerCase().includes(query);

        const medicalNotes =
          "medicalNotes" in animal ? animal.medicalNotes || "" : "";
        const medicalNotesMatch = medicalNotes.toLowerCase().includes(query);

        const medication = animal.medicationNeeded || "";
        const medicationMatch = medication.toLowerCase().includes(query);

        return (
          nameMatch ||
          speciesMatch ||
          idMatch ||
          locationMatch ||
          carePlanMatch ||
          medicalNotesMatch ||
          medicationMatch
        );
      });
    }

    setFilteredAnimals(filtered);
  }, [animals, searchQuery]);

  const onRefresh = () => {
    setRefreshing(true);
    loadAnimals();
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

  const renderAnimal = ({ item }: { item: DisplayAnimal }) => (
    <TouchableOpacity
      style={[
        styles.animalCard,
        { backgroundColor: colors.background, borderColor: colors.border },
      ]}
      onPress={() => {
        const isCenterAnimal = "centerId" in item && !("userId" in item);
        const route = isCenterAnimal
          ? `/center-animals/${item.id}`
          : `/animals/${item.id}`;
        router.push(route as any);
      }}
    >
      <View style={styles.animalCardContent}>
        {item.photoUrl && (
          <View style={styles.animalPhotoContainer}>
            <Image source={{ uri: item.photoUrl }} style={styles.animalPhoto} />
          </View>
        )}
        <View style={styles.animalInfo}>
          <Text style={[styles.animalName, { color: colors.text }]}>
            {item.name}
          </Text>
          <Text style={[styles.animalSpecies, { color: colors.textSecondary }]}>
            {item.species}
          </Text>
          <View style={styles.statusContainer}>
            <View
              style={[
                styles.statusDot,
                { backgroundColor: getStatusColor(item.status) },
              ]}
            />
            <Text
              style={[
                styles.statusText,
                { color: getStatusColor(item.status) },
              ]}
            >
              {getStatusText(item.status)}
            </Text>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.icon} />
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.text }}>Loading animals...</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <View style={styles.titleContainer}>
          <Text style={[styles.title, { color: colors.text }]}>
            Animals in Care
          </Text>
          {isOffline && (
            <View style={styles.offlineIndicator}>
              <Ionicons name="cloud-offline" size={14} color="#FF9800" />
              <Text style={styles.offlineText}>Offline</Text>
            </View>
          )}
        </View>
        <TouchableOpacity
          style={[styles.addButton, { backgroundColor: colors.tint }]}
          onPress={() => {
            let route = "/animals/add";
            if (user?.subscriptionType === "center") {
              route =
                viewMode === "personal"
                  ? "/animals/add"
                  : "/center-animals/add";
            }
            router.push(route as any);
          }}
        >
          <Ionicons name="add" size={24} color="white" />
        </TouchableOpacity>
      </View>

      {/* Toggle buttons for center users who can see both views */}
      {showToggle && (
        <View style={styles.toggleContainer}>
          <TouchableOpacity
            style={[
              styles.toggleButton,
              viewMode === "personal" && styles.toggleButtonActive,
              {
                borderColor: colors.border,
                backgroundColor:
                  viewMode === "personal" ? colors.tint : colors.background,
              },
            ]}
            onPress={() => setViewMode("personal")}
          >
            <Text
              style={[
                styles.toggleButtonText,
                { color: viewMode === "personal" ? "white" : colors.text },
              ]}
            >
              My Animals
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.toggleButton,
              viewMode === "center" && styles.toggleButtonActive,
              {
                borderColor: colors.border,
                backgroundColor:
                  viewMode === "center" ? colors.tint : colors.background,
              },
            ]}
            onPress={() => setViewMode("center")}
          >
            <Text
              style={[
                styles.toggleButtonText,
                { color: viewMode === "center" ? "white" : colors.text },
              ]}
            >
              Center Animals
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Archive filter buttons */}
      <View style={styles.toggleContainer}>
        <TouchableOpacity
          style={[
            styles.toggleButton,
            archiveFilter === "active" && styles.toggleButtonActive,
            {
              borderColor: colors.border,
              backgroundColor:
                archiveFilter === "active" ? colors.tint : colors.background,
            },
          ]}
          onPress={() => setArchiveFilter("active")}
        >
          <Text
            style={[
              styles.toggleButtonText,
              { color: archiveFilter === "active" ? "white" : colors.text },
            ]}
          >
            Active
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.toggleButton,
            archiveFilter === "archived" && styles.toggleButtonActive,
            {
              borderColor: colors.border,
              backgroundColor:
                archiveFilter === "archived" ? colors.tint : colors.background,
            },
          ]}
          onPress={() => setArchiveFilter("archived")}
        >
          <Text
            style={[
              styles.toggleButtonText,
              { color: archiveFilter === "archived" ? "white" : colors.text },
            ]}
          >
            Archived
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.toggleButton,
            archiveFilter === "all" && styles.toggleButtonActive,
            {
              borderColor: colors.border,
              backgroundColor:
                archiveFilter === "all" ? colors.tint : colors.background,
            },
          ]}
          onPress={() => setArchiveFilter("all")}
        >
          <Text
            style={[
              styles.toggleButtonText,
              { color: archiveFilter === "all" ? "white" : colors.text },
            ]}
          >
            All
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.searchContainer}>
        <Ionicons
          name="search"
          size={20}
          color={colors.tabIconDefault}
          style={styles.searchIcon}
        />
        <TextInput
          style={[
            styles.searchInput,
            { color: colors.text, borderColor: colors.border },
          ]}
          placeholder="Search animals..."
          placeholderTextColor={colors.tabIconDefault}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      <FlatList
        data={filteredAnimals}
        keyExtractor={(item) => item.id}
        renderItem={renderAnimal}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.tint}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons
              name="paw-outline"
              size={100}
              color={colors.icon}
              style={styles.emptyStateIcon}
            />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              {searchQuery ? "No animals found" : "No animals yet"}
            </Text>
            <Text
              style={[
                styles.emptyDescription,
                { color: colors.tabIconDefault },
              ]}
            >
              {searchQuery
                ? "Try adjusting your search"
                : "Add your first animal to get started"}
            </Text>
            {!searchQuery && (
              <TouchableOpacity
                style={[
                  styles.addFirstButton,
                  { backgroundColor: colors.tint },
                ]}
                onPress={() => {
                  // Use the same logic as the main add button
                  let route = "/animals/add";
                  if (user?.subscriptionType === "center") {
                    route =
                      viewMode === "personal"
                        ? "/animals/add"
                        : "/center-animals/add";
                  }

                  router.push(route as any);
                }}
              >
                <Text style={styles.addFirstButtonText}>Add Animal</Text>
              </TouchableOpacity>
            )}
          </View>
        }
      />
    </View>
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
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    paddingTop: 60,
  },
  titleContainer: {
    flex: 1,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
  },
  offlineIndicator: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
    gap: 4,
  },
  offlineText: {
    fontSize: 12,
    color: "#FF9800",
    fontWeight: "500",
  },
  addButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
  },
  toggleContainer: {
    flexDirection: "row",
    marginHorizontal: 16,
    marginBottom: 16,
    gap: 8,
  },
  toggleButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  toggleButtonActive: {
    // Active styling handled inline with backgroundColor
  },
  toggleButtonText: {
    fontSize: 14,
    fontWeight: "500",
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 16,
    marginBottom: 16,
  },
  searchIcon: {
    position: "absolute",
    left: 12,
    zIndex: 1,
  },
  searchInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 12,
    paddingLeft: 40,
    paddingRight: 12,
    fontSize: 16,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 100,
  },
  animalCard: {
    borderWidth: 1,
    borderRadius: 8,
    marginBottom: 8,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  animalCardContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  animalPhotoContainer: {
    marginRight: 12,
  },
  animalPhoto: {
    width: 50,
    height: 50,
    borderRadius: 8,
  },
  animalInfo: {
    flex: 1,
  },
  animalName: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 4,
  },
  animalSpecies: {
    fontSize: 14,
    marginBottom: 8,
  },
  statusContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  statusText: {
    fontSize: 14,
    fontWeight: "500",
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 60,
  },
  emptyStateIcon: {
    opacity: 0.6,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "600",
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 16,
    textAlign: "center",
    marginBottom: 24,
  },
  addFirstButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  addFirstButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
});
