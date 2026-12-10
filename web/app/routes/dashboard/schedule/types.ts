import type { ScheduleEvent } from "~/types/database";
import {
  Calendar as CalendarIcon,
  Pill,
  Utensils,
  Brush,
  Activity,
  FileText,
} from "lucide-react";

export type EventType = ScheduleEvent["type"];

export const eventTypes: { value: EventType; label: string; icon: any }[] = [
  { value: "feeding", label: "Feeding", icon: Utensils },
  { value: "medication", label: "Medication", icon: Pill },
  { value: "cleaning", label: "Cleaning", icon: Brush },
  { value: "exercise", label: "Exercise", icon: Activity },
  { value: "appointment", label: "Appointment", icon: CalendarIcon },
  { value: "custom", label: "Custom", icon: FileText },
];

export const reminderOptions = [
  { value: "5", label: "5 minutes before" },
  { value: "10", label: "10 minutes before" },
  { value: "15", label: "15 minutes before" },
  { value: "30", label: "30 minutes before" },
  { value: "60", label: "1 hour before" },
];

export const recurrenceOptions = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
];

export const getEventIcon = (type: EventType) => {
  const eventType = eventTypes.find((t) => t.value === type);
  return eventType ? eventType.icon : FileText;
};

export const formatEventDate = (date: Date) => {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(date);
};

export const formatEventTime = (date: Date) => {
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
};
