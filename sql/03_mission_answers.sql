-- MUMU V146: 실제 커플 미션 답변 동기화
CREATE TABLE IF NOT EXISTS mumu_mission_answers (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 couple_id UUID NOT NULL REFERENCES mumu_couples(id) ON DELETE CASCADE,
 user_id UUID NOT NULL REFERENCES mumu_users(id) ON DELETE CASCADE,
 day INTEGER NOT NULL CHECK(day BETWEEN 1 AND 100),
 mission_type VARCHAR(12) NOT NULL CHECK(mission_type IN ('objective','subjective')),
 answer JSONB NOT NULL,
 updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 UNIQUE(couple_id,user_id,day)
);
CREATE INDEX IF NOT EXISTS mumu_mission_answers_lookup_idx ON mumu_mission_answers(couple_id,day);
