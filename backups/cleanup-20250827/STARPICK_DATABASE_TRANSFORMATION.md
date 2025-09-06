# StarPick Database Transformation Plan
## 공연중계플랫폼 스키마 변환 계획서

### 📊 현재 데이터베이스 구조 분석

**주요 테이블 현황**:
```sql
campaigns (캠페인) → event_requests (행사의뢰)
users (사용자) → users (역할별 구분)
  ├─ type: 'BUSINESS' → 'AGENCY' (기획사)
  └─ type: 'INFLUENCER' → 'ORGANIZER' (행사주최자)
campaign_applications (지원서) → event_applications (행사지원서)
business_profiles (기업프로필) → agency_profiles (기획사프로필)
profiles (인플루언서프로필) → entertainer_profiles (연예인프로필)
```

**핵심 변환 요구사항**:
- **campaigns** → **event_requests** (행사의뢰서)
- **BUSINESS** → **AGENCY** (기획사)
- **INFLUENCER** → **ORGANIZER** (행사주최자) 
- **applications** → **event_applications** (매칭신청서)
- 매칭 시스템 구현 (승인 → 연락처 공개 → 상호 평점)

---

## Phase 2: 데이터베이스 스키마 변환

### 2.1 테이블 명칭 변경 전략

**단계적 변환 순서**:
1. **사용자 타입 업데이트** (users.type)
2. **새 테이블 생성** (event_requests, agency_profiles, entertainer_profiles)
3. **데이터 마이그레이션** 
4. **외래키 관계 업데이트**
5. **인덱스 재생성**
6. **구 테이블 백업 후 삭제**

### 2.2 새로운 테이블 구조

#### 2.2.1 event_requests (행사의뢰서)
```sql
CREATE TABLE event_requests (
  id TEXT PRIMARY KEY,
  agency_id TEXT NOT NULL REFERENCES users(id),
  
  -- 기본 정보
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  event_type TEXT NOT NULL, -- 'FESTIVAL', 'CORPORATE', 'WEDDING', etc.
  category TEXT NOT NULL, -- 'SINGER', 'MC', 'COMEDIAN', etc.
  
  -- 일정 및 장소
  event_date TIMESTAMP NOT NULL,
  event_duration INTEGER, -- 시간(분)
  location TEXT NOT NULL,
  venue TEXT,
  
  -- 예산 및 조건
  budget DOUBLE PRECISION,
  budget_type TEXT DEFAULT 'NEGOTIABLE', -- 'FIXED', 'NEGOTIABLE', 'RANGE'
  min_budget DOUBLE PRECISION,
  max_budget DOUBLE PRECISION,
  
  -- 요구사항
  requirements TEXT,
  experience_required TEXT, -- '신인', '베테랑', '무관'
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
  matched_entertainer_id TEXT REFERENCES users(id),
  matched_at TIMESTAMP,
  contact_shared_at TIMESTAMP,
  
  -- 평점 시스템
  agency_rating DECIMAL(2,1),
  entertainer_rating DECIMAL(2,1),
  agency_review TEXT,
  entertainer_review TEXT,
  
  -- 시스템 필드
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP
);
```

#### 2.2.2 agency_profiles (기획사프로필)
```sql
CREATE TABLE agency_profiles (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  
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
```

#### 2.2.3 entertainer_profiles (연예인프로필) 
```sql
CREATE TABLE entertainer_profiles (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  
  -- 기본 정보
  stage_name TEXT NOT NULL, -- 예명
  real_name TEXT, -- 본명 (선택)
  category TEXT NOT NULL, -- 'SINGER', 'MC', 'COMEDIAN', etc.
  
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
```

#### 2.2.4 event_applications (행사지원서)
```sql
CREATE TABLE event_applications (
  id TEXT PRIMARY KEY,
  event_request_id TEXT NOT NULL REFERENCES event_requests(id),
  organizer_id TEXT NOT NULL REFERENCES users(id),
  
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
```

#### 2.2.5 matches (매칭 테이블)
```sql
CREATE TABLE matches (
  id TEXT PRIMARY KEY,
  event_request_id TEXT NOT NULL REFERENCES event_requests(id),
  agency_id TEXT NOT NULL REFERENCES users(id),
  organizer_id TEXT NOT NULL REFERENCES users(id),
  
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
```

### 2.3 데이터 마이그레이션 SQL 스크립트

#### 2.3.1 사용자 타입 업데이트
```sql
-- 사용자 타입 변경
UPDATE users SET type = 'AGENCY' WHERE type = 'BUSINESS';
UPDATE users SET type = 'ORGANIZER' WHERE type = 'INFLUENCER';

-- 관리자는 유지
-- type = 'ADMIN' 유지
```

#### 2.3.2 campaigns → event_requests 데이터 마이그레이션
```sql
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
    ELSE 'OTHER'
  END,
  COALESCE("category", 'OTHER'),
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
    ELSE 'ACTIVE'
  END,
  "maxApplicants",
  "viewCount",
  "createdAt",
  "updatedAt",
  "deletedAt"
FROM campaigns;
```

