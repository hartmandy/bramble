import { useFetcher, useRevalidator } from "react-router";
import { useEffect } from "react";
import { Button } from "~/components/ui/button";
import {
  Clock,
  Trash2,
  CheckCircle,
  Circle,
  Calendar as CalendarIcon,
} from "lucide-react";
import type { ScheduleEvent, Animal, CenterAnimal } from "~/types/database";
import { getEventIcon, formatEventDate, formatEventTime } from "../types";

interface EventCardProps {
  event: ScheduleEvent;
  animals: (Animal | CenterAnimal)[];
  onEdit: (event: ScheduleEvent) => void;
  variant?: "compact" | "full";
}

export function EventCard({ event, animals, onEdit, variant = "full" }: EventCardProps) {
  const fetcher = useFetcher();
  const revalidator = useRevalidator();
  const Icon = getEventIcon(event.type);
  const animal = animals.find(
    (a) => a.id === (event.animalId || event.centerAnimalId)
  );

  // Revalidate when toggle or delete actions complete
  useEffect(() => {
    if (fetcher.data?.success) {
      revalidator.revalidate();
    }
  }, [fetcher.data?.success, revalidator]);

  if (variant === "compact") {
    return (
      <div className="border rounded-lg p-3 hover:shadow-md transition-shadow">
        <div className="flex items-start gap-3">
          <fetcher.Form method="post">
            <input type="hidden" name="intent" value="toggle" />
            <input type="hidden" name="eventId" value={event.id} />
            <input type="hidden" name="completed" value={event.completed.toString()} />
            <button type="submit" className="mt-1">
              {event.completed ? (
                <CheckCircle className="h-5 w-5 text-bramble-foreground" />
              ) : (
                <Circle className="h-5 w-5 text-muted-foreground hover:text-bramble-foreground transition-colors" />
              )}
            </button>
          </fetcher.Form>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <Icon className="h-4 w-4 text-muted-foreground" />
              <h3
                className={`font-semibold ${
                  event.completed ? "line-through" : ""
                }`}
              >
                {event.title}
              </h3>
            </div>

            <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
              <Clock className="h-3 w-3" />
              <span>{formatEventTime(event.time)}</span>
              {event.endTime && (
                <span> - {formatEventTime(event.endTime)}</span>
              )}
            </div>

            {animal && (
              <p className="text-sm text-muted-foreground">
                {animal.name}
              </p>
            )}
          </div>

          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onEdit(event)}
            >
              Edit
            </Button>
            <fetcher.Form method="post">
              <input type="hidden" name="intent" value="delete" />
              <input type="hidden" name="eventId" value={event.id} />
              <Button
                type="submit"
                variant="ghost"
                size="sm"
                onClick={(e) => {
                  if (!confirm("Are you sure you want to delete this event?")) {
                    e.preventDefault();
                  }
                }}
              >
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </fetcher.Form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="border rounded-lg p-4 hover:shadow-md transition-shadow">
      <div className="flex items-start gap-4">
        <fetcher.Form method="post">
          <input type="hidden" name="intent" value="toggle" />
          <input type="hidden" name="eventId" value={event.id} />
          <input type="hidden" name="completed" value={event.completed.toString()} />
          <button type="submit" className="mt-1">
            {event.completed ? (
              <CheckCircle className="h-5 w-5 text-bramble-foreground" />
            ) : (
              <Circle className="h-5 w-5 text-muted-foreground hover:text-bramble-foreground transition-colors" />
            )}
          </button>
        </fetcher.Form>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-3 mb-2">
            <div className="flex items-center gap-2">
              <Icon className="h-5 w-5 text-muted-foreground" />
              <h3 className={`font-semibold text-lg ${event.completed ? "line-through" : ""}`}>
                {event.title}
              </h3>
            </div>
            {!event.completed && (
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onEdit(event)}
                >
                  Edit
                </Button>
                <fetcher.Form method="post">
                  <input type="hidden" name="intent" value="delete" />
                  <input type="hidden" name="eventId" value={event.id} />
                  <Button
                    type="submit"
                    variant="ghost"
                    size="sm"
                    onClick={(e) => {
                      if (!confirm("Are you sure you want to delete this event?")) {
                        e.preventDefault();
                      }
                    }}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </fetcher.Form>
              </div>
            )}
            {event.completed && (
              <fetcher.Form method="post">
                <input type="hidden" name="intent" value="delete" />
                <input type="hidden" name="eventId" value={event.id} />
                <Button
                  type="submit"
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    if (!confirm("Are you sure you want to delete this event?")) {
                      e.preventDefault();
                    }
                  }}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </fetcher.Form>
            )}
          </div>

          <div className="flex flex-wrap gap-4 text-sm text-muted-foreground mb-2">
            <div className="flex items-center gap-1">
              <CalendarIcon className="h-4 w-4" />
              <span>{formatEventDate(event.date)}</span>
            </div>
            <div className="flex items-center gap-1">
              <Clock className="h-4 w-4" />
              <span>{formatEventTime(event.time)}</span>
              {event.endTime && (
                <span> - {formatEventTime(event.endTime)}</span>
              )}
            </div>
          </div>

          {animal && (
            <p className="text-sm text-muted-foreground mb-2">
              For: {animal.name}
            </p>
          )}

          {event.description && !event.completed && (
            <p className="text-sm text-muted-foreground">
              {event.description}
            </p>
          )}

          {event.isRecurring && event.recurrence && !event.completed && (
            <p className="text-xs text-muted-foreground mt-2">
              Repeats{" "}
              {event.recurrence.interval > 1 &&
                `every ${event.recurrence.interval} `}
              {event.recurrence.frequency}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
