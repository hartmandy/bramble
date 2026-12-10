import type { FetcherWithComponents } from "react-router";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Textarea } from "~/components/ui/textarea";
import { Label } from "~/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "~/components/ui/dialog";
import type { Animal } from "~/types/database";

interface EditAnimalDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  animal: Animal;
  fetcher: FetcherWithComponents<{ success?: boolean; error?: string }>;
}

export function EditAnimalDialog({
  isOpen,
  onOpenChange,
  animal,
  fetcher,
}: EditAnimalDialogProps) {
  const isSaving = fetcher.state !== "idle";

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit Animal</DialogTitle>
        </DialogHeader>

        <fetcher.Form method="post">
          <input type="hidden" name="intent" value="update" />

          <div className="space-y-4">
            <div>
              <Label htmlFor="name">
                Name / Identifier <span className="text-destructive">*</span>
              </Label>
              <Input
                id="name"
                name="name"
                placeholder="Enter animal name or identifier"
                defaultValue={animal.name}
                autoCapitalize="words"
                required
              />
            </div>

            <div>
              <Label htmlFor="animalId">Unique ID (Band #, Tag #, etc.)</Label>
              <Input
                id="animalId"
                name="animalId"
                placeholder="e.g., Band #1234, Tag A-5"
                defaultValue={animal.animalId || ""}
                autoCapitalize="characters"
              />
            </div>

            <div>
              <Label htmlFor="species">
                Species <span className="text-destructive">*</span>
              </Label>
              <Input
                id="species"
                name="species"
                placeholder="e.g., Squirrel, Red-tailed Hawk, Raccoon"
                defaultValue={animal.species}
                autoCapitalize="words"
                required
              />
            </div>

            <div>
              <Label htmlFor="medicationNeeded">Medication Needed</Label>
              <Input
                id="medicationNeeded"
                name="medicationNeeded"
                placeholder="e.g., Antibiotics, Pain medication"
                defaultValue={animal.medicationNeeded || ""}
                autoCapitalize="sentences"
              />
            </div>

            <div>
              <Label htmlFor="location">Location / Cage Number</Label>
              <Input
                id="location"
                name="location"
                placeholder="e.g., Cage 5, Room A, Enclosure 2"
                defaultValue={animal.location || ""}
              />
            </div>

            <div>
              <Label htmlFor="medicalNotes">Medical Notes</Label>
              <Textarea
                id="medicalNotes"
                name="medicalNotes"
                placeholder="Medical observations, treatments, special care instructions..."
                defaultValue={animal.medicalNotes || ""}
                rows={4}
              />
            </div>

            <div>
              <Label htmlFor="carePlan">Care Plan</Label>
              <Textarea
                id="carePlan"
                name="carePlan"
                placeholder="Overall care plan, treatment goals, release plan..."
                defaultValue={animal.carePlan || ""}
                rows={4}
              />
            </div>

            {animal.photoUrl && (
              <input type="hidden" name="photoUrl" value={animal.photoUrl} />
            )}
          </div>

          {fetcher.data?.error && (
            <p className="text-sm text-destructive mt-4">{fetcher.data.error}</p>
          )}

          <DialogFooter className="gap-2 mt-6">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </fetcher.Form>
      </DialogContent>
    </Dialog>
  );
}
