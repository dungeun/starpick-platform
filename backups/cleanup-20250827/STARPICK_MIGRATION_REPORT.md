# 🌟 StarPick 플랫폼 마이그레이션 리포트

## 📋 현재 시스템 분석

### 1. 프로젝트 구조 현황
```
프로젝트명: linkpick-web (package.json)
서비스명: REVU Platform, LinkPick (혼재)
데이터베이스: linkpick (PostgreSQL)
```

### 2. 하드코딩된 서비스명 발견 위치 (30+ files)
- `/src/app/metadata.ts` - 사이트 메타데이터
- `/src/components/Header.tsx` - 헤더 로고/타이틀
- `/package.json` - 프로젝트명
- `/src/app/(auth)/login/page.tsx` - 로그인 페이지
- `/src/app/(auth)/register/page.tsx` - 회원가입 페이지
- `/src/components/admin/AdminLayout.tsx` - 관리자 레이아웃
- 기타 다수 파일에 "REVU", "LinkPick" 산재

### 3. 데이터베이스 테이블 구조 (현재)

#### 핵심 테이블
```sql
-- 비즈니스 관련
public.businesses           -- 기업/기획사 정보
public.business_profiles    -- 기업 프로필

-- 캠페인(현재 인플루언서 마케팅)
public.campaigns            -- 캠페인 정보
public.campaign_applications -- 캠페인 지원
public.campaign_categories  -- 캠페인 카테고리
public.campaign_likes       -- 캠페인 좋아요
public.campaign_platforms   -- 캠페인 플랫폼
public.campaign_questions   -- 캠페인 질문
public.campaign_templates   -- 캠페인 템플릿
public.campaign_translations -- 캠페인 번역
public.campaign_images      -- 캠페인 이미지

-- 사용자 관련
public.users               -- 사용자 계정
public.profiles            -- 사용자 프로필

-- 결제/정산
public.payments            -- 결제 정보
public.settlements         -- 정산 정보

-- UI/관리
public.ui_sections         -- UI 섹션 설정
public.language_packs      -- 언어팩 (제거 예정)
public.api_config          -- API 설정
public.settings            -- 시스템 설정

-- 콘텐츠
public.contents            -- 콘텐츠 관리
public.categories          -- 카테고리
public.category_pages      -- 카테고리 페이지
```

### 4. Admin-Main 연동 구조

#### 현재 연동 방식
```typescript
// 1. JSON 캐시 기반 연동
/public/cache/homepage-unified.json  // 메인페이지 데이터
/public/cache/campaigns.json         // 캠페인 목록

// 2. UI Sections 테이블 연동
- hero section
- category section  
- active-campaigns section
- ranking section
- quicklinks section
- promo section

// 3. 실시간 API 연동
/api/admin/* → 관리자 API
/api/campaigns/* → 캠페인 API
/api/home/* → 홈페이지 API
```

#### 관리자 기능과 메인 연동
1. **캠페인 관리** → 메인 "active-campaigns" 섹션
2. **카테고리 관리** → 메인 "category" 섹션
3. **UI 섹션 관리** → 메인 페이지 전체 레이아웃
4. **언어팩 관리** → 다국어 표시 (제거 예정)

## 🔄 StarPick 전환 계획

### Phase 1: 데이터베이스 마이그레이션 매핑
```sql
-- 기존 테이블 → 새 테이블 매핑
businesses → agencies (기획사)
campaigns → entertainers (연예인 프로필)
campaign_applications → event_requests (행사 의뢰)
campaign_categories → entertainer_categories
users (business role) → users (agency role)
users (influencer role) → users (organizer role)

-- 새로 추가될 테이블
entertainer_media (연예인 미디어)
ratings (평점 시스템)
matching_history (매칭 이력)
```

### Phase 2: 하드코딩 제거 및 설정화

#### 1. 환경변수 설정 (.env)
```env
# 서비스 정보
NEXT_PUBLIC_SERVICE_NAME=StarPick
NEXT_PUBLIC_SERVICE_TITLE=스타픽 - 공연중계플랫폼
NEXT_PUBLIC_SERVICE_DESCRIPTION=연예인과 행사를 연결하는 매칭 플랫폼
NEXT_PUBLIC_SERVICE_LOGO=/images/starpick-logo.png

# 데이터베이스
DATABASE_NAME=starpick
DATABASE_URL=postgresql://...
```

