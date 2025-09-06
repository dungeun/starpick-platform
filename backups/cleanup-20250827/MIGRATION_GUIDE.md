# 언어 코드 및 캐시 시스템 마이그레이션 가이드

## 개요
이 가이드는 ja→jp 언어 코드 통일 및 통합 JSON 캐시 시스템 마이그레이션 과정을 설명합니다.

## 주요 변경사항

### 1. 언어 코드 정규화
- **변경 전**: DB에 'ja' (일본어) 사용
- **변경 후**: 모든 시스템에서 'jp'로 통일

### 2. 통합 캐시 시스템
- 캠페인, 언어팩, UI 섹션을 하나의 JSON으로 통합
- 3개의 번역 소스 통합:
  1. Campaign.translations (자동 번역)
  2. CampaignTranslation 테이블 (수동 번역)
  3. LanguagePack 테이블 (정적 텍스트)

## 마이그레이션 단계

### Step 1: 백업 생성
```bash
# 데이터베이스 백업
pg_dump $DATABASE_URL > backup_$(date +%Y%m%d_%H%M%S).sql

# 현재 캐시 파일 백업
cp -r public/cache public/cache_backup_$(date +%Y%m%d_%H%M%S)
```

### Step 2: 언어 코드 마이그레이션
```bash
# ja → jp 마이그레이션 실행
npm run migrate:ja-to-jp
```

이 스크립트는 다음을 수행합니다:
- CampaignTranslation 테이블의 language 필드 업데이트
- PostTranslation 테이블의 language 필드 업데이트  
- Campaign.translations JSON 필드 내 ja → jp 변경
- UISection.translations JSON 필드 내 ja → jp 변경

### Step 3: 통합 캐시 생성
```bash
# 통합 캐시 파일 생성
npm run cache:generate:unified
```

생성되는 파일:
- `/public/cache/unified-cache.json` - 통합 캐시 (메인)
- `/public/cache/campaigns.json` - 캠페인 전용 (호환성)
- `/public/cache/language-packs.json` - 언어팩 전용

### Step 4: 한 번에 모두 실행
```bash
# 마이그레이션 + 캐시 생성 한번에
npm run migrate:full
```

## API 엔드포인트 변경

### 기존 API
```
GET /api/campaigns - DB 직접 조회
```

### 새 API
```
GET /api/campaigns/cached - 캐시 기반 조회
GET /api/cache/unified - 통합 캐시 데이터
```

### API 사용 예시
```javascript
// 캠페인 목록 조회 (언어별)
fetch('/api/campaigns/cached?lang=jp')

// 특정 캠페인 조회
fetch('/api/campaigns/cached?id=campaign_id&lang=en')

// 카테고리별 조회
fetch('/api/campaigns/cached?category=beauty&lang=ko')

// 통합 캐시 전체 데이터
fetch('/api/cache/unified?type=all')

// 언어팩만 조회
fetch('/api/cache/unified?type=languagePacks')
```

## 프론트엔드 통합

### UnifiedCacheService 사용
```typescript
import { unifiedCacheService } from '@/lib/cache/unified-cache-service';

// 캠페인 목록 가져오기
const campaigns = await unifiedCacheService.getCampaigns({
  category: 'beauty',
  language: 'jp',
  limit: 20
});

// 특정 캠페인 가져오기
const campaign = await unifiedCacheService.getCampaign('campaign_id');

// 언어팩 가져오기
const languagePack = await unifiedCacheService.getLanguagePack('ui_menu_home');

// UI 섹션 가져오기
const sections = await unifiedCacheService.getUISections('home');
```

## 검증 체크리스트

### 1. 데이터베이스 검증
```sql
-- ja가 jp로 변경되었는지 확인
SELECT language, COUNT(*) FROM "CampaignTranslation" GROUP BY language;
SELECT language, COUNT(*) FROM "PostTranslation" GROUP BY language;

-- JSON 필드 확인
SELECT id, translations FROM "Campaign" WHERE translations::text LIKE '%"ja"%' LIMIT 5;
SELECT id, translations FROM "UISection" WHERE translations::text LIKE '%"ja"%' LIMIT 5;
```

### 2. 캐시 파일 검증
```bash
# 파일 존재 확인
ls -la public/cache/

# unified-cache.json 구조 확인
cat public/cache/unified-cache.json | jq '.metadata'

# 언어 코드 확인 (ja가 없어야 함)
grep -c '"ja"' public/cache/unified-cache.json  # 0이어야 함
grep -c '"jp"' public/cache/unified-cache.json  # 양수여야 함
```

### 3. API 응답 테스트
```bash
# 캐시 API 테스트
curl http://localhost:3000/api/campaigns/cached?lang=jp

# 통합 캐시 API 테스트
curl http://localhost:3000/api/cache/unified?type=campaigns

# 언어별 응답 확인
curl http://localhost:3000/api/campaigns/cached?lang=ko
curl http://localhost:3000/api/campaigns/cached?lang=en
curl http://localhost:3000/api/campaigns/cached?lang=jp
```

## 롤백 절차

문제 발생 시 롤백:

### 1. 데이터베이스 롤백
```bash
# 백업에서 복원
psql $DATABASE_URL < backup_YYYYMMDD_HHMMSS.sql
```

### 2. 캐시 파일 롤백
```bash
# 백업된 캐시 복원
rm -rf public/cache
mv public/cache_backup_YYYYMMDD_HHMMSS public/cache
```

## 성능 개선 효과

### 변경 전
- API 응답 시간: 800-1200ms
- DB 쿼리: 매 요청마다 실행
- 언어 코드 불일치로 인한 오류

### 변경 후
- API 응답 시간: 5-20ms (캐시 사용)
- DB 쿼리: 캐시 생성 시에만 실행
- 언어 코드 통일로 일관성 확보
- 메모리 사용량 감소

## 자동화 (CI/CD)

### GitHub Actions 예시
```yaml
name: Cache Generation
on:
  schedule:
    - cron: '0 */6 * * *'  # 6시간마다
  workflow_dispatch:

jobs:
  generate-cache:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: npm ci
      - run: npm run migrate:full
      - uses: actions/upload-artifact@v3
        with:
          name: cache-files
          path: public/cache/
```

## 주의사항

1. **프로덕션 배포 전**:
   - 반드시 스테이징 환경에서 테스트
   - 피크 시간대를 피해 마이그레이션 실행
   - 롤백 계획 준비

2. **캐시 갱신**:
   - 캠페인 데이터 변경 시 캐시 재생성 필요
   - 관리자 패널에서 캐시 재생성 버튼 제공 예정

3. **모니터링**:
   - API 응답 시간 모니터링
   - 캐시 히트율 확인
   - 메모리 사용량 추적

## 문제 해결

### 캐시 파일이 생성되지 않음
```bash
# 권한 확인
ls -la public/
chmod 755 public/cache

# 수동 생성
mkdir -p public/cache
npm run cache:generate:unified
```

### 언어가 제대로 표시되지 않음
- 브라우저 캐시 클리어
- API 응답에서 X-Language 헤더 확인
- unified-cache.json의 translations 구조 확인

### 메모리 부족 오류
```bash
# Node 메모리 증가
NODE_OPTIONS='--max-old-space-size=4096' npm run cache:generate:unified
```

## 지원

문제 발생 시:
1. 로그 확인: `logs/migration.log`
2. 백업 확인: `public/cache_backup_*`
3. DB 상태 확인: 위 SQL 쿼리 실행