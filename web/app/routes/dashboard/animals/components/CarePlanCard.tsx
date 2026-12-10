import { ClipboardList } from "lucide-react";
import type { Animal } from "~/types/database";

interface CarePlanCardProps {
  animal: Animal;
}

export function CarePlanCard({ animal }: CarePlanCardProps) {
  // Don't render if there's no care plan content
  if (!animal.carePlan && !animal.animalId && !animal.medicationNeeded) {
    return null;
  }

  return (
    <div className="border rounded-lg bg-card p-6">
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <ClipboardList className="h-5 w-5 text-muted-foreground" />
          <h2 className="text-xl font-semibold">Care Plan</h2>
        </div>

        {animal.animalId && (
          <div className="space-y-1">
            <p className="text-sm font-medium text-muted-foreground">Unique ID</p>
            <p className="text-base">{animal.animalId}</p>
          </div>
        )}

        {animal.medicationNeeded && (
          <div className="space-y-1">
            <p className="text-sm font-medium text-muted-foreground">Medication Needed</p>
            <p className="text-base">{animal.medicationNeeded}</p>
          </div>
        )}

        {animal.carePlan && (
          <div className="space-y-1">
            <p className="text-sm font-medium text-muted-foreground">Treatment Plan</p>
            <p className="text-base leading-relaxed whitespace-pre-wrap">{animal.carePlan}</p>
          </div>
        )}
      </div>
    </div>
  );
}
