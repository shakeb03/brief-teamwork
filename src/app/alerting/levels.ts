import type { AthleteMetrics, Level } from "./types";

export function levelForReadiness(readiness: number): Level {
  if (readiness >= 80) return "green";
  if (readiness >= 60) return "yellow";
  return "red";
}

export function levelForSoreness(soreness: number): Level {
  if (soreness <= 3) return "green";
  if (soreness <= 5) return "yellow";
  return "red";
}

export function levelForSleep(sleep: number): Level {
  if (sleep >= 7) return "green";
  if (sleep >= 6) return "yellow";
  return "red";
}

export function levelForNutrition(nutrition: number): Level {
  if (nutrition >= 80) return "green";
  if (nutrition >= 70) return "yellow";
  return "red";
}

export function levelForMetric(metric: keyof AthleteMetrics, value: number): Level {
  switch (metric) {
    case "readiness":
      return levelForReadiness(value);
    case "soreness":
      return levelForSoreness(value);
    case "sleep":
      return levelForSleep(value);
    case "nutrition":
      return levelForNutrition(value);
    default: {
      // Exhaustiveness guard.
      const _exhaustive: never = metric;
      return _exhaustive;
    }
  }
}

