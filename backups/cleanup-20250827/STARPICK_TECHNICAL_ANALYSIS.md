# 🔧 StarPick 기술 분석 리포트

## 📊 데이터베이스 현황 (실제 분석)

### 1. 로컬 DB 설정
```
Database: revu_platform (PostgreSQL) - .env.development 확인
Connection: postgresql://postgres:postgres@localhost:5432/revu_platform?schema=public
Redis: localhost:6379 (MockRedis 지원)
현재 상태: Prisma → Raw SQL 마이그레이션 완료
```

### 2. 실제 테이블 구조 (백업 스키마 분석)
```sql
-- 핵심 테이블 (40개 public 테이블 확인됨)
public.campaigns              -- 캠페인 → 연예인 프로필로 변환 필요
public.campaign_applications  -- 캠페인 지원 → 행사 의뢰로 변환 필요  
public.business_profiles      -- 기업 프로필 → 기획사 프로필로 변환
public.users                  -- 사용자 (type 필드로 구분)
public.profiles               -- 사용자 프로필
public.social_accounts        -- SNS 계정
public.settlements            -- 정산 시스템
public.payments               -- 결제 시스템
public.categories             -- 카테고리 → 연예인 카테고리로 용도 변경
public.ui_sections            -- UI 섹션 설정 (Admin-Main 연동)
public.language_packs         -- 언어팩 (제거 예정)
```

### 3. campaigns 테이블 상세 구조 (실제 분석)
```sql
-- 현재 실제 구조 (schema 백업에서 확인)
CREATE TABLE public.campaigns (
    id text NOT NULL,
    "businessId" text NOT NULL,        -- 기획사 ID
    title text NOT NULL,               -- 연예인명으로 변경 예정
    description text NOT NULL,         -- 프로필/경력으로 변경
    platform text DEFAULT 'INSTAGRAM',-- 연예인 카테고리로 변경 (가수,MC,개그맨)
    budget double precision,           -- 출연료로 변경
    "startDate" timestamp(3),          -- 활동 시작일로 변경
    "endDate" timestamp(3),            -- 제거 (연예인에게 불필요)
    "imageUrl" text,                   -- 프로필 이미지
    "headerImageUrl" text,             -- 헤더 이미지
    "thumbnailImageUrl" text,          -- 썸네일 (이미 수정완료)
    status text DEFAULT 'DRAFT',       -- ACTIVE,INACTIVE,BUSY로 변경
    "applicationEndDate" timestamp(3), -- 제거 (연예인 프로필에 불필요)
    category text,                     -- 메인 카테고리 (가수,MC,개그맨)
    "mainCategory" text,               -- 서브 카테고리
    location text DEFAULT '전국',      -- 활동 지역
    -- 추가 필요 필드들:
    -- performance_fee_min, performance_fee_max
    -- available_regions, rating, no_show_count
);
```

#### campaign_applications 테이블 (변경 필요)
```sql
-- 현재: 캠페인 지원
campaign_applications → event_requests (행사 의뢰)
  - campaignId → entertainer_id
  - userId → organizer_id
  - status → PENDING, ACCEPTED, REJECTED, MATCHED
  - NEW: matched_at, phone_revealed_at
```

#### businesses 테이블 (변경 필요)
```sql
businesses → agencies
  - name → agency_name
  - NEW: rating, no_show_count
  - NEW: verified status
```

## 🔤 네이밍 컨벤션 분석 (실제 코드 분석)

### 1. 발견된 클래스/서비스 (변경 필요)
```typescript
// 실제 확인된 Campaign 관련 클래스 (src 폴더 분석)
✅ CampaignService              → EntertainerService 
✅ CampaignRepository           → EntertainerRepository
✅ CachedCampaignService        → CachedEntertainerService
✅ campaign-service.ts          → entertainer-service.ts
✅ campaign-normalized.service  → entertainer-normalized.service
✅ campaign-list-optimizer.ts   → entertainer-list-optimizer.ts
✅ campaign-query.service.ts    → entertainer-query.service.ts

// 실제 확인된 Business 관련 (현재 profiles만 존재)
✅ business_profiles (테이블)   → agency_profiles
⚠️ 별도의 BusinessService는 미확인 (필요시 생성)
```

### 2. 인터페이스/타입 (변경 필요)
```typescript
// Campaign 관련
interface Campaign → interface Entertainer
interface CampaignFilter → interface EntertainerFilter
interface CampaignApplication → interface EventRequest
type CampaignStatus → type EntertainerStatus
interface UnifiedCampaign → interface UnifiedEntertainer

// Business 관련
interface Business → interface Agency
interface BusinessProfile → interface AgencyProfile
```

