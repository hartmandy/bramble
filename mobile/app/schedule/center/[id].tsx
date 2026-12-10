import { Colors } from "@/constants/Colors";
import { useAuth } from "@/contexts/AuthContext";
import { db, doc, getDoc } from "@/firebase.config";
import { useColorScheme } from "@/hooks/useColorScheme";
import {
  createShiftRequest,
  deleteScheduleEvent,
  getShiftRequestsForShift,
  updateScheduleEvent,
  updateShiftRequest,
} from "@/services/database";
import { ScheduleEvent, ShiftRequest } from "@/types/database";
import { Ionicons } from "@expo/vector-icons";
import { router, Stack, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export default function CenterScheduleDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const [event, setEvent] = useState<ScheduleEvent | null>(null);
  const [shiftRequests, setShiftRequests] = useState<ShiftRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [requestNotes, setRequestNotes] = useState("");
  const [submittingRequest, setSubmittingRequest] = useState(false);

  const isAdmin = user?.role === "admin";
  const userRequest = shiftRequests.find((r) => r.userId === user?.id);

  const isAssigned =
    !!event &&
    Array.isArray((event as any).assignedVolunteers) &&
    ((event as any).assignedVolunteers as string[]).includes(user?.id || "");

  const loadEventDetails = async () => {
    if (!id) return;

    try {
      const eventDoc = await getDoc(doc(db, "scheduleEvents", id));
      if (eventDoc.exists()) {
        const eventData = eventDoc.data();
        if (eventData) {
          setEvent({
            id: eventDoc.id,
            ...eventData,
            date: eventData.date.toDate(),
            time: eventData.time.toDate(),
            endTime: eventData.endTime?.toDate(),
            createdAt: eventData.createdAt.toDate(),
          } as ScheduleEvent);

          if (eventData.type === "volunteer_shift") {
            const requests = await getShiftRequestsForShift(id);
            setShiftRequests(requests);
          }
        }
      }
    } catch (error) {
      console.error("Error loading event details:", error);
      Alert.alert("Error", "Failed to load event details");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadEventDetails();
  }, [id]);

  const onRefresh = () => {
    setRefreshing(true);
    loadEventDetails();
  };

  const handleRequestShift = async () => {
    if (!event || !user || !user.centerId) return;

    setSubmittingRequest(true);

    try {
      await createShiftRequest({
        shiftId: event.id,
        userId: user.id,
        userName: user.name,
        centerId: user.centerId,
        status: "pending",
        notes: requestNotes.trim(),
      });

      Alert.alert("Success", "Shift request submitted");
      setRequestNotes("");
      loadEventDetails();
    } catch (error) {
      console.error("Error requesting shift:", error);
      Alert.alert("Error", "Failed to submit shift request");
    } finally {
      setSubmittingRequest(false);
    }
  };

  const handleApproveRequest = async (request: ShiftRequest) => {
    if (!event || !user) return;

    try {
      await updateShiftRequest(request.id, {
        status: "approved",
        processedAt: new Date(),
        processedBy: user.id,
        processedByName: user.name,
      });

      const updatedVolunteers = [
        ...(event.assignedVolunteers || []),
        request.userId,
      ];
      await updateScheduleEvent(event.id, {
        assignedVolunteers: updatedVolunteers,
      });

      Alert.alert("Success", "Request approved");
      loadEventDetails();
    } catch (error) {
      console.error("Error approving request:", error);
      Alert.alert("Error", "Failed to approve request");
    }
  };

  const handleDenyRequest = async (request: ShiftRequest) => {
    if (!user) return;

    try {
      await updateShiftRequest(request.id, {
        status: "denied",
        processedAt: new Date(),
        processedBy: user.id,
        processedByName: user.name,
      });

      Alert.alert("Success", "Request denied");
      loadEventDetails();
    } catch (error) {
      console.error("Error denying request:", error);
      Alert.alert("Error", "Failed to deny request");
    }
  };

  const handleRemoveVolunteer = async (volunteerId: string) => {
    if (!event) return;

    Alert.alert(
      "Remove Volunteer",
      "Are you sure you want to remove this volunteer from the shift?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: async () => {
            try {
              const updatedVolunteers = event.assignedVolunteers?.filter(
                (v) => v !== volunteerId,
              );
              await updateScheduleEvent(event.id, {
                assignedVolunteers: updatedVolunteers,
              });

              Alert.alert("Success", "Volunteer removed");
              loadEventDetails();
            } catch (error) {
              console.error("Error removing volunteer:", error);
              Alert.alert("Error", "Failed to remove volunteer");
            }
          },
        },
      ],
    );
  };

  const handleDeleteEvent = async () => {
    if (!event) return;

    Alert.alert(
      "Delete Reminder",
      "Are you sure you want to delete this reminder?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteScheduleEvent(event.id);
              Alert.alert("Success", "Reminder deleted");
              router.back();
            } catch (error) {
              console.error("Error deleting reminder:", error);
              Alert.alert("Error", "Failed to delete reminder");
            }
          },
        },
      ],
    );
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    }).format(date);
  };

  const formatTime = (time: Date) => {
    return new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(time);
  };

  const formatTimeRange = (start: Date, end?: Date) => {
    if (!end) return formatTime(start);
    return `${formatTime(start)} - ${formatTime(end)}`;
  };

  const renderShiftRequest = ({ item }: { item: ShiftRequest }) => (
    <View
      style={[
        styles.requestCard,
        { backgroundColor: colors.background, borderColor: colors.border },
      ]}
    >
      <View style={styles.requestHeader}>
        <Text style={[styles.requestName, { color: colors.text }]}>
          {item.userName}
        </Text>
        <View
          style={[
            styles.statusBadge,
            item.status === "pending" && { backgroundColor: "#FF9800" },
            item.status === "approved" && { backgroundColor: "#4CAF50" },
            item.status === "denied" && { backgroundColor: "#F44336" },
          ]}
        >
          <Text style={styles.statusText}>
            {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
          </Text>
        </View>
      </View>

      {item.notes && (
        <Text style={[styles.requestNotes, { color: colors.tabIconDefault }]}>
          {item.notes}
        </Text>
      )}

      <Text style={[styles.requestDate, { color: colors.tabIconDefault }]}>
        Requested{" "}
        {new Intl.DateTimeFormat("en-US", {
          month: "short",
          day: "numeric",
          hour: "numeric",
          minute: "2-digit",
        }).format(item.requestedAt)}
      </Text>

      {isAdmin && item.status === "pending" && (
        <View style={styles.requestActions}>
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: "#4CAF50" }]}
            onPress={() => handleApproveRequest(item)}
          >
            <Ionicons name="checkmark" size={18} color="white" />
            <Text style={styles.actionButtonText}>Approve</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: "#F44336" }]}
            onPress={() => handleDenyRequest(item)}
          >
            <Ionicons name="close" size={18} color="white" />
            <Text style={styles.actionButtonText}>Deny</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  if (loading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <Stack.Screen
          options={{
            title: "Reminder Details",
            headerStyle: { backgroundColor: colors.tint },
            headerTintColor: "#FFFFFF",
          }}
        />
        <Text style={{ color: colors.text }}>Loading reminder details...</Text>
      </View>
    );
  }

  if (!event) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <Stack.Screen
          options={{
            title: "Reminder Details",
            headerStyle: { backgroundColor: colors.tint },
            headerTintColor: "#FFFFFF",
          }}
        />
        <Text style={{ color: colors.text }}>Reminder not found</Text>
      </View>
    );
  }

  const shiftStatus = {
    assignedCount: event.assignedVolunteers?.length || 0,
    maxCount: event.maxVolunteers || 1,
    isFull:
      (event.assignedVolunteers?.length || 0) >= (event.maxVolunteers || 1),
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen
        options={{
          title: event.title,
          headerStyle: { backgroundColor: colors.tint },
          headerTintColor: "#FFFFFF",
          headerRight: () =>
            isAdmin ? (
              <TouchableOpacity onPress={handleDeleteEvent}>
                <Ionicons name="trash-outline" size={24} color="#FFFFFF" />
              </TouchableOpacity>
            ) : null,
        }}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.tint}
          />
        }
      >
        <View style={styles.section}>
          <View style={styles.eventHeader}>
            <View
              style={[
                styles.typeBadge,
                event.type === "volunteer_shift" && {
                  backgroundColor: "#4CAF50",
                },
                event.type === "center_task" && { backgroundColor: "#FF9800" },
              ]}
            >
              <Text style={styles.typeBadgeText}>
                {event.type === "volunteer_shift"
                  ? "Volunteer Shift"
                  : "Center Task"}
              </Text>
            </View>
          </View>

          <View style={styles.detailRow}>
            <Ionicons name="calendar-outline" size={20} color={colors.tint} />
            <Text style={[styles.detailText, { color: colors.text }]}>
              {formatDate(event.date)}
            </Text>
          </View>

          <View style={styles.detailRow}>
            <Ionicons name="time-outline" size={20} color={colors.tint} />
            <Text style={[styles.detailText, { color: colors.text }]}>
              {formatTimeRange(event.time, event.endTime)}
            </Text>
          </View>

          {event.description && (
            <View style={styles.descriptionContainer}>
              <Text style={[styles.descriptionTitle, { color: colors.text }]}>
                Description
              </Text>
              <Text
                style={[styles.description, { color: colors.tabIconDefault }]}
              >
                {event.description}
              </Text>
            </View>
          )}

          {event.type === "volunteer_shift" && (
            <View style={styles.shiftInfo}>
              <Text style={[styles.shiftInfoTitle, { color: colors.text }]}>
                Volunteer Status
              </Text>
              <View style={styles.shiftStatusRow}>
                <View
                  style={[
                    styles.statusIndicator,
                    shiftStatus.isFull && { backgroundColor: "#F44336" },
                    !shiftStatus.isFull && { backgroundColor: "#4CAF50" },
                  ]}
                />
                <Text style={[styles.shiftStatusText, { color: colors.text }]}>
                  {shiftStatus.assignedCount}/{shiftStatus.maxCount} volunteers
                  assigned
                </Text>
              </View>
            </View>
          )}
        </View>

        {event.type === "volunteer_shift" &&
          !isAdmin &&
          !isAssigned &&
          !userRequest &&
          !shiftStatus.isFull && (
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Request This Shift
              </Text>
              <TextInput
                style={[
                  styles.notesInput,
                  {
                    backgroundColor: colors.background,
                    color: colors.text,
                    borderColor: colors.border,
                  },
                ]}
                value={requestNotes}
                onChangeText={setRequestNotes}
                placeholder="Add any notes or availability details (optional)"
                placeholderTextColor={colors.tabIconDefault}
                multiline
                numberOfLines={3}
              />
              <TouchableOpacity
                style={[
                  styles.requestButton,
                  { backgroundColor: colors.tint },
                  submittingRequest && styles.requestButtonDisabled,
                ]}
                onPress={handleRequestShift}
                disabled={submittingRequest}
              >
                <Text style={styles.requestButtonText}>
                  {submittingRequest ? "Submitting..." : "Request Shift"}
                </Text>
              </TouchableOpacity>
            </View>
          )}

        {isAssigned && (
          <View style={[styles.assignedBanner, { backgroundColor: "#4CAF50" }]}>
            <Ionicons name="checkmark-circle" size={24} color="white" />
            <Text style={styles.assignedText}>
              You are assigned to this shift
            </Text>
          </View>
        )}

        {event.type === "volunteer_shift" && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {isAdmin ? "Shift Requests" : "Request Status"}
            </Text>

            {isAdmin ? (
              <FlatList
                data={shiftRequests}
                keyExtractor={(item) => item.id}
                renderItem={renderShiftRequest}
                scrollEnabled={false}
                ListEmptyComponent={
                  <Text
                    style={[styles.emptyText, { color: colors.tabIconDefault }]}
                  >
                    No shift requests yet
                  </Text>
                }
              />
            ) : userRequest ? (
              renderShiftRequest({ item: userRequest })
            ) : (
              <Text
                style={[styles.emptyText, { color: colors.tabIconDefault }]}
              >
                You haven&apos;t requested this shift
              </Text>
            )}
          </View>
        )}

        {isAdmin &&
          event.assignedVolunteers &&
          event.assignedVolunteers.length > 0 && (
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Assigned Volunteers
              </Text>
              {event.assignedVolunteers.map((volunteerId) => {
                const request = shiftRequests.find(
                  (r) => r.userId === volunteerId && r.status === "approved",
                );
                return (
                  <View
                    key={volunteerId}
                    style={[
                      styles.assignedVolunteer,
                      {
                        backgroundColor: colors.background,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[styles.volunteerName, { color: colors.text }]}
                    >
                      {request?.userName || "Unknown Volunteer"}
                    </Text>
                    <TouchableOpacity
                      onPress={() => handleRemoveVolunteer(volunteerId)}
                      style={styles.removeButton}
                    >
                      <Ionicons name="close-circle" size={20} color="#F44336" />
                    </TouchableOpacity>
                  </View>
                );
              })}
            </View>
          )}
      </ScrollView>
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
  scrollContent: {
    paddingBottom: 40,
  },
  section: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.1)",
  },
  eventHeader: {
    marginBottom: 20,
  },
  typeBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    alignSelf: "flex-start",
  },
  typeBadgeText: {
    fontSize: 14,
    fontWeight: "600",
    color: "white",
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 12,
  },
  detailText: {
    fontSize: 16,
  },
  descriptionContainer: {
    marginTop: 20,
  },
  descriptionTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 8,
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
  },
  shiftInfo: {
    marginTop: 20,
  },
  shiftInfoTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 8,
  },
  shiftStatusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  statusIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  shiftStatusText: {
    fontSize: 15,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 16,
  },
  notesInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    minHeight: 80,
    textAlignVertical: "top",
    marginBottom: 16,
  },
  requestButton: {
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: "center",
  },
  requestButtonDisabled: {
    opacity: 0.6,
  },
  requestButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
  assignedBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 8,
  },
  assignedText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
  requestCard: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
  },
  requestHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  requestName: {
    fontSize: 16,
    fontWeight: "600",
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "600",
    color: "white",
  },
  requestNotes: {
    fontSize: 14,
    marginBottom: 8,
  },
  requestDate: {
    fontSize: 12,
  },
  requestActions: {
    flexDirection: "row",
    gap: 12,
    marginTop: 12,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
  },
  actionButtonText: {
    color: "white",
    fontSize: 14,
    fontWeight: "600",
  },
  emptyText: {
    fontSize: 14,
    fontStyle: "italic",
  },
  assignedVolunteer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  volunteerName: {
    fontSize: 15,
    fontWeight: "500",
  },
  removeButton: {
    padding: 4,
  },
});
