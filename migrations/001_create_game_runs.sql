-- App-owned schema for Toy Box Jailbreak cloud run logs.
-- Managed `neon_auth` schema is untouched.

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
);

CREATE INDEX IF NOT EXISTS idx_game_runs_user_created
  ON public.game_runs (user_id, created_at DESC);
