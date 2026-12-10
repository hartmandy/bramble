import type { FetcherWithComponents } from "react-router";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "~/components/ui/dialog";
import type { CenterAnimal } from "~/types/database";

interface EditCenterAnimalDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  animal: CenterAnimal;
  fetcher: FetcherWithComponents<{ success?: boolean; error?: string }>;
}

export function EditCenterAnimalDialog({
  isOpen,
  onOpenChange,
  animal,
  fetcher,
}: EditCenterAnimalDialogProps) {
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
                Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="name"
                name="name"
                placeholder="Enter animal name"
                defaultValue={animal.name}
                autoCapitalize="words"
                required
              />
            </div>

            <div>
              <Label htmlFor="species">
                Species <span className="text-destructive">*</span>
              </Label>
              <Input
                id="species"
                name="species"
                placeholder="e.g., Squirrel, Rabbit, Hawk"
                defaultValue={animal.species}
                autoCapitalize="words"
                required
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