### 3. Hook 함수명 (변경 필요)
```typescript
// 현재
useCampaign() → useEntertainer()
useCampaigns() → useEntertainers()
useCampaignFromCache() → useEntertainerFromCache()

// 새로 추가
useEventRequest()
useAgency()
useMatching()
```

### 4. API 함수명 (변경 필요)
```typescript
// Campaign API
getCampaigns() → getEntertainers()
getCampaignById() → getEntertainerById()
createCampaign() → createEntertainer()
updateCampaign() → updateEntertainer()

// Application API
applyCampaign() → createEventRequest()
getApplications() → getEventRequests()

// 새로 추가
acceptEventRequest()
rejectEventRequest()
revealContactInfo()
submitRating()
```

## 🌐 API 엔드포인트 분석 (실제 구조)

### 현재 확인된 API 구조 (src/app/api 분석)
```
✅ /api/campaigns/*              → /api/entertainers/*
✅ /api/business/*               → /api/agency/*
✅ /api/influencer/*             → /api/organizer/*
✅ /api/admin/campaigns/*        → /api/admin/entertainers/*
⚠️ /api/admin/businesses/* (미확인) → /api/admin/agencies/*

주요 디렉토리 (44개 API 엔드포인트):
- campaigns/ (여러 하위 경로)
- business/ (campaigns, applications, content, profile, stats 포함)
- influencer/ (기존 시스템)
- admin/ (전체 관리 시스템)
```

### 주요 API 파일 (수정 필요)
1. `/api/campaigns/route.ts` → `/api/entertainers/route.ts`
2. `/api/campaigns/[id]/route.ts` → `/api/entertainers/[id]/route.ts`
3. `/api/campaigns/[id]/apply/route.ts` → 제거 (매칭 시스템으로 대체)
4. `/api/business/*` → `/api/agency/*`
5. `/api/influencer/*` → `/api/organizer/*`

### 새로 추가될 API
```
/api/event-requests/[id]/accept
/api/event-requests/[id]/reject
/api/event-requests/[id]/match
/api/ratings/submit
/api/entertainers/categories
/api/entertainers/search
```

## 💾 Redis 캐시 사용 현황 (실제 분석)

### 현재 발견된 캐시 키 구조
```typescript
// 실제 확인된 캐시 패턴 (src/lib/cache 분석)
✅ 'campaign:aggregates'         → 'entertainer:aggregates'
✅ 'campaign:*'                  → 'entertainer:*'
✅ 'user:*:stats'                → 유지 (사용자 통계)
✅ CAMPAIGN 상수                 → ENTERTAINER

// Redis 관리 구조
✅ MockRedis 지원 (Redis 없을 때)
✅ CircuitBreaker 패턴 구현
✅ Multi-layer caching
✅ Cache warming, TTL 관리

// 새로 추가 예정
'event-request:pending:{agency_id}'
'matching:stats:{user_id}'
'rating:average:{entity_id}'
```

### 캐시 관련 파일 (실제 확인 및 수정 필요)
```
✅ /lib/cache/redis-manager.ts         (Circuit Breaker 포함)
✅ /lib/cache/unified-cache.service.ts (통합 캐시 서비스)
✅ /lib/cache/enhanced-cache.ts        (CAMPAIGN 상수 변경 필요)
✅ /lib/cache/MultiLayerCache.ts       (다층 캐시)
✅ /lib/cache/admin-cache.ts           (관리자 캐시)
✅ /lib/cache/redis-cache-layer.ts     (Redis 계층)
⚠️ /lib/cache/campaign-cache.ts       (미발견, 필요시 생성)
```

## 📁 파일 구조 영향도

### High Impact (즉시 수정)
```
src/
├── app/
│   ├── campaigns/* → entertainers/*
│   ├── business/* → agency/*
│   ├── api/campaigns/* → api/entertainers/*
│   └── api/business/* → api/agency/*
├── components/
│   ├── campaign/* → entertainer/*
│   └── business/* → agency/*
├── hooks/
│   └── queries/useCampaigns.ts → useEntertainers.ts
└── services/
    ├── campaign/* → entertainer/*
    └── CampaignService.ts → EntertainerService.ts
```

### Medium Impact (단계적 수정)
```
src/
├── types/
│   ├── campaign-*.ts → entertainer-*.ts
│   └── global.ts (타입 정의 수정)
├── lib/
│   └── services/campaign-*.ts → entertainer-*.ts
└── repositories/
    └── campaign.repository.ts → entertainer.repository.ts
```

## 🔄 데이터 마이그레이션 스크립트 필요

