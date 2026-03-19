export type Level = "green" | "yellow" | "red";

export type AlertSeverity = "Critical" | "Warning" | "Recovery";

export type AthleteMetrics = {
  readiness: number; // 0-100
  soreness: number; // 0-10
  sleep: number; // hours
  nutrition: number; // 0-100
};

export type AthleteProfile = {
  id: number;
  name: string;
  position: string;
  number: number;
  img: string;
  notes: string;
} & AthleteMetrics;

export type AthleteSnapshot = AthleteProfile & { status: Level };

export type AthleteAlertRecommendation = {
  recommendation: string;
  why?: string;
};

export type RecommendationStatus = "pending" | "ready" | "error";

export type AthleteAlert = {
  id: string;
  athleteId: number;
  athleteName: string;
  athleteNumber: number;
  athletePosition: string;
  fromLevel: Level;
  toLevel: Level;
  metricsAtTransition: AthleteMetrics;
  severity: AlertSeverity;
  transitionAt: number; // epoch ms
  acked: boolean;
  recommendationStatus: RecommendationStatus;
  recommendation?: AthleteAlertRecommendation;
};

