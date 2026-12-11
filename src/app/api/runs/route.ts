import { NextResponse } from "next/server";
import { getServerSessionUser } from "@/lib/auth";
import { ensureAppSchema, getSql, isDatabaseConfigured } from "@/lib/db";

export async function GET() {
  const user = await getServerSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured." },
      { status: 503 }
    );
  }

  try {
    await ensureAppSchema();
    const sql = getSql();
    const runs = await sql`
      SELECT
        id,
        wave_reached,
        victory,
        remaining_hp,
        treats_earned,
        toys_defeated,
        tower_summary,
        ai_debrief,
        created_at
      FROM public.game_runs
      WHERE user_id = ${user.id}
      ORDER BY created_at DESC
      LIMIT 12
    `;

    const bestRows = await sql`
      SELECT COALESCE(MAX(wave_reached), 0)::int AS best_wave
      FROM public.game_runs
      WHERE user_id = ${user.id}
    `;

    return NextResponse.json({
      bestWave: Number(bestRows[0]?.best_wave ?? 0),
      runs,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to load saved runs." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const user = await getServerSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured." },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const data = (body ?? {}) as Record<string, unknown>;
  const waveReached = Math.max(0, Math.min(10, Math.floor(Number(data.waveReached) || 0)));
  const victory = Boolean(data.victory);
  const remainingHp = Math.max(0, Math.min(10, Math.floor(Number(data.remainingHp) || 0)));
  const treatsEarned = Math.max(0, Math.min(100000, Math.floor(Number(data.treatsEarned) || 0)));
  const toysDefeated = Math.max(0, Math.min(10000, Math.floor(Number(data.toysDefeated) || 0)));
  const towerSummary =
    typeof data.towerSummary === "string" ? data.towerSummary.slice(0, 240) : "";

  try {
    await ensureAppSchema();
    const sql = getSql();
    const inserted = await sql`
      INSERT INTO public.game_runs (
        user_id,
        wave_reached,
        victory,
        remaining_hp,
        treats_earned,
        toys_defeated,
        tower_summary
      )
      VALUES (
        ${user.id},
        ${waveReached},
        ${victory},
        ${remainingHp},
        ${treatsEarned},
        ${toysDefeated},
        ${towerSummary}
      )
      RETURNING id, wave_reached, victory, remaining_hp, treats_earned, toys_defeated, tower_summary, created_at
    `;

    return NextResponse.json({ run: inserted[0] }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to save run." },
      { status: 500 }
    );
  }
}
