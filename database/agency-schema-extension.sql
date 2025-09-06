-- 기획사 스키마 확장
-- 기존 StarPick Database Schema에 기획사 관련 테이블 추가

-- 기획사 프로필 테이블
CREATE TABLE agency_profiles (
  id SERIAL PRIMARY KEY,
  user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  company_name VARCHAR(200) NOT NULL,
  business_number VARCHAR(50),
  representative VARCHAR(100),
  phone VARCHAR(20),
  office_address TEXT,
  description TEXT,
  logo_url VARCHAR(500),
  website VARCHAR(500),
  specialties TEXT[], -- 전문 분야 배열
  verified BOOLEAN DEFAULT FALSE,
  verification_documents JSONB, -- 인증 관련 메타데이터
  
  -- 평점 및 통계
  average_rating DECIMAL(3,2) DEFAULT 0.0,
  rating_count INTEGER DEFAULT 0,
  trust_score INTEGER DEFAULT 0,
  total_events INTEGER DEFAULT 0,
  completed_events INTEGER DEFAULT 0,
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 기획사 포트폴리오 미디어 테이블 (Instagram 스타일)
CREATE TABLE agency_portfolio_media (
  id SERIAL PRIMARY KEY,
  agency_id INTEGER NOT NULL REFERENCES agency_profiles(id) ON DELETE CASCADE,
  media_type VARCHAR(20) NOT NULL CHECK (media_type IN ('image', 'video')),
  file_url VARCHAR(500) NOT NULL,
  thumbnail_url VARCHAR(500), -- 비디오의 경우 썸네일
  title VARCHAR(200),
  description TEXT,
  tags TEXT[], -- 태그 배열
  order_index INTEGER DEFAULT 0,
  is_featured BOOLEAN DEFAULT FALSE, -- 대표작 여부
  
  -- 미디어 메타데이터
  file_size INTEGER, -- bytes
  width INTEGER,
  height INTEGER,
  duration INTEGER, -- 비디오의 경우 초 단위
  
  -- 통계
  view_count INTEGER DEFAULT 0,
  like_count INTEGER DEFAULT 0,
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 기획사 포트폴리오 카테고리 테이블
CREATE TABLE agency_portfolio_categories (
  id SERIAL PRIMARY KEY,
  agency_id INTEGER NOT NULL REFERENCES agency_profiles(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  order_index INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 포트폴리오 미디어와 카테고리 연결 테이블
CREATE TABLE agency_portfolio_media_categories (
  media_id INTEGER NOT NULL REFERENCES agency_portfolio_media(id) ON DELETE CASCADE,
  category_id INTEGER NOT NULL REFERENCES agency_portfolio_categories(id) ON DELETE CASCADE,
  PRIMARY KEY (media_id, category_id)
);

-- 이벤트 요청 테이블 (기획사-클라이언트 매칭용)
CREATE TABLE event_requests (
  id SERIAL PRIMARY KEY,
  client_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  agency_id INTEGER REFERENCES agency_profiles(id) ON DELETE SET NULL,
  
  title VARCHAR(200) NOT NULL,
  description TEXT,
  event_date DATE,
  event_time TIME,
  location VARCHAR(300),
  budget_min INTEGER,
  budget_max INTEGER,
  
  -- 요청 상태
  status VARCHAR(20) DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'MATCHED', 'COMPLETED', 'CANCELLED')),
  
  -- 매칭 정보
  matched_at TIMESTAMP,
  completed_at TIMESTAMP,
  
  -- 추가 요구사항
  duration_hours INTEGER DEFAULT 2,
  audience_size INTEGER,
  event_type VARCHAR(100),
  special_requirements TEXT,
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP -- soft delete
);

-- 기획사 리뷰 테이블
CREATE TABLE agency_reviews (
  id SERIAL PRIMARY KEY,
  agency_id INTEGER NOT NULL REFERENCES agency_profiles(id) ON DELETE CASCADE,
  client_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event_request_id INTEGER REFERENCES event_requests(id) ON DELETE SET NULL,
  
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  title VARCHAR(200),
  comment TEXT,
  
  -- 세부 평가
  communication_rating INTEGER CHECK (communication_rating >= 1 AND communication_rating <= 5),
  professionalism_rating INTEGER CHECK (professionalism_rating >= 1 AND professionalism_rating <= 5),
  value_rating INTEGER CHECK (value_rating >= 1 AND value_rating <= 5),
  
  is_verified BOOLEAN DEFAULT FALSE, -- 실제 계약 기반 리뷰인지
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 기획사 팔로우 테이블
CREATE TABLE agency_follows (
  id SERIAL PRIMARY KEY,
  follower_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  agency_id INTEGER NOT NULL REFERENCES agency_profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(follower_id, agency_id)
);

-- 인덱스 추가 (성능 최적화)
CREATE INDEX idx_agency_profiles_user_id ON agency_profiles(user_id);
CREATE INDEX idx_agency_profiles_verified ON agency_profiles(verified);
CREATE INDEX idx_agency_profiles_company_name ON agency_profiles(company_name);
CREATE INDEX idx_agency_profiles_office_address ON agency_profiles(office_address);
CREATE INDEX idx_agency_profiles_created_at ON agency_profiles(created_at);

CREATE INDEX idx_agency_portfolio_media_agency_id ON agency_portfolio_media(agency_id);
CREATE INDEX idx_agency_portfolio_media_type ON agency_portfolio_media(media_type);
CREATE INDEX idx_agency_portfolio_media_featured ON agency_portfolio_media(is_featured);
CREATE INDEX idx_agency_portfolio_media_order ON agency_portfolio_media(order_index);
CREATE INDEX idx_agency_portfolio_media_created_at ON agency_portfolio_media(created_at);

CREATE INDEX idx_event_requests_client_id ON event_requests(client_id);
CREATE INDEX idx_event_requests_agency_id ON event_requests(agency_id);
CREATE INDEX idx_event_requests_status ON event_requests(status);
CREATE INDEX idx_event_requests_event_date ON event_requests(event_date);
CREATE INDEX idx_event_requests_deleted_at ON event_requests(deleted_at);

CREATE INDEX idx_agency_reviews_agency_id ON agency_reviews(agency_id);
CREATE INDEX idx_agency_reviews_client_id ON agency_reviews(client_id);
CREATE INDEX idx_agency_reviews_rating ON agency_reviews(rating);
CREATE INDEX idx_agency_reviews_verified ON agency_reviews(is_verified);

CREATE INDEX idx_agency_follows_follower_id ON agency_follows(follower_id);
CREATE INDEX idx_agency_follows_agency_id ON agency_follows(agency_id);

-- 업데이트 트리거 추가
CREATE TRIGGER update_agency_profiles_updated_at BEFORE UPDATE ON agency_profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_agency_portfolio_media_updated_at BEFORE UPDATE ON agency_portfolio_media
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_event_requests_updated_at BEFORE UPDATE ON event_requests
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_agency_reviews_updated_at BEFORE UPDATE ON agency_reviews
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 샘플 데이터 삽입 (개발용)
INSERT INTO users (email, password, name, type, phone) VALUES
('agency1@example.com', '$2a$10$dummy.hash.for.demo', '스타기획', 'ADMIN', '02-1234-5678'),
('agency2@example.com', '$2a$10$dummy.hash.for.demo', '엔터테인먼트프로', 'ADMIN', '02-2345-6789'),
('agency3@example.com', '$2a$10$dummy.hash.for.demo', '크리에이티브랩', 'ADMIN', '02-3456-7890');

-- 기획사 프로필 샘플 데이터
INSERT INTO agency_profiles (
  user_id, 
  company_name, 
  business_number, 
  representative, 
  phone, 
  office_address, 
  description, 
  specialties, 
  verified, 
  average_rating, 
  rating_count, 
  total_events, 
  completed_events
) VALUES 
(
  (SELECT id FROM users WHERE email = 'agency1@example.com'),
  '스타기획',
  '123-45-67890',
  '김대표',
  '02-1234-5678',
  '서울시 강남구 테헤란로 123',
  '10년 경력의 전문 이벤트 기획사입니다. 대형 기업 행사부터 소규모 파티까지 모든 종류의 이벤트를 성공적으로 진행해왔습니다.',
  ARRAY['콘서트', '기업행사', '페스티벌', '전시회'],
  true,
  4.8,
  127,
  203,
  189
),
(
  (SELECT id FROM users WHERE email = 'agency2@example.com'),
  '엔터테인먼트프로',
  '234-56-78901',
  '박대표',
  '02-2345-6789',
  '서울시 마포구 홍대입구 456',
  '트렌디하고 창의적인 엔터테인먼트 이벤트 전문 기획사입니다. 젊은 감각과 전문성을 바탕으로 차별화된 이벤트를 만들어갑니다.',
  ARRAY['음악축제', '클럽이벤트', '브랜딩', '마케팅'],
  true,
  4.6,
  93,
  156,
  142
),
(
  (SELECT id FROM users WHERE email = 'agency3@example.com'),
  '크리에이티브랩',
  '345-67-89012',
  '최대표',
  '02-3456-7890',
  '서울시 종로구 인사동 789',
  '예술과 기술을 접목한 혁신적인 이벤트를 만드는 크리에이티브 스튜디오입니다. 독창적이고 감동적인 경험을 제공합니다.',
  ARRAY['미디어아트', '인터랙티브', '전시기획', '브랜드체험'],
  false,
  4.9,
  45,
  78,
  71
);

-- 포트폴리오 샘플 데이터
INSERT INTO agency_portfolio_media (
  agency_id, 
  media_type, 
  file_url, 
  thumbnail_url, 
  title, 
  description, 
  tags, 
  order_index, 
  is_featured
) VALUES 
(
  (SELECT id FROM agency_profiles WHERE company_name = '스타기획'),
  'image',
  'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800',
  null,
  '대형 브랜드 런칭 이벤트',
  'Samsung Galaxy 신제품 발표회 기획 및 운영',
  ARRAY['브랜드런칭', '기업행사', '테크'],
  1,
  true
),
(
  (SELECT id FROM agency_profiles WHERE company_name = '스타기획'),
  'image',
  'https://images.unsplash.com/photo-1511578314322-379afb476865?w=800',
  null,
  '음악 페스티벌 기획',
  '서울 뮤직 페스티벌 2024 총괄 기획',
  ARRAY['음악', '페스티벌', '야외행사'],
  2,
  true
),
(
  (SELECT id FROM agency_profiles WHERE company_name = '엔터테인먼트프로'),
  'video',
  'https://www.youtube.com/watch?v=sample1',
  'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=800',
  '클럽 파티 이벤트',
  '강남 프리미엄 클럽 오픈 파티 기획',
  ARRAY['클럽', '파티', '나이트라이프'],
  1,
  true
);