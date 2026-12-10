import type { AnimalLog, CenterAnimalLog } from "~/types/database";

// Common log fields used for CSV export
type ExportableLog = Pick<AnimalLog | CenterAnimalLog, 'date' | 'time' | 'weight' | 'feedingAmount' | 'bathroomHabits' | 'notes'> & {
  uniqueId?: string;
  medication?: string;
  medicationStrength?: string;
  carePlan?: string;
};

export function generateCSVContent(logs: ExportableLog[]): string | null {
  if (logs.length === 0) {
    return null;
  }

  const csvHeader =
    "Date,Time,Unique ID,Weight (g),Bathroom Habits,Feeding Amount,Medication,Strength/Dosage,Care Plan,Notes\n";
  const csvRows = logs
    .map((log) => {
      const date = new Intl.DateTimeFormat("en-US", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(log.date);

      const time = new Intl.DateTimeFormat("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).format(log.time);

      const escapeField = (field: string) =>
        `"${field.replace(/"/g, '""')}"`;

      return `${date},${time},${escapeField(log.uniqueId || "")},${log.weight || ""},${escapeField(
        log.bathroomHabits || ""
      )},${escapeField(log.feedingAmount || "")},${escapeField(
        log.medication || ""
      )},${escapeField(log.medicationStrength || "")},${escapeField(
        log.carePlan || ""
      )},${escapeField(log.notes || "")}`;
    })
    .join("\n");

  return csvHeader + csvRows;
}

export function exportToCSV(logs: ExportableLog[], animalName: string): void {
  const csvContent = generateCSVContent(logs);
  if (!csvContent) {
    alert("No logs available to export");
    return;
  }

  const blob = new Blob([csvContent], { type: "text/csv" });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${animalName}_care_logs.csv`;
  a.click();
  window.URL.revokeObjectURL(url);
}
