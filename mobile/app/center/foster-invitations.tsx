import { Ionicons } from "@expo/vector-icons";
import { Stack } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Colors } from "../../constants/Colors";
import { useAuth } from "../../contexts/AuthContext";
import { useColorScheme } from "../../hooks/useColorScheme";
import {
  createFosterBoardInvitation,
  getCenterFosterBoardInvitations,
  getCenterFosterBoardMembers,
  removeFosterBoardAccess,
} from "../../services/invitations";
import { FosterBoardInvitation, User } from "../../types/database";

export default function FosterInvitationsScreen() {
  const { user } = useAuth();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const [invitations, setInvitations] = useState<FosterBoardInvitation[]>([]);
  const [fosterMembers, setFosterMembers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [email, setEmail] = useState("");

  useEffect(() => {
    if (user?.centerId) {
      loadData();
    }
  }, [user?.centerId]);

  const loadData = async () => {
    if (!user?.centerId) return;

    try {
      const [invites, members] = await Promise.all([
        getCenterFosterBoardInvitations(user.centerId),
        getCenterFosterBoardMembers(user.centerId),
      ]);

      setInvitations(
        invites.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()),
      );
      setFosterMembers(members);
    } catch (error) {
      console.error("Error loading foster invitations:", error);
      Alert.alert("Error", "Failed to load foster invitations");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateInvitation = async () => {
    if (!user?.centerId) return;

    setCreating(true);
    try {
      const invitation = await createFosterBoardInvitation(
        user.centerId,
        user.name || "Wildlife Center",
        user.id,
        email || undefined,
      );

      const inviteMessage = `You're invited to access our animal in need board on Bramble!\n\nThis will allow you to see and respond to animals needing care or transport.\n\nUse code: ${invitation.code}\n\nGo to Profile > Accept Animal in Need Invitation to join.`;

      await Share.share({
        message: inviteMessage,
        title: "Animal in Need Board Invitation",
      });

      await loadData();

      setEmail("");
    } catch (error) {
      console.error("Error creating animal in need invitation:", error);
      Alert.alert("Error", "Failed to create animal in need invitation");
    } finally {
      setCreating(false);
    }
  };

  const handleRemoveMember = async (member: User) => {
    if (!user?.centerId) return;

    Alert.alert(
      "Remove Access",
      `Remove ${member.name}'s access to your animal in need board?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: async () => {
            try {
              await removeFosterBoardAccess(member.id, user.centerId!);
              await loadData();
              Alert.alert("Success", "Animal in need board access removed");
            } catch (error) {
              console.error("Error removing access:", error);
              Alert.alert("Error", "Failed to remove access");
            }
          },
        },
      ],
    );
  };

  if (!user?.role || user.role !== "admin") {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Stack.Screen options={{ title: "Foster Board Invitations" }} />
        <View style={styles.centered}>
          <Text style={[styles.errorText, { color: colors.text }]}>
            Only center admins can manage foster board invitations
          </Text>
        </View>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Stack.Screen options={{ title: "Foster Board Invitations" }} />
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.tint} />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen
        options={{
          title: "Animal in Need Board Access",
          headerRight: () => (
            <TouchableOpacity onPress={loadData}>
              <Ionicons name="refresh" size={24} color={colors.text} />
            </TouchableOpacity>
          ),
        }}
      />

      <ScrollView style={styles.content}>
        {/* Info Section */}
        <View
          style={[
            styles.section,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <View style={styles.infoHeader}>
            <Ionicons name="information-circle" size={24} color={colors.tint} />
            <Text style={[styles.infoTitle, { color: colors.text }]}>
              Animal in Need Board Access
            </Text>
          </View>
          <Text style={[styles.infoText, { color: colors.icon }]}>
            Invite individual rehabbers to see your animal in need posts.
            They'll be able to view and respond to animals needing care or
            transport, but won't have access to your center's other features.
          </Text>
        </View>

        {/* Create Invitation Section */}
        <View
          style={[
            styles.section,
            { backgroundColor: colors.background, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Invite Individual Rehabber
          </Text>

          <View style={styles.form}>
            <Text style={[styles.label, { color: colors.text }]}>
              Email (optional)
            </Text>
            <TextInput
              style={[
                styles.input,
                { borderColor: colors.border, color: colors.text },
              ]}
              placeholder="rehabber@example.com"
              placeholderTextColor={colors.icon}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <TouchableOpacity
              style={[styles.createButton, { backgroundColor: colors.tint }]}
              onPress={handleCreateInvitation}
              disabled={creating}
            >
              <Ionicons name="heart-outline" size={20} color="white" />
              <Text style={styles.createButtonText}>
                {creating ? "Creating..." : "Create Animal in Need Invitation"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Current Foster Board Members */}
        <View
          style={[
            styles.section,
            { backgroundColor: colors.background, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Animal in Need Board Members ({fosterMembers.length})
          </Text>

          {fosterMembers.length === 0 ? (
            <Text style={[styles.emptyText, { color: colors.icon }]}>
              No individual rehabbers have access yet
            </Text>
          ) : (
            fosterMembers.map((member) => (
              <View
                key={member.id}
                style={[styles.memberCard, { borderColor: colors.border }]}
              >
                <View style={styles.memberInfo}>
                  <Text style={[styles.memberName, { color: colors.text }]}>
                    {member.name}
                  </Text>
                  <Text style={[styles.memberEmail, { color: colors.icon }]}>
                    {member.email}
                  </Text>
                  <View style={styles.memberDetails}>
                    <Text style={[styles.memberType, { color: colors.tint }]}>
                      Individual Rehabber
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  onPress={() => handleRemoveMember(member)}
                  style={styles.removeButton}
                >
                  <Ionicons name="close-circle" size={24} color="#FF3B30" />
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>

        {/* Active Invitations Section */}
        <View
          style={[
            styles.section,
            { backgroundColor: colors.background, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Active Animal in Need Invitations
          </Text>

          {invitations.filter(
            (inv) => !inv.used && new Date(inv.expiresAt) > new Date(),
          ).length === 0 ? (
            <Text style={[styles.emptyText, { color: colors.icon }]}>
              No active invitations
            </Text>
          ) : (
            invitations
              .filter(
                (inv) => !inv.used && new Date(inv.expiresAt) > new Date(),
              )
              .map((invitation) => (
                <View
                  key={invitation.id}
                  style={[styles.inviteCard, { borderColor: colors.border }]}
                >
                  <View style={styles.inviteInfo}>
                    <Text style={[styles.inviteCode, { color: colors.text }]}>
                      Code: {invitation.code}
                    </Text>
                    <Text
                      style={[styles.inviteDetails, { color: colors.icon }]}
                    >
                      {invitation.invitedEmail || "Any email"}
                    </Text>
                    <Text style={[styles.inviteExpiry, { color: colors.icon }]}>
                      Expires:{" "}
                      {new Date(invitation.expiresAt).toLocaleDateString()}
                    </Text>
                  </View>

                  <TouchableOpacity
                    onPress={() =>
                      Share.share({
                        message: `Animal in Need Board Access Code: ${invitation.code}`,
                        title: "Animal in Need Board Invitation",
                      })
                    }
                  >
                    <Ionicons
                      name="share-outline"
                      size={24}
                      color={colors.tint}
                    />
                  </TouchableOpacity>
                </View>
              ))
          )}
        </View>
      </ScrollView>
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
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  errorText: {
    fontSize: 16,
    textAlign: "center",
  },
  section: {
    margin: 16,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  infoHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: "600",
  },
  infoText: {
    fontSize: 14,
    lineHeight: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 16,
  },
  form: {
    gap: 12,
  },
  label: {
    fontSize: 14,
    fontWeight: "500",
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  createButton: {
    flexDirection: "row",
    borderRadius: 8,
    padding: 16,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 8,
  },
  createButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
  emptyText: {
    fontSize: 14,
    textAlign: "center",
    padding: 16,
    fontStyle: "italic",
  },
  memberCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  memberInfo: {
    flex: 1,
    gap: 4,
  },
  memberName: {
    fontSize: 16,
    fontWeight: "600",
  },
  memberEmail: {
    fontSize: 14,
  },
  memberDetails: {
    flexDirection: "row",
    marginTop: 4,
  },
  memberType: {
    fontSize: 12,
    fontWeight: "500",
  },
  removeButton: {
    padding: 4,
  },
  inviteCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  inviteInfo: {
    flex: 1,
    gap: 4,
  },
  inviteCode: {
    fontSize: 16,
    fontWeight: "600",
  },
  inviteDetails: {
    fontSize: 14,
  },
  inviteExpiry: {
    fontSize: 12,
  },
});
