import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";

type ChatMessage = { role: "user" | "assistant"; content: string };

export async function POST(req: Request) {
  try {
    const { messages, context, alertsSinceLastCheck } = (await req.json()) as {
      messages?: ChatMessage[];
      context?: string;
      alertsSinceLastCheck?: string;
    };

    if (!process.env.ANTHROPIC_API_KEY) {
      return NextResponse.json(
        { error: "Missing ANTHROPIC_API_KEY. Add it to .env.local and restart the dev server." },
        { status: 500 },
      );
    }

    const safeMessages = (messages ?? [])
      .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
      .map((m) => ({ role: m.role, content: m.content }));

    const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    const model = process.env.ANTHROPIC_MODEL ?? "claude-3-5-sonnet-latest";

    // Anthropic Messages API expects a system prompt separately.
    const system = [
      "You are the Teamworks AI Briefing assistant for a football coaching staff.",
      "Be concise, action-oriented, and specific. Use bullet points when helpful.",
      "When the user asks about readiness, fatigue, nutrition, defense, or practice planning, reference the provided roster/schedule context.",
      "When the user asks what changed since their last check, summarize the provided `alertsSinceLastCheck` and turn it into actionable next steps.",
      "If you are missing required context, ask 1-2 targeted follow-up questions.",
      context ? `\nContext:\n${context}` : "",
      alertsSinceLastCheck ? `\nAlertsSinceLastCheck:\n${alertsSinceLastCheck}` : "",
    ].join("\n");

    const resp = await anthropic.messages.create({
      model,
      max_tokens: 700,
      system,
      messages: safeMessages,
    });

    const text =
      resp.content
        .filter((b) => b.type === "text")
        .map((b) => b.text)
        .join("\n")
        .trim() || "(No response)";

    return NextResponse.json({ content: text });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

