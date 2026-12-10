import CareStatistics from "@/components/CareStatistics";
import SubscriptionManagement from "@/components/SubscriptionManagement";
import ThemeToggle from "@/components/ThemeToggle";
import { Colors } from "@/constants/Colors";
import { useAuth } from "@/contexts/AuthContext";
import { useColorScheme } from "@/hooks/useColorScheme";
import { updateUser } from "@/services/database";
import { Ionicons } from "@expo/vector-icons";
import { Stack, router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export default function ProfileScreen() {
  const { user, logout, deleteAccount, refreshPermissions } = useAuth();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const [loading, setLoading] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [newName, setNewName] = useState(user?.name || "");
  const [chatMentionNotifications, setChatMentionNotifications] =
    useState(true);
  const [scheduleNotifications, setScheduleNotifications] = useState(true);
  const [fosterBoardNotifications, setFosterBoardNotifications] =
    useState(true);

  useEffect(() => {
    if (user?.notificationSettings) {
      setChatMentionNotifications(
        user.notificationSettings.chatMentions ?? true,
      );
      setScheduleNotifications(user.notificationSettings.schedule ?? true);
      setFosterBoardNotifications(
        user.notificationSettings.fosterPosts ?? true,
      );
    }
  }, [user]);

  const handleSaveName = async () => {
    if (!user || !newName.trim()) return;

    try {
      setLoading(true);
      await updateUser(user.id, { name: newName.trim() });
      await refreshPermissions();
      setEditingName(false);
      Alert.alert("Success", "Name updated successfully");
    } catch (error) {
      console.error("Error updating name:", error);
      Alert.alert("Error", "Failed to update name");
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      setLoading(true);
      await logout();
      router.replace("/auth/login");
    } catch (error) {
      console.error("Error signing out:", error);
      Alert.alert("Error", "Failed to sign out");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    try {
      setLoading(true);
      await deleteAccount();
      router.replace("/auth/login");
    } catch (error: any) {
      console.error("Profile screen: Error deleting account:", error);

      let errorMessage = "Failed to delete account. Please try again.";

      if (error.code === "auth/requires-recent-login") {
        errorMessage =
          "Please sign out and sign back in, then try deleting your account again.";
      } else if (error.code === "permission-denied") {
        errorMessage = "You do not have permission to delete this account.";
      } else if (error.message) {
        errorMessage = error.message;
      }

      Alert.alert("Error", errorMessage);
      setLoading(false);
      setShowDeleteModal(false);
    }
  };

  const handleChatMentionToggle = async (value: boolean) => {
    if (!user) return;
    setChatMentionNotifications(value);

    try {
      await updateUser(user.id, {
        notificationSettings: {
          ...user.notificationSettings,
          chatMentions: value,
          fosterPosts: fosterBoardNotifications,
          fosterMentions: value,
          careLogs: value,
          schedule: scheduleNotifications,
        },
      });
      await refreshPermissions();
    } catch (error) {
      console.error("Error updating notification preferences:", error);
      setChatMentionNotifications(!value);
    }
  };

  const handleScheduleToggle = async (value: boolean) => {
    if (!user) return;
    setScheduleNotifications(value);

    try {
      await updateUser(user.id, {
        notificationSettings: {
          ...user.notificationSettings,
          chatMentions: chatMentionNotifications,
          fosterPosts: fosterBoardNotifications,
          fosterMentions: chatMentionNotifications,
          careLogs: chatMentionNotifications,
          schedule: value,
        },
      });
      await refreshPermissions();
    } catch (error) {
      console.error("Error updating notification preferences:", error);
      setScheduleNotifications(!value);
    }
  };

  const handleFosterBoardToggle = async (value: boolean) => {
    if (!user) return;
    setFosterBoardNotifications(value);

    try {
      await updateUser(user.id, {
        notificationSettings: {
          ...user.notificationSettings,
          chatMentions: chatMentionNotifications,
          fosterPosts: value,
          fosterMentions: chatMentionNotifications,
          careLogs: chatMentionNotifications,
          schedule: scheduleNotifications,
        },
      });
      await refreshPermissions();
    } catch (error) {
      console.error("Error updating notification preferences:", error);
      setFosterBoardNotifications(!value);
    }
  };

  const confirmDeleteAccount = () => {
    Alert.alert(
      "Delete Account",
      "Are you sure you want to delete your account? This action cannot be undone and will permanently delete all your data.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => setShowDeleteModal(true),
        },
      ],
    );
  };

  const getRoleDisplayName = (role?: string) => {
    switch (role) {
      case "admin":
        return "Administrator";
      case "rehabber":
        return "Rehabber";
      case "volunteer":
        return "Volunteer";
      default:
        return "User";
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen
        options={{
          title: "Profile",
          headerShown: true,
          headerStyle: {
            backgroundColor: colors.tint,
          },
          headerTintColor: "#FFFFFF",
        }}
      />

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
      >
        {/* User Info Section */}
        <View
          style={[
            styles.section,
            { backgroundColor: colors.background, borderColor: colors.border },
          ]}
        >
          <View style={styles.userInfo}>
            <View style={[styles.avatar, { backgroundColor: colors.tint }]}>
              <Ionicons name="person" size={32} color="white" />
            </View>
            <View style={styles.userDetails}>
              <View style={styles.nameContainer}>
                {editingName ? (
                  <View style={styles.nameEditContainer}>
                    <TextInput
                      style={[
                        styles.nameInput,
                        { color: colors.text, borderColor: colors.border },
                      ]}
                      value={newName}
                      onChangeText={setNewName}
                      placeholder="Enter your name"
                      placeholderTextColor={colors.icon}
                      autoFocus
                      maxLength={50}
                    />
                    <View style={styles.nameEditButtons}>
                      <TouchableOpacity
                        onPress={() => {
                          setEditingName(false);
                          setNewName(user?.name || "");
                        }}
                        style={styles.nameEditButton}
                      >
                        <Ionicons name="close" size={20} color={colors.icon} />
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={handleSaveName}
                        style={styles.nameEditButton}
                        disabled={loading || !newName.trim()}
                      >
                        <Ionicons
                          name="checkmark"
                          size={20}
                          color={colors.tint}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                ) : (
                  <View style={styles.nameDisplayContainer}>
                    <Text style={[styles.userName, { color: colors.text }]}>
                      {user?.name || "Unknown User"}
                    </Text>
                    <TouchableOpacity
                      onPress={() => {
                        setEditingName(true);
                        setNewName(user?.name || "");
                      }}
                      style={styles.editNameButton}
                    >
                      <Ionicons name="pencil" size={16} color={colors.icon} />
                    </TouchableOpacity>
                  </View>
                )}
              </View>
              <Text style={[styles.userEmail, { color: colors.icon }]}>
                {user?.email || "No email"}
              </Text>
              <Text style={[styles.userRole, { color: colors.tint }]}>
                {getRoleDisplayName(user?.role)}
              </Text>
            </View>
          </View>
        </View>

        {/* Notification Settings */}
        <View
          style={[
            styles.section,
            {
              backgroundColor: colors.background,
              borderColor: colors.border,
            },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Notification Settings
          </Text>

          {/* hidden for individual-only launch; uncomment to re-enable
          {user?.subscriptionType === "center" && (
            <View style={styles.notificationRow}>
              <View style={styles.notificationInfo}>
                <Ionicons name="at" size={20} color={colors.text} />
                <View style={styles.notificationText}>
                  <Text
                    style={[styles.notificationTitle, { color: colors.text }]}
                  >
                    Chat Mentions
                  </Text>
                  <Text
                    style={[
                      styles.notificationDescription,
                      { color: colors.icon },
                    ]}
                  >
                    When someone tags you in a chat message
                  </Text>
                </View>
              </View>
              <Switch
                value={chatMentionNotifications}
                onValueChange={handleChatMentionToggle}
                trackColor={{ false: colors.border, true: colors.tint }}
                thumbColor="#fff"
              />
            </View>
          )}
          */}

          <View
            style={[
              styles.notificationRow,
              user?.subscriptionType === "center" && { marginTop: 16 },
            ]}
          >
            <View style={styles.notificationInfo}>
              <Ionicons name="calendar-outline" size={20} color={colors.text} />
              <View style={styles.notificationText}>
                <Text
                  style={[styles.notificationTitle, { color: colors.text }]}
                >
                  Reminders
                </Text>
                <Text
                  style={[
                    styles.notificationDescription,
                    { color: colors.icon },
                  ]}
                >
                  Notifications for today&apos;s reminders
                </Text>
              </View>
            </View>
            <Switch
              value={scheduleNotifications}
              onValueChange={handleScheduleToggle}
              trackColor={{ false: colors.border, true: colors.tint }}
              thumbColor="#fff"
            />
          </View>

          {/* hidden for individual-only launch; uncomment to re-enable
          {(user?.subscriptionType === "center" ||
            (user?.subscriptionType === "individual" &&
              user?.associatedCenterIds &&
              user.associatedCenterIds.length > 0)) && (
            <View style={[styles.notificationRow, { marginTop: 16 }]}>
              <View style={styles.notificationInfo}>
                <Ionicons name="heart-outline" size={20} color={colors.text} />
                <View style={styles.notificationText}>
                  <Text
                    style={[styles.notificationTitle, { color: colors.text }]}
                  >
                    Animals in Need
                  </Text>
                  <Text
                    style={[
                      styles.notificationDescription,
                      { color: colors.icon },
                    ]}
                  >
                    New posts on animals in need board
                  </Text>
                </View>
              </View>
              <Switch
                value={fosterBoardNotifications}
                onValueChange={handleFosterBoardToggle}
                trackColor={{ false: colors.border, true: colors.tint }}
                thumbColor="#fff"
              />
            </View>
          )}
          */}
        </View>

        {/* Care Statistics - For all users */}
        {user && <CareStatistics userId={user.id} />}

        {/* hidden for individual-only launch; uncomment to re-enable
        {user?.subscriptionType === "center" && user?.centerId && (
          <View
            style={[
              styles.section,
              {
                backgroundColor: colors.background,
                borderColor: colors.border,
              },
            ]}
          >
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Center Resources
            </Text>

            <TouchableOpacity
              style={[styles.adminButton, { backgroundColor: colors.tint }]}
              onPress={() => router.push("/center/documents")}
            >
              <Ionicons name="document-text-outline" size={20} color="white" />
              <Text style={styles.adminButtonText}>View Center Documents</Text>
            </TouchableOpacity>
          </View>
        )}

        {user?.subscriptionType === "individual" && (
          <View
            style={[
              styles.section,
              {
                backgroundColor: colors.background,
                borderColor: colors.border,
              },
            ]}
          >
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Center Options
            </Text>

            <TouchableOpacity
              style={[styles.adminButton, { backgroundColor: colors.tint }]}
              onPress={() => router.push("/auth/join-center")}
            >
              <Ionicons name="business-outline" size={20} color="white" />
              <Text style={styles.adminButtonText}>Join a Center</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.adminButton, { backgroundColor: colors.accent }]}
              onPress={() => router.push("/auth/accept-foster-invitation")}
            >
              <Ionicons name="heart-outline" size={20} color="white" />
              <Text style={styles.adminButtonText}>Join Foster Board</Text>
            </TouchableOpacity>

            {user?.associatedCenterIds &&
              user.associatedCenterIds.length > 0 && (
                <Text style={[styles.infoText, { color: colors.text }]}>
                  You have access to {user.associatedCenterIds.length} center
                  foster board(s)
                </Text>
              )}
          </View>
        )}
        */}

        {/* Theme Toggle */}
        <ThemeToggle />

        {/* Subscription Management */}
        {user && <SubscriptionManagement user={user} />}

        {/* Actions Section */}
        <View
          style={[
            styles.section,
            { backgroundColor: colors.background, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Account Actions
          </Text>

          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: colors.tint }]}
            onPress={handleSignOut}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="white" />
            ) : (
              <>
                <Ionicons name="log-out-outline" size={20} color="white" />
                <Text style={styles.actionButtonText}>Sign Out</Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.actionButton,
              styles.deleteButton,
              { borderColor: colors.text },
            ]}
            onPress={confirmDeleteAccount}
            disabled={loading}
          >
            <Ionicons name="trash-outline" size={20} color={colors.text} />
            <Text style={[styles.actionButtonText, { color: colors.text }]}>
              Delete Account
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Delete Confirmation Modal */}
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
              <Ionicons name="warning" size={48} color="#FF3B30" />
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                Final Confirmation
              </Text>
            </View>

            <Text style={[styles.modalText, { color: colors.text }]}>
              This will permanently delete your account and all associated data.
              This action cannot be undone.
            </Text>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: colors.border }]}
                onPress={() => setShowDeleteModal(false)}
                disabled={loading}
              >
                <Text style={[styles.modalButtonText, { color: colors.text }]}>
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalButton, styles.confirmDeleteButton]}
                onPress={handleDeleteAccount}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="white" size="small" />
                ) : (
                  <Text style={styles.confirmDeleteButtonText}>
                    Delete Forever
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  scrollContent: {
    padding: 16,
    paddingBottom: 150,
  },
  section: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  userInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: "center",
    alignItems: "center",
  },
  userDetails: {
    flex: 1,
  },
  userName: {
    fontSize: 20,
    fontWeight: "600",
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 16,
    marginBottom: 4,
  },
  userRole: {
    fontSize: 14,
    fontWeight: "500",
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 16,
  },
  adminButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    gap: 8,
  },
  adminButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "white",
  },
  infoText: {
    fontSize: 14,
    marginTop: 8,
    textAlign: "center",
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    gap: 8,
  },
  deleteButton: {
    borderWidth: 1,
    borderColor: "#FF3B30",
    backgroundColor: "transparent",
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "white",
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
    marginBottom: 16,
  },
  modalSubtext: {
    fontSize: 14,
    textAlign: "center",
    marginBottom: 24,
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
  confirmDeleteButton: {
    backgroundColor: "#FF3B30",
  },
  confirmDeleteButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
  nameContainer: {
    marginBottom: 4,
  },
  nameDisplayContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  editNameButton: {
    marginLeft: 8,
    padding: 4,
  },
  nameEditContainer: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  nameInput: {
    flex: 1,
    fontSize: 20,
    fontWeight: "600",
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 8,
  },
  nameEditButtons: {
    flexDirection: "row",
    gap: 4,
  },
  nameEditButton: {
    padding: 4,
  },
  notificationRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  notificationInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    gap: 12,
  },
  notificationText: {
    flex: 1,
  },
  notificationTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 2,
  },
  notificationDescription: {
    fontSize: 14,
  },
});
