import { NextResponse } from "next/server";
import {
  generateRhythmWithGroq,
  upstreamUserMessage,
} from "@/lib/groq";
import { parseGenerateRequest } from "@/lib/schema";

export const runtime = "nodejs";

// Optional: pin serverless region if you prefer a specific geography.
export const preferredRegion = ["iad1", "sfo1", "pdx1", "cle1"];

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "invalid_json", message: "Request body must be JSON." },
      { status: 400 },
    );
  }

  const parsed = parseGenerateRequest(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "validation_failed",
        message: "Request failed validation.",
      },
      { status: 400 },
    );
  }

  // Optional: forward to another RhythmOS deploy when local AI is blocked.
  const relayUrl = process.env.RHYTHMOS_AI_RELAY_URL?.trim();
  if (relayUrl) {
    try {
      const relayRes = await fetch(relayUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const relayJson = (await relayRes.json().catch(() => ({}))) as Record<
        string,
        unknown
      >;
      return NextResponse.json(relayJson, { status: relayRes.status });
    } catch {
      return NextResponse.json(
        {
          error: "relay_error",
          message:
            "Could not reach RHYTHMOS_AI_RELAY_URL. Check the Vercel deployment URL.",
        },
        { status: 502 },
      );
    }
  }

  try {
    const result = await generateRhythmWithGroq(parsed.data);

    if (!result.ok) {
      if (result.error === "missing_key") {
        return NextResponse.json(
          {
            error: "server_misconfigured",
            message:
              "AI generation is not configured. Set DEEPSEEK_API_KEY in .env.local and restart the dev server.",
          },
          { status: 500 },
        );
      }
      if (result.error === "upstream") {
        const status =
          result.status === 401 || result.status === 403
            ? 502
            : result.status === 429
              ? 429
              : 502;
        return NextResponse.json(
          {
            error: "upstream_error",
            message: upstreamUserMessage(result.status),
            code: result.detail,
          },
          { status },
        );
      }
      return NextResponse.json(
        {
          error: "invalid_output",
          message:
            "The AI response could not be validated. Your input was preserved — try again.",
        },
        { status: 422 },
      );
    }

    return NextResponse.json({ rhythm: result.data });
  } catch {
    return NextResponse.json(
      {
        error: "unexpected_error",
        message: "Something went wrong generating a rhythm. Try again.",
      },
      { status: 500 },
    );
  }
}
