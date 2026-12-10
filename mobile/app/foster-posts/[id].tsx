import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import {
  router,
  Stack,
  useFocusEffect,
  useLocalSearchParams,
} from "expo-router";
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Linking,
  Platform,
  ScrollView,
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
  createFosterComment,
  getFosterComments,
  getFosterPost,
  updateFosterPostStatus,
} from "../../services/fosterPosts";
import { FosterComment, FosterPost } from "../../types/database";

export default function FosterPostDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const [post, setPost] = useState<FosterPost | null>(null);
  const [comments, setComments] = useState<FosterComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [commenting, setCommenting] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [commentImageUri, setCommentImageUri] = useState("");

  const loadData = async () => {
    if (!id || !user) return;

    try {
      const [postData, commentsData] = await Promise.all([
        getFosterPost(id),
        getFosterComments(id),
      ]);

      setPost(postData);
      setComments(commentsData);
    } catch (error) {
      console.error("Error loading foster post:", error);
      Alert.alert("Error", "Failed to load foster post");
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [id]),
  );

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

  const handleStatusUpdate = async (
    status: "calling" | "transporting" | "done",
  ) => {
    if (!post || !user?.id) return;

    try {
      await updateFosterPostStatus(post.id, status, user.id, user.name);
      await loadData();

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

  const pickCommentImage = async () => {
    try {
      const { status } =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (status !== "granted") {
        Alert.alert(
          "Permission needed",
          "Please grant camera roll permissions to upload photos.",
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setCommentImageUri(result.assets[0].uri);
      }
    } catch (error) {
      console.error("Error picking image:", error);
      Alert.alert("Error", "Failed to select image");
    }
  };

  const handleSubmitComment = async () => {
    if (!commentText.trim() && !commentImageUri) {
      Alert.alert("Empty Comment", "Please enter text or add an image");
      return;
    }

    if (!post || !user?.id || !user?.name) return;

    const centerId = user?.centerId || post.centerId;

    setCommenting(true);
    try {
      let imageFile;
      if (commentImageUri) {
        imageFile = {
          uri: commentImageUri,
          name: `comment_${Date.now()}.jpg`,
          type: "image/jpeg",
        };
      }

      await createFosterComment(
        post.id,
        centerId,
        user.id,
        user.name,
        commentText.trim(),
        imageFile,
      );

      setCommentText("");
      setCommentImageUri("");

      const [postData, commentsData] = await Promise.all([
        getFosterPost(id),
        getFosterComments(id),
      ]);

      setPost(postData);
      setComments(commentsData);
    } catch (error) {
      console.error("Error creating comment:", error);
      Alert.alert("Error", "Failed to post comment");
    } finally {
      setCommenting(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return colorScheme === "dark" ? "#FFFFFF" : "#000000";
      case "calling":
        return colorScheme === "dark" ? "#FFFFFF" : "#000000";
      case "transporting":
        return "#2196F3";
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

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Stack.Screen
          options={{ title: "Foster Post", headerBackTitle: "Foster Board" }}
        />
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.tint} />
        </View>
      </View>
    );
  }

  if (!post) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Stack.Screen
          options={{
            title: "Animal in Need Post",
            headerBackTitle: "Animal in Need Board",
          }}
        />
        <View style={styles.centered}>
          <Text style={[styles.errorText, { color: colors.text }]}>
            Animal in need post not found
          </Text>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <Stack.Screen
        options={{
          title: post.animalName,
          headerBackTitle: "Foster Board",
          headerRight: () =>
            post.userId === user?.id || user?.role === "admin" ? (
              <TouchableOpacity
                onPress={() => router.push(`/foster-posts/${id}/edit`)}
              >
                <Ionicons name="pencil" size={22} color={colors.text} />
              </TouchableOpacity>
            ) : null,
        }}
      />

      <ScrollView style={styles.content}>
        {/* Post Image */}
        <Image
          source={{ uri: post.imageUrl }}
          style={styles.postImage}
          contentFit="cover"
        />

        {/* Post Details */}
        <View style={styles.postDetails}>
          <View style={styles.header}>
            <Text style={[styles.animalName, { color: colors.text }]}>
              {post.animalName}
            </Text>

            <View style={styles.statusContainer}>
              <View
                style={[
                  styles.statusBadge,
                  { backgroundColor: getStatusColor(post.status) },
                ]}
              >
                <Ionicons
                  name={getStatusIcon(post.status)}
                  size={16}
                  color={
                    post.status === "done"
                      ? "white"
                      : post.status === "active" || post.status === "calling"
                        ? colorScheme === "dark"
                          ? "#000000"
                          : "#FFFFFF"
                        : "white"
                  }
                />
                <Text
                  style={[
                    styles.statusText,
                    {
                      color:
                        post.status === "done"
                          ? "white"
                          : post.status === "active" ||
                              post.status === "calling"
                            ? colorScheme === "dark"
                              ? "#000000"
                              : "#FFFFFF"
                            : "white",
                    },
                  ]}
                >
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

              {post.statusUpdatedByName && post.status !== "active" && (
                <Text style={[styles.statusUpdatedBy, { color: colors.icon }]}>
                  by {post.statusUpdatedByName}
                </Text>
              )}
            </View>
          </View>

          <View style={styles.contactSection}>
            <View style={styles.contactRow}>
              <Ionicons name="person" size={20} color={colors.icon} />
              <Text style={[styles.reporterName, { color: colors.text }]}>
                {post.reporterName}
              </Text>
            </View>

            <View style={styles.contactRow}>
              <Ionicons name="call" size={20} color={colors.icon} />
              <TouchableOpacity
                onPress={() => handlePhonePress(post.phoneNumber)}
              >
                <Text style={[styles.phoneNumber, { color: colors.tint }]}>
                  {post.phoneNumber}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.contactRow}>
              <Ionicons name="location" size={20} color={colors.icon} />
              <Text style={[styles.location, { color: colors.text }]}>
                {post.location}
              </Text>
            </View>
          </View>

          {post.notes && (
            <View style={styles.notesSection}>
              <Text style={[styles.notesTitle, { color: colors.text }]}>
                Notes:
              </Text>
              <Text style={[styles.notes, { color: colors.text }]}>
                {post.notes}
              </Text>
            </View>
          )}

          {/* Medical Alert */}
          {post.hasMedicalNeed && (
            <View style={styles.alertSection}>
              <View style={styles.medicalAlert}>
                <Ionicons name="alert-circle" size={20} color="#FF4444" />
                <Text style={styles.medicalAlertText}>
                  Needs immediate medical attention
                </Text>
              </View>
            </View>
          )}

          {/* Transport Alert */}
          {post.transportNeeded && post.transportDestination && (
            <View style={styles.alertSection}>
              <View style={styles.transportAlert}>
                <Ionicons name="car" size={20} color="#2196F3" />
                <View style={styles.transportInfo}>
                  <Text style={styles.transportAlertText}>
                    Transport needed to {post.transportDestination}
                  </Text>
                  {post.transportDestinationAddress && (
                    <TouchableOpacity
                      onPress={() => {
                        const address = encodeURIComponent(
                          post.transportDestinationAddress || "",
                        );
                        const url =
                          Platform.OS === "ios"
                            ? `maps:0,0?q=${address}`
                            : `geo:0,0?q=${address}`;
                        Linking.openURL(url).catch((err) => {
                          console.error("Error opening maps:", err);
                          Alert.alert(
                            "Error",
                            "Unable to open maps application",
                          );
                        });
                      }}
                    >
                      <Text style={styles.transportAddress}>
                        {post.transportDestinationAddress}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            </View>
          )}

          {/* Action Buttons */}
          {post.status !== "done" && (
            <View style={styles.actionSection}>
              <Text style={[styles.actionTitle, { color: colors.text }]}>
                Update Status:
              </Text>

              <View style={styles.actionButtons}>
                {/* Active -> Mark as Called */}
                {post.status === "active" && (
                  <TouchableOpacity
                    style={[
                      styles.actionButton,
                      { backgroundColor: colors.tint },
                    ]}
                    onPress={() => handleStatusUpdate("calling")}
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
                      onPress={() => handleStatusUpdate("transporting")}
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
                      onPress={() => handleStatusUpdate("done")}
                    >
                      <Ionicons
                        name="checkmark-circle"
                        size={16}
                        color="white"
                      />
                      <Text style={styles.actionButtonText}>
                        Mark as In Care
                      </Text>
                    </TouchableOpacity>
                  ))}

                {/* Transporting -> Complete */}
                {post.status === "transporting" && (
                  <TouchableOpacity
                    style={[
                      styles.actionButton,
                      { backgroundColor: colors.accent },
                    ]}
                    onPress={() => handleStatusUpdate("done")}
                  >
                    <Ionicons name="checkmark-circle" size={16} color="white" />
                    <Text style={styles.actionButtonText}>Mark as In Care</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          )}

          {/* Comments Section */}
          <View style={styles.commentsSection}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Comments ({comments.length})
            </Text>

            {comments.map((comment) => (
              <View
                key={comment.id}
                style={[styles.comment, { borderColor: colors.border }]}
              >
                <View style={styles.commentHeader}>
                  <Text style={[styles.commentAuthor, { color: colors.text }]}>
                    {comment.userName}
                  </Text>
                  <Text style={[styles.commentTime, { color: colors.icon }]}>
                    {new Date(comment.createdAt).toLocaleDateString()}
                  </Text>
                </View>

                {comment.text && (
                  <Text style={[styles.commentText, { color: colors.text }]}>
                    {comment.text}
                  </Text>
                )}

                {comment.imageUrl && (
                  <Image
                    source={{ uri: comment.imageUrl }}
                    style={styles.commentImage}
                    contentFit="cover"
                  />
                )}
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      {/* Comment Input */}
      {post.status !== "done" && (
        <View
          style={[
            styles.commentInputSection,
            { backgroundColor: colors.background, borderColor: colors.border },
          ]}
        >
          {commentImageUri && (
            <View style={styles.selectedImageContainer}>
              <Image
                source={{ uri: commentImageUri }}
                style={styles.selectedCommentImage}
                contentFit="cover"
              />
              <TouchableOpacity
                style={styles.removeImageButton}
                onPress={() => setCommentImageUri("")}
              >
                <Ionicons name="close-circle" size={20} color={colors.text} />
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.commentInputRow}>
            <TextInput
              style={[
                styles.commentInput,
                { borderColor: colors.border, color: colors.text },
              ]}
              placeholder="Add a comment..."
              placeholderTextColor={colors.icon}
              value={commentText}
              onChangeText={setCommentText}
              multiline
            />

            <TouchableOpacity
              style={styles.imageButton}
              onPress={pickCommentImage}
            >
              <Ionicons name="camera" size={20} color={colors.tint} />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.sendButton, { backgroundColor: colors.tint }]}
              onPress={handleSubmitComment}
              disabled={commenting || (!commentText.trim() && !commentImageUri)}
            >
              {commenting ? (
                <ActivityIndicator size="small" color="white" />
              ) : (
                <Ionicons name="send" size={16} color="white" />
              )}
            </TouchableOpacity>
          </View>
        </View>
      )}
    </KeyboardAvoidingView>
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
  postImage: {
    width: "100%",
    height: 300,
  },
  postDetails: {
    padding: 16,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  animalName: {
    fontSize: 24,
    fontWeight: "600",
    flex: 1,
  },
  statusContainer: {
    alignItems: "flex-end",
    gap: 4,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 6,
  },
  statusText: {
    color: "white",
    fontSize: 12,
    fontWeight: "600",
  },
  statusUpdatedBy: {
    fontSize: 10,
    fontStyle: "italic",
  },
  reporterName: {
    fontSize: 16,
    fontWeight: "500",
  },
  contactSection: {
    gap: 12,
    marginBottom: 16,
  },
  contactRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  phoneNumber: {
    fontSize: 18,
    fontWeight: "500",
  },
  location: {
    fontSize: 16,
  },
  notesSection: {
    marginBottom: 16,
  },
  notesTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 6,
  },
  notes: {
    fontSize: 14,
    lineHeight: 20,
  },
  actionSection: {
    marginTop: 24,
    marginBottom: 24,
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 12,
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
  commentsSection: {
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 16,
  },
  comment: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  commentHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  commentAuthor: {
    fontSize: 14,
    fontWeight: "600",
  },
  commentTime: {
    fontSize: 12,
  },
  commentText: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 8,
  },
  commentImage: {
    width: "100%",
    height: 200,
    borderRadius: 8,
  },
  commentInputSection: {
    borderTopWidth: 1,
    padding: 16,
  },
  selectedImageContainer: {
    position: "relative",
    marginBottom: 12,
  },
  selectedCommentImage: {
    width: 100,
    height: 100,
    borderRadius: 8,
  },
  removeImageButton: {
    position: "absolute",
    top: -8,
    right: -8,
    backgroundColor: "white",
    borderRadius: 12,
  },
  commentInputRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
  },
  commentInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    maxHeight: 100,
  },
  imageButton: {
    padding: 8,
  },
  sendButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
  },
  alertSection: {
    marginTop: 12,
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
    alignItems: "flex-start",
    alignSelf: "flex-start",
    gap: 8,
  },
  transportInfo: {
    flex: 1,
  },
  transportAlertText: {
    fontSize: 14,
    fontWeight: "500",
    color: "white",
  },
  transportAddress: {
    fontSize: 14,
    marginTop: 4,
    textDecorationLine: "underline",
    color: "white",
  },
});