#### 2. 설정 파일 생성
```typescript
// /src/config/service.config.ts
export const serviceConfig = {
  name: process.env.NEXT_PUBLIC_SERVICE_NAME || 'StarPick',
  title: {
    ko: '스타픽',
    en: 'StarPick'
  },
  description: {
    ko: '연예인과 행사를 연결하는 매칭 플랫폼',
    en: 'Matching platform for entertainers and events'
  },
  // 카테고리 설정
  categories: {
    SINGER: '가수',
    MC: 'MC/사회자',
    COMEDIAN: '개그맨',
    ACTOR: '배우',
    MODEL: '모델',
    DANCER: '댄서'
  }
};
```

### Phase 3: Admin-Main 연동 수정

#### 변경 필요 섹션
1. **hero** → 연예인 소개 배너
2. **category** → 연예인 카테고리 (가수, MC, 개그맨 등)
3. **active-campaigns** → featured-entertainers (인기 연예인)
4. **ranking** → top-agencies (우수 기획사)
5. **quicklinks** → 빠른 매칭 서비스

#### API 엔드포인트 변경
```typescript
// 기존
/api/campaigns → /api/entertainers
/api/campaign-applications → /api/event-requests
/api/business/* → /api/agency/*

// Admin API
/api/admin/campaigns → /api/admin/entertainers
/api/admin/ui-sections → 유지 (구조는 동일)
```

## ⚠️ 주의사항 및 리스크

### 1. 백업 필요 항목
- [ ] 전체 데이터베이스 백업
- [ ] /public/cache/*.json 파일들
- [ ] UI sections 설정
- [ ] 기존 campaigns 데이터

### 2. 호환성 이슈
- campaigns 테이블과 entertainers 테이블 구조 차이
- 기존 application 플로우와 매칭 시스템 차이
- 언어팩 제거 시 한국어 단일화 작업

### 3. 점진적 마이그레이션 전략
```
1단계: 설정 파일화 (하드코딩 제거)
2단계: 데이터베이스 스키마 병렬 운영
3단계: API 라우트 리다이렉트
4단계: UI 컴포넌트 점진적 교체
5단계: 구 시스템 제거 및 정리
```

## 📊 영향도 분석

### High Impact (즉시 수정 필요)
- 로그인/회원가입 플로우
- 메인 페이지 섹션
- 관리자 대시보드

### Medium Impact (단계적 수정)
- 검색/필터 기능
- 상세 페이지
- 프로필 관리

### Low Impact (후순위)
- 통계/리포트
- 알림 시스템
- 결제 시스템

## 🚀 실행 계획

### Week 1
1. 백업 폴더 생성 및 현재 상태 보존
2. 설정 파일 생성 (service.config.ts)
3. 환경변수 설정
4. 하드코딩 제거 시작

### Week 2
1. 데이터베이스 스키마 설계
2. 마이그레이션 스크립트 작성
3. API 라우트 수정

### Week 3
1. UI 컴포넌트 수정
2. Admin 페이지 수정
3. 테스트 및 디버깅

### Week 4
1. 통합 테스트
2. 성능 최적화
3. 배포 준비

## 📝 체크리스트

### 사전 준비
- [ ] 전체 백업 생성
- [ ] 개발 환경 복제
- [ ] 테스트 데이터 준비

### 구현
- [ ] service.config.ts 생성
- [ ] 환경변수 설정
- [ ] 하드코딩 제거
- [ ] DB 스키마 마이그레이션
- [ ] API 엔드포인트 수정
- [ ] UI 컴포넌트 업데이트
- [ ] Admin 페이지 수정

### 검증
- [ ] 단위 테스트
- [ ] 통합 테스트
- [ ] 성능 테스트
- [ ] 사용자 테스트

## 🔍 현재 발견된 주요 이슈

1. **서비스명 혼재**: LinkPick, REVU, Celly 등 여러 이름 혼재
2. **캠페인 중심 구조**: 전체가 캠페인 기반으로 설계됨
3. **언어팩 의존성**: 다국어 시스템이 깊게 통합됨
4. **JSON 캐시 의존**: 실시간성 부족, 캐시 동기화 이슈
5. **Admin-Main 강결합**: 관리자와 메인이 강하게 연결됨