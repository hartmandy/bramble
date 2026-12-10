import { useState } from "react";
import { redirect } from "react-router";
import type { Route } from "./+types/_index";
import { Button } from "~/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "~/components/ui/toggle-group";
import { Plus, Calendar as CalendarIcon, List } from "lucide-react";
import type { ScheduleEvent, Animal, CenterAnimal } from "~/types/database";
import { getUserFromSession } from "~/utils/session.server";
import {
  getUser,
  getAnimals,
  getCenterAnimals,
  getScheduleEvents,
  createScheduleEvent,
  updateScheduleEvent,
  deleteScheduleEvent,
} from "~/services/database.server";
import { type EventType } from "./types";
import { CalendarView } from "./components/CalendarView";
import { ListView } from "./components/ListView";
import { EventDialog } from "./components/EventDialog";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Schedule - Bramble" },
    { name: "description", content: "View and manage your care schedule" },
  ];
}

export async function loader({ request }: Route.LoaderArgs) {
  const sessionUser = await getUserFromSession(request);
  if (!sessionUser) {
    throw redirect("/login");
  }

  const user = await getUser(sessionUser.uid);
  if (!user) {
    throw redirect("/login");
  }

  const [events, personalAnimals] = await Promise.all([
    getScheduleEvents(user.id),
    getAnimals(user.id),
  ]);

  let allAnimals: (Animal | CenterAnimal)[] = [...personalAnimals];

  if (user.centerId) {
    const centerAnimals = await getCenterAnimals(user.centerId);
    allAnimals = [...allAnimals, ...centerAnimals];
  }

  return {
    events,
    animals: allAnimals,
    userId: user.id,
  };
}

