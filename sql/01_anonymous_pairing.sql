-- MUMU V141: run once in Neon SQL Editor (main / neondb).
CREATE TABLE IF NOT EXISTS mumu_device_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES mumu_users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS mumu_pair_attempts (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES mumu_users(id) ON DELETE CASCADE,
  attempted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS mumu_pair_attempts_recent_idx ON mumu_pair_attempts(user_id, attempted_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS mumu_one_active_pair_a ON mumu_couples(user_a_id) WHERE status='active';
CREATE UNIQUE INDEX IF NOT EXISTS mumu_one_active_pair_b ON mumu_couples(user_b_id) WHERE status='active';
-- Cross-column exclusivity is enforced by the API under a transaction advisory lock.
