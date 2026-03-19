import { NextResponse } from "next/server";
import type { AthleteProfile, AthleteSnapshot } from "@/app/alerting/types";
import { computeOverallLevel } from "@/app/alerting/engine";
import { ATHLETES_INITIAL } from "@/app/mockData/athletes";

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const round = (n: number, d: number) => {
  const p = 10 ** d;
  return Math.round(n * p) / p;
};

function deepCopyAthletes(list: AthleteProfile[]): AthleteProfile[] {
  return list.map((a) => ({ ...a }));
}

// Module-level state so the random walk is stable across polling calls.
let liveState: AthleteProfile[] | null = null;

function stepAthletes(prev: AthleteProfile[]): AthleteProfile[] {
  return prev.map((a) => {
    // In-game: we keep sleep static (you can't "gain/lose sleep" during a game window).
    const sorenessDelta = (Math.random() - 0.5) * 1.0 + (Math.random() < 0.08 ? (Math.random() - 0.5) * 3.0 : 0);
    const nutritionDelta = (Math.random() - 0.5) * 6 + (Math.random() < 0.05 ? (Math.random() - 0.5) * 18 : 0);
    const readinessDelta = (Math.random() - 0.5) * 10 + (Math.random() < 0.07 ? (Math.random() - 0.5) * 30 : 0);

    return {
      ...a,
      soreness: clamp(round(a.soreness + sorenessDelta, 1), 0.0, 10.0),
      nutrition: clamp(round(a.nutrition + nutritionDelta, 0), 0, 100),
      readiness: clamp(round(a.readiness + readinessDelta, 0), 0, 100),
    };
  });
}

export async function GET() {
  try {
    if (!liveState) liveState = deepCopyAthletes(ATHLETES_INITIAL);

    liveState = stepAthletes(liveState);

    const athletes: AthleteSnapshot[] = liveState.map((a) => ({
      ...a,
      status: computeOverallLevel(a),
    }));

    return NextResponse.json({
      athletes,
      updatedAt: Date.now(),
    });
  } catch {
    return NextResponse.json({ error: "Failed to generate live athlete data." }, { status: 500 });
  }
}