export async function action({ request }: Route.ActionArgs) {
  const sessionUser = await getUserFromSession(request);
  if (!sessionUser) {
    return { error: "Not authenticated" };
  }

  const user = await getUser(sessionUser.uid);
  if (!user) {
    return { error: "User not found" };
  }

  const formData = await request.formData();
  const intent = formData.get("intent") as string;

  if (intent === "create" || intent === "update") {
    const title = (formData.get("title") as string)?.trim();
    const type = formData.get("type") as EventType;
    const animalId = formData.get("animalId") as string;
    const date = formData.get("date") as string;
    const time = formData.get("time") as string;
    const endTime = formData.get("endTime") as string;
    const description = (formData.get("description") as string)?.trim();
    const reminderEnabled = formData.get("reminderEnabled") === "true";
    const reminderTime = parseInt(formData.get("reminderTime") as string) || 15;
    const isRecurring = formData.get("isRecurring") === "true";
    const recurrenceFrequency = formData.get("recurrenceFrequency") as "daily" | "weekly" | "monthly";
    const recurrenceInterval = parseInt(formData.get("recurrenceInterval") as string) || 1;
    const eventId = formData.get("eventId") as string;
    const deleteFutureRecurring = formData.get("deleteFutureRecurring") === "true";

    if (!title) {
      return { error: "Title is required" };
    }

    // Parse date as local time to avoid timezone shifts
    const [year, month, day] = date.split('-').map(Number);
    const eventDate = new Date(year, month - 1, day);
    const dateTime = new Date(`${date}T${time}`);
    const endDateTime = endTime ? new Date(`${date}T${endTime}`) : undefined;

    const eventData: any = {
      userId: user.id,
      title,
      type,
      date: eventDate,
      time: dateTime,
      reminderEnabled,
      isRecurring,
      completed: false,
      isRecurringInstance: false,
    };

    if (endDateTime) {
      eventData.endTime = endDateTime;
    }

    if (description) {
      eventData.description = description;
    }

    if (reminderEnabled) {
      eventData.reminderTime = reminderTime;
    }

    if (isRecurring) {
      eventData.recurrence = {
        frequency: recurrenceFrequency,
        interval: recurrenceInterval,
      };
    } else {
      // Explicitly remove recurrence field when isRecurring is false
      eventData.recurrence = null;
    }

    if (animalId) {
      const allAnimals = await getAnimals(user.id);
      const isPersonalAnimal = allAnimals.some(a => a.id === animalId);

      if (isPersonalAnimal) {
        eventData.animalId = animalId;
      } else {
        eventData.centerAnimalId = animalId;
      }
    }

    try {
      if (intent === "update" && eventId) {
        await updateScheduleEvent(eventId, eventData);

        // If user requested to delete future recurring instances
        if (deleteFutureRecurring) {
          const allEvents = await getScheduleEvents(user.id);
          const currentEvent = allEvents.find(e => e.id === eventId);

          if (currentEvent) {
            const currentEventDate = new Date(currentEvent.date);

            // Find all future events that are recurring instances with same title
            const futureRecurringEvents = allEvents.filter(e =>
              e.id !== eventId && // Not the current event
              e.isRecurringInstance && // Is a recurring instance
              e.title === currentEvent.title && // Same title
              new Date(e.date) > currentEventDate // In the future
            );

            // Delete each future recurring instance
            for (const futureEvent of futureRecurringEvents) {
              await deleteScheduleEvent(futureEvent.id);
            }
          }
        }
      } else {
        // Create the first event
        await createScheduleEvent(eventData);

        // If recurring, create additional instances (up to 30 occurrences or 3 months, whichever comes first)
        if (isRecurring) {
          const maxOccurrences = 30;
          const maxMonths = 3;
          const startDate = new Date(eventDate);
          const cutoffDate = new Date(startDate);
          cutoffDate.setMonth(cutoffDate.getMonth() + maxMonths);

          for (let i = 1; i < maxOccurrences; i++) {
            const nextDate = new Date(startDate);

            // Calculate next occurrence based on frequency
            if (recurrenceFrequency === "daily") {
              nextDate.setDate(nextDate.getDate() + (i * recurrenceInterval));
            } else if (recurrenceFrequency === "weekly") {
              nextDate.setDate(nextDate.getDate() + (i * recurrenceInterval * 7));
            } else if (recurrenceFrequency === "monthly") {
              nextDate.setMonth(nextDate.getMonth() + (i * recurrenceInterval));
            }

            // Stop if we've exceeded the cutoff date
            if (nextDate > cutoffDate) {
              break;
            }

            // Create instance event
            const instanceDate = new Date(nextDate);
            const instanceDateTime = new Date(nextDate);
            instanceDateTime.setHours(dateTime.getHours(), dateTime.getMinutes());

            const instanceData = {
              ...eventData,
              date: instanceDate,
              time: instanceDateTime,
              isRecurringInstance: true,
            };

            if (endDateTime) {
              const instanceEndTime = new Date(nextDate);
              instanceEndTime.setHours(endDateTime.getHours(), endDateTime.getMinutes());
              instanceData.endTime = instanceEndTime;
            }

            try {
              await createScheduleEvent(instanceData);
            } catch (error) {
              console.error('Failed to create recurring instance:', error);
            }
          }
        }
      }
      return { success: true };
    } catch (error: any) {
      return { error: error.message || "Failed to save event" };
    }
  }

  if (intent === "delete") {
    const eventId = formData.get("eventId") as string;

    try {
      await deleteScheduleEvent(eventId);
      return { success: true };
    } catch (error: any) {
      return { error: error.message || "Failed to delete event" };
    }
  }

  if (intent === "toggle") {
    const eventId = formData.get("eventId") as string;
    const completed = formData.get("completed") === "true";

    try {
      await updateScheduleEvent(eventId, {
        completed: !completed,
        completedAt: !completed ? new Date() : undefined,
      });
      return { success: true };
    } catch (error: any) {
      return { error: error.message || "Failed to update event" };
    }
  }

  return { error: "Invalid intent" };
}

