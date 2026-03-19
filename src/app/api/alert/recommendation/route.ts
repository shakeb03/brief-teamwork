import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";

type AlertRecommendationRequest = {
  athlete: {
    id: number;
    name: string;
    position: string;
    number: number;
    sleep: number;
    soreness: number;
    nutrition: number;
    readiness: number;
  };
  alert: {
    severity: "Critical" | "Warning" | "Recovery";
    fromLevel: "green" | "yellow" | "red";
    toLevel: "green" | "yellow" | "red";
    transitionAt: number;
  };
  context?: string; // optional serialized roster/schedule context
};

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Partial<AlertRecommendationRequest>;
    const { athlete, alert, context } = body;

    if (!process.env.ANTHROPIC_API_KEY) {
      return NextResponse.json(
        { error: "Missing ANTHROPIC_API_KEY. Add it to .env.local and restart the dev server." },
        { status: 500 },
      );
    }

    if (!athlete || !alert) {
      return NextResponse.json({ error: "Missing athlete or alert payload." }, { status: 400 });
    }

    const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    const model = process.env.ANTHROPIC_MODEL ?? "claude-3-5-sonnet-latest";

    const system = [
      "You are the Teamworks AI Briefing assistant for a football coaching staff.",
      "Be concise, action-oriented, and specific.",
      "Given an athlete snapshot and a readiness alert transition, produce an appropriate next-step recommendation.",
      "Tailor guidance to the athlete's position and the metric(s) most implicated by the transition.",
      "Output MUST be strict JSON with exactly these keys: recommendation, why.",
      "recommendation: a short actionable instruction (1-2 sentences or up to 2 bullets).",
      "why: one short sentence explaining the recommendation grounded in the provided metrics/transition.",
      context ? `Team context (roster/events):\n${context}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    const user = {
      athlete: {
        ...athlete,
        // Keep numbers readable.
        sleep: Number(athlete.sleep.toFixed?.(2) ?? athlete.sleep),
        soreness: Number(athlete.soreness.toFixed?.(2) ?? athlete.soreness),
        nutrition: Number(athlete.nutrition.toFixed?.(2) ?? athlete.nutrition),
        readiness: Number(athlete.readiness.toFixed?.(2) ?? athlete.readiness),
      },
      alert,
    };

    const resp = await anthropic.messages.create({
      model,
      max_tokens: 260,
      system,
      messages: [{ role: "user", content: JSON.stringify(user) }],
    });

    const text = resp.content
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("\n")
      .trim();

    // Try strict parse first, then extract the first JSON object.
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      const start = text.indexOf("{");
      const end = text.lastIndexOf("}");
      if (start !== -1 && end !== -1 && end > start) {
        parsed = JSON.parse(text.slice(start, end + 1));
      }
    }

    if (!parsed || typeof parsed !== "object") {
      return NextResponse.json({ error: "AI recommendation returned unexpected format." }, { status: 500 });
    }

    const parsedObj = parsed as Record<string, unknown>;
    const recommendation = typeof parsedObj.recommendation === "string" ? parsedObj.recommendation : undefined;
    const why = typeof parsedObj.why === "string" ? parsedObj.why : undefined;

    if (!recommendation) {
      return NextResponse.json({ error: "AI recommendation missing `recommendation` string." }, { status: 500 });
    }

    return NextResponse.json({ recommendation, why });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

