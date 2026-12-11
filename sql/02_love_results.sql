-- MUMU V145: 실제 커플의 연애 성향 테스트 결과 저장
-- Neon main / neondb에서 한 번만 실행하세요.
CREATE TABLE IF NOT EXISTS mumu_love_results (
    user_id UUID PRIMARY KEY REFERENCES mumu_users(id) ON DELETE CASCADE,
    answers JSONB NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT mumu_love_results_answers_array CHECK (jsonb_typeof(answers) = 'array' AND jsonb_array_length(answers) = 12)
);
