import type { AlertSeverity, AthleteMetrics, Level } from "./types";
import { levelForMetric } from "./levels";

const levelRank: Record<Level, number> = { green: 0, yellow: 1, red: 2 };

export function computeOverallLevel(metrics: AthleteMetrics): Level {
  const readinessLevel = levelForMetric("readiness", metrics.readiness);
  const sorenessLevel = levelForMetric("soreness", metrics.soreness);
  const sleepLevel = levelForMetric("sleep", metrics.sleep);
  const nutritionLevel = levelForMetric("nutrition", metrics.nutrition);

  const worst = [readinessLevel, sorenessLevel, sleepLevel, nutritionLevel].reduce((a, b) =>
    levelRank[a] >= levelRank[b] ? a : b,
  );
  return worst;
}

export function classifyTransition(prev: Level, next: Level): AlertSeverity | null {
  // Exact mapping requested:
  // - green -> red   => Critical
  // - green -> yellow => Warning
  // - red -> green   => Recovery (and any non-green -> green)
  // - any -> red from non-red => Critical
  if (prev === "green" && next === "red") return "Critical";
  if (prev === "green" && next === "yellow") return "Warning";
  if (prev !== "green" && next === "green") return "Recovery";
  if (prev !== "red" && next === "red") return "Critical";
  return null;
}

