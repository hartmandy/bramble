import { Colors } from "@/constants/Colors";
import { useAuth } from "@/contexts/AuthContext";
import { useColorScheme } from "@/hooks/useColorScheme";
import {
  getCenterUsers,
  getInvitations,
  getUserAnimalCounts,
  getUserStats,
} from "@/services/database";
import { User } from "@/types/database";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

interface UserWithStats extends User {
  animalCounts: {
    personal: number;
    center: number;
    total: number;
  };
  lifetimeStats: {
    total: number;
    personal: number;
    center: number;
  };
  isLoadingCounts?: boolean;
}

export default function AdminDashboardScreen() {
  const [users, setUsers] = useState<UserWithStats[]>([]);
  const [invitations, setInvitations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const { user } = useAuth();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const loadUsers = async () => {
    if (!user?.centerId) {
      Alert.alert("Error", "Center ID not found");
      return;
    }

    try {
      let centerUsers: User[] = [];
      let centerInvitations: any[] = [];

      try {
        centerUsers = await getCenterUsers(user.centerId);
      } catch (error: any) {
        console.error("Error loading center users:", error);
        Alert.alert(
          "Permission Error",
          "Unable to load center users. This is a Firebase security rules issue. You may need to update your Firestore security rules to allow admins to read users in their center.\n\nError: " +
            (error?.message || "Unknown error"),
        );
      }

      try {
        centerInvitations = await getInvitations(user.centerId);
      } catch {
        // Admins without invitation access simply see no pending invitations.
      }

      const initialUsers: UserWithStats[] = centerUsers.map((centerUser) => ({
        ...centerUser,
        animalCounts: {
          personal: 0,
          center: 0,
          total: 0,
        },
        lifetimeStats: {
          total: 0,
          personal: 0,
          center: 0,
        },
        isLoadingCounts: true,
      }));

      setUsers(initialUsers);

      const usersWithStats: UserWithStats[] = await Promise.all(
        centerUsers.map(async (centerUser) => {
          let animalCounts = { personal: 0, center: 0 };
          let userStats = null;

          try {
            animalCounts = await getUserAnimalCounts(centerUser.id);
          } catch (error) {
            animalCounts = { personal: 0, center: 0 };
          }

          try {
            userStats = await getUserStats(centerUser.id);
          } catch (error: any) {
            if (error?.code !== "permission-denied") {
              console.error("Unexpected error getting user stats:", error);
            }
          }

          return {
            ...centerUser,
            animalCounts: {
              personal: animalCounts.personal,
              center: animalCounts.center,
              total: animalCounts.personal + animalCounts.center,
            },
            lifetimeStats: {
              total: userStats?.lifetimeAnimalsHelped || 0,
              personal: userStats?.lifetimePersonalAnimals || 0,
              center: userStats?.lifetimeCenterAnimals || 0,
            },
            isLoadingCounts: false,
          };
        }),
      );

      usersWithStats.sort((a, b) => {
        const roleOrder = { admin: 0, rehabber: 1, volunteer: 2 };
        const aRole = roleOrder[a.role || "volunteer"];
        const bRole = roleOrder[b.role || "volunteer"];

        if (aRole !== bRole) {
          return aRole - bRole;
        }

        return a.name.localeCompare(b.name);
      });

      setUsers(usersWithStats);
      setInvitations(
        centerInvitations.filter(
          (inv) => !inv.used && new Date(inv.expiresAt) > new Date(),
        ),
      );
    } catch (error) {
      console.error("Error loading center users:", error);
      Alert.alert("Error", "Failed to load center users");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, [user?.centerId]);

  useFocusEffect(
    useCallback(() => {
      if (user?.centerId) {
        loadUsers();
      }
    }, [user?.centerId]),
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadUsers();
  };

  const getRoleColor = (role?: string) => {
    switch (role) {
      case "admin":
        return colors.tint;
      case "rehabber":
        return colors.tint;
      case "volunteer":
        return colors.accent;
      default:
        return colors.tabIconDefault;
    }
  };

  const renderUser = ({ item }: { item: UserWithStats }) => (
    <TouchableOpacity
      style={[
        styles.userCard,
        { backgroundColor: colors.background, borderColor: colors.border },
      ]}
      onPress={() => router.push(`/admin/edit-user/${item.id}`)}
    >
      <View style={styles.userHeader}>
        <View style={styles.userInfo}>
          <Text style={[styles.userName, { color: colors.text }]}>
            {item.name}
          </Text>
          <View style={styles.roleContainer}>
            <View
              style={[
                styles.roleBadge,
                { backgroundColor: getRoleColor(item.role) },
              ]}
            >
              <Text style={styles.roleText}>
                {item.role?.toUpperCase() || "VOLUNTEER"}
              </Text>
            </View>
          </View>
        </View>
        <Ionicons
          name="chevron-forward"
          size={20}
          color={colors.tabIconDefault}
        />
      </View>

      <View style={styles.userDetails}>
        <View style={styles.detailRow}>
          <Ionicons
            name="heart-outline"
            size={16}
            color={colors.tabIconDefault}
          />
          {item.isLoadingCounts ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator size="small" color={colors.tabIconDefault} />
              <Text
                style={[
                  styles.detailText,
                  { color: colors.tabIconDefault, marginLeft: 8 },
                ]}
              >
                Loading animals...
              </Text>
            </View>
          ) : (
            <Text style={[styles.detailText, { color: colors.tabIconDefault }]}>
              {item.animalCounts.personal}{" "}
              {item.animalCounts.personal === 1 ? "animal" : "animals"}
            </Text>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.tint} />
        <Text style={[styles.loadingText, { color: colors.text }]}>
          Loading center users...
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Center Team</Text>
        <View style={styles.headerButtons}>
          <TouchableOpacity
            style={[styles.addButton, { backgroundColor: colors.accent }]}
            onPress={() => router.push("/center-admin/foster-invitations")}
          >
            <Ionicons name="heart-outline" size={20} color="white" />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.addButton, { backgroundColor: colors.tint }]}
            onPress={() => router.push("/admin/invite-user")}
          >
            <Ionicons name="person-add" size={20} color="white" />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.statsContainer}>
        <View
          style={[
            styles.statCard,
            { backgroundColor: colors.background, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.statNumber, { color: colors.text }]}>
            {users.length}
          </Text>
          <Text style={[styles.statLabel, { color: colors.tabIconDefault }]}>
            Total Users
          </Text>
        </View>
        <View
          style={[
            styles.statCard,
            { backgroundColor: colors.background, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.statNumber, { color: colors.text }]}>
            {users.reduce((sum, user) => sum + user.animalCounts.total, 0)}
          </Text>
          <Text style={[styles.statLabel, { color: colors.tabIconDefault }]}>
            Animals in Care
          </Text>
        </View>
        <View
          style={[
            styles.statCard,
            { backgroundColor: colors.background, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.statNumber, { color: colors.text }]}>
            {users.filter((u) => u.role === "admin").length}
          </Text>
          <Text style={[styles.statLabel, { color: colors.tabIconDefault }]}>
            Admins
          </Text>
        </View>
      </View>

      <FlatList
        data={users}
        keyExtractor={(item) => item.id}
        renderItem={renderUser}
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
              name="people-outline"
              size={64}
              color={colors.tabIconDefault}
            />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              No team members yet
            </Text>
            <Text
              style={[
                styles.emptyDescription,
                { color: colors.tabIconDefault },
              ]}
            >
              Invite team members to get started
            </Text>
            <TouchableOpacity
              style={[styles.inviteButton, { backgroundColor: colors.tint }]}
              onPress={() => router.push("/admin/invite-user")}
            >
              <Text style={styles.inviteButtonText}>Invite User</Text>
            </TouchableOpacity>
          </View>
        }
        ListFooterComponent={
          invitations.length > 0 ? (
            <View style={styles.invitationsSection}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Pending Invitations ({invitations.length})
              </Text>
              {invitations.slice(0, 3).map((invitation) => (
                <View
                  key={invitation.id}
                  style={[
                    styles.invitationCard,
                    {
                      backgroundColor: colors.background,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View style={styles.invitationInfo}>
                    <Text
                      style={[styles.invitationEmail, { color: colors.text }]}
                    >
                      {invitation.email || "No email specified"}
                    </Text>
                    <Text
                      style={[
                        styles.invitationRole,
                        { color: colors.tabIconDefault },
                      ]}
                    >
                      {invitation.role?.toUpperCase()} • Code: {invitation.code}
                    </Text>
                    <Text
                      style={[
                        styles.invitationExpiry,
                        { color: colors.tabIconDefault },
                      ]}
                    >
                      Expires:{" "}
                      {new Date(invitation.expiresAt).toLocaleDateString()}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => {
                      Alert.alert(
                        "Invitation Code",
                        `Share this code: ${invitation.code}`,
                      );
                    }}
                  >
                    <Ionicons
                      name="copy-outline"
                      size={20}
                      color={colors.tint}
                    />
                  </TouchableOpacity>
                </View>
              ))}
              {invitations.length > 3 && (
                <Text
                  style={[
                    styles.moreInvitations,
                    { color: colors.tabIconDefault },
                  ]}
                >
                  +{invitations.length - 3} more invitations
                </Text>
              )}
            </View>
          ) : null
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
    gap: 16,
  },
  loadingText: {
    fontSize: 16,
    fontWeight: "500",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    paddingTop: 60,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
  },
  headerButtons: {
    flexDirection: "row",
    gap: 8,
  },
  addButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
  },
  statsContainer: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 12,
  },
  statCard: {
    flex: 1,
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
  },
  statNumber: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    textAlign: "center",
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 100,
  },
  userCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  userHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 4,
  },
  roleContainer: {
    flexDirection: "row",
  },
  roleBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  roleText: {
    fontSize: 10,
    fontWeight: "700",
    color: "white",
  },
  userDetails: {
    gap: 8,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  detailText: {
    fontSize: 14,
    flex: 1,
  },
  animalBreakdown: {
    fontSize: 12,
    fontStyle: "italic",
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 60,
    gap: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "600",
  },
  emptyDescription: {
    fontSize: 16,
    textAlign: "center",
  },
  inviteButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  inviteButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
  invitationsSection: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 12,
  },
  invitationCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    marginBottom: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  invitationInfo: {
    flex: 1,
  },
  invitationEmail: {
    fontSize: 14,
    fontWeight: "500",
    marginBottom: 2,
  },
  invitationRole: {
    fontSize: 12,
    marginBottom: 2,
  },
  invitationExpiry: {
    fontSize: 11,
  },
  moreInvitations: {
    fontSize: 12,
    textAlign: "center",
    fontStyle: "italic",
    marginTop: 8,
  },
});
