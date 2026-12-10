import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

if (Platform.OS !== "web") {
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
        shouldShowBanner: true,
        shouldShowList: true,
      }),
    });
  } catch (error) {
    console.warn("Failed to set notification handler:", error);
  }
}

// Request notification permissions
export const requestNotificationPermissions = async (): Promise<boolean> => {
  // Don't request permissions on web
  if (Platform.OS === "web") {
    return false;
  }

  try {
    const { status: existingStatus } =
      await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== "granted") {
      return false;
    }

    // Set notification channel for Android
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("schedule-reminders", {
        name: "Schedule Reminders",
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        sound: "default",
      });
    }

    return true;
  } catch (error) {
    console.error("Error requesting notification permissions:", error);
    return false;
  }
};

// Schedule a notification for an event
export const scheduleEventNotification = async (params: {
  eventId: string;
  title: string;
  date: Date;
  time: Date;
  reminderMinutes: number;
  description?: string;
}): Promise<string | null> => {
  try {
    const hasPermission = await requestNotificationPermissions();
    if (!hasPermission) {
      return null;
    }

    // Combine date and time to get the event datetime
    // Take the date components from params.date and time components from params.time
    const eventDateTime = new Date(
      params.date.getFullYear(),
      params.date.getMonth(),
      params.date.getDate(),
      params.time.getHours(),
      params.time.getMinutes(),
      0,
      0,
    );

    const reminderDateTime = new Date(
      eventDateTime.getTime() - params.reminderMinutes * 60 * 1000,
    );
    const now = new Date();

    if (reminderDateTime <= now) {
      return null;
    }

    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title: params.title,
        body:
          params.description ||
          `Reminder at ${eventDateTime.toLocaleTimeString("en-US", {
            hour: "numeric",
            minute: "2-digit",
            hour12: true,
          })}`,
        data: {
          eventId: params.eventId,
          type: "schedule_reminder",
        },
        sound: "default",
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: reminderDateTime,
        channelId: Platform.OS === "android" ? "schedule-reminders" : undefined,
      },
    });

    return notificationId;
  } catch (error) {
    console.error("Error scheduling notification:", error);
    return null;
  }
};

// Schedule notifications for recurring events
export const scheduleRecurringEventNotifications = async (params: {
  eventId: string;
  title: string;
  date: Date;
  time: Date;
  reminderMinutes: number;
  description?: string;
  recurrence: {
    frequency: "daily" | "weekly" | "monthly";
    interval: number;
  };
  occurrences?: number; // Number of occurrences to schedule (default: 30)
}): Promise<string[]> => {
  try {
    const hasPermission = await requestNotificationPermissions();
    if (!hasPermission) {
      return [];
    }

    const notificationIds: string[] = [];
    const maxOccurrences = params.occurrences || 30; // Schedule up to 30 occurrences

    for (let i = 0; i < maxOccurrences; i++) {
      // Calculate the occurrence date - start with the base date
      const occurrenceDate = new Date(
        params.date.getFullYear(),
        params.date.getMonth(),
        params.date.getDate(),
        params.time.getHours(),
        params.time.getMinutes(),
        0,
        0,
      );

      // Adjust for recurrence
      switch (params.recurrence.frequency) {
        case "daily":
          occurrenceDate.setDate(
            occurrenceDate.getDate() + i * params.recurrence.interval,
          );
          break;
        case "weekly":
          occurrenceDate.setDate(
            occurrenceDate.getDate() + i * 7 * params.recurrence.interval,
          );
          break;
        case "monthly":
          occurrenceDate.setMonth(
            occurrenceDate.getMonth() + i * params.recurrence.interval,
          );
          break;
      }

      // Calculate reminder time
      const reminderDateTime = new Date(
        occurrenceDate.getTime() - params.reminderMinutes * 60 * 1000,
      );

      // Skip if in the past
      if (reminderDateTime <= new Date()) {
        continue;
      }

      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title: params.title,
          body:
            params.description ||
            `Reminder at ${occurrenceDate.toLocaleTimeString("en-US", {
              hour: "numeric",
              minute: "2-digit",
              hour12: true,
            })}`,
          data: {
            eventId: params.eventId,
            type: "schedule_reminder",
            isRecurring: true,
            occurrenceNumber: i,
          },
          sound: "default",
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: reminderDateTime,
          channelId:
            Platform.OS === "android" ? "schedule-reminders" : undefined,
        },
      });

      notificationIds.push(notificationId);
    }

    return notificationIds;
  } catch (error) {
    console.error("Error scheduling recurring notifications:", error);
    return [];
  }
};

// Cancel a scheduled notification
export const cancelEventNotification = async (
  notificationId: string,
): Promise<void> => {
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch (error) {
    console.error("Error cancelling notification:", error);
  }
};

export const cancelAllEventNotifications = async (
  notificationIds: string[],
): Promise<void> => {
  try {
    await Promise.all(
      notificationIds.map((id) =>
        Notifications.cancelScheduledNotificationAsync(id),
      ),
    );
  } catch (error) {
    console.error("Error cancelling notifications:", error);
  }
};

// Get all scheduled notifications (useful for debugging)
export const getAllScheduledNotifications = async () => {
  try {
    const notifications =
      await Notifications.getAllScheduledNotificationsAsync();
    return notifications;
  } catch (error) {
    console.error("Error getting scheduled notifications:", error);
    return [];
  }
};
