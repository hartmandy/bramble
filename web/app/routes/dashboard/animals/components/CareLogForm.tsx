import { useState } from "react";
import { useNavigate, useFetcher } from "react-router";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Textarea } from "~/components/ui/textarea";
import { Label } from "~/components/ui/label";
import { Calculator, ChevronLeft } from "lucide-react";
import type { AnimalLog } from "~/types/database";
import { UnitConverter } from "~/components/UnitConverter";

interface CareLogFormProps {
  animalId: string;
  mode: "add" | "edit";
  initialData?: AnimalLog;
  logId?: string;
}

export function CareLogForm({
  animalId,
  mode,
  initialData,
  logId,
}: CareLogFormProps) {
  const navigate = useNavigate();
  const fetcher = useFetcher();
  const saving = fetcher.state !== "idle";

  const getInitialFormData = () => {
    if (initialData) {
      const date = new Date(initialData.date);
      const time = new Date(initialData.time);
      return {
        date: date.toISOString().split("T")[0],
        time: time.toTimeString().split(" ")[0].substring(0, 5),
        uniqueId: (initialData as any).uniqueId || "",
        weight: initialData.weight?.toString() || "",
        bathroomHabits: initialData.bathroomHabits || "",
        feedingAmount: initialData.feedingAmount || "",
        medication: (initialData as any).medication || "",
        medicationStrength: (initialData as any).medicationStrength || "",
        notes: initialData.notes || "",
      };
    }
    return {
      date: new Date().toISOString().split("T")[0],
      time: new Date().toTimeString().split(" ")[0].substring(0, 5),
      uniqueId: "",
      weight: "",
      bathroomHabits: "",
      feedingAmount: "",
      medication: "",
      medicationStrength: "",
      notes: "",
    };
  };

  const [formData, setFormData] = useState(getInitialFormData);
  const [showConverter, setShowConverter] = useState(false);

  const calculateFivePercent = (weight: string) => {
    const weightNum = parseFloat(weight);
    if (isNaN(weightNum) || weightNum <= 0) return "";
    return (weightNum * 0.05).toFixed(1);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-8">
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate(`/dashboard/animals/${animalId}`)}
          className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
        >
          <ChevronLeft className="h-5 w-5" />
          <span>Back to Animal</span>
        </button>
      </div>

      <div className="border rounded-lg p-6 bg-card">
        <h1 className="text-2xl font-bold mb-6">
          {mode === "add" ? "Add Care Log" : "Edit Care Log"}
        </h1>

        <fetcher.Form method="post" className="space-y-4">
          <input type="hidden" name="intent" value={mode === "edit" ? "update" : "create"} />
          {logId && <input type="hidden" name="logId" value={logId} />}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="date">Date</Label>
              <Input
                id="date"
                name="date"
                type="date"
                value={formData.date}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, date: e.target.value }))
                }
              />
            </div>
            <div>
              <Label htmlFor="time">Time</Label>
              <Input
                id="time"
                name="time"
                type="time"
                value={formData.time}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, time: e.target.value }))
                }
              />
            </div>
          </div>

          <div>
            <Label htmlFor="uniqueId">Unique ID</Label>
            <Input
              id="uniqueId"
              name="uniqueId"
              placeholder="e.g., BB-001, Robin-2024-01"
              value={formData.uniqueId}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, uniqueId: e.target.value }))
              }
            />
          </div>

          <div>
            <Label htmlFor="weight">Weight (grams)</Label>
            <Input
              id="weight"
              name="weight"
              type="number"
              step="0.1"
              placeholder="e.g., 45.5"
              value={formData.weight}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, weight: e.target.value }))
              }
            />
          </div>

          <div>
            <Label htmlFor="bathroomHabits">Bathroom Habits</Label>
            <Input
              id="bathroomHabits"
              name="bathroomHabits"
              placeholder="e.g., Normal, Soft, None, etc."
              value={formData.bathroomHabits}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  bathroomHabits: e.target.value,
                }))
              }
            />
          </div>

          <div>
            <Label htmlFor="feedingAmount">Feeding Amount</Label>
            <Input
              id="feedingAmount"
              name="feedingAmount"
              placeholder="e.g., 5ml formula, 2 worms, etc."
              value={formData.feedingAmount}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  feedingAmount: e.target.value,
                }))
              }
            />
            {formData.weight && calculateFivePercent(formData.weight) && (
              <p className="text-sm text-muted-foreground mt-1.5">
                5% of body weight = {calculateFivePercent(formData.weight)}g
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="medication">Medication</Label>
              <Input
                id="medication"
                name="medication"
                placeholder="e.g., Amoxicillin, Baytril"
                value={formData.medication}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, medication: e.target.value }))
                }
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <Label htmlFor="medicationStrength" className="m-0">
                  Strength/Dosage
                </Label>
                <button
                  type="button"
                  onClick={() => setShowConverter(true)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-bramble hover:text-bramble-dark"
                >
                  <Calculator className="h-3.5 w-3.5" />
                  Convert
                </button>
              </div>
              <Input
                id="medicationStrength"
                name="medicationStrength"
                placeholder="e.g., 10mg/kg, 0.5ml"
                value={formData.medicationStrength}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, medicationStrength: e.target.value }))
                }
              />
            </div>
          </div>

          <div>
            <Label htmlFor="notes">Notes & Observations</Label>
            <Textarea
              id="notes"
              name="notes"
              placeholder="Additional observations, behaviors, concerns..."
              value={formData.notes}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, notes: e.target.value }))
              }
              rows={4}
            />
          </div>

          <div>
            <Label htmlFor="photos">Photos/Videos</Label>
            <Input
              id="photos"
              name="photos"
              type="file"
              accept="image/*,video/*"
              multiple
              className="cursor-pointer"
            />
            <p className="text-sm text-muted-foreground mt-1.5">
              Upload photos or videos of droppings, symptoms, or other observations
            </p>
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate(`/dashboard/animals/${animalId}`)}
              disabled={saving}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving} className="flex-1">
              {saving
                ? "Saving..."
                : mode === "add"
                  ? "Save Log"
                  : "Save Changes"}
            </Button>
          </div>
        </fetcher.Form>
      </div>

      <UnitConverter
        visible={showConverter}
        onClose={() => setShowConverter(false)}
        onApply={(value) =>
          setFormData((prev) => ({ ...prev, medicationStrength: value }))
        }
      />
    </div>
  );
}
