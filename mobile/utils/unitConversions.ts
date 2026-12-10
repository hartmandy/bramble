/**
 * Unit conversion helpers for medication / feeding amounts.
 *
 * Conventions:
 *  - All conversions go through a canonical base unit per category
 *    (volume → mL, mass → g) to avoid combinatorial conversion factors.
 *  - "cc" is treated as identical to "mL" (1 cc = 1 mL by definition for water/aqueous meds).
 *  - "oz" in the volume category is the US fluid ounce (29.5735 mL).
 *  - "oz" in the mass category is the avoirdupois ounce (28.3495 g).
 *  - Functions return numbers; formatting is the caller's job.
 */

export type VolumeUnit = "mL" | "cc" | "oz" | "tsp" | "tbsp";
export type MassUnit = "g" | "mg" | "oz" | "lb" | "kg";
export type ConcentrationUnit = "mg/mL" | "mg/cc" | "%";

export const VOLUME_UNITS: VolumeUnit[] = ["mL", "cc", "oz", "tsp", "tbsp"];
export const MASS_UNITS: MassUnit[] = ["mg", "g", "oz", "lb", "kg"];

// Volume: factor to mL
const VOLUME_TO_ML: Record<VolumeUnit, number> = {
  mL: 1,
  cc: 1,
  oz: 29.5735, // US fluid ounce
  tsp: 4.92892,
  tbsp: 14.7868,
};

// Mass: factor to grams
const MASS_TO_G: Record<MassUnit, number> = {
  mg: 0.001,
  g: 1,
  oz: 28.3495, // avoirdupois
  lb: 453.592,
  kg: 1000,
};

export function convertVolume(
  value: number,
  from: VolumeUnit,
  to: VolumeUnit,
): number {
  if (!isFinite(value)) return NaN;
  const mL = value * VOLUME_TO_ML[from];
  return mL / VOLUME_TO_ML[to];
}

export function convertMass(
  value: number,
  from: MassUnit,
  to: MassUnit,
): number {
  if (!isFinite(value)) return NaN;
  const g = value * MASS_TO_G[from];
  return g / MASS_TO_G[to];
}

/**
 * Dose calculator: how many mL to give for a target mg dose,
 * given the medication concentration.
 *
 *  - "mg/mL" or "mg/cc": direct ratio (e.g. Baytril 22.7 mg/mL)
 *  - "%":               weight/volume percent (e.g. 2.27% = 22.7 mg/mL)
 *                       1% w/v = 10 mg/mL by definition.
 */
export function mgToMl(
  doseMg: number,
  concentration: number,
  concentrationUnit: ConcentrationUnit,
): number {
  if (!isFinite(doseMg) || !isFinite(concentration) || concentration <= 0) {
    return NaN;
  }
  const mgPerMl =
    concentrationUnit === "%" ? concentration * 10 : concentration;
  return doseMg / mgPerMl;
}

/**
 * Format a converted number for display.
 * Trims trailing zeros and caps at 4 decimal places to keep the UI tidy.
 */
export function formatResult(n: number): string {
  if (!isFinite(n)) return "";
  if (n === 0) return "0";
  // Use more precision for very small numbers (e.g. 0.0125 mL)
  const decimals = Math.abs(n) < 1 ? 4 : Math.abs(n) < 10 ? 3 : 2;
  return parseFloat(n.toFixed(decimals)).toString();
}
