import { CenterAnimalLog } from "@/types/database";

/** Builds the CSV export (header + rows) of a center animal's care logs. */
export const buildCenterAnimalLogsCSV = (logs: CenterAnimalLog[]) => {
  const csvHeader =
    "Date,Time,Weight (g),Feeding Amount,Bathroom Habits,Medication,Medication Strength/Dosage,Care Plan,Notes,Photo Count,Caretaker\n";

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

      const photoCount = log.observationPhotos?.length || 0;

      return `${date},${time},${log.weight || ""},${escapeField(
        log.feedingAmount || "",
      )},${escapeField(log.bathroomHabits || "")},${escapeField(
        log.medication || "",
      )},${escapeField(log.medicationStrength || "")},${escapeField(
        log.carePlan || "",
      )},${escapeField(log.notes || "")},${photoCount},${escapeField(
        log.userName || "",
      )}`;
    })
    .join("\n");

  return csvHeader + csvRows;
};
