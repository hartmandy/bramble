export type VolumeUnit = "mL" | "cc" | "oz" | "tsp" | "tbsp";
export type MassUnit = "g" | "mg" | "oz" | "lb" | "kg";
export type ConcentrationUnit = "mg/mL" | "mg/cc" | "%";

export const VOLUME_UNITS: VolumeUnit[] = ["mL", "cc", "oz", "tsp", "tbsp"];
export const MASS_UNITS: MassUnit[] = ["mg", "g", "oz", "lb", "kg"];
export const CONCENTRATION_UNITS: ConcentrationUnit[] = ["mg/mL", "mg/cc", "%"];

const VOLUME_TO_ML: Record<VolumeUnit, number> = {
  mL: 1,
  cc: 1,
  oz: 29.5735,
  tsp: 4.92892,
  tbsp: 14.7868,
};

const MASS_TO_G: Record<MassUnit, number> = {
  mg: 0.001,
  g: 1,
  oz: 28.3495,
  lb: 453.592,
  kg: 1000,
};

export const convertVolume = (v: number, from: VolumeUnit, to: VolumeUnit) =>
  (v * VOLUME_TO_ML[from]) / VOLUME_TO_ML[to];

export const convertMass = (v: number, from: MassUnit, to: MassUnit) =>
  (v * MASS_TO_G[from]) / MASS_TO_G[to];

export function mgToMl(doseMg: number, conc: number, unit: ConcentrationUnit) {
  if (conc <= 0) return NaN;
  // 1% w/v = 10 mg/mL
  const mgPerMl = unit === "%" ? conc * 10 : conc;
  return doseMg / mgPerMl;
}

export function formatResult(n: number): string {
  if (!isFinite(n)) return "";
  if (n === 0) return "0";
  const decimals = Math.abs(n) < 1 ? 4 : Math.abs(n) < 10 ? 3 : 2;
  return parseFloat(n.toFixed(decimals)).toString();
}
