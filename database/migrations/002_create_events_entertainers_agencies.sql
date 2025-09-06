-- ================================================
-- StarPick Platform: Events, Entertainers, Agencies
-- ================================================

-- 1. Create entertainer_category enum
CREATE TYPE entertainer_category AS ENUM (
  'SINGER',      -- 가수
  'MC',          -- MC/사회자
  'COMEDIAN',    -- 개그맨
  'ACTOR',       -- 배우
  'MODEL',       -- 모델
  'DANCER',      -- 댄서
  'MAGICIAN',    -- 마술사
  'BAND',        -- 밴드
  'DJ',          -- DJ
  'TROT',        -- 트로트가수
  'INFLUENCER'   -- 인플루언서
);

-- 2. Create event_status enum
CREATE TYPE event_status AS ENUM (
  'PENDING',
  'CONFIRMED',
  'COMPLETED',
  'CANCELLED'
);

-- 3. Create entertainer_profiles table
CREATE TABLE IF NOT EXISTS entertainer_profiles (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  category entertainer_category NOT NULL,
  description TEXT,
  profile_image VARCHAR(500),
  price_per_event INTEGER,
  
  -- SNS accounts
  instagram VARCHAR(100),
  instagram_followers INTEGER DEFAULT 0,
  youtube VARCHAR(100),
  youtube_subscribers INTEGER DEFAULT 0,
  tiktok VARCHAR(100),
  tiktok_followers INTEGER DEFAULT 0,
  
  -- Metrics
  rating INTEGER DEFAULT 0,
  completed_events INTEGER DEFAULT 0,
  
  -- Status
  is_active BOOLEAN DEFAULT true,
  is_verified BOOLEAN DEFAULT false,
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. Create agency_profiles table
CREATE TABLE IF NOT EXISTS agency_profiles (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  company_name VARCHAR(255) NOT NULL,
  business_number VARCHAR(50),
  description TEXT,
  logo_url VARCHAR(500),
  website_url VARCHAR(500),
  
  -- Contact info
  contact_name VARCHAR(100),
  contact_email VARCHAR(255),
  contact_phone VARCHAR(20),
  
  -- Address
  address TEXT,
  address_detail TEXT,
  
  -- Metrics
  total_artists INTEGER DEFAULT 0,
  completed_projects INTEGER DEFAULT 0,
  rating INTEGER DEFAULT 0,
  
  -- Status
  is_verified BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 5. Create client_profiles table
CREATE TABLE IF NOT EXISTS client_profiles (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  company_name VARCHAR(255),
  business_number VARCHAR(50),
  description TEXT,
  logo_url VARCHAR(500),
  website_url VARCHAR(500),
  
  -- Contact info
  contact_name VARCHAR(100),
  contact_email VARCHAR(255),
  contact_phone VARCHAR(20),
  
  -- Address
  address TEXT,
  address_detail TEXT,
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 6. Create events table
CREATE TABLE IF NOT EXISTS events (
  id SERIAL PRIMARY KEY,
  client_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  entertainer_id INTEGER REFERENCES entertainer_profiles(id) ON DELETE SET NULL,
  agency_id INTEGER REFERENCES agency_profiles(id) ON DELETE SET NULL,
  
  -- Event details
  title VARCHAR(255) NOT NULL,
  description TEXT,
  event_type VARCHAR(100),
  location TEXT,
  venue VARCHAR(255),
  
  -- Date and time
  event_date DATE NOT NULL,
  start_time TIME,
  end_time TIME,
  
  -- Financial
  budget INTEGER,
  agreed_price INTEGER,
  is_paid TIMESTAMP,
  
  -- Status
  status event_status DEFAULT 'PENDING',
  
  -- Additional info
  special_requirements TEXT,
  expected_audience INTEGER,
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 7. Create event_requests table
CREATE TABLE IF NOT EXISTS event_requests (
  id SERIAL PRIMARY KEY,
  event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  entertainer_id INTEGER REFERENCES entertainer_profiles(id) ON DELETE CASCADE,
  agency_id INTEGER REFERENCES agency_profiles(id) ON DELETE CASCADE,
  
  status VARCHAR(50) DEFAULT 'PENDING', -- PENDING, ACCEPTED, REJECTED
  message TEXT,
  proposed_price INTEGER,
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  responded_at TIMESTAMP
);

-- 8. Create agency_reviews table
CREATE TABLE IF NOT EXISTS agency_reviews (
  id SERIAL PRIMARY KEY,
  agency_id INTEGER NOT NULL REFERENCES agency_profiles(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL,
  comment TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 9. Create agency_follows table
CREATE TABLE IF NOT EXISTS agency_follows (
  id SERIAL PRIMARY KEY,
  agency_id INTEGER NOT NULL REFERENCES agency_profiles(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 10. Create client_media table
CREATE TABLE IF NOT EXISTS client_media (
  id SERIAL PRIMARY KEY,
  client_id INTEGER NOT NULL REFERENCES client_profiles(id) ON DELETE CASCADE,
  event_id INTEGER REFERENCES events(id) ON DELETE CASCADE,
  media_type VARCHAR(50), -- IMAGE, VIDEO
  media_url VARCHAR(500) NOT NULL,
  thumbnail_url VARCHAR(500),
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes
CREATE INDEX idx_entertainer_profiles_user_id ON entertainer_profiles(user_id);
CREATE INDEX idx_entertainer_profiles_category ON entertainer_profiles(category);
CREATE INDEX idx_agency_profiles_user_id ON agency_profiles(user_id);
CREATE INDEX idx_client_profiles_user_id ON client_profiles(user_id);
CREATE INDEX idx_events_client_id ON events(client_id);
CREATE INDEX idx_events_entertainer_id ON events(entertainer_id);
CREATE INDEX idx_events_agency_id ON events(agency_id);
CREATE INDEX idx_events_event_date ON events(event_date);
CREATE INDEX idx_events_status ON events(status);
CREATE INDEX idx_event_requests_event_id ON event_requests(event_id);

-- Insert sample data for testing
INSERT INTO entertainer_profiles (user_id, category, description, price_per_event) 
VALUES 
  (1, 'SINGER', '인기 가수로 다양한 장르의 음악을 선보입니다', 5000000),
  (2, 'MC', '경험 많은 MC로 기업 행사부터 결혼식까지 진행합니다', 2000000)
ON CONFLICT (user_id) DO NOTHING;

INSERT INTO agency_profiles (user_id, company_name, description, total_artists) 
VALUES 
  (3, '스타픽 엔터테인먼트', '최고의 아티스트들과 함께하는 기획사', 15),
  (4, '드림 기획사', '꿈을 현실로 만드는 종합 엔터테인먼트', 8)
ON CONFLICT (user_id) DO NOTHING;

INSERT INTO events (client_id, title, description, event_type, location, venue, event_date, budget, status)
VALUES 
  (1, '가을 음악 페스티벌', '가을을 맞아 개최하는 야외 음악 페스티벌', 'FESTIVAL', '서울특별시', '올림픽공원', '2025-10-15', 50000000, 'PENDING'),
  (1, '기업 연말 파티', '임직원을 위한 연말 파티 행사', 'CORPORATE', '서울특별시', '그랜드 하얏트 서울', '2025-12-20', 30000000, 'PENDING');

COMMIT;