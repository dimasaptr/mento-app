const CALORIE_FACTOR = 3.5 / 200;

function safePositive(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0;
}

export function calcCalories(
  met: number,
  beratKg: number,
  seconds: number,
): number {
  const safeMet = safePositive(met);
  const safeWeight = safePositive(beratKg);
  const safeSeconds = safePositive(seconds);

  return safeMet * CALORIE_FACTOR * safeWeight * (safeSeconds / 60);
}

export function calcCaloriesPerMinute(met: number, beratKg: number): number {
  return calcCalories(met, beratKg, 60);
}

export function roundCalories(kcal: number): number {
  return Math.round(safePositive(kcal));
}
