/**
 * 통합 JSON 캐시 생성 스크립트
 * 캠페인, 언어팩, UI 섹션을 하나의 통합된 JSON으로 생성
 */

const fs = require('fs').promises;
const path = require('path');

// DATABASE_URL 환경 변수 확인
const hasDatabaseUrl = !!process.env.DATABASE_URL;

let prisma = null;
if (hasDatabaseUrl) {
  const { PrismaClient } = require('@prisma/client');
  prisma = new PrismaClient();
} else {
  console.log('⚠️  DATABASE_URL 환경 변수가 설정되지 않았습니다.');
  console.log('🔄 캐시 생성을 건너뛰고 빈 캐시 파일을 생성합니다.');
}

/**
 * 언어 코드 정규화 (ja → jp)
 */
function normalizeLanguageCode(lang) {
  return lang === 'ja' ? 'jp' : lang;
}

/**
 * 번역 데이터 추출 헬퍼
 */
function extractTranslations(campaign, campaignTranslations) {
  const translations = {
    title: { ko: campaign.title },
    description: { ko: campaign.description },
    requirements: { ko: campaign.requirements || '' },
    hashtags: { ko: campaign.hashtags || '' }
  };

  // 1. Campaign.translations JSON에서 추출 (자동 번역)
  if (campaign.translations && typeof campaign.translations === 'object') {
    const trans = campaign.translations;
    
    // title
    if (trans.title_en) translations.title.en = trans.title_en;
    if (trans.title_jp || trans.title_ja) translations.title.jp = trans.title_jp || trans.title_ja;
    
    // description
    if (trans.description_en) translations.description.en = trans.description_en;
    if (trans.description_jp || trans.description_ja) translations.description.jp = trans.description_jp || trans.description_ja;
    
    // requirements
    if (trans.requirements_en) translations.requirements.en = trans.requirements_en;
    if (trans.requirements_jp || trans.requirements_ja) translations.requirements.jp = trans.requirements_jp || trans.requirements_ja;
    
    // hashtags
    if (trans.hashtags_en) translations.hashtags.en = Array.isArray(trans.hashtags_en) ? trans.hashtags_en.join(', ') : trans.hashtags_en;
    if (trans.hashtags_jp || trans.hashtags_ja) {
      const hashtags = trans.hashtags_jp || trans.hashtags_ja;
      translations.hashtags.jp = Array.isArray(hashtags) ? hashtags.join(', ') : hashtags;
    }
  }

  // 2. CampaignTranslation 테이블에서 추출 (수동 번역 - 우선순위 높음)
  if (campaignTranslations && campaignTranslations.length > 0) {
    campaignTranslations.forEach(trans => {
      const lang = normalizeLanguageCode(trans.language);
      
      if (trans.title) translations.title[lang] = trans.title;
      if (trans.description) translations.description[lang] = trans.description;
      if (trans.requirements) translations.requirements[lang] = trans.requirements;
      if (trans.hashtags) translations.hashtags[lang] = trans.hashtags;
    });
  }

  // 3. 누락된 번역은 한국어로 폴백
  ['en', 'jp'].forEach(lang => {
    if (!translations.title[lang]) translations.title[lang] = translations.title.ko;
    if (!translations.description[lang]) translations.description[lang] = translations.description.ko;
    if (!translations.requirements[lang]) translations.requirements[lang] = translations.requirements.ko;
    if (!translations.hashtags[lang]) translations.hashtags[lang] = translations.hashtags.ko;
  });

  return translations;
}

