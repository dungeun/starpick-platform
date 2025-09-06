-- ============================================================================
-- StarPick Database Migration Script - Phase 2
-- 공연중계플랫폼 스키마 변환
-- ============================================================================

-- 마이그레이션 시작 로그
INSERT INTO logs (id, component, level, message, metadata, "createdAt")
VALUES (
  'migration_' || extract(epoch from now()),
  'DATABASE_MIGRATION',
  'INFO',
  'Starting StarPick Phase 2 database migration',
  '{"phase": 2, "type": "schema_transformation"}',
  NOW()
);

-- ============================================================================
-- 1. 사용자 타입 업데이트
-- ============================================================================

-- 사용자 타입 변경
UPDATE users SET type = 'AGENCY' WHERE type = 'BUSINESS';
UPDATE users SET type = 'ORGANIZER' WHERE type = 'INFLUENCER';
-- ADMIN 타입은 유지

-- ============================================================================
-- 2. 새 테이블 생성
-- ============================================================================

-- 2.1 행사의뢰서 테이블
CREATE TABLE event_requests (
  id TEXT PRIMARY KEY,
  agency_id TEXT NOT NULL REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE,
  
  -- 기본 정보
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  event_type TEXT NOT NULL DEFAULT 'OTHER', -- 'FESTIVAL', 'CORPORATE', 'WEDDING', etc.
  category TEXT NOT NULL DEFAULT 'OTHER', -- 'SINGER', 'MC', 'COMEDIAN', etc.
  
  -- 일정 및 장소
  event_date TIMESTAMP NOT NULL,
  event_duration INTEGER, -- 시간(분)
  location TEXT NOT NULL DEFAULT '서울',
  venue TEXT,
  
  -- 예산 및 조건
  budget DOUBLE PRECISION,
  budget_type TEXT DEFAULT 'NEGOTIABLE', -- 'FIXED', 'NEGOTIABLE', 'RANGE'
  min_budget DOUBLE PRECISION,
  max_budget DOUBLE PRECISION,
  
  -- 요구사항
  requirements TEXT,
  experience_required TEXT DEFAULT '무관', -- '신인', '베테랑', '무관'
  performer_count INTEGER DEFAULT 1,
  special_requirements TEXT,
  
  -- 이미지 및 미디어
  event_image_url TEXT,
  thumbnail_image_url TEXT,
  detail_images JSONB,
  
  -- 상태 관리
  status TEXT DEFAULT 'ACTIVE', -- 'ACTIVE', 'MATCHED', 'COMPLETED', 'CANCELLED'
  max_applications INTEGER DEFAULT 10,
  view_count INTEGER DEFAULT 0,
  
  -- 매칭 정보
  matched_organizer_id TEXT REFERENCES users(id) ON UPDATE CASCADE ON DELETE SET NULL,
  matched_at TIMESTAMP,
  contact_shared_at TIMESTAMP,
  
  -- 평점 시스템 (매칭 완료 후)
  agency_rating DECIMAL(2,1),
  organizer_rating DECIMAL(2,1),
  agency_review TEXT,
  organizer_review TEXT,
  
  -- 시스템 필드
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP
);

-- 2.2 기획사 프로필 테이블
CREATE TABLE agency_profiles (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE,
  
  -- 기업 정보
  company_name TEXT NOT NULL,
  business_number TEXT, -- 사업자번호
  representative TEXT, -- 대표자명
  
  -- 연락처
  phone TEXT,
  office_address TEXT,
  website TEXT,
  
  -- 프로필
  description TEXT,
  logo_url TEXT,
  establishment_year INTEGER,
  employee_count INTEGER,
  
  -- 전문 분야
  specialties JSONB, -- ['SINGER', 'MC', 'COMEDIAN']
  service_regions JSONB, -- ['SEOUL', 'GYEONGGI']
  
  -- 신뢰도 지표
  verified BOOLEAN DEFAULT FALSE,
  verification_documents JSONB,
  trust_score DECIMAL(3,1) DEFAULT 0,
  total_events INTEGER DEFAULT 0,
  completed_events INTEGER DEFAULT 0,
  
  -- 평점 정보
  average_rating DECIMAL(2,1) DEFAULT 0,
  rating_count INTEGER DEFAULT 0,
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2.3 연예인 프로필 테이블
CREATE TABLE entertainer_profiles (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE,
  
  -- 기본 정보
  stage_name TEXT NOT NULL, -- 예명
  real_name TEXT, -- 본명 (선택)
  category TEXT NOT NULL DEFAULT 'OTHER', -- 'SINGER', 'MC', 'COMEDIAN', etc.
  
  -- 프로필
  bio TEXT,
  profile_image_url TEXT,
  cover_image_url TEXT,
  
  -- 경력 정보
  debut_year INTEGER,
  career_highlights TEXT,
  awards TEXT,
  representative_works JSONB,
  
  -- SNS 및 미디어
  youtube_url TEXT,
  instagram_url TEXT,
  tiktok_url TEXT,
  other_urls JSONB,
  
  -- 공연 정보
  performance_regions JSONB, -- 활동 가능 지역
  price_range_min DOUBLE PRECISION,
  price_range_max DOUBLE PRECISION,
  available_dates JSONB, -- 가능한 날짜들
  
  -- 상태
  status TEXT DEFAULT 'ACTIVE', -- 'ACTIVE', 'BUSY', 'INACTIVE'
  availability_status TEXT DEFAULT 'AVAILABLE',
  
  -- 신뢰도 지표
  verified BOOLEAN DEFAULT FALSE,
  verification_type TEXT, -- 'AGENCY', 'DOCUMENT', 'MANUAL'
  trust_score DECIMAL(3,1) DEFAULT 0,
  total_applications INTEGER DEFAULT 0,
  successful_matches INTEGER DEFAULT 0,
  
  -- 평점 정보  
  average_rating DECIMAL(2,1) DEFAULT 0,
  rating_count INTEGER DEFAULT 0,
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2.4 행사지원서 테이블
CREATE TABLE event_applications (
  id TEXT PRIMARY KEY,
  event_request_id TEXT NOT NULL REFERENCES event_requests(id) ON UPDATE CASCADE ON DELETE CASCADE,
  organizer_id TEXT NOT NULL REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE,
  
  -- 지원 정보
  message TEXT NOT NULL,
  proposed_price DOUBLE PRECISION,
  available_date TIMESTAMP,
  performance_duration INTEGER, -- 예상 공연시간(분)
  
  -- 매칭 상태
  status TEXT DEFAULT 'PENDING', -- 'PENDING', 'ACCEPTED', 'REJECTED', 'MATCHED'
  reviewed_at TIMESTAMP,
  rejection_reason TEXT,
  
  -- 매칭 정보
  agency_response TEXT,
  contact_shared BOOLEAN DEFAULT FALSE,
  contact_shared_at TIMESTAMP,
  
  -- 계약 정보  
  final_price DOUBLE PRECISION,
  contract_details TEXT,
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP,
  
  UNIQUE(event_request_id, organizer_id)
);

-- 2.5 매칭 테이블
CREATE TABLE matches (
  id TEXT PRIMARY KEY,
  event_request_id TEXT NOT NULL REFERENCES event_requests(id) ON UPDATE CASCADE ON DELETE CASCADE,
  agency_id TEXT NOT NULL REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE,
  organizer_id TEXT NOT NULL REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE,
  application_id TEXT NOT NULL REFERENCES event_applications(id) ON UPDATE CASCADE ON DELETE CASCADE,
  
  -- 매칭 정보
  matched_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  final_price DOUBLE PRECISION,
  contract_details TEXT,
  
  -- 연락처 정보
  agency_contact JSONB,
  organizer_contact JSONB,
  contact_exchanged_at TIMESTAMP,
  
  -- 평점 시스템
  agency_rating DECIMAL(2,1),
  organizer_rating DECIMAL(2,1),
  agency_review TEXT,
  organizer_review TEXT,
  rated_at TIMESTAMP,
  
  -- 상태
  status TEXT DEFAULT 'ACTIVE', -- 'ACTIVE', 'COMPLETED', 'CANCELLED'
  completed_at TIMESTAMP,
  cancelled_at TIMESTAMP,
  cancellation_reason TEXT,
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2.6 평점 테이블
CREATE TABLE ratings (
  id TEXT PRIMARY KEY,
  match_id TEXT NOT NULL REFERENCES matches(id) ON UPDATE CASCADE ON DELETE CASCADE,
  rater_id TEXT NOT NULL REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE,
  ratee_id TEXT NOT NULL REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE,
  
  rating DECIMAL(2,1) NOT NULL CHECK (rating >= 1 AND rating <= 5),
  review TEXT,
  rating_categories JSONB, -- 세부 평점 {'punctuality': 5, 'professionalism': 4}
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  UNIQUE(match_id, rater_id, ratee_id)
);

-- ============================================================================
-- 3. 인덱스 생성
-- ============================================================================

-- event_requests 인덱스
CREATE INDEX idx_event_requests_agency_status ON event_requests(agency_id, status) WHERE deleted_at IS NULL;
CREATE INDEX idx_event_requests_event_date ON event_requests(event_date) WHERE deleted_at IS NULL;
CREATE INDEX idx_event_requests_category_status ON event_requests(category, status) WHERE deleted_at IS NULL;
CREATE INDEX idx_event_requests_location_status ON event_requests(location, status) WHERE deleted_at IS NULL;
CREATE INDEX idx_event_requests_budget ON event_requests(budget DESC) WHERE deleted_at IS NULL AND budget IS NOT NULL;
CREATE INDEX idx_event_requests_created ON event_requests(created_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX idx_event_requests_title_fts ON event_requests USING gin(to_tsvector('korean', title || ' ' || COALESCE(description, '')));

-- agency_profiles 인덱스
CREATE INDEX idx_agency_profiles_verified ON agency_profiles(verified, created_at DESC);
CREATE INDEX idx_agency_profiles_rating ON agency_profiles(average_rating DESC, rating_count DESC);
CREATE INDEX idx_agency_profiles_specialties_gin ON agency_profiles USING gin(specialties jsonb_path_ops) WHERE specialties IS NOT NULL;

-- entertainer_profiles 인덱스  
CREATE INDEX idx_entertainer_profiles_category ON entertainer_profiles(category, status);
CREATE INDEX idx_entertainer_profiles_verified ON entertainer_profiles(verified, created_at DESC);
CREATE INDEX idx_entertainer_profiles_rating ON entertainer_profiles(average_rating DESC, rating_count DESC);
CREATE INDEX idx_entertainer_profiles_regions_gin ON entertainer_profiles USING gin(performance_regions jsonb_path_ops) WHERE performance_regions IS NOT NULL;

-- event_applications 인덱스
CREATE INDEX idx_event_applications_event_status ON event_applications(event_request_id, status, created_at DESC);
CREATE INDEX idx_event_applications_organizer_status ON event_applications(organizer_id, status, created_at DESC);

-- matches 인덱스
CREATE INDEX idx_matches_agency_status ON matches(agency_id, status, created_at DESC);
CREATE INDEX idx_matches_organizer_status ON matches(organizer_id, status, created_at DESC);
CREATE INDEX idx_matches_event_request ON matches(event_request_id);

-- ratings 인덱스
CREATE INDEX idx_ratings_ratee_rating ON ratings(ratee_id, rating, created_at DESC);
CREATE INDEX idx_ratings_match_id ON ratings(match_id);

-- ============================================================================
-- 4. 데이터 마이그레이션
-- ============================================================================

-- 4.1 campaigns → event_requests 데이터 마이그레이션
INSERT INTO event_requests (
  id, agency_id, title, description, event_type, category,
  event_date, location, budget, requirements,
  event_image_url, thumbnail_image_url, detail_images,
  status, max_applications, view_count,
  created_at, updated_at, deleted_at
)
SELECT 
  id,
  "businessId",
  title,
  description,
  CASE 
    WHEN "mainCategory" = 'CORPORATE' THEN 'CORPORATE'
    WHEN "mainCategory" = 'FESTIVAL' THEN 'FESTIVAL'
    WHEN "mainCategory" = 'WEDDING' THEN 'WEDDING'
    WHEN "mainCategory" = 'UNIVERSITY' THEN 'UNIVERSITY'
    ELSE 'OTHER'
  END,
  CASE
    WHEN "category" = 'beauty' THEN 'MODEL'
    WHEN "category" = 'fashion' THEN 'MODEL'
    WHEN "category" = 'food' THEN 'MC'
    WHEN "category" = 'lifestyle' THEN 'INFLUENCER'
    WHEN "category" = 'travel' THEN 'MC'
    ELSE 'OTHER'
  END,
  "startDate",
  COALESCE(location, '서울'),
  budget,
  requirements,
  "imageUrl",
  "thumbnailImageUrl", 
  "detailImages",
  CASE status
    WHEN 'ACTIVE' THEN 'ACTIVE'
    WHEN 'COMPLETED' THEN 'COMPLETED'
    WHEN 'DRAFT' THEN 'ACTIVE'
    ELSE 'ACTIVE'
  END,
  "maxApplicants",
  "viewCount",
  "createdAt",
  "updatedAt",
  "deletedAt"
FROM campaigns
WHERE "deletedAt" IS NULL OR "deletedAt" IS NOT NULL;

-- 4.2 business_profiles → agency_profiles 데이터 마이그레이션
INSERT INTO agency_profiles (
  id, user_id, company_name, phone, office_address,
  website, description, verified, total_events,
  created_at, updated_at
)
SELECT 
  bp.id,
  bp."userId",
  COALESCE(bp."companyName", bp."businessName", u.name || ' 기획사'),
  bp.phone,
  bp.address,
  bp.website,
  bp.description,
  COALESCE(bp.verified, false),
  COALESCE(bp."totalCampaigns", 0),
  bp."createdAt", 
  bp."updatedAt"
FROM business_profiles bp
JOIN users u ON bp."userId" = u.id
WHERE u.type = 'AGENCY';

-- 4.3 profiles → entertainer_profiles 데이터 마이그레이션  
INSERT INTO entertainer_profiles (
  id, user_id, stage_name, category, bio,
  profile_image_url, youtube_url, instagram_url,
  verified, total_applications, average_rating,
  created_at, updated_at
)
SELECT 
  p.id,
  p."userId",
  COALESCE(u.name, '연예인'), -- 예명으로 사용
  CASE 
    WHEN p.category = 'beauty' THEN 'MODEL'
    WHEN p.category = 'fashion' THEN 'MODEL'
    WHEN p.category = 'food' THEN 'MC'
    WHEN p.category = 'lifestyle' THEN 'INFLUENCER'
    WHEN p.category = 'travel' THEN 'MC'
    ELSE 'OTHER'
  END,
  p.bio,
  p."profileImageUrl",
  p."youtubeUrl",
  p."instagramUrl", 
  COALESCE(p.verified, false),
  COALESCE(p."totalApplications", 0),
  COALESCE(p.rating, 0),
  p."createdAt",
  p."updatedAt"
FROM profiles p
JOIN users u ON p."userId" = u.id
WHERE u.type = 'ORGANIZER';

-- 4.4 campaign_applications → event_applications 데이터 마이그레이션
INSERT INTO event_applications (
  id, event_request_id, organizer_id, message, proposed_price,
  status, reviewed_at, rejection_reason,
  created_at, updated_at, deleted_at
)
SELECT 
  ca.id,
  ca."campaignId",
  ca."influencerId",
  ca.message,
  ca."proposedPrice",
  ca.status,
  ca."reviewedAt",
  ca."rejectionReason",
  ca."createdAt",
  ca."updatedAt", 
  ca."deletedAt"
FROM campaign_applications ca
JOIN event_requests er ON ca."campaignId" = er.id
WHERE ca."deletedAt" IS NULL OR ca."deletedAt" IS NOT NULL;

-- ============================================================================
-- 5. 트리거 및 함수 생성
-- ============================================================================

-- 업데이트 시간 자동 갱신 함수
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ language 'plpgsql';

-- 트리거 생성
CREATE TRIGGER update_event_requests_updated_at BEFORE UPDATE ON event_requests FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_agency_profiles_updated_at BEFORE UPDATE ON agency_profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();  
CREATE TRIGGER update_entertainer_profiles_updated_at BEFORE UPDATE ON entertainer_profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_event_applications_updated_at BEFORE UPDATE ON event_applications FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_matches_updated_at BEFORE UPDATE ON matches FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- 6. 데이터 검증
-- ============================================================================

-- 마이그레이션 결과 확인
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
    )::text,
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
  '{"phase": 2, "status": "completed"}',
  NOW()
);

-- ============================================================================
-- 완료
-- ============================================================================

-- 마이그레이션 성공 메시지
SELECT 'StarPick Phase 2 Database Migration Completed!' as status;