import { NextResponse } from "next/server";
import { getServerSessionUser } from "@/lib/auth";

interface TacticianRequestBody {
  waveReached?: number;
  victory?: boolean;
  remainingHp?: number;
  treatsEarned?: number;
  toysDefeated?: number;
  towerCounts?: {
    tabby?: number;
    tuxedo?: number;
    calico?: number;
    black?: number;
  };
  playerNote?: string;
}

function sanitizeIdempotencyKey(raw: string): string {
  return raw.replace(/[^A-Za-z0-9._:-]/g, "-").slice(0, 256);
}

export async function POST(request: Request) {
  // 1. Always verify signed-in Neon Auth session on the server first
  const user = await getServerSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: "Sign in to use the AI Cat Tactician." },
      { status: 401 }
    );
  }

  // 2. Server-only runtime AI pilot config
  const aiUrl = process.env.APP_GENERATOR_AI_URL;
  const aiToken = process.env.APP_GENERATOR_AI_TOKEN;
  if (!aiUrl || !aiToken) {
    return NextResponse.json(
      {
        code: "unavailable",
        error: "AI Cat Tactician is currently unavailable in this environment.",
      },
      { status: 503 }
    );
  }

  let body: TacticianRequestBody;
  try {
    body = (await request.json()) as TacticianRequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const waveReached = Math.max(0, Math.min(10, Math.floor(Number(body.waveReached) || 0)));
  const victory = Boolean(body.victory);
  const remainingHp = Math.max(0, Math.min(10, Math.floor(Number(body.remainingHp) || 0)));
  const treatsEarned = Math.max(0, Math.min(100000, Math.floor(Number(body.treatsEarned) || 0)));
  const toysDefeated = Math.max(0, Math.min(10000, Math.floor(Number(body.toysDefeated) || 0)));
  const counts = body.towerCounts ?? {};
  const tabby = Math.max(0, Math.min(20, Math.floor(Number(counts.tabby) || 0)));
  const tuxedo = Math.max(0, Math.min(20, Math.floor(Number(counts.tuxedo) || 0)));
  const calico = Math.max(0, Math.min(20, Math.floor(Number(counts.calico) || 0)));
  const black = Math.max(0, Math.min(20, Math.floor(Number(counts.black) || 0)));
  const playerNote =
    typeof body.playerNote === "string"
      ? body.playerNote.trim().slice(0, 600)
      : "";

  const input = [
    `Toy Box Jailbreak Match Report:`,
    `- Outcome: ${victory ? "Victory (Cleared all 10 waves)" : `Defeated on Wave ${waveReached}/10`}`,
    `- Nap Cushion HP left: ${remainingHp}/10`,
    `- Toys Defeated: ${toysDefeated}, Total Treats Earned: ${treatsEarned}`,
    `- Cat Squad: ${tabby} Tabby (fast single-target), ${tuxedo} Tuxedo (marble splash AoE), ${calico} Calico (slow aura), ${black} Black Cat (high-HP sniper).`,
    playerNote ? `- Player note: ${playerNote}` : "",
  ]
    .filter(Boolean)
    .join("\n")
    .slice(0, 8000);

  const instructions =
    "Summarize the match in 2-3 concise, friendly sentences and give 2 actionable tower-placement or laser-timing tips for the next run. Plain text only.".slice(
      0,
      400
    );

  const idempotencyKey = sanitizeIdempotencyKey(
    `tbj:${user.id}:${waveReached}:${toysDefeated}:${Date.now()}`
  );

  try {
    const upstream = await fetch(aiUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${aiToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        operation: "summarize",
        input,
        instructions,
        maxOutputTokens: 220,
        idempotencyKey,
      }),
    });

    if (upstream.status === 403) {
      return NextResponse.json(
        {
          code: "ai_disabled",
          error: "AI Cat Tactician is currently disabled for this app.",
        },
        { status: 403 }
      );
    }

    if (upstream.status === 429) {
      let reason = "rate_limited";
      try {
        const errJson = (await upstream.json()) as { error?: string; code?: string };
        reason = errJson.code || errJson.error || "quota_exceeded";
      } catch {
        // ignore parse failure
      }
      return NextResponse.json(
        {
          code: reason,
          error:
            "AI Cat Tactician quota or rate limit reached. Please try again later.",
        },
        { status: 429 }
      );
    }

    if (upstream.status === 503) {
      return NextResponse.json(
        {
          code: "platform_quota_exceeded",
          error:
            "AI Cat Tactician is temporarily unavailable. Please try again soon.",
        },
        { status: 503 }
      );
    }

    if (!upstream.ok) {
      return NextResponse.json(
        {
          code: "unavailable",
          error: "Could not reach AI Cat Tactician right now.",
        },
        { status: 503 }
      );
    }

    const payload = (await upstream.json()) as { output?: unknown };
    const output =
      typeof payload.output === "string"
        ? payload.output.trim()
        : "Keep pairing Calico Loaf slows with Tuxedo splash on rug bends, and save the Laser Pointer for Wave 10's Flopping Fish.";

    return NextResponse.json({ output });
  } catch {
    return NextResponse.json(
      {
        code: "unavailable",
        error: "AI Cat Tactician is temporarily unavailable.",
      },
      { status: 503 }
    );
  }
}
