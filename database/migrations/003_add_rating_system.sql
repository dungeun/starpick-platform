-- ================================================
-- StarPick Platform: 양방향 평점 시스템 추가
-- ================================================

-- 1. 평점 테이블 생성 (행사 완료 후 양방향 평가)
CREATE TABLE IF NOT EXISTS event_ratings (
  id SERIAL PRIMARY KEY,
  event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  
  -- 평가자와 평가 대상
  rater_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rated_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  
  -- 평점 (1-5 별점)
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  
  -- 평가 항목별 점수
  punctuality_rating INTEGER CHECK (punctuality_rating >= 1 AND punctuality_rating <= 5), -- 시간 준수
  professionalism_rating INTEGER CHECK (professionalism_rating >= 1 AND professionalism_rating <= 5), -- 전문성
  communication_rating INTEGER CHECK (communication_rating >= 1 AND communication_rating <= 5), -- 커뮤니케이션
  
  -- 추가 정보
  comment TEXT,
  is_no_show BOOLEAN DEFAULT false, -- 노쇼 여부
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  -- 중복 평가 방지
  UNIQUE(event_id, rater_user_id, rated_user_id)
);

-- 2. 행사 요청 메시지 테이블 (채팅 스타일)
CREATE TABLE IF NOT EXISTS event_messages (
  id SERIAL PRIMARY KEY,
  event_request_id INTEGER NOT NULL REFERENCES event_requests(id) ON DELETE CASCADE,
  sender_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  
  -- 메시지 내용
  message TEXT NOT NULL,
  
  -- 메시지 타입
  message_type VARCHAR(50) DEFAULT 'TEXT', -- TEXT, CONTACT_SHARE, SYSTEM
  
  -- 연락처 공유 (수락 시)
  shared_contact_phone VARCHAR(20),
  shared_contact_email VARCHAR(255),
  shared_contact_kakao VARCHAR(100),
  
  is_read BOOLEAN DEFAULT false,
  read_at TIMESTAMP,
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. 프로필 미디어 테이블 (인스타그램 스타일 피드)
CREATE TABLE IF NOT EXISTS profile_media (
  id SERIAL PRIMARY KEY,
  
  -- 프로필 소유자 (기획사 또는 아티스트)
  agency_id INTEGER REFERENCES agency_profiles(id) ON DELETE CASCADE,
  entertainer_id INTEGER REFERENCES entertainer_profiles(id) ON DELETE CASCADE,
  
  -- 미디어 정보
  media_type VARCHAR(50) NOT NULL, -- IMAGE, VIDEO, CAROUSEL
  media_url VARCHAR(500) NOT NULL,
  thumbnail_url VARCHAR(500),
  
  -- 포스트 내용
  caption TEXT,
  hashtags TEXT[], -- 해시태그 배열
  
  -- 상호작용
  likes_count INTEGER DEFAULT 0,
  views_count INTEGER DEFAULT 0,
  
  -- 순서 (피드 정렬)
  display_order INTEGER DEFAULT 0,
  is_featured BOOLEAN DEFAULT false, -- 대표 이미지/영상
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  -- 최소 하나의 프로필은 필수
  CHECK (
    (agency_id IS NOT NULL AND entertainer_id IS NULL) OR
    (agency_id IS NULL AND entertainer_id IS NOT NULL)
  )
);

-- 4. 프로필 포트폴리오 테이블
CREATE TABLE IF NOT EXISTS profile_portfolios (
  id SERIAL PRIMARY KEY,
  
  -- 프로필 소유자
  agency_id INTEGER REFERENCES agency_profiles(id) ON DELETE CASCADE,
  entertainer_id INTEGER REFERENCES entertainer_profiles(id) ON DELETE CASCADE,
  
  -- 포트폴리오 정보
  title VARCHAR(255) NOT NULL,
  description TEXT,
  event_date DATE,
  venue VARCHAR(255),
  client_name VARCHAR(255),
  
  -- 미디어
  cover_image VARCHAR(500),
  video_url VARCHAR(500),
  
  -- 카테고리
  portfolio_type VARCHAR(100), -- CONCERT, FESTIVAL, CORPORATE, WEDDING, etc
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  CHECK (
    (agency_id IS NOT NULL AND entertainer_id IS NULL) OR
    (agency_id IS NULL AND entertainer_id IS NOT NULL)
  )
);

-- 5. 기획사-아티스트 관계 테이블
CREATE TABLE IF NOT EXISTS agency_entertainers (
  id SERIAL PRIMARY KEY,
  agency_id INTEGER NOT NULL REFERENCES agency_profiles(id) ON DELETE CASCADE,
  entertainer_id INTEGER NOT NULL REFERENCES entertainer_profiles(id) ON DELETE CASCADE,
  
  -- 관계 정보
  contract_type VARCHAR(100), -- EXCLUSIVE, NON_EXCLUSIVE, PROJECT_BASED
  contract_start_date DATE,
  contract_end_date DATE,
  commission_rate INTEGER, -- 수수료 비율
  
  is_active BOOLEAN DEFAULT true,
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  UNIQUE(agency_id, entertainer_id)
);

-- 6. 평점 집계 업데이트 함수
CREATE OR REPLACE FUNCTION update_user_rating() RETURNS TRIGGER AS $$
DECLARE
  v_user_type VARCHAR(20);
  v_avg_rating NUMERIC(3,2);
  v_total_ratings INTEGER;
BEGIN
  -- 평가받은 사용자의 타입 확인
  SELECT 
    CASE 
      WHEN EXISTS (SELECT 1 FROM agency_profiles WHERE user_id = NEW.rated_user_id) THEN 'AGENCY'
      WHEN EXISTS (SELECT 1 FROM entertainer_profiles WHERE user_id = NEW.rated_user_id) THEN 'ENTERTAINER'
      ELSE 'CLIENT'
    END INTO v_user_type;
  
  -- 평균 평점 계산
  SELECT 
    AVG(rating)::NUMERIC(3,2),
    COUNT(*)
  INTO v_avg_rating, v_total_ratings
  FROM event_ratings
  WHERE rated_user_id = NEW.rated_user_id;
  
  -- 프로필 테이블 업데이트
  IF v_user_type = 'AGENCY' THEN
    UPDATE agency_profiles 
    SET rating = ROUND(v_avg_rating * 20) -- 5점 만점을 100점으로 변환
    WHERE user_id = NEW.rated_user_id;
  ELSIF v_user_type = 'ENTERTAINER' THEN
    UPDATE entertainer_profiles 
    SET rating = ROUND(v_avg_rating * 20)
    WHERE user_id = NEW.rated_user_id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 평점 트리거 생성
CREATE TRIGGER trigger_update_rating
AFTER INSERT OR UPDATE ON event_ratings
FOR EACH ROW
EXECUTE FUNCTION update_user_rating();

-- 7. 인덱스 추가
CREATE INDEX idx_event_ratings_event_id ON event_ratings(event_id);
CREATE INDEX idx_event_ratings_rater ON event_ratings(rater_user_id);
CREATE INDEX idx_event_ratings_rated ON event_ratings(rated_user_id);
CREATE INDEX idx_event_messages_request_id ON event_messages(event_request_id);
CREATE INDEX idx_profile_media_agency ON profile_media(agency_id);
CREATE INDEX idx_profile_media_entertainer ON profile_media(entertainer_id);
CREATE INDEX idx_profile_portfolios_agency ON profile_portfolios(agency_id);
CREATE INDEX idx_profile_portfolios_entertainer ON profile_portfolios(entertainer_id);
CREATE INDEX idx_agency_entertainers_agency ON agency_entertainers(agency_id);
CREATE INDEX idx_agency_entertainers_entertainer ON agency_entertainers(entertainer_id);

COMMIT;