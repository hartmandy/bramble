import { useState, useEffect, useRef } from "react";
import { useFetcher } from "react-router";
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
import { Camera, Upload, Info } from "lucide-react";
import type { Animal, CenterAnimal } from "~/types/database";

interface AnimalFormDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  editingAnimal: Animal | CenterAnimal | null;
  defaultAnimalType: "personal" | "center";
  showCenterTab: boolean;
}

function compressImage(file: File, maxWidth = 800, quality = 0.7): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;

        if (width > maxWidth) {
          height = (height * maxWidth) / width;
          width = maxWidth;
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Could not get canvas context"));
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        const compressedDataUrl = canvas.toDataURL("image/jpeg", quality);
        resolve(compressedDataUrl);
      };
      img.onerror = () => reject(new Error("Failed to load image"));
      img.src = e.target?.result as string;
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

export function AnimalFormDialog({
  isOpen,
  onOpenChange,
  editingAnimal,
  defaultAnimalType,
  showCenterTab,
}: AnimalFormDialogProps) {
  const fetcher = useFetcher();
  const isSaving = fetcher.state !== "idle";
  const wasSubmittingRef = useRef(false);
  const [formKey, setFormKey] = useState(0);

  // Local state for photo and animal type
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [animalType, setAnimalType] = useState<"personal" | "center">(defaultAnimalType);

  // Reset form when dialog opens
  useEffect(() => {
    if (isOpen) {
      setPhotoUrl(null);
      setAnimalType(defaultAnimalType);
      if (!editingAnimal) {
        setFormKey((key) => key + 1);
      }
    }
  }, [isOpen, defaultAnimalType, editingAnimal]);

  // Close only after a submission completes — not from stale fetcher.data on reopen
  useEffect(() => {
    if (fetcher.state === "submitting" || fetcher.state === "loading") {
      wasSubmittingRef.current = true;
    }

    if (
      fetcher.state === "idle" &&
      wasSubmittingRef.current &&
      fetcher.data?.success
    ) {
      wasSubmittingRef.current = false;
      onOpenChange(false);
    }
  }, [fetcher.state, fetcher.data, onOpenChange]);

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const compressedImage = await compressImage(file);
        setPhotoUrl(compressedImage);
      } catch (error) {
        console.error("Failed to compress image:", error);
        const reader = new FileReader();
        reader.onloadend = () => {
          setPhotoUrl(reader.result as string);
        };
        reader.readAsDataURL(file);
      }
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {editingAnimal ? "Edit Animal" : "Add Animal"}
          </DialogTitle>
        </DialogHeader>

        <fetcher.Form
          key={editingAnimal?.id ?? `create-${formKey}`}
          method="POST"
          className="space-y-6"
        >
          {/* Hidden fields for form data */}
          <input type="hidden" name="intent" value={editingAnimal ? "update" : "create"} />
          <input type="hidden" name="animalType" value={editingAnimal && "centerId" in editingAnimal ? "center" : animalType} />
          {editingAnimal && <input type="hidden" name="animalId" value={editingAnimal.id} />}
          {photoUrl && <input type="hidden" name="photoUrl" value={photoUrl} />}

          {/* Personal/Center toggle — hidden for individual-only launch; uncomment to re-enable */}
          {/*
          {!editingAnimal && showCenterTab && (
            <div>
              <Label className="block mb-3">Animal Type</Label>
              <div className="inline-flex rounded-lg border bg-muted p-1">
                <button
                  type="button"
                  onClick={() => setAnimalType("personal")}
                  className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                    animalType === "personal"
                      ? "bg-background shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Personal
                </button>
                <button
                  type="button"
                  onClick={() => setAnimalType("center")}
                  className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                    animalType === "center"
                      ? "bg-background shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Center
                </button>
              </div>
            </div>
          )}
          */}

          {/* Photo Section */}
          <div className="flex flex-col items-center gap-4">
            <div className="relative">
              {photoUrl ? (
                <img
                  src={photoUrl}
                  alt="Animal preview"
                  className="w-32 h-32 rounded-full object-cover border-2 border-dashed border-border"
                />
              ) : (
                <div className="w-32 h-32 rounded-full border-2 border-dashed border-border flex items-center justify-center bg-muted">
                  <Camera className="w-10 h-10 text-muted-foreground" />
                </div>
              )}
            </div>

            <div className="flex gap-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  document.getElementById("photo-upload")?.click()
                }
              >
                <Upload className="h-4 w-4" />
                {photoUrl ? "Change Photo" : "Upload Photo"}
              </Button>
              <input
                id="photo-upload"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleImageChange}
              />
            </div>
          </div>

          {/* Form Fields */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="name">
                Name / Identifier <span className="text-destructive">*</span>
              </Label>
              <Input
                id="name"
                name="name"
                placeholder="Enter animal name or identifier"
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
                autoCapitalize="sentences"
              />
            </div>

            <div>
              <Label htmlFor="location">Location / Cage Number</Label>
              <Input
                id="location"
                name="location"
                placeholder="e.g., Cage 5, Room A, Enclosure 2"
              />
            </div>

            {/* Only show medical notes and care plan for personal animals */}
            {animalType === "personal" && (
              <>
                <div>
                  <Label htmlFor="medicalNotes">Medical Notes</Label>
                  <Textarea
                    id="medicalNotes"
                    name="medicalNotes"
                    placeholder="Medical observations, treatments, special care instructions..."
                    rows={4}
                  />
                </div>

                <div>
                  <Label htmlFor="carePlan">Care Plan</Label>
                  <Textarea
                    id="carePlan"
                    name="carePlan"
                    placeholder="Overall care plan, treatment goals, release plan..."
                    rows={4}
                  />
                </div>
              </>
            )}

            <div className="flex gap-3 p-4 rounded-lg bg-bramble/10 border border-bramble/20">
              <Info className="h-5 w-5 text-bramble shrink-0 mt-0.5" />
              <p className="text-sm text-foreground">
                Animal will be marked as "In Care" by default. You can change
                the status later from the animal profile.
              </p>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving
                ? editingAnimal
                  ? "Saving..."
                  : "Adding..."
                : editingAnimal
                  ? "Save Changes"
                  : "Add Animal"}
            </Button>
          </DialogFooter>
        </fetcher.Form>
      </DialogContent>
    </Dialog>
  );
}