### 1. 테이블 구조 변경
```sql
-- 1단계: 새 테이블 생성
CREATE TABLE agencies AS SELECT * FROM businesses;
CREATE TABLE entertainers (...);
CREATE TABLE event_requests (...);

-- 2단계: 데이터 마이그레이션
INSERT INTO entertainers SELECT ... FROM campaigns;
INSERT INTO event_requests SELECT ... FROM campaign_applications;

-- 3단계: 인덱스 생성
CREATE INDEX idx_entertainers_category ON entertainers(category);
CREATE INDEX idx_event_requests_status ON event_requests(status);
CREATE INDEX idx_agencies_rating ON agencies(rating);
```

### 2. 변수명 일괄 변경 스크립트
```bash
# Campaign → Entertainer
find . -name "*.ts" -o -name "*.tsx" | xargs sed -i '' 's/Campaign/Entertainer/g'
find . -name "*.ts" -o -name "*.tsx" | xargs sed -i '' 's/campaign/entertainer/g'

# Business → Agency
find . -name "*.ts" -o -name "*.tsx" | xargs sed -i '' 's/Business/Agency/g'
find . -name "*.ts" -o -name "*.tsx" | xargs sed -i '' 's/business/agency/g'
```

## ⚠️ 주의사항

### 1. 의존성 체크 필요
- React Query 캐시 키
- Redux/Zustand 스토어
- LocalStorage 키
- Session Storage 키

### 2. 타입 정의 일관성
- TypeScript 타입 정의 전체 수정
- API Response 타입 매칭
- Props 타입 일관성

### 3. 테스트 수정
- E2E 테스트 시나리오
- Unit 테스트 함수명
- API 테스트 엔드포인트

## 📝 체크리스트

### 데이터베이스
- [ ] 백업 생성
- [ ] 새 테이블 생성
- [ ] 데이터 마이그레이션
- [ ] 인덱스 생성
- [ ] Foreign Key 설정

### 코드
- [ ] 클래스명 변경
- [ ] 인터페이스/타입 변경
- [ ] 함수명 변경
- [ ] API 엔드포인트 변경
- [ ] 캐시 키 변경

### Redis
- [ ] 캐시 키 패턴 변경
- [ ] TTL 설정 확인
- [ ] 캐시 무효화 로직

### 테스트
- [ ] 단위 테스트 수정
- [ ] 통합 테스트 수정
- [ ] E2E 테스트 수정

## 🚨 Critical Points

1. **campaign_applications 테이블**
   - 매칭 시스템으로 완전 재설계 필요
   - status 플로우 변경 (PENDING → ACCEPTED/REJECTED → MATCHED)

2. **Redis 캐시**
   - 모든 캐시 키 패턴 변경 필요
   - 캐시 무효화 로직 재작성

3. **API Response 구조**
   - Frontend 의존성 높음
   - 점진적 변경 또는 버전 관리 필요

4. **Admin 페이지**
   - UI Sections와 강결합
   - 섹션별 개별 수정 필요

5. **타입 정의**
   - global.ts의 기본 타입들
   - API response 타입들
   - Props 타입들 전체 수정

## 📋 종합 분석 결과

### 현재 시스템 상태 평가
```
✅ 데이터베이스: PostgreSQL, 40개 테이블, 체계적 구조
✅ 코드 구조: 잘 정의된 Service/Repository 패턴
✅ 캐싱 시스템: Redis + MockRedis, Circuit Breaker 패턴
✅ API 구조: RESTful, 44개 엔드포인트
⚠️ 언어팩 시스템: 복잡함, 제거 후 한국어 단일화 필요
⚠️ 하드코딩: 30+ 파일에 서비스명 산재
```

### 마이그레이션 복잡도 예측
```
🔴 High Complexity (3-4주):
- 데이터베이스 스키마 재설계 및 마이그레이션
- 전체 API 엔드포인트 리팩토링
- 캐시 키 패턴 전면 변경

🟡 Medium Complexity (1-2주):
- 서비스/클래스명 일괄 변경
- UI 컴포넌트 업데이트
- 타입 정의 시스템 재구축

🟢 Low Complexity (1주):
- 환경변수 및 설정 파일 변경
- 하드코딩 제거
- 언어팩 제거 및 한국어 단일화
```

### 우선순위 로드맵
```
Phase 1 (Week 1): 설정 및 준비
- service.config.ts 적용
- 환경변수 StarPick화  
- 백업 및 테스트 환경 구축

Phase 2 (Week 2-3): 핵심 시스템 변경
- campaigns → entertainers 테이블 변환
- API 엔드포인트 마이그레이션
- 매칭 시스템 구현

Phase 3 (Week 4-5): 통합 및 테스트
- 전체 시스템 통합 테스트
- Admin-Main 연동 검증
- 성능 최적화 및 배포
```