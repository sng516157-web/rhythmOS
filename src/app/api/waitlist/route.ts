import { NextResponse } from "next/server";
import { getSql } from "@/lib/db";
import { parseWaitlistRequest } from "@/lib/schema";

export const runtime = "nodejs";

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

  const parsed = parseWaitlistRequest(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "validation_failed", message: "Enter a valid email address." },
      { status: 400 },
    );
  }

  const sql = getSql();
  if (!sql) {
    return NextResponse.json(
      {
        error: "unavailable",
        message: "The waiting list is not configured yet. Try again later.",
      },
      { status: 503 },
    );
  }

  const { email, source } = parsed.data;

  try {
    // Idempotent schema so Marketplace connect → first join works without a manual SQL step.
    await sql`
      CREATE TABLE IF NOT EXISTS waitlist_signups (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        email text NOT NULL UNIQUE,
        source text NOT NULL DEFAULT 'welcome',
        created_at timestamptz NOT NULL DEFAULT now()
      )
    `;

    const rows = await sql`
      INSERT INTO waitlist_signups (email, source)
      VALUES (${email}, ${source})
      ON CONFLICT (email) DO NOTHING
      RETURNING id
    `;
    // Neon tagged templates return row arrays for RETURNING.
    const inserted = Array.isArray(rows) && rows.length > 0;
    return NextResponse.json({
      status: inserted ? "joined" : "already",
    });
  } catch (err) {
    console.error("waitlist insert failed", err);
    return NextResponse.json(
      {
        error: "insert_failed",
        message: "Could not join the waiting list. Try again in a moment.",
      },
      { status: 500 },
    );
  }
}
