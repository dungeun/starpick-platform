-- Create campaigns table
CREATE TABLE IF NOT EXISTS campaigns (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  brand_name VARCHAR(255) NOT NULL,
  description TEXT,
  budget INTEGER,
  deadline TIMESTAMP,
  category VARCHAR(100),
  platforms TEXT[], -- PostgreSQL array for platforms
  required_followers INTEGER DEFAULT 0,
  location VARCHAR(255),
  view_count INTEGER DEFAULT 0,
  applicant_count INTEGER DEFAULT 0,
  image_url VARCHAR(500),
  tags TEXT[], -- PostgreSQL array for tags
  status VARCHAR(50) DEFAULT 'ACTIVE',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  start_date TIMESTAMP,
  end_date TIMESTAMP,
  requirements TEXT,
  application_deadline TIMESTAMP
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_campaigns_status ON campaigns(status);
CREATE INDEX IF NOT EXISTS idx_campaigns_category ON campaigns(category);
CREATE INDEX IF NOT EXISTS idx_campaigns_created_at ON campaigns(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_campaigns_deadline ON campaigns(deadline);
CREATE INDEX IF NOT EXISTS idx_campaigns_brand ON campaigns(brand_name);

-- Create categories table if not exists
CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(100) UNIQUE NOT NULL,
  description TEXT,
  parent_id INTEGER REFERENCES categories(id) ON DELETE CASCADE,
  level INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create index for categories
CREATE INDEX IF NOT EXISTS idx_categories_parent ON categories(parent_id);
CREATE INDEX IF NOT EXISTS idx_categories_slug ON categories(slug);

-- Add some initial data for testing
INSERT INTO campaigns (
  title, 
  brand_name, 
  description, 
  budget, 
  deadline, 
  category, 
  platforms, 
  required_followers, 
  location, 
  status,
  start_date,
  end_date,
  application_deadline
) VALUES 
(
  '새로운 뷰티 브랜드 홍보 캠페인',
  '뷰티플러스',
  '신제품 출시를 위한 SNS 홍보 캠페인입니다.',
  5000000,
  '2025-10-01 00:00:00',
  'beauty',
  ARRAY['instagram', 'youtube'],
  10000,
  '서울',
  'ACTIVE',
  '2025-09-15 00:00:00',
  '2025-10-15 00:00:00',
  '2025-09-10 00:00:00'
),
(
  '패션 브랜드 가을 컬렉션',
  '트렌디패션',
  '가을 신상품 홍보를 위한 인플루언서 모집',
  3000000,
  '2025-09-20 00:00:00',
  'fashion',
  ARRAY['instagram'],
  5000,
  '서울',
  'ACTIVE',
  '2025-09-10 00:00:00',
  '2025-10-10 00:00:00',
  '2025-09-05 00:00:00'
)
ON CONFLICT DO NOTHING;