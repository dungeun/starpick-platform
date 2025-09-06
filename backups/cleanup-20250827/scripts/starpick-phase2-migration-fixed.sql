-- ============================================================================
-- StarPick Database Migration Script - Phase 2 (Fixed)
-- 공연중계플랫폼 스키마 변환 (수정됨)
-- ============================================================================

-- 한국어 텍스트 검색 설정 (영어로 대체)
DROP INDEX IF EXISTS idx_event_requests_title_fts;
CREATE INDEX idx_event_requests_title_fts ON event_requests USING gin(to_tsvector('english', title || ' ' || COALESCE(description, '')));

-- business_profiles → agency_profiles 데이터 마이그레이션 (수정됨)
DELETE FROM agency_profiles; -- 기존 데이터 삭제 후 재입력

INSERT INTO agency_profiles (
  id, user_id, company_name, business_number, representative, 
  phone, office_address, description, verified, 
  created_at, updated_at
)
SELECT 
  bp.id,
  bp."userId",
  bp."companyName",
  bp."businessNumber",
  bp."representativeName",
  '', -- phone (없음)
  bp."businessAddress",
  '', -- description (없음)
  COALESCE(bp."isVerified", false),
  bp."createdAt", 
  bp."updatedAt"
FROM business_profiles bp
JOIN users u ON bp."userId" = u.id
WHERE u.type = 'AGENCY';

-- profiles → entertainer_profiles 데이터 마이그레이션 (수정됨)
DELETE FROM entertainer_profiles; -- 기존 데이터 삭제 후 재입력

INSERT INTO entertainer_profiles (
  id, user_id, stage_name, category, bio,
  profile_image_url, youtube_url, instagram_url,
  verified, created_at, updated_at
)
SELECT 
  p.id,
  p."userId",
  COALESCE(u.name, '연예인'), -- 예명으로 사용
  CASE 
    WHEN p.categories = 'beauty' THEN 'MODEL'
    WHEN p.categories = 'fashion' THEN 'MODEL'
    WHEN p.categories = 'food' THEN 'MC'
    WHEN p.categories = 'lifestyle' THEN 'INFLUENCER'
    WHEN p.categories = 'travel' THEN 'MC'
    ELSE 'OTHER'
  END,
  p.bio,
  p."profileImage",
  p.youtube,
  p.instagram, 
  COALESCE(p."isVerified", false),
  p."createdAt",
  p."updatedAt"
FROM profiles p
JOIN users u ON p."userId" = u.id
WHERE u.type = 'ORGANIZER';

-- logs 테이블의 metadata 컬럼 타입 수정
DO $$
DECLARE
  campaigns_count INTEGER;
  event_requests_count INTEGER;
  business_profiles_count INTEGER;
  agency_profiles_count INTEGER;
  profiles_count INTEGER;
  entertainer_profiles_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO campaigns_count FROM campaigns;
  SELECT COUNT(*) INTO event_requests_count FROM event_requests;
  SELECT COUNT(*) INTO business_profiles_count FROM business_profiles bp JOIN users u ON bp."userId" = u.id WHERE u.type = 'AGENCY';
  SELECT COUNT(*) INTO agency_profiles_count FROM agency_profiles;
  SELECT COUNT(*) INTO profiles_count FROM profiles p JOIN users u ON p."userId" = u.id WHERE u.type = 'ORGANIZER';
  SELECT COUNT(*) INTO entertainer_profiles_count FROM entertainer_profiles;
  
  INSERT INTO logs (id, component, level, message, metadata, "createdAt")
  VALUES (
    'migration_validation_' || extract(epoch from now()),
    'DATABASE_MIGRATION',
    'INFO',
    'Migration validation results',
    json_build_object(
      'campaigns_migrated', campaigns_count,
      'event_requests_created', event_requests_count,
      'business_profiles_migrated', business_profiles_count,
      'agency_profiles_created', agency_profiles_count,
      'profiles_migrated', profiles_count,
      'entertainer_profiles_created', entertainer_profiles_count
    ),
    NOW()
  );
END $$;

-- 마이그레이션 완료 로그
INSERT INTO logs (id, component, level, message, metadata, "createdAt")
VALUES (
  'migration_complete_' || extract(epoch from now()),
  'DATABASE_MIGRATION', 
  'INFO',
  'StarPick Phase 2 database migration completed successfully',
  '{"phase": 2, "status": "completed"}'::jsonb,
  NOW()
);

-- 결과 확인 쿼리들
SELECT 
  'Migration Results' as summary,
  (SELECT COUNT(*) FROM campaigns) as original_campaigns,
  (SELECT COUNT(*) FROM event_requests) as new_event_requests,
  (SELECT COUNT(*) FROM business_profiles bp JOIN users u ON bp."userId" = u.id WHERE u.type = 'AGENCY') as original_business_profiles,
  (SELECT COUNT(*) FROM agency_profiles) as new_agency_profiles,
  (SELECT COUNT(*) FROM profiles p JOIN users u ON p."userId" = u.id WHERE u.type = 'ORGANIZER') as original_profiles,
  (SELECT COUNT(*) FROM entertainer_profiles) as new_entertainer_profiles;

SELECT 'StarPick Phase 2 Database Migration Fixed and Completed!' as status;