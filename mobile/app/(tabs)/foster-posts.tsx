import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { Stack, router, useFocusEffect } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  AppState,
  Linking,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Colors } from "../../constants/Colors";
import { useAuth } from "../../contexts/AuthContext";
import { useBadge } from "../../contexts/BadgeContext";
import { useColorScheme } from "../../hooks/useColorScheme";
import {
  cleanupScheduledFosterPosts,
  getAllFosterPosts,
  getFosterPosts,
  getFosterPostsForMultipleCenters,
  updateFosterPostStatus,
} from "../../services/fosterPosts";
import { FosterPost } from "../../types/database";
import {
  canAccessFosterPosts,
  canCreateFosterPosts,
  getUserCenterIds,
} from "../../utils/permissions";

export default function FosterPostsScreen() {
  const { user, permissions } = useAuth();
  const { markFosterAsRead } = useBadge();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? "light"];

  const [posts, setPosts] = useState<FosterPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const intervalRef = useRef<number | null>(null);
  const appState = useRef(AppState.currentState);
  const AUTO_REFRESH_INTERVAL = 30000;
  const hasAccessToFosterPosts = canAccessFosterPosts(permissions);
  const userCenterIds = getUserCenterIds(permissions);
  const canCreatePosts = canCreateFosterPosts(permissions);

  const loadPosts = async () => {
    if (!hasAccessToFosterPosts) {
      setLoading(false);
      return;
    }

    try {
      await cleanupScheduledFosterPosts(userCenterIds);

      let fetchedPosts: FosterPost[] = [];

      const hasTransportAccess =
        user?.title?.includes("transport") || user?.title?.includes("rehab");

      if (userCenterIds.length === 0 && hasTransportAccess) {
        fetchedPosts = await getAllFosterPosts();
      } else if (userCenterIds.length === 1) {
        fetchedPosts = await getFosterPosts(userCenterIds[0]);
      } else if (userCenterIds.length > 1) {
        fetchedPosts = await getFosterPostsForMultipleCenters(userCenterIds);
      }

      const sortedPosts = fetchedPosts.sort((a, b) => {
        const aIsActive = a.status !== "done";
        const bIsActive = b.status !== "done";

        if (aIsActive && !bIsActive) return -1;
        if (!aIsActive && bIsActive) return 1;
        if (aIsActive && bIsActive) {
          return a.createdAt.getTime() - b.createdAt.getTime();
        } else {
          return b.createdAt.getTime() - a.createdAt.getTime();
        }
      });

      setPosts(sortedPosts);
    } catch (error) {
      console.error("Error loading foster posts:", error);
      Alert.alert("Error", "Failed to load foster posts");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const startAutoRefresh = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
    intervalRef.current = setInterval(() => {
      loadPosts();
    }, AUTO_REFRESH_INTERVAL);
  }, [hasAccessToFosterPosts, userCenterIds, user?.title]);

  const stopAutoRefresh = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextAppState) => {
      if (
        appState.current.match(/inactive|background/) &&
        nextAppState === "active" &&
        isFocused
      ) {
        loadPosts();
        startAutoRefresh();
      } else if (nextAppState.match(/inactive|background/)) {
        stopAutoRefresh();
      }
      appState.current = nextAppState;
    });

    return () => {
      subscription.remove();
    };
  }, [isFocused, startAutoRefresh, stopAutoRefresh]);

  useFocusEffect(
    useCallback(() => {
      setIsFocused(true);
      loadPosts();
      markFosterAsRead();
      startAutoRefresh();

      return () => {
        setIsFocused(false);
        stopAutoRefresh();
      };
    }, [
      user?.centerId,
      user?.associatedCenterIds,
      startAutoRefresh,
      stopAutoRefresh,
    ]),
  );

  const handleRefresh = () => {
    setRefreshing(true);
    loadPosts();
  };

  const handleStatusUpdate = async (
    postId: string,
    status: "calling" | "transporting" | "done",
  ) => {
    if (!user?.id) return;

    try {
      await updateFosterPostStatus(postId, status, user.id, user.name);
      await loadPosts();

      const statusMessages = {
        calling: "Marked as calling",
        transporting: "Marked as transporting",
        done: "Marked as done",
      };

      Alert.alert("Updated", statusMessages[status]);
    } catch (error) {
      console.error("Error updating status:", error);
      Alert.alert("Error", "Failed to update status");
    }
  };

  const handleCreatePost = () => {
    router.push("/foster-posts/create");
  };

  const handleViewPost = (postId: string) => {
    router.push(`/foster-posts/${postId}`);
  };

  if (!hasAccessToFosterPosts) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Stack.Screen
          options={{
            title: "Animals in Need",
            headerShown: true,
          }}
        />
        <View style={styles.centered}>
          <Ionicons name="people-outline" size={64} color={colors.icon} />
          <Text style={[styles.emptyText, { color: colors.text }]}>
            No access to Animals in Need
          </Text>
          <Text style={[styles.emptySubtext, { color: colors.icon }]}>
            You need to be part of a center or be invited to access animals in
            need posts
          </Text>
        </View>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Stack.Screen
          options={{
            title: "Animals in Need",
            headerShown: true,
          }}
        />
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.tint} />
        </View>
      </View>
    );
  }

  const activePosts = posts.filter((post) => post.status !== "done");
  const donePosts = posts.filter((post) => post.status === "done");

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen
        options={{
          title: "Animals in Need",
          headerShown: true,
        }}
      />

      <View style={styles.headerContainer}>
        <View style={styles.refreshHint}>
          <Ionicons
            name="information-circle-outline"
            size={16}
            color={colors.icon}
          />
          <Text style={[styles.refreshHintText, { color: colors.icon }]}>
            Pull down from top to refresh and see most recent activity
          </Text>
        </View>
        {canCreatePosts && (
          <TouchableOpacity
            style={[styles.addButtonCircle, { backgroundColor: colors.tint }]}
            onPress={handleCreatePost}
          >
            <Ionicons name="add" size={24} color="white" />
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        {/* Active Posts Section */}
        {activePosts.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Needing Care ({activePosts.length})
            </Text>

            {activePosts.map((post) => (
              <FosterPostCard
                key={post.id}
                post={post}
                colors={colors}
                user={user}
                onStatusUpdate={handleStatusUpdate}
                onViewPost={handleViewPost}
                isInteractable={true}
              />
            ))}
          </View>
        )}

        {/* Completed Posts Section */}
        {donePosts.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.icon }]}>
              Completed Posts ({donePosts.length})
            </Text>

            {donePosts.map((post) => (
              <FosterPostCard
                key={post.id}
                post={post}
                colors={colors}
                user={user}
                onStatusUpdate={handleStatusUpdate}
                onViewPost={handleViewPost}
                isInteractable={false}
              />
            ))}
          </View>
        )}

        {/* Empty State */}
        {posts.length === 0 && (
          <View style={styles.emptyStateContainer}>
            <View style={styles.emptyState}>
              <Ionicons name="heart-outline" size={64} color={colors.icon} />
              <Text style={[styles.emptyText, { color: colors.text }]}>
                No posts yet
              </Text>
              <Text style={[styles.emptySubtext, { color: colors.icon }]}>
                {user?.subscriptionType === "center"
                  ? "Create your first post to request help for animals"
                  : "No animals need help at this time"}
              </Text>

              {user?.subscriptionType === "center" && (
                <TouchableOpacity
                  style={[
                    styles.createButton,
                    { backgroundColor: colors.tint },
                  ]}
                  onPress={handleCreatePost}
                >
                  <Text style={styles.createButtonText}>Create First Post</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

interface FosterPostCardProps {
  post: FosterPost;
  colors: any;
  user: any;
  onStatusUpdate: (
    postId: string,
    status: "calling" | "transporting" | "done",
  ) => void;
  onViewPost: (postId: string) => void;
  isInteractable: boolean;
}

const FosterPostCard: React.FC<FosterPostCardProps> = ({
  post,
  colors,
  user,
  onStatusUpdate,
  onViewPost,
  isInteractable,
}) => {
  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return colors.tint;
      case "calling":
        return colors.tint;
      case "transporting":
        return colors.purple;
      case "done":
        return colors.accent;
      default:
        return colors.icon;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "active":
        return "heart";
      case "calling":
        return "call";
      case "transporting":
        return "car";
      case "done":
        return "checkmark-circle";
      default:
        return "help";
    }
  };

  const handlePhonePress = (phoneNumber: string) => {
    Alert.alert("Contact Options", `Choose how to contact ${phoneNumber}`, [
      {
        text: "Call",
        onPress: () => {
          const phoneUrl = `tel:${phoneNumber}`;
          Linking.openURL(phoneUrl).catch((err) => {
            console.error("Error opening phone app:", err);
            Alert.alert("Error", "Unable to open phone app");
          });
        },
      },
      {
        text: "Text",
        onPress: () => {
          const smsUrl =
            Platform.OS === "ios" ? `sms:${phoneNumber}` : `sms:${phoneNumber}`;
          Linking.openURL(smsUrl).catch((err) => {
            console.error("Error opening SMS app:", err);
            Alert.alert("Error", "Unable to open messaging app");
          });
        },
      },
      {
        text: "Cancel",
        style: "cancel",
      },
    ]);
  };

  return (
    <TouchableOpacity
      style={[
        styles.postCard,
        {
          backgroundColor: colors.background,
          borderColor: colors.border,
          opacity: isInteractable ? 1 : 0.6,
        },
      ]}
      onPress={() => onViewPost(post.id)}
    >
      {/* Post Image */}
      <Image
        source={{ uri: post.imageUrl }}
        style={styles.postImage}
        contentFit="cover"
      />

      {/* Post Content */}
      <View style={styles.postContent}>
        <View style={styles.postHeader}>
          <View style={styles.postHeaderLeft}>
            <Text style={[styles.animalName, { color: colors.text }]}>
              {post.animalName}
            </Text>
            {post.centerName && user?.subscriptionType === "individual" && (
              <Text style={[styles.centerName, { color: colors.icon }]}>
                {post.centerName}
              </Text>
            )}
          </View>

          <View
            style={[
              styles.statusBadge,
              { backgroundColor: getStatusColor(post.status) },
            ]}
          >
            <Ionicons
              name={getStatusIcon(post.status)}
              size={12}
              color="white"
            />
            <Text style={styles.statusText}>
              {post.status === "calling"
                ? "CALLED"
                : post.status === "transporting"
                  ? "TRANSPORTING"
                  : post.status === "done"
                    ? "IN CARE"
                    : post.status === "active"
                      ? "NEEDS CARE"
                      : (post.status as string).toUpperCase()}
            </Text>
          </View>
        </View>

        <View style={styles.postDetails}>
          <View style={styles.contactInfo}>
            <Ionicons name="person" size={16} color={colors.icon} />
            <Text style={[styles.reporterName, { color: colors.text }]}>
              {post.reporterName}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.contactInfo}
            onPress={() => handlePhonePress(post.phoneNumber)}
          >
            <Ionicons name="call" size={16} color={colors.tint} />
            <Text style={[styles.phoneNumber, { color: colors.tint }]}>
              {post.phoneNumber}
            </Text>
          </TouchableOpacity>

          <View style={styles.contactInfo}>
            <Ionicons name="location" size={16} color={colors.icon} />
            <Text style={[styles.location, { color: colors.text }]}>
              {post.location}
            </Text>
          </View>
        </View>

        {(post.notes || post.hasMedicalNeed || post.transportNeeded) && (
          <View style={styles.notesSection}>
            {post.notes && (
              <Text
                style={[styles.notes, { color: colors.icon }]}
                numberOfLines={2}
              >
                {post.notes}
              </Text>
            )}
            {post.hasMedicalNeed && (
              <View style={styles.medicalAlert}>
                <Ionicons name="alert-circle" size={16} color="#FF4444" />
                <Text style={styles.medicalAlertText}>
                  Needs immediate medical attention
                </Text>
              </View>
            )}
            {post.transportNeeded && post.transportDestination && (
              <View style={styles.transportAlert}>
                <Ionicons name="car" size={16} color={colors.purple} />
                <Text style={styles.transportAlertText}>
                  Transport needed to {post.transportDestination}
                </Text>
              </View>
            )}
          </View>
        )}

        {/* Action Buttons - Show only the next available action */}
        {isInteractable && post.status !== "done" && (
          <View style={styles.actionButtons}>
            {/* Active -> Mark as Called */}
            {post.status === "active" && (
              <TouchableOpacity
                style={[styles.actionButton, { backgroundColor: colors.tint }]}
                onPress={() => onStatusUpdate(post.id, "calling")}
              >
                <Ionicons name="call" size={16} color="white" />
                <Text style={styles.actionButtonText}>Mark as Called</Text>
              </TouchableOpacity>
            )}

            {/* Calling -> Transport (if needed) or Complete */}
            {post.status === "calling" &&
              (post.transportNeeded ? (
                <TouchableOpacity
                  style={[
                    styles.actionButton,
                    { backgroundColor: colors.purple },
                  ]}
                  onPress={() => onStatusUpdate(post.id, "transporting")}
                >
                  <Ionicons name="car" size={16} color="white" />
                  <Text style={styles.actionButtonText}>
                    Mark as Transporting
                  </Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={[
                    styles.actionButton,
                    { backgroundColor: colors.accent },
                  ]}
                  onPress={() => onStatusUpdate(post.id, "done")}
                >
                  <Ionicons name="checkmark-circle" size={16} color="white" />
                  <Text style={styles.actionButtonText}>Mark as In Care</Text>
                </TouchableOpacity>
              ))}

            {/* Transporting -> Complete */}
            {post.status === "transporting" && (
              <TouchableOpacity
                style={[
                  styles.actionButton,
                  { backgroundColor: colors.accent },
                ]}
                onPress={() => onStatusUpdate(post.id, "done")}
              >
                <Ionicons name="checkmark-circle" size={16} color="white" />
                <Text style={styles.actionButtonText}>Mark as In Care</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Last Updated */}
        <Text style={[styles.timestamp, { color: colors.icon }]}>
          {post.statusUpdatedAt
            ? `Updated ${new Date(post.statusUpdatedAt).toLocaleDateString()}`
            : `Created ${new Date(post.createdAt).toLocaleDateString()}`}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    paddingBottom: 8,
  },
  refreshHint: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    gap: 6,
    paddingRight: 12,
  },
  refreshHintText: {
    fontSize: 16,
    flex: 1,
  },
  addButtonCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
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
  section: {
    margin: 16,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 12,
  },
  postCard: {
    borderWidth: 1,
    borderRadius: 12,
    marginBottom: 16,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  postImage: {
    width: "100%",
    height: 200,
  },
  postContent: {
    padding: 16,
  },
  postHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  postHeaderLeft: {
    flex: 1,
  },
  animalName: {
    fontSize: 20,
    fontWeight: "600",
  },
  centerName: {
    fontSize: 14,
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  statusText: {
    color: "white",
    fontSize: 10,
    fontWeight: "600",
  },
  postDetails: {
    gap: 8,
    marginBottom: 12,
  },
  contactInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  reporterName: {
    fontSize: 16,
    fontWeight: "500",
  },
  phoneNumber: {
    fontSize: 16,
    fontWeight: "500",
  },
  location: {
    fontSize: 16,
  },
  notesSection: {
    gap: 8,
    marginBottom: 12,
  },
  medicalAlert: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 8,
  },
  medicalAlertText: {
    fontSize: 14,
    fontWeight: "500",
    color: "white",
  },
  transportAlert: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 8,
    marginTop: 6,
  },
  transportAlertText: {
    fontSize: 14,
    fontWeight: "500",
    color: "white",
  },
  notes: {
    fontSize: 14,
    fontStyle: "italic",
  },
  actionButtons: {
    flexDirection: "row",
    justifyContent: "flex-start",
    marginTop: 12,
    marginBottom: 8,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    gap: 6,
  },
  actionButtonText: {
    color: "white",
    fontSize: 14,
    fontWeight: "600",
  },
  timestamp: {
    fontSize: 12,
    textAlign: "right",
  },
  emptyStateContainer: {
    flex: 1,
    minHeight: 400,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyState: {
    justifyContent: "center",
    alignItems: "center",
    padding: 32,
    gap: 16,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: "600",
    textAlign: "center",
  },
  emptySubtext: {
    fontSize: 14,
    textAlign: "center",
  },
  createButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 8,
  },
  createButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
});
