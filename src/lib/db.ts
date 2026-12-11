import { neon } from "@neondatabase/serverless";

let schemaInitialized = false;

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

export function getSql() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not configured.");
  }
  return neon(url);
}

/**
 * Ensures app-owned schema in `public` exists.
 * Never modifies the managed `neon_auth` schema.
 */
export async function ensureAppSchema(): Promise<void> {
  if (schemaInitialized) return;
  const sql = getSql();
  await sql`
    CREATE TABLE IF NOT EXISTS public.game_runs (
      id BIGSERIAL PRIMARY KEY,
      user_id TEXT NOT NULL,
      wave_reached INTEGER NOT NULL CHECK (wave_reached >= 0 AND wave_reached <= 10),
      victory BOOLEAN NOT NULL DEFAULT FALSE,
      remaining_hp INTEGER NOT NULL DEFAULT 0,
      treats_earned INTEGER NOT NULL DEFAULT 0,
      toys_defeated INTEGER NOT NULL DEFAULT 0,
      tower_summary TEXT NOT NULL DEFAULT '',
      ai_debrief TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`
    CREATE INDEX IF NOT EXISTS idx_game_runs_user_created
    ON public.game_runs (user_id, created_at DESC)
  `;
  schemaInitialized = true;
}
