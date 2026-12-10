import { Colors } from "@/constants/Colors";
import { useAuth } from "@/contexts/AuthContext";
import { useColorScheme } from "@/hooks/useColorScheme";
import {
  cleanupExpiredInvitations,
  deleteFosterBoardInvitation,
  getFosterBoardInvitations,
} from "@/services/database";
import { Ionicons } from "@expo/vector-icons";
import { router, Stack, useFocusEffect } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  RefreshControl,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

interface FosterBoardInvitation {
  id: string;
  centerId: string;
  centerName: string;
  invitedUserId?: string;
  invitedEmail?: string;
  type: "foster_access";
  code: string;
  createdBy: string;
  createdAt: Date;
  expiresAt: Date;
  used: boolean;
  usedBy?: string;
  usedAt?: Date;
}

export default function FosterInvitationsScreen() {
  const [invitations, setInvitations] = useState<FosterBoardInvitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const { user } = useAuth();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const loadInvitations = async () => {
    if (!user?.centerId) {
      setLoading(false);
      return;
    }

    try {
      await cleanupExpiredInvitations();

      const data = await getFosterBoardInvitations(user.centerId);
      setInvitations(data);
    } catch (error) {
      console.error("Error loading foster board invitations:", error);
      Alert.alert("Error", "Failed to load foster board invitations");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadInvitations();
  }, [user?.centerId]);

  useFocusEffect(
    useCallback(() => {
      if (user?.centerId) {
        loadInvitations();
      }
    }, [user?.centerId]),
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadInvitations();
  };

  const shareInvitation = async (invitation: FosterBoardInvitation) => {
    const baseUrl = "https://bramblewild.app";
    const inviteUrl = `${baseUrl}/${invitation.code}`;

    const message = `You're invited to access ${
      invitation.centerName
    }'s Animal in Need Board on Bramble!
    
This invitation allows you to view and respond to animal in need requests from ${
      invitation.centerName
    } while keeping your own individual account.

Invitation Code: ${invitation.code}
Link: ${inviteUrl}

This invitation expires on ${formatDate(invitation.expiresAt)}.`;

    try {
      await Share.share({
        message,
        title: `Animal in Need Board Access for ${invitation.centerName}`,
      });
    } catch (error) {
      console.error("Error sharing invitation:", error);
    }
  };

  const handleDeleteInvitation = (invitation: FosterBoardInvitation) => {
    Alert.alert(
      "Delete Animal in Need Board Invitation",
      `Are you sure you want to delete this animal in need board invitation?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteFosterBoardInvitation(invitation.id);
              Alert.alert("Success", "Animal in need board invitation deleted");
              loadInvitations();
            } catch (error) {
              Alert.alert(
                "Error",
                "Failed to delete animal in need board invitation",
              );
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
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(date);
  };

  const isExpired = (date: Date) => {
    return new Date() > date;
  };

  const renderInvitation = ({ item }: { item: FosterBoardInvitation }) => (
    <View
      style={[
        styles.invitationCard,
        { backgroundColor: colors.background, borderColor: colors.border },
      ]}
    >
      <View style={styles.invitationHeader}>
        <View style={styles.invitationInfo}>
          <Text style={[styles.typeText, { color: colors.text }]}>
            Animal in Need Board Access
          </Text>
          <Text style={[styles.codeText, { color: colors.tabIconDefault }]}>
            Code: {item.code}
          </Text>
          {item.invitedEmail && (
            <Text style={[styles.emailText, { color: colors.tabIconDefault }]}>
              {item.invitedEmail}
            </Text>
          )}
        </View>

        <View style={styles.statusContainer}>
          {item.used ? (
            <View style={[styles.statusBadge, { backgroundColor: "#4CAF50" }]}>
              <Text style={styles.statusText}>Used</Text>
            </View>
          ) : isExpired(item.expiresAt) ? (
            <View style={[styles.statusBadge, { backgroundColor: "#F44336" }]}>
              <Text style={styles.statusText}>Expired</Text>
            </View>
          ) : (
            <View
              style={[styles.statusBadge, { backgroundColor: colors.accent }]}
            >
              <Text style={styles.statusText}>Active</Text>
            </View>
          )}
        </View>
      </View>

      <View style={styles.invitationDetails}>
        <Text style={[styles.detailText, { color: colors.tabIconDefault }]}>
          Created: {formatDate(item.createdAt)}
        </Text>
        <Text style={[styles.detailText, { color: colors.tabIconDefault }]}>
          Expires: {formatDate(item.expiresAt)}
        </Text>
        {item.used && item.usedAt && (
          <Text style={[styles.detailText, { color: colors.tabIconDefault }]}>
            Used: {formatDate(item.usedAt)}
          </Text>
        )}
      </View>

      <View style={styles.invitationActions}>
        {!item.used && !isExpired(item.expiresAt) && (
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: colors.accent }]}
            onPress={() => shareInvitation(item)}
          >
            <Ionicons name="share-outline" size={16} color="white" />
            <Text style={styles.actionButtonText}>Share</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: "#F44336" }]}
          onPress={() => handleDeleteInvitation(item)}
        >
          <Ionicons name="trash-outline" size={16} color="white" />
          <Text style={styles.actionButtonText}>Delete</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  if (loading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <Stack.Screen options={{ title: "Animal in Need Board Invitations" }} />
        <Text style={[styles.loadingText, { color: colors.text }]}>
          Loading animal in need board invitations...
        </Text>
      </View>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: "Animal in Need Board Invitations",
          headerShown: true,
          headerBackTitle: "Back",
          headerRight: () => (
            <TouchableOpacity
              onPress={() => router.push("/center-admin/invite-foster" as any)}
              style={{ marginRight: -8 }}
            >
              <Ionicons name="add" size={24} color="white" />
            </TouchableOpacity>
          ),
        }}
      />

      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <FlatList
          data={invitations}
          keyExtractor={(item) => item.id}
          renderItem={renderInvitation}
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
                name="heart-outline"
                size={64}
                color={colors.tabIconDefault}
              />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                No animal in need invitations yet
              </Text>
              <Text
                style={[
                  styles.emptyDescription,
                  { color: colors.tabIconDefault },
                ]}
              >
                Create invitations to give individual rehabbers access to your
                animal in need board
              </Text>
              <TouchableOpacity
                style={[
                  styles.createFirstButton,
                  { backgroundColor: colors.accent },
                ]}
                onPress={() =>
                  router.push("/center-admin/invite-foster" as any)
                }
              >
                <Text style={styles.createFirstButtonText}>
                  Create Animal in Need Invitation
                </Text>
              </TouchableOpacity>
            </View>
          }
          ListHeaderComponent={
            invitations.length > 0 ? (
              <View style={styles.headerInfo}>
                <Text style={[styles.headerText, { color: colors.text }]}>
                  Animal in need board invitations allow individual rehabbers to
                  access your animal in need posts while keeping their own
                  separate accounts. These invitations expire in 30 days.
                </Text>
              </View>
            ) : null
          }
        />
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
  listContent: {
    padding: 16,
  },
  headerInfo: {
    backgroundColor: "rgba(151, 178, 151, 0.1)",
    padding: 16,
    borderRadius: 8,
    marginBottom: 16,
  },
  headerText: {
    fontSize: 14,
    lineHeight: 20,
  },
  invitationCard: {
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
  invitationHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  invitationInfo: {
    flex: 1,
  },
  typeText: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 4,
  },
  codeText: {
    fontSize: 16,
    fontFamily: "monospace",
    marginBottom: 4,
  },
  emailText: {
    fontSize: 14,
  },
  statusContainer: {
    alignItems: "flex-end",
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  statusText: {
    color: "white",
    fontSize: 12,
    fontWeight: "600",
  },
  invitationDetails: {
    marginBottom: 12,
    gap: 2,
  },
  detailText: {
    fontSize: 12,
  },
  invitationActions: {
    flexDirection: "row",
    gap: 8,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    gap: 4,
  },
  actionButtonText: {
    color: "white",
    fontSize: 12,
    fontWeight: "600",
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 80,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "600",
    marginTop: 16,
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 14,
    textAlign: "center",
    marginBottom: 24,
    paddingHorizontal: 20,
  },
  createFirstButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  createFirstButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
});