#### 2.3.3 business_profiles → agency_profiles 데이터 마이그레이션
```sql
INSERT INTO agency_profiles (
  id, user_id, company_name, phone, office_address,
  website, description, verified, total_events,
  created_at, updated_at
)
SELECT 
  bp.id,
  bp."userId",
  bp."companyName",
  bp.phone,
  bp.address,
  bp.website,
  bp.description,
  bp.verified,
  COALESCE(bp."totalCampaigns", 0),
  bp."createdAt", 
  bp."updatedAt"
FROM business_profiles bp;
```

#### 2.3.4 profiles → entertainer_profiles 데이터 마이그레이션  
```sql
INSERT INTO entertainer_profiles (
  id, user_id, stage_name, category, bio,
  profile_image_url, youtube_url, instagram_url,
  verified, total_applications, average_rating,
  created_at, updated_at
)
SELECT 
  p.id,
  p."userId",
  u.name, -- 예명으로 사용
  CASE 
    WHEN p.category = 'BEAUTY' THEN 'INFLUENCER'
    WHEN p.category = 'FASHION' THEN 'MODEL'
    ELSE 'OTHER'
  END,
  p.bio,
  p."profileImageUrl",
  p."youtubeUrl",
  p."instagramUrl", 
  p.verified,
  COALESCE(p."totalApplications", 0),
  COALESCE(p.rating, 0),
  p."createdAt",
  p."updatedAt"
FROM profiles p
JOIN users u ON p."userId" = u.id;
```

### 2.4 API 엔드포인트 변경 계획

#### 현재 → 변경후
```
/api/campaigns → /api/event-requests
/api/business → /api/agency
/api/influencer → /api/organizer
/api/admin/campaigns → /api/admin/event-requests
/api/admin/businesses → /api/admin/agencies
```

### 2.5 캐시 키 변경
```typescript
// Redis 캐시 키 업데이트
"campaign:" → "event_request:"
"business:" → "agency:"
"influencer:" → "organizer:"
"entertainer:" → "entertainer:" // 유지
```

---

## Phase 3: 코드 변환 계획

### 3.1 서비스 레이어 업데이트
- `campaign-service.ts` → `event-request-service.ts`
- `business-service.ts` → `agency-service.ts`  
- `influencer-service.ts` → `organizer-service.ts`

### 3.2 타입 정의 업데이트
- `Campaign` → `EventRequest`
- `Business` → `Agency` 
- `Influencer` → `Organizer`
- `Application` → `EventApplication`

### 3.3 컴포넌트 업데이트
- `CampaignCard` → `EventRequestCard`
- `BusinessDashboard` → `AgencyDashboard`
- `InfluencerProfile` → `EntertainerProfile`

---

## Phase 4: 매칭 시스템 구현

### 4.1 매칭 플로우
```
1. 기획사 → 행사의뢰서 작성
2. 연예인 → 지원서 제출  
3. 기획사 → 지원서 검토 및 승인/거절
4. 승인 시 → 자동 매칭 생성 + 연락처 공개
5. 행사 완료 후 → 상호 평점 입력
```

### 4.2 매칭 API 설계
```typescript
// 매칭 관련 API 엔드포인트
POST /api/matches/create
GET  /api/matches/list
PUT  /api/matches/:id/complete
POST /api/matches/:id/rate
GET  /api/matches/:id/contact
```

---

## Phase 5: 평점 시스템

### 5.1 평점 테이블
```sql
CREATE TABLE ratings (
  id TEXT PRIMARY KEY,
  match_id TEXT NOT NULL REFERENCES matches(id),
  rater_id TEXT NOT NULL REFERENCES users(id),
  ratee_id TEXT NOT NULL REFERENCES users(id),
  
  rating DECIMAL(2,1) NOT NULL CHECK (rating >= 1 AND rating <= 5),
  review TEXT,
  rating_categories JSONB, -- 세부 평점
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### 5.2 신뢰도 배지 시스템
- 💎 다이아몬드 (95점 이상)
- 🥇 골드 (90점 이상) 
- 🥈 실버 (80점 이상)
- 🥉 브론즈 (70점 이상)
- 🆕 신규 (70점 미만)

---

## Phase 6: 실행 순서

### 6.1 데이터베이스 마이그레이션 순서
1. ✅ Phase 1 완료 (설정 및 환경변수)
2. 🔄 **현재 단계**: 스키마 변환 계획 수립
3. ⏳ 새 테이블 생성 및 데이터 마이그레이션
4. ⏳ 코드 변환 (서비스, 타입, 컴포넌트)
5. ⏳ API 엔드포인트 업데이트
6. ⏳ 매칭 시스템 구현
7. ⏳ 평점 시스템 구현
8. ⏳ 테스트 및 검증

### 6.2 롤백 계획
- 각 단계별 백업 생성
- 마이그레이션 실패 시 이전 상태로 복원
- 점진적 배포를 통한 안정성 확보

---

## ⚠️ 주의사항

### 데이터 무결성
- 모든 마이그레이션 전 데이터 백업 필수
- 외래키 제약조건 확인
- 인덱스 재생성 필요

### 성능 고려사항
- 대용량 데이터 마이그레이션 시 배치 처리
- 인덱스 최적화
- 캐시 무효화 처리

### 언어팩 제거
- 한국어 단일 언어로 변경
- language_packs 테이블 삭제 예정
- 다국어 관련 컴포넌트 제거

---

**다음 단계**: 새 테이블 생성 및 데이터 마이그레이션 스크립트 실행