import { Colors } from "@/constants/Colors";
import { useAuth } from "@/contexts/AuthContext";
import { useBadge } from "@/contexts/BadgeContext";
import { useColorScheme } from "@/hooks/useColorScheme";
import { getScheduleEvents, updateScheduleEvent } from "@/services/database";
import { ScheduleEvent } from "@/types/database";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

export default function RemindersScreen() {
  const [events, setEvents] = useState<ScheduleEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [viewMode, setViewMode] = useState<"upcoming" | "history">("upcoming");

  const { user } = useAuth();
  const { markScheduleAsRead } = useBadge();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const loadEvents = async () => {
    if (!user) return;

    try {
      const eventData = await getScheduleEvents(user.id);
      setEvents(eventData);
    } catch (error) {
      console.error("Error loading events:", error);
      Alert.alert("Error", "Failed to load reminders");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadEvents();
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      if (!loading && user) {
        loadEvents();
      }
      markScheduleAsRead();
    }, [user, loading]),
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadEvents();
  };

  const handleMarkComplete = async (eventId: string, completed: boolean) => {
    try {
      await updateScheduleEvent(eventId, {
        completed: !completed,
        completedAt: !completed ? new Date() : undefined,
      });

      setEvents((prevEvents) =>
        prevEvents.map((event) =>
          event.id === eventId
            ? {
                ...event,
                completed: !completed,
                completedAt: !completed ? new Date() : undefined,
              }
            : event,
        ),
      );
    } catch (error) {
      console.error("Error updating event:", error);
      Alert.alert("Error", "Failed to update reminder. Please try again.");
    }
  };

  const formatTime = (date: Date) => {
    return new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(date);
  };

  const formatTimeRange = (start: Date, end?: Date) => {
    if (!end) return formatTime(start);
    return `${formatTime(start)} - ${formatTime(end)}`;
  };

  const formatDate = (date: Date) => {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const dateStr = date.toDateString();
    const todayStr = today.toDateString();
    const tomorrowStr = tomorrow.toDateString();

    if (dateStr === todayStr) {
      return "Today";
    } else if (dateStr === tomorrowStr) {
      return "Tomorrow";
    } else {
      return new Intl.DateTimeFormat("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
      }).format(date);
    }
  };

  const getEventTypeColor = (event: ScheduleEvent) => {
    if (event.completed) return "#9E9E9E";

    switch (event.type) {
      case "feeding":
        return colors.accent;
      case "medication":
        return "#F44336";
      case "cleaning":
        return "#2196F3";
      case "exercise":
        return "#FF9800";
      case "appointment":
        return colors.accent;
      default:
        return colors.accentSecondary;
    }
  };

  const getDisplayEvents = () => {
    const eventMap = new Map<string, ScheduleEvent>();

    events.forEach((event) => {
      const eventDateTime = new Date(event.date);
      eventDateTime.setHours(event.time.getHours());
      eventDateTime.setMinutes(event.time.getMinutes());

      if (event.isRecurring && !event.completed) {
        const baseKey = `${event.title}-${event.type}`;
        const existing = eventMap.get(baseKey);

        if (!existing || eventDateTime < new Date(existing.date)) {
          eventMap.set(baseKey, event);
        }
      } else {
        eventMap.set(event.id, event);
      }
    });

    return Array.from(eventMap.values()).sort((a, b) => {
      if (a.completed !== b.completed) {
        return a.completed ? 1 : -1;
      }
      const dateCompare = a.date.getTime() - b.date.getTime();
      if (dateCompare !== 0) return dateCompare;
      return a.time.getTime() - b.time.getTime();
    });
  };

  const displayEvents = getDisplayEvents();
  const upcomingEvents = displayEvents.filter((e) => !e.completed);
  const completedEvents = displayEvents.filter((e) => e.completed);

  const renderEvent = ({ item }: { item: ScheduleEvent }) => {
    const eventColor = getEventTypeColor(item);

    return (
      <TouchableOpacity
        style={[
          styles.eventCard,
          { backgroundColor: colors.card, borderColor: colors.border },
          item.completed && { opacity: 0.6 },
        ]}
        onPress={() => {
          router.push({
            pathname: `/schedule/[id]` as any,
            params: {
              id: item.id,
              title: item.title,
              date: item.date.toISOString(),
              time: item.time.toISOString(),
              reminderEnabled: item.reminderEnabled?.toString() || "false",
            },
          });
        }}
      >
        <View style={styles.eventContent}>
          <View style={styles.eventHeader}>
            <View style={styles.eventTime}>
              <Ionicons
                name={item.completed ? "checkmark-circle" : "time-outline"}
                size={16}
                color={item.completed ? "#4CAF50" : colors.tabIconDefault}
              />
              <Text
                style={[styles.eventTimeText, { color: colors.tabIconDefault }]}
              >
                {formatDate(new Date(item.date))} •{" "}
                {formatTimeRange(item.time, item.endTime)}
              </Text>
            </View>
            <View style={[styles.typeBadge, { backgroundColor: eventColor }]}>
              <Text style={styles.typeBadgeText}>
                {item.type.charAt(0).toUpperCase() + item.type.slice(1)}
              </Text>
            </View>
          </View>

          <Text style={[styles.eventTitle, { color: colors.text }]}>
            {item.title}
          </Text>

          {item.description && (
            <Text
              style={[
                styles.eventDescription,
                { color: colors.tabIconDefault },
              ]}
              numberOfLines={2}
            >
              {item.description}
            </Text>
          )}

          {item.isRecurring && (
            <View style={styles.eventMeta}>
              <View style={styles.metaBadge}>
                <Ionicons name="repeat" size={14} color={colors.tint} />
                <Text style={[styles.metaText, { color: colors.tint }]}>
                  {item.recurrence?.frequency}
                </Text>
              </View>
            </View>
          )}

          {!item.completed && (
            <TouchableOpacity
              style={[styles.completeButton, { backgroundColor: colors.tint }]}
              onPress={(e) => {
                e.stopPropagation();
                handleMarkComplete(item.id, item.completed);
              }}
            >
              <Ionicons name="checkmark-circle" size={16} color="white" />
              <Text style={styles.completeButtonText}>Mark as Complete</Text>
            </TouchableOpacity>
          )}
        </View>
        <Ionicons
          name="chevron-forward"
          size={20}
          color={colors.tabIconDefault}
        />
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.text }}>Loading reminders...</Text>
      </View>
    );
  }

  const displayedEvents =
    viewMode === "upcoming" ? upcomingEvents : completedEvents;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Reminders</Text>
        <TouchableOpacity
          style={[styles.addButton, { backgroundColor: colors.tint }]}
          onPress={() => {
            router.push("/schedule/add" as any);
          }}
        >
          <Ionicons name="add" size={24} color="white" />
        </TouchableOpacity>
      </View>

      {/* Toggle buttons */}
      <View style={styles.toggleContainer}>
        <TouchableOpacity
          style={[
            styles.toggleButton,
            viewMode === "upcoming" && styles.toggleButtonActive,
            {
              borderColor: colors.border,
              backgroundColor:
                viewMode === "upcoming" ? colors.tint : colors.background,
            },
          ]}
          onPress={() => setViewMode("upcoming")}
        >
          <Text
            style={[
              styles.toggleButtonText,
              { color: viewMode === "upcoming" ? "white" : colors.text },
            ]}
          >
            Upcoming
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.toggleButton,
            viewMode === "history" && styles.toggleButtonActive,
            {
              borderColor: colors.border,
              backgroundColor:
                viewMode === "history" ? colors.tint : colors.background,
            },
          ]}
          onPress={() => setViewMode("history")}
        >
          <Text
            style={[
              styles.toggleButtonText,
              { color: viewMode === "history" ? "white" : colors.text },
            ]}
          >
            History
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={displayedEvents}
        keyExtractor={(item) => item.id}
        renderItem={renderEvent}
        contentContainerStyle={styles.eventsList}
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
              name={
                viewMode === "upcoming"
                  ? "notifications-outline"
                  : "time-outline"
              }
              size={48}
              color={colors.tabIconDefault}
            />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              {viewMode === "upcoming"
                ? "No upcoming reminders"
                : "No completed reminders"}
            </Text>
            <Text
              style={[
                styles.emptyDescription,
                { color: colors.tabIconDefault },
              ]}
            >
              {viewMode === "upcoming"
                ? "Tap the + button to create reminders for feeding, medication, or other care tasks"
                : "Completed reminders will appear here"}
            </Text>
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
  title: {
    fontSize: 28,
    fontWeight: "bold",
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
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 12,
  },
  toggleButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
  },
  toggleButtonActive: {
    borderWidth: 0,
  },
  toggleButtonText: {
    fontSize: 16,
    fontWeight: "600",
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
  },
  sectionCount: {
    fontSize: 14,
  },
  eventsList: {
    paddingHorizontal: 16,
    paddingBottom: 100,
  },
  eventCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1.5,
    borderRadius: 8,
    padding: 16,
    marginBottom: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  eventContent: {
    flex: 1,
    gap: 8,
  },
  eventHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  eventTime: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  eventTimeText: {
    fontSize: 14,
    fontWeight: "500",
  },
  eventTitle: {
    fontSize: 16,
    fontWeight: "600",
  },
  eventDescription: {
    fontSize: 14,
    lineHeight: 20,
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  typeBadgeText: {
    fontSize: 12,
    fontWeight: "600",
    color: "white",
  },
  eventMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
  },
  metaBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    fontWeight: "500",
  },
  completeButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    gap: 6,
    marginTop: 8,
    alignSelf: "flex-start",
  },
  completeButtonText: {
    color: "white",
    fontSize: 14,
    fontWeight: "600",
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 40,
    paddingHorizontal: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginTop: 16,
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 14,
    textAlign: "center",
  },
});
