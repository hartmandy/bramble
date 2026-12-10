import { Button } from "~/components/ui/button";
import { Plus, Calendar as CalendarIcon } from "lucide-react";
import type { ScheduleEvent, Animal, CenterAnimal } from "~/types/database";
import { EventCard } from "./EventCard";

interface ListViewProps {
  events: ScheduleEvent[];
  animals: (Animal | CenterAnimal)[];
  onAddEvent: () => void;
  onEditEvent: (event: ScheduleEvent) => void;
}

export function ListView({ events, animals, onAddEvent, onEditEvent }: ListViewProps) {
  const upcomingEvents = events.filter((e) => !e.completed);
  const completedEvents = events.filter((e) => e.completed);

  return (
    <div className="space-y-6">
      {upcomingEvents.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold">
            Upcoming ({upcomingEvents.length})
          </h2>

          <div className="space-y-3">
            {upcomingEvents.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                animals={animals}
                onEdit={onEditEvent}
                variant="full"
              />
            ))}
          </div>
        </div>
      )}

      {completedEvents.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-muted-foreground">
            Completed ({completedEvents.length})
          </h2>

          <div className="space-y-3 opacity-60">
            {completedEvents.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                animals={animals}
                onEdit={onEditEvent}
                variant="full"
              />
            ))}
          </div>
        </div>
      )}

      {events.length === 0 && (
        <div className="text-center py-12 border rounded-lg bg-muted/50">
          <CalendarIcon className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h2 className="text-xl font-semibold mb-2">
            No events scheduled
          </h2>
          <p className="text-muted-foreground mb-4">
            Create your first event to start tracking your care schedule
          </p>
          <Button onClick={onAddEvent}>
            <Plus className="h-4 w-4 mr-2" />
            Add Event
          </Button>
        </div>
      )}
    </div>
  );
}