export default function Schedule({ loaderData }: Route.ComponentProps) {
  const { events, animals } = loaderData;

  // Debug: Log events to help diagnose sync issues
  console.log('Schedule events loaded:', events.length, 'events');
  console.log('Events with recurring flag:', events.filter(e => e.isRecurring).length);

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<ScheduleEvent | null>(null);
  const [viewMode, setViewMode] = useState<"calendar" | "list">("calendar");
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());

  const [selectValues, setSelectValues] = useState({
    type: "feeding" as EventType,
    animalId: "",
    reminderEnabled: true,
    reminderTime: "15",
    isRecurring: false,
    recurrenceFrequency: "daily" as "daily" | "weekly" | "monthly",
  });

  const getInitialValues = () => {
    if (editingEvent) {
      const eventDate = new Date(editingEvent.date);
      const eventTime = new Date(editingEvent.time);
      return {
        title: editingEvent.title,
        date: eventDate.toISOString().split("T")[0],
        time: eventTime.toTimeString().substring(0, 5),
        endTime: editingEvent.endTime
          ? new Date(editingEvent.endTime).toTimeString().substring(0, 5)
          : "",
        description: editingEvent.description || "",
        recurrenceInterval: (editingEvent.recurrence?.interval || 1).toString(),
      };
    }
    return {
      title: "",
      date: selectedDate?.toISOString().split("T")[0] || new Date().toISOString().split("T")[0],
      time: "12:00",
      endTime: "",
      description: "",
      recurrenceInterval: "1",
    };
  };

  const openAddDialog = () => {
    setEditingEvent(null);
    setSelectValues({
      type: "feeding",
      animalId: "",
      reminderEnabled: true,
      reminderTime: "15",
      isRecurring: false,
      recurrenceFrequency: "daily",
    });
    setIsDialogOpen(true);
  };

  const openEditDialog = (event: ScheduleEvent) => {
    setEditingEvent(event);
    setSelectValues({
      type: event.type,
      animalId: event.animalId || event.centerAnimalId || "",
      reminderEnabled: event.reminderEnabled,
      reminderTime: (event.reminderTime || 15).toString(),
      isRecurring: event.isRecurring,
      recurrenceFrequency: event.recurrence?.frequency || "daily",
    });
    setIsDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="space-y-4 sm:space-y-0 sm:flex sm:items-center sm:justify-between">
        <h1 className="text-2xl sm:text-3xl font-bold">Schedule</h1>
        <div className="flex items-center justify-between sm:justify-end gap-2 sm:gap-3">
          <ToggleGroup
            type="single"
            value={viewMode}
            onValueChange={(value) => {
              if (value) setViewMode(value as "calendar" | "list");
            }}
          >
            <ToggleGroupItem value="calendar" aria-label="Calendar view">
              <CalendarIcon className="h-4 w-4 sm:mr-2" />
              <span className="hidden sm:inline">Calendar</span>
            </ToggleGroupItem>
            <ToggleGroupItem value="list" aria-label="List view">
              <List className="h-4 w-4 sm:mr-2" />
              <span className="hidden sm:inline">List</span>
            </ToggleGroupItem>
          </ToggleGroup>

          <Button onClick={openAddDialog} size="sm" className="sm:size-default">
            <Plus className="h-4 w-4 sm:mr-2" />
            <span className="hidden sm:inline">Add Event</span>
          </Button>
        </div>
      </div>

      {viewMode === "calendar" ? (
        <CalendarView
          events={events}
          animals={animals}
          onAddEvent={openAddDialog}
          onEditEvent={openEditDialog}
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
        />
      ) : (
        <ListView
          events={events}
          animals={animals}
          onAddEvent={openAddDialog}
          onEditEvent={openEditDialog}
        />
      )}

      <EventDialog
        isOpen={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        editingEvent={editingEvent}
        animals={animals}
        selectValues={selectValues}
        onSelectValuesChange={setSelectValues}
        initialValues={getInitialValues()}
      />
    </div>
  );
}
