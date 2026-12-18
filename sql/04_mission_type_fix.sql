-- V149: 기존 미션 테이블의 미션 유형 제약조건 확장 (기존 답변 보존)
-- V146 초기 SQL은 objective/subjective만 허용해 사진/그림/맞춤 미션 저장이 실패할 수 있었습니다.
DO $$
DECLARE r RECORD;
BEGIN
 FOR r IN SELECT conname FROM pg_constraint WHERE conrelid='mumu_mission_answers'::regclass AND contype='c' AND pg_get_constraintdef(oid) LIKE '%mission_type%' LOOP
  EXECUTE format('ALTER TABLE mumu_mission_answers DROP CONSTRAINT %I',r.conname);
 END LOOP;
END $$;
ALTER TABLE mumu_mission_answers ADD CONSTRAINT mumu_mission_answers_mission_type_check CHECK (mission_type IN ('objective','subjective','photo','draw','custom'));
