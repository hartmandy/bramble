import { Animal, AnimalLog } from "@/types/database";

/** Builds the CSV export of a personal animal's care logs, or null if there is nothing to export. */
export const generateAnimalLogsCSV = (
  animal: Animal | null,
  logs: AnimalLog[],
) => {
  if (!animal || logs.length === 0) {
    return null;
  }

  // Create CSV header
  const csvHeader =
    "Date,Time,Weight (g),Feeding Amount,Bathroom Habits,Medication,Medication Strength/Dosage,Care Plan,Notes,Photo Count\n";

  // Create CSV rows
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

      // Escape quotes and handle commas in text fields
      const escapeField = (field: string) =>
        `\"${field.replace(/\"/g, '""')}\"`;

      const photoCount = log.observationPhotos?.length || 0;

      return `${date},${time},${log.weight || ""},${escapeField(
        log.feedingAmount || "",
      )},${escapeField(log.bathroomHabits || "")},${escapeField(
        log.medication || "",
      )},${escapeField(log.medicationStrength || "")},${escapeField(
        log.carePlan || "",
      )},${escapeField(log.notes || "")},${photoCount}`;
    })
    .join("\n");

  return csvHeader + csvRows;
};
