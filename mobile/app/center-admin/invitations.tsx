import { Colors } from "@/constants/Colors";
import { useAuth } from "@/contexts/AuthContext";
import { useColorScheme } from "@/hooks/useColorScheme";
import {
  cleanupExpiredInvitations,
  deleteInvitation,
  getInvitations,
} from "@/services/database";
import { Ionicons } from "@expo/vector-icons";
import { Stack, useFocusEffect } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  Modal,
  RefreshControl,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

interface Invitation {
  id: string;
  centerId: string;
  centerName: string;
  role: "rehabber" | "volunteer";
  email?: string;
  code: string;
  createdBy: string;
  createdAt: Date;
  expiresAt: Date;
  used: boolean;
  usedBy?: string;
  usedAt?: Date;
}

export default function InvitationsScreen() {
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedRole, setSelectedRole] = useState<"rehabber" | "volunteer">(
    "volunteer",
  );
  const [emailInput, setEmailInput] = useState("");
  const [creating, setCreating] = useState(false);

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

      const data = await getInvitations(user.centerId);
      setInvitations(data);
    } catch (error) {
      console.error("Error loading invitations:", error);
      Alert.alert("Error", "Failed to load invitations");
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

  const handleCreateInvitation = async () => {
    if (!user?.centerId || !user?.centerName) {
      Alert.alert("Error", "Center information not found");
      return;
    }

    setCreating(true);
    try {
      Alert.alert("Success", "Invitation created successfully");
      setShowCreateModal(false);
      setEmailInput("");
      setSelectedRole("volunteer");
      loadInvitations();
    } catch (error) {
      console.error("Error creating invitation:", error);
      Alert.alert("Error", "Failed to create invitation");
    } finally {
      setCreating(false);
    }
  };

  const shareInvitation = async (invitation: Invitation) => {
    const baseUrl = "https://bramblewild.app";
    const inviteUrl = `${baseUrl}/${invitation.code}`;

    const message = `You're invited to join ${invitation.centerName} on Bramble!
    
Role: ${invitation.role === "rehabber" ? "Rehabber" : "Volunteer"}
Invitation Code: ${invitation.code}
Link: ${inviteUrl}

This invitation expires on ${formatDate(invitation.expiresAt)}.`;

    try {
      await Share.share({
        message,
        title: `Invitation to ${invitation.centerName}`,
      });
    } catch (error) {
      console.error("Error sharing invitation:", error);
    }
  };

  const handleDeleteInvitation = (invitation: Invitation) => {
    Alert.alert(
      "Delete Invitation",
      `Are you sure you want to delete this invitation for a ${invitation.role}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteInvitation(invitation.id);
              Alert.alert("Success", "Invitation deleted");
              loadInvitations();
            } catch (error) {
              Alert.alert("Error", "Failed to delete invitation");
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

  const renderInvitation = ({ item }: { item: Invitation }) => (
    <View
      style={[
        styles.invitationCard,
        { backgroundColor: colors.background, borderColor: colors.border },
      ]}
    >
      <View style={styles.invitationHeader}>
        <View style={styles.invitationInfo}>
          <Text style={[styles.roleText, { color: colors.text }]}>
            {item.role === "rehabber" ? "Rehabber" : "Volunteer"}
          </Text>
          <Text style={[styles.codeText, { color: colors.tabIconDefault }]}>
            Code: {item.code}
          </Text>
          {item.email && (
            <Text style={[styles.emailText, { color: colors.tabIconDefault }]}>
              {item.email}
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
        <Stack.Screen options={{ title: "Invitations" }} />
        <Text style={[styles.loadingText, { color: colors.text }]}>
          Loading invitations...
        </Text>
      </View>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: "Manage Invitations",
          headerShown: true,
          headerBackTitle: "Back",
          headerRight: () => (
            <TouchableOpacity
              onPress={() => setShowCreateModal(true)}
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
                name="mail-outline"
                size={64}
                color={colors.tabIconDefault}
              />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                No invitations yet
              </Text>
              <Text
                style={[
                  styles.emptyDescription,
                  { color: colors.tabIconDefault },
                ]}
              >
                Create your first invitation to invite team members
              </Text>
              <TouchableOpacity
                style={[
                  styles.createFirstButton,
                  { backgroundColor: colors.accent },
                ]}
                onPress={() => setShowCreateModal(true)}
              >
                <Text style={styles.createFirstButtonText}>
                  Create Invitation
                </Text>
              </TouchableOpacity>
            </View>
          }
          ListHeaderComponent={
            invitations.length > 0 ? (
              <View style={styles.headerInfo}>
                <Text style={[styles.headerText, { color: colors.text }]}>
                  Team invitations create free accounts for new users to join
                  your center staff. They expire in 7 days. For existing
                  individual rehabbers who want animal in need board access
                  only, use "Animal in Need Board Invitations" instead.
                </Text>
              </View>
            ) : null
          }
        />
      </View>

      {/* Create Invitation Modal */}
      <Modal
        visible={showCreateModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowCreateModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalContent,
              { backgroundColor: colors.background },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                Create Invitation
              </Text>
              <TouchableOpacity
                onPress={() => setShowCreateModal(false)}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              <Text style={[styles.fieldLabel, { color: colors.text }]}>
                Role
              </Text>
              <View style={styles.roleSelector}>
                <TouchableOpacity
                  style={[
                    styles.roleOption,
                    selectedRole === "volunteer" && styles.roleOptionActive,
                    {
                      borderColor: colors.border,
                      backgroundColor:
                        selectedRole === "volunteer"
                          ? colors.accent
                          : colors.background,
                    },
                  ]}
                  onPress={() => setSelectedRole("volunteer")}
                >
                  <Text
                    style={[
                      styles.roleOptionText,
                      {
                        color:
                          selectedRole === "volunteer" ? "white" : colors.text,
                      },
                    ]}
                  >
                    Volunteer
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.roleOption,
                    selectedRole === "rehabber" && styles.roleOptionActive,
                    {
                      borderColor: colors.border,
                      backgroundColor:
                        selectedRole === "rehabber"
                          ? colors.accent
                          : colors.background,
                    },
                  ]}
                  onPress={() => setSelectedRole("rehabber")}
                >
                  <Text
                    style={[
                      styles.roleOptionText,
                      {
                        color:
                          selectedRole === "rehabber" ? "white" : colors.text,
                      },
                    ]}
                  >
                    Rehabber
                  </Text>
                </TouchableOpacity>
              </View>

              <Text style={[styles.fieldLabel, { color: colors.text }]}>
                Email Address (Optional)
              </Text>
              <TextInput
                style={[
                  styles.emailInput,
                  { color: colors.text, borderColor: colors.border },
                ]}
                placeholder="Enter email address..."
                placeholderTextColor={colors.tabIconDefault}
                value={emailInput}
                onChangeText={setEmailInput}
                keyboardType="email-address"
                autoCapitalize="none"
              />

              <Text style={[styles.helpText, { color: colors.tabIconDefault }]}>
                The invitation will expire in 7 days and can be used once.
              </Text>
            </View>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: colors.border }]}
                onPress={() => setShowCreateModal(false)}
              >
                <Text style={[styles.modalButtonText, { color: colors.text }]}>
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: colors.accent }]}
                onPress={handleCreateInvitation}
                disabled={creating}
              >
                <Text style={[styles.modalButtonText, { color: "white" }]}>
                  {creating ? "Creating..." : "Create"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  roleText: {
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
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContent: {
    borderRadius: 16,
    width: "100%",
    maxWidth: 400,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5E5",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "600",
  },
  closeButton: {
    padding: 4,
  },
  modalBody: {
    padding: 20,
    gap: 16,
  },
  fieldLabel: {
    fontSize: 16,
    fontWeight: "500",
    marginBottom: 8,
  },
  roleSelector: {
    flexDirection: "row",
    gap: 12,
  },
  roleOption: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderRadius: 8,
    alignItems: "center",
  },
  roleOptionActive: {
    // Active styling handled inline
  },
  roleOptionText: {
    fontSize: 14,
    fontWeight: "500",
  },
  emailInput: {
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    fontSize: 16,
  },
  helpText: {
    fontSize: 12,
    lineHeight: 18,
  },
  modalFooter: {
    flexDirection: "row",
    padding: 20,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: "#E5E5E5",
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  modalButtonText: {
    fontSize: 16,
    fontWeight: "600",
  },
});
