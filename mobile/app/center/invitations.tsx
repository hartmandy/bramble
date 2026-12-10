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
  createInvitation,
  getCenterInvitations,
  getCenterUsers,
} from "../../services/invitations";
import { Invitation, User } from "../../types/database";

export default function InvitationsScreen() {
  const { user } = useAuth();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [centerUsers, setCenterUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"rehabber" | "volunteer">("volunteer");

  useEffect(() => {
    if (user?.centerId) {
      loadData();
    }
  }, [user?.centerId]);

  const loadData = async () => {
    if (!user?.centerId) return;

    try {
      const [invites, users] = await Promise.all([
        getCenterInvitations(user.centerId),
        getCenterUsers(user.centerId),
      ]);

      setInvitations(
        invites.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()),
      );
      setCenterUsers(users);
    } catch (error) {
      console.error("Error loading invitations:", error);
      Alert.alert("Error", "Failed to load invitations");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateInvitation = async () => {
    if (!user?.centerId || !user?.name) return;

    setCreating(true);
    try {
      const invitation = await createInvitation(
        user.centerId,
        user.name,
        role,
        user.id,
        email || undefined,
      );

      await Share.share({
        message: `You're invited to join ${user.name} on Bramble!\n\nRole: ${role}\n\nDownload the app: https://bramblewild.app and sign up with the code: ${invitation.code}`,
        title: "Bramble Invitation",
      });
      await loadData();
      setEmail("");
      setRole("volunteer");
    } catch (error) {
      console.error("Error creating invitation:", error);
      Alert.alert("Error", "Failed to create invitation");
    } finally {
      setCreating(false);
    }
  };

  if (!user?.isAdmin) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Stack.Screen options={{ title: "Invitations" }} />
        <View style={styles.centered}>
          <Text style={[styles.errorText, { color: colors.text }]}>
            Only center admins can manage invitations
          </Text>
        </View>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Stack.Screen options={{ title: "Invitations" }} />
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
          title: "Team Management",
          headerRight: () => (
            <TouchableOpacity onPress={loadData}>
              <Ionicons name="refresh" size={24} color={colors.text} />
            </TouchableOpacity>
          ),
        }}
      />

      <ScrollView style={styles.content}>
        {/* Create Invitation Section */}
        <View
          style={[
            styles.section,
            { backgroundColor: colors.background, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Create New Invitation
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
              placeholder="email@example.com"
              placeholderTextColor={colors.icon}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <Text style={[styles.label, { color: colors.text }]}>Role</Text>
            <View style={styles.roleSelector}>
              <TouchableOpacity
                style={[
                  styles.roleOption,
                  { borderColor: colors.border },
                  role === "rehabber" && { backgroundColor: colors.tint },
                ]}
                onPress={() => setRole("rehabber")}
              >
                <Text
                  style={[
                    styles.roleText,
                    { color: role === "rehabber" ? "white" : colors.text },
                  ]}
                >
                  Rehabber
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.roleOption,
                  { borderColor: colors.border },
                  role === "volunteer" && { backgroundColor: colors.tint },
                ]}
                onPress={() => setRole("volunteer")}
              >
                <Text
                  style={[
                    styles.roleText,
                    { color: role === "volunteer" ? "white" : colors.text },
                  ]}
                >
                  Volunteer
                </Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.createButton, { backgroundColor: colors.tint }]}
              onPress={handleCreateInvitation}
              disabled={creating}
            >
              <Text style={styles.createButtonText}>
                {creating ? "Creating..." : "Create & Share Invitation"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Current Team Section */}
        <View
          style={[
            styles.section,
            { backgroundColor: colors.background, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Current Team ({centerUsers.length})
          </Text>

          {centerUsers.map((member) => (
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
                <View style={styles.memberRole}>
                  <Text
                    style={[
                      styles.roleTag,
                      {
                        backgroundColor:
                          member.role === "admin"
                            ? colors.accent
                            : colors.border,
                        color: member.role === "admin" ? "white" : colors.text,
                      },
                    ]}
                  >
                    {member.role || "member"}
                  </Text>
                </View>
              </View>
            </View>
          ))}
        </View>

        {/* Pending Invitations Section */}
        <View
          style={[
            styles.section,
            { backgroundColor: colors.background, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Pending Invitations
          </Text>

          {invitations
            .filter((inv) => !inv.used && new Date(inv.expiresAt) > new Date())
            .map((invitation) => (
              <View
                key={invitation.id}
                style={[styles.inviteCard, { borderColor: colors.border }]}
              >
                <View style={styles.inviteInfo}>
                  <Text style={[styles.inviteCode, { color: colors.text }]}>
                    Code: {invitation.code}
                  </Text>
                  <Text style={[styles.inviteDetails, { color: colors.icon }]}>
                    Role: {invitation.role} • {invitation.email || "Any email"}
                  </Text>
                  <Text style={[styles.inviteExpiry, { color: colors.icon }]}>
                    Expires:{" "}
                    {new Date(invitation.expiresAt).toLocaleDateString()}
                  </Text>
                </View>

                <TouchableOpacity
                  onPress={() =>
                    Share.share({
                      message: `Join Bramble!\n\nDownload: https://bramblewild.app\n\nInvite code: ${invitation.code}`,
                      title: "Bramble Invitation",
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
            ))}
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
  },
  errorText: {
    fontSize: 16,
  },
  section: {
    margin: 16,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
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
  roleSelector: {
    flexDirection: "row",
    gap: 12,
  },
  roleOption: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    alignItems: "center",
  },
  roleText: {
    fontSize: 16,
    fontWeight: "500",
  },
  createButton: {
    borderRadius: 8,
    padding: 16,
    alignItems: "center",
    marginTop: 8,
  },
  createButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
  memberCard: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  memberInfo: {
    gap: 4,
  },
  memberName: {
    fontSize: 16,
    fontWeight: "600",
  },
  memberEmail: {
    fontSize: 14,
  },
  memberRole: {
    flexDirection: "row",
    marginTop: 4,
  },
  roleTag: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    fontSize: 12,
    fontWeight: "500",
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