async function generateUnifiedCache() {
  const startTime = Date.now();
  console.log('🚀 통합 캐시 생성 시작...');
  console.log('================================');

  // DATABASE_URL이 없는 경우 빈 캐시 파일 생성
  if (!prisma) {
    try {
      const CACHE_DIR = path.join(process.cwd(), 'public/cache');
      await fs.mkdir(CACHE_DIR, { recursive: true });

      const emptyCache = {
        campaigns: {},
        languagePacks: {},
        uiSections: {},
        metadata: {
          generatedAt: new Date().toISOString(),
          totalCampaigns: 0,
          totalLanguagePacks: 0,
          totalUISections: 0,
          languages: ['ko', 'en', 'jp'],
          error: 'DATABASE_URL not configured'
        }
      };

      await fs.writeFile(
        path.join(CACHE_DIR, 'unified-cache.json'),
        JSON.stringify(emptyCache, null, 2)
      );

      console.log('✅ 빈 캐시 파일이 생성되었습니다.');
      return;
    } catch (error) {
      console.error('❌ 빈 캐시 파일 생성 실패:', error);
      throw error;
    }
  }

  try {
    const CACHE_DIR = path.join(process.cwd(), 'public/cache');
    await fs.mkdir(CACHE_DIR, { recursive: true });

    // 1. 캠페인 데이터 조회
    console.log('\n📦 캠페인 데이터 로드 중...');
    const campaigns = await prisma.campaign.findMany({
      where: {
        status: 'ACTIVE',
        deletedAt: null
      },
      include: {
        campaignTranslations: true,
        business: {
          select: {
            id: true,
            name: true,
            businessProfile: {
              select: {
                companyName: true
              }
            }
          }
        },
        categories: {
          include: {
            category: true
          }
        },
        _count: {
          select: {
            applications: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
    console.log(`  - ${campaigns.length}개의 캠페인 로드 완료`);

    // 2. 언어팩 데이터 조회
    console.log('\n📚 언어팩 데이터 로드 중...');
    const languagePacks = await prisma.languagePack.findMany({
      orderBy: [
        { category: 'asc' },
        { key: 'asc' }
      ]
    });
    console.log(`  - ${languagePacks.length}개의 언어팩 로드 완료`);

    // 3. UI 섹션 데이터 조회
    console.log('\n🎨 UI 섹션 데이터 로드 중...');
    const uiSections = await prisma.uISection.findMany({
      where: {
        visible: true
      },
      orderBy: [
        { type: 'asc' },
        { order: 'asc' }
      ]
    });
    console.log(`  - ${uiSections.length}개의 UI 섹션 로드 완료`);

    // 4. 데이터 변환
    console.log('\n🔄 데이터 변환 중...');
    
    // 캠페인 변환
    const campaignsCache = {};
    campaigns.forEach(campaign => {
      const translations = extractTranslations(campaign, campaign.campaignTranslations);
      const primaryCategory = campaign.categories.find(c => c.isPrimary)?.category;
      
      campaignsCache[campaign.id] = {
        id: campaign.id,
        translations,
        business: {
          id: campaign.business.id,
          name: campaign.business.businessProfile?.companyName || campaign.business.name
        },
        category: {
          id: primaryCategory?.id || null,
          name: primaryCategory?.name || '기타',
          slug: primaryCategory?.slug || 'other'
        },
        platform: campaign.platform,
        budget: campaign.budget,
        targetFollowers: campaign.targetFollowers,
        startDate: campaign.startDate,
        endDate: campaign.endDate,
        status: campaign.status,
        imageUrl: campaign.imageUrl,
        maxApplicants: campaign.maxApplicants,
        stats: {
          applications: campaign._count.applications,
          views: campaign.viewCount || 0
        },
        createdAt: campaign.createdAt,
        updatedAt: campaign.updatedAt
      };
    });

    // 언어팩 변환
    const languagePacksCache = {};
    languagePacks.forEach(pack => {
      languagePacksCache[pack.key] = {
        ko: pack.ko,
        en: pack.en,
        jp: pack.ja, // DB의 ja 컬럼을 jp로 매핑
        category: pack.category,
        description: pack.description
      };
    });

    // UI 섹션 변환
    const uiSectionsCache = {};
    uiSections.forEach(section => {
      const sectionData = {
        id: section.id,
        page: section.page,
        type: section.type,
        order: section.order,
        content: section.content || {},
        settings: section.settings || {}
      };

      // translations 필드가 있으면 ja → jp로 변환
      if (section.translations && typeof section.translations === 'object') {
        const translationsStr = JSON.stringify(section.translations);
        if (translationsStr.includes('"ja"')) {
          sectionData.translations = JSON.parse(translationsStr.replace(/"ja":/g, '"jp":'));
        } else {
          sectionData.translations = section.translations;
        }
      }

      const key = `${section.page}_${section.type}_${section.order}`;
      uiSectionsCache[key] = sectionData;
    });

    // 5. 통합 캐시 객체 생성
    const unifiedCache = {
      campaigns: campaignsCache,
      languagePacks: languagePacksCache,
      uiSections: uiSectionsCache,
      metadata: {
        generatedAt: new Date().toISOString(),
        totalCampaigns: Object.keys(campaignsCache).length,
        totalLanguagePacks: Object.keys(languagePacksCache).length,
        totalUISections: Object.keys(uiSectionsCache).length,
        languages: ['ko', 'en', 'jp'],
        version: '2.0.0'
      }
    };

    // 6. 파일 저장
    console.log('\n💾 캐시 파일 저장 중...');
    
    // 통합 캐시
    await fs.writeFile(
      path.join(CACHE_DIR, 'unified-cache.json'),
      JSON.stringify(unifiedCache, null, 2)
    );
    console.log('  - unified-cache.json 저장 완료');

    // 캠페인 전용 캐시 (기존 호환성)
    const campaignsOnlyCache = {
      featured: Object.values(campaignsCache).slice(0, 20),
      all: Object.values(campaignsCache),
      byCategory: {},
      total: Object.keys(campaignsCache).length,
      generatedAt: new Date().toISOString()
    };

    // 카테고리별 그룹화
    Object.values(campaignsCache).forEach(campaign => {
      const categorySlug = campaign.category.slug;
      if (!campaignsOnlyCache.byCategory[categorySlug]) {
        campaignsOnlyCache.byCategory[categorySlug] = [];
      }
      campaignsOnlyCache.byCategory[categorySlug].push(campaign);
    });

    await fs.writeFile(
      path.join(CACHE_DIR, 'campaigns.json'),
      JSON.stringify(campaignsOnlyCache, null, 2)
    );
    console.log('  - campaigns.json 저장 완료 (호환성 유지)');

    // 언어팩 전용 캐시
    await fs.writeFile(
      path.join(CACHE_DIR, 'language-packs.json'),
      JSON.stringify(languagePacksCache, null, 2)
    );
    console.log('  - language-packs.json 저장 완료');

    const elapsedTime = Date.now() - startTime;
    console.log('\n✅ 통합 캐시 생성 완료!');
    console.log('================================');
    console.log(`총 소요 시간: ${elapsedTime}ms`);
    console.log(`캠페인: ${Object.keys(campaignsCache).length}개`);
    console.log(`언어팩: ${Object.keys(languagePacksCache).length}개`);
    console.log(`UI 섹션: ${Object.keys(uiSectionsCache).length}개`);

  } catch (error) {
    console.error('❌ 캐시 생성 실패:', error);
    throw error;
  } finally {
    if (prisma) {
      await prisma.$disconnect();
    }
  }
}

// 실행
generateUnifiedCache()
  .then(() => {
    console.log('\n🎉 모든 작업이 성공적으로 완료되었습니다!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 캐시 생성 중 오류 발생:', error);
    process.exit(1);
  });