import { useFetcher, useRevalidator } from "react-router";
import { useEffect, useRef } from "react";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Textarea } from "~/components/ui/textarea";
import { Label } from "~/components/ui/label";
import { Checkbox } from "~/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "~/components/ui/dialog";
import type { ScheduleEvent, Animal, CenterAnimal } from "~/types/database";
import {
  type EventType,
  eventTypes,
  reminderOptions,
  recurrenceOptions,
} from "../types";

interface SelectValues {
  type: EventType;
  animalId: string;
  reminderEnabled: boolean;
  reminderTime: string;
  isRecurring: boolean;
  recurrenceFrequency: "daily" | "weekly" | "monthly";
}

interface EventDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  editingEvent: ScheduleEvent | null;
  animals: (Animal | CenterAnimal)[];
  selectValues: SelectValues;
  onSelectValuesChange: (values: SelectValues) => void;
  initialValues: {
    title: string;
    date: string;
    time: string;
    endTime: string;
    description: string;
    recurrenceInterval: string;
  };
}

export function EventDialog({
  isOpen,
  onOpenChange,
  editingEvent,
  animals,
  selectValues,
  onSelectValuesChange,
  initialValues,
}: EventDialogProps) {
  const fetcher = useFetcher();
  const revalidator = useRevalidator();
  const isSubmitting = fetcher.state !== "idle";
  const hasProcessedSuccessRef = useRef(false);
  const dialogOpenedAtRef = useRef<number>(0);

  // Track original recurring state when dialog opens
  const originalIsRecurringRef = useRef(false);

  // Track when dialog opens
  useEffect(() => {
    if (isOpen) {
      hasProcessedSuccessRef.current = false;
      dialogOpenedAtRef.current = Date.now();
      // Track original recurring state for this event
      originalIsRecurringRef.current = editingEvent?.isRecurring || false;
    }
  }, [isOpen, editingEvent]);

  // Close dialog and revalidate on success
  useEffect(() => {
    if (!isOpen) return;

    const hasSuccess = !!fetcher.data?.success;
    // Only close if we have success AND the dialog has been open for at least 100ms
    // This prevents immediate closure from stale fetcher data
    const dialogHasBeenOpenLongEnough = Date.now() - dialogOpenedAtRef.current > 100;

    if (hasSuccess && !hasProcessedSuccessRef.current && fetcher.state === "idle" && dialogHasBeenOpenLongEnough) {
      hasProcessedSuccessRef.current = true;
      onOpenChange(false);
      // Revalidate all loaders to update schedule page and badge counts
      revalidator.revalidate();
    }
  }, [fetcher.data?.success, fetcher.state, isOpen, onOpenChange, revalidator]);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    // Check if we're editing an event and turning off recurring
    if (editingEvent && originalIsRecurringRef.current && !selectValues.isRecurring) {
      // Ask user what to do with future recurring instances
      const shouldDeleteFuture = window.confirm(
        "This event is currently recurring. Do you want to delete all future recurring instances?\n\n" +
        "Click OK to delete future events, or Cancel to keep them."
      );

      formData.set("deleteFutureRecurring", shouldDeleteFuture.toString());
    } else {
      formData.set("deleteFutureRecurring", "false");
    }

    fetcher.submit(formData, { method: "post" });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {editingEvent ? "Edit Event" : "Add Event"}
          </DialogTitle>
        </DialogHeader>

        <fetcher.Form method="post" className="space-y-4" key={editingEvent?.id || "new"} onSubmit={handleSubmit}>
          <input type="hidden" name="intent" value={editingEvent ? "update" : "create"} />
          {editingEvent && <input type="hidden" name="eventId" value={editingEvent.id} />}

          <div>
            <Label htmlFor="title">
              Title <span className="text-destructive">*</span>
            </Label>
            <Input
              id="title"
              name="title"
              placeholder="e.g., Morning feeding, Medicine dose"
              defaultValue={initialValues.title}
              maxLength={100}
              required
            />
          </div>

          <div>
            <Label htmlFor="type">Event Type</Label>
            <Select
              value={selectValues.type}
              onValueChange={(value) => onSelectValuesChange({ ...selectValues, type: value as EventType })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select event type" />
              </SelectTrigger>
              <SelectContent>
                {eventTypes.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <input type="hidden" name="type" value={selectValues.type} />
          </div>

          {animals.length > 0 && (
            <div>
              <Label htmlFor="animal">Animal (Optional)</Label>
              <Select
                value={selectValues.animalId}
                onValueChange={(value) => onSelectValuesChange({ ...selectValues, animalId: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select an animal" />
                </SelectTrigger>
                <SelectContent>
                  {animals.map((animal) => (
                    <SelectItem key={animal.id} value={animal.id}>
                      {animal.name} ({"centerId" in animal ? "Center" : "Personal"})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <input type="hidden" name="animalId" value={selectValues.animalId} />
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="date">
                Date <span className="text-destructive">*</span>
              </Label>
              <Input
                id="date"
                name="date"
                type="date"
                defaultValue={initialValues.date}
                required
              />
            </div>
            <div>
              <Label htmlFor="time">
                Start Time <span className="text-destructive">*</span>
              </Label>
              <Input
                id="time"
                name="time"
                type="time"
                defaultValue={initialValues.time}
                required
              />
            </div>
          </div>

          <div>
            <Label htmlFor="endTime">End Time (Optional)</Label>
            <Input
              id="endTime"
              name="endTime"
              type="time"
              defaultValue={initialValues.endTime}
            />
          </div>

          <div>
            <Label htmlFor="description">Notes</Label>
            <Textarea
              id="description"
              name="description"
              placeholder="Additional notes or instructions..."
              defaultValue={initialValues.description}
              rows={3}
              maxLength={500}
            />
          </div>

          <div className="flex items-center justify-between">
            <Label htmlFor="reminder">Reminder</Label>
            <Checkbox
              id="reminder"
              checked={selectValues.reminderEnabled}
              onCheckedChange={(checked) => onSelectValuesChange({ ...selectValues, reminderEnabled: checked === true })}
            />
            <input type="hidden" name="reminderEnabled" value={selectValues.reminderEnabled.toString()} />
          </div>

          {selectValues.reminderEnabled && (
            <div>
              <Label htmlFor="reminderTime">Reminder Time</Label>
              <Select
                value={selectValues.reminderTime}
                onValueChange={(value) => onSelectValuesChange({ ...selectValues, reminderTime: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select reminder time" />
                </SelectTrigger>
                <SelectContent>
                  {reminderOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <input type="hidden" name="reminderTime" value={selectValues.reminderTime} />
            </div>
          )}

          <div className="flex items-center justify-between">
            <Label htmlFor="recurring">Recurring Event</Label>
            <Checkbox
              id="recurring"
              checked={selectValues.isRecurring}
              onCheckedChange={(checked) => onSelectValuesChange({ ...selectValues, isRecurring: checked === true })}
            />
            <input type="hidden" name="isRecurring" value={selectValues.isRecurring.toString()} />
          </div>

          {selectValues.isRecurring && (
            <>
              <div>
                <Label htmlFor="frequency">Frequency</Label>
                <Select
                  value={selectValues.recurrenceFrequency}
                  onValueChange={(value) => onSelectValuesChange({ ...selectValues, recurrenceFrequency: value as "daily" | "weekly" | "monthly" })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select frequency" />
                  </SelectTrigger>
                  <SelectContent>
                    {recurrenceOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <input type="hidden" name="recurrenceFrequency" value={selectValues.recurrenceFrequency} />
              </div>

              <div>
                <Label htmlFor="interval">Interval</Label>
                <Input
                  id="interval"
                  name="recurrenceInterval"
                  type="number"
                  min="1"
                  max="30"
                  defaultValue={initialValues.recurrenceInterval}
                />
              </div>
            </>
          )}

          {fetcher.data?.error && (
            <div className="bg-red-50 text-red-600 p-3 rounded-lg">
              {fetcher.data.error}
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting
                ? editingEvent
                  ? "Saving..."
                  : "Adding..."
                : editingEvent
                  ? "Save Changes"
                  : "Add Event"}
            </Button>
          </DialogFooter>
        </fetcher.Form>
      </DialogContent>
    </Dialog>
  );
}
