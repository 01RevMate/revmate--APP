/** Local estimates only. UK imperial MPG, pence per litre/kWh, distance in miles. */
export const LITRES_PER_UK_GALLON = 4.54609;
export type CostPower = "fuel" | "electric";
export type CostInputs = {power: CostPower; efficiency: string; unitPrice: string};
export type EnergyEstimate = {perMile: number; journey: number; annual: number; monthly: number; units: number};
export function boundedNumber(value: string, min: number, max: number): number | null {
  if (!/^\d+(?:\.\d+)?$/.test(value.trim())) return null;
  const n = Number(value);
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
}
export function calculateEnergyCost(input: CostInputs, distance: string, annualMiles: string): EnergyEstimate | null {
  if (input.power !== "fuel" && input.power !== "electric") return null;
  const efficiency = boundedNumber(input.efficiency, input.power === "fuel" ? 1 : 0.1, input.power === "fuel" ? 300 : 20);
  const price = boundedNumber(input.unitPrice, 0, 1000);
  const miles = boundedNumber(distance, 0, 100000);
  const yearlyMiles = boundedNumber(annualMiles, 0, 200000);
  if (efficiency === null || price === null || miles === null || yearlyMiles === null) return null;
  const unitPerMile = (input.power === "fuel" ? LITRES_PER_UK_GALLON : 1) / efficiency;
  const perMile = unitPerMile * price / 100;
  return {perMile, journey:perMile*miles, annual:perMile*yearlyMiles, monthly:perMile*yearlyMiles/12, units:unitPerMile*miles};
}

/** Split the rounded penny total, so shares sum to the displayed estimate. */
export type JourneySplit = {totalPence:number;lowPence:number;highPence:number;lowCount:number;highCount:number};
export function splitJourneyCost(total: number, people: string): JourneySplit | null {
  const count=boundedNumber(people,1,20);
  if(count===null||!Number.isInteger(count)||!Number.isFinite(total)||total<0)return null;
  const totalPence=Math.round((total+Number.EPSILON)*100);
  if(!Number.isSafeInteger(totalPence))return null;
  const lowPence=Math.floor(totalPence/count),highCount=totalPence%count;
  return {totalPence,lowPence,highPence:lowPence+(highCount?1:0),lowCount:count-highCount,highCount};
}
