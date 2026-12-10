import { ScheduleEvent } from "@/types/database";

export type EventType = ScheduleEvent["type"];

export const eventTypes: { value: EventType; label: string; icon: string }[] = [
  { value: "feeding", label: "Feeding", icon: "restaurant" },
  { value: "medication", label: "Medication", icon: "medical" },
  { value: "cleaning", label: "Cleaning", icon: "brush" },
  { value: "exercise", label: "Exercise", icon: "walk" },
  { value: "appointment", label: "Appointment", icon: "calendar" },
  { value: "custom", label: "Custom", icon: "create" },
];

export const reminderOptions = [
  { value: 5, label: "5 minutes before" },
  { value: 10, label: "10 minutes before" },
  { value: 15, label: "15 minutes before" },
  { value: 30, label: "30 minutes before" },
  { value: 60, label: "1 hour before" },
];

export const recurrenceOptions = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
];
