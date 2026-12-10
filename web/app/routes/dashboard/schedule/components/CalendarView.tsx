import { useState } from "react";
import { Button } from "~/components/ui/button";
import { Calendar } from "~/components/ui/calendar";
import { Plus } from "lucide-react";
import type { ScheduleEvent, Animal, CenterAnimal } from "~/types/database";
import { EventCard } from "./EventCard";

interface CalendarViewProps {
  events: ScheduleEvent[];
  animals: (Animal | CenterAnimal)[];
  onAddEvent: () => void;
  onEditEvent: (event: ScheduleEvent) => void;
  selectedDate: Date | undefined;
  onSelectDate: (date: Date | undefined) => void;
}

export function CalendarView({
  events,
  animals,
  onAddEvent,
  onEditEvent,
  selectedDate,
  onSelectDate,
}: CalendarViewProps) {
  const getEventsForDate = (date: Date) => {
    return events.filter((event) => {
      const eventDate = new Date(event.date);
      return (
        eventDate.getFullYear() === date.getFullYear() &&
        eventDate.getMonth() === date.getMonth() &&
        eventDate.getDate() === date.getDate()
      );
    });
  };

  const selectedDateEvents = selectedDate ? getEventsForDate(selectedDate) : [];

  const datesWithEvents = events.map((event) => {
    const date = new Date(event.date);
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  });

  const hasEventsOnDate = (date: Date) => {
    return events.some((event) => {
      const eventDate = new Date(event.date);
      return (
        eventDate.getFullYear() === date.getFullYear() &&
        eventDate.getMonth() === date.getMonth() &&
        eventDate.getDate() === date.getDate()
      );
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
      <div className="lg:col-span-2">
        <div className="border rounded-lg p-3 sm:p-6 bg-card">
          <Calendar
            mode="single"
            selected={selectedDate}
            onSelect={(date) => {
              if (date) {
                onSelectDate(date);
              }
            }}
            className="rounded-md w-full [&_table]:w-full [&_th]:p-1 [&_th]:sm:p-2 [&_td]:p-1 [&_td]:sm:p-2 [&_button]:h-8 [&_button]:w-8 [&_button]:sm:h-10 [&_button]:sm:w-10 [&_button]:text-sm"
            modifiers={{
              hasEvents: datesWithEvents,
            }}
            components={{
              DayButton: ({ day, modifiers, ...props }) => {
                const hasEvents = hasEventsOnDate(day.date);
                const isSelected =
                  selectedDate &&
                  selectedDate.getFullYear() === day.date.getFullYear() &&
                  selectedDate.getMonth() === day.date.getMonth() &&
                  selectedDate.getDate() === day.date.getDate();

                return (
                  <button
                    {...props}
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      onSelectDate(day.date);
                    }}
                    className={`relative w-full h-full flex items-center justify-center rounded-md transition-colors ${
                      isSelected
                        ? "bg-primary text-primary-foreground"
                        : "hover:bg-accent"
                    } ${modifiers.today && !isSelected ? "bg-accent" : ""}`}
                  >
                    <span>{day.date.getDate()}</span>
                    {hasEvents && !isSelected && (
                      <span className="absolute bottom-1 left-1/2 transform -translate-x-1/2 w-1 h-1 bg-bramble-foreground rounded-full"></span>
                    )}
                    {hasEvents && isSelected && (
                      <span className="absolute bottom-1 left-1/2 transform -translate-x-1/2 w-1 h-1 bg-white rounded-full"></span>
                    )}
                  </button>
                );
              },
            }}
          />
        </div>
      </div>

      <div className="space-y-4">
        <h2 className="text-lg sm:text-xl font-semibold">
          {selectedDate
            ? new Intl.DateTimeFormat("en-US", {
                weekday: "short",
                month: "short",
                day: "numeric",
              }).format(selectedDate)
            : "Select a date"}
        </h2>

        {selectedDateEvents.length === 0 ? (
          <div className="text-center py-8 border rounded-lg bg-muted/50">
            <p className="text-muted-foreground">No events on this day</p>
            <Button
              size="sm"
              className="mt-4"
              onClick={onAddEvent}
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Event
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {selectedDateEvents.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                animals={animals}
                onEdit={onEditEvent}
                variant="compact"
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
