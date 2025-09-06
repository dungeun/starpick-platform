# Home UI v2 System Complete Backup

백업 일시: 2024년 8월 24일 23:56
백업 파일: 
- 기본: `home-ui-v2-backup-20250824_2355.tar.gz` (63KB)
- 완전판: `home-ui-v2-complete-backup-20250824_2356.tar.gz` (375KB)

## 백업된 파일 목록

### 1. 홈페이지 v2
- `/src/app/home-v2/page.tsx` - 메인 홈페이지 v2

### 2. Admin UI Config v2  
- `/src/app/admin/ui-config-v2/` - 관리자 UI 설정 v2 전체
- 모든 섹션 에디터들 (hero, category, quicklinks, promo, ranking, active-campaigns, recommended)

### 3. 컴포넌트
- `/src/components/HomePage.tsx` - 홈페이지 메인 컴포넌트
- `/src/components/home/` - 홈페이지 섹션 컴포넌트들
- `/src/components/admin/ui-config/SectionOrderTabV2.tsx` - 섹션 순서 관리
- `/src/components/admin/ui-config/SectionsConfigTabV2.tsx` - 섹션 설정 관리

### 4. API & 데이터
- `/src/app/api/admin/homepage-sections/` - 홈페이지 섹션 API
- `/src/app/api/admin/translations-v2/` - 번역 API v2
- `/public/cache/homepage-unified.json` - 통합 JSON 데이터

### 5. 라이브러리 & 서비스
- `/src/lib/cache/` - 캐시 관리 시스템
- `/src/lib/translations/` - 번역 시스템

## 주요 변경사항

### ✅ 완료된 작업
1. 섹션 순서 변경 기능 수정 (객체 배열 → 문자열 배열 변환)
2. SectionOrderTabV2 JSON 직접 읽기로 리팩토링
3. 모든 섹션 에디터 API 통합 (`/api/admin/homepage-sections`)
4. SectionsConfigTabV2 동적 로딩 구현
5. 불필요한 "🏠 메인 페이지 섹션" 제거
6. 코드 정리 및 최적화

### 🔧 시스템 구조
```
home-v2/
├── 프론트엔드 (Next.js 14 App Router)
│   ├── home-v2 페이지
│   └── 섹션별 동적 컴포넌트
├── 관리자 시스템 (ui-config-v2)
│   ├── 섹션 관리
│   ├── 순서 관리
│   └── 개별 섹션 에디터
└── 데이터 레이어
    ├── JSON 기반 캐싱
    └── API 엔드포인트
```

## 복원 방법

```bash
# 백업 파일 압축 해제
tar -xzf backups/home-ui-v2-backup-20250824_2355.tar.gz

# 또는 특정 파일만 복원
tar -xzf backups/home-ui-v2-backup-20250824_2355.tar.gz src/app/home-v2/page.tsx
```

## 백업 파일 정보

### 기본 백업
- 파일명: `home-ui-v2-backup-20250824_2355.tar.gz`
- 크기: 약 63KB
- 내용: 핵심 UI 파일들

### 완전 백업 (권장)
- 파일명: `home-ui-v2-complete-backup-20250824_2356.tar.gz`
- 크기: 약 375KB
- 내용: UI + 번역 + 캐시 + 라이브러리 전체
- 포함: translations-v2, cache system, lib 폴더 전체