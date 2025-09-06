/**
 * 언어 코드 마이그레이션 스크립트
 * ja → jp로 통일
 */

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function migrateLanguageCodes() {
  console.log('🔄 언어 코드 마이그레이션 시작 (ja → jp)');
  console.log('================================');

  try {
    // 1. LanguagePack 테이블 업데이트 (ja 컬럼명은 유지, 데이터는 그대로)
    console.log('📦 LanguagePack 데이터 확인...');
    const languagePackCount = await prisma.languagePack.count();
    console.log(`  - 총 ${languagePackCount}개의 언어팩 발견`);

    // 2. CampaignTranslation 테이블의 language 필드 업데이트
    console.log('\n📝 CampaignTranslation 언어 코드 업데이트...');
    const campaignTranslationsJa = await prisma.campaignTranslation.updateMany({
      where: { language: 'ja' },
      data: { language: 'jp' }
    });
    console.log(`  - ${campaignTranslationsJa.count}개의 캠페인 번역 업데이트 완료`);

    // 3. PostTranslation 테이블의 language 필드 업데이트
    console.log('\n📄 PostTranslation 언어 코드 업데이트...');
    const postTranslationsJa = await prisma.postTranslation.updateMany({
      where: { language: 'ja' },
      data: { language: 'jp' }
    });
    console.log(`  - ${postTranslationsJa.count}개의 포스트 번역 업데이트 완료`);

    // 4. Campaign.translations JSON 필드 업데이트
    console.log('\n🎯 Campaign.translations JSON 필드 업데이트...');
    const campaigns = await prisma.campaign.findMany({
      where: {
        translations: { not: null }
      },
      select: {
        id: true,
        translations: true
      }
    });

    let updatedCampaigns = 0;
    for (const campaign of campaigns) {
      let translations = campaign.translations;
      let needsUpdate = false;

      // JSON 데이터 내의 ja를 jp로 변경
      if (translations && typeof translations === 'object') {
        const translationsObj = translations;
        
        // title_ja → title_jp
        if ('title_ja' in translationsObj) {
          translationsObj.title_jp = translationsObj.title_ja;
          delete translationsObj.title_ja;
          needsUpdate = true;
        }
        
        // description_ja → description_jp
        if ('description_ja' in translationsObj) {
          translationsObj.description_jp = translationsObj.description_ja;
          delete translationsObj.description_ja;
          needsUpdate = true;
        }
        
        // requirements_ja → requirements_jp
        if ('requirements_ja' in translationsObj) {
          translationsObj.requirements_jp = translationsObj.requirements_ja;
          delete translationsObj.requirements_ja;
          needsUpdate = true;
        }
        
        // hashtags_ja → hashtags_jp
        if ('hashtags_ja' in translationsObj) {
          translationsObj.hashtags_jp = translationsObj.hashtags_ja;
          delete translationsObj.hashtags_ja;
          needsUpdate = true;
        }

        if (needsUpdate) {
          await prisma.campaign.update({
            where: { id: campaign.id },
            data: { translations: translationsObj }
          });
          updatedCampaigns++;
        }
      }
    }
    console.log(`  - ${updatedCampaigns}개의 캠페인 JSON 번역 업데이트 완료`);

    // 5. UISection.translations JSON 필드 업데이트
    console.log('\n🎨 UISection.translations JSON 필드 업데이트...');
    const uiSections = await prisma.uISection.findMany({
      where: {
        translations: { not: null }
      },
      select: {
        id: true,
        translations: true
      }
    });

    let updatedSections = 0;
    for (const section of uiSections) {
      let translations = section.translations;
      let needsUpdate = false;

      if (translations && typeof translations === 'object') {
        const translationsStr = JSON.stringify(translations);
        if (translationsStr.includes('"ja"')) {
          // JSON 문자열에서 "ja": 를 "jp": 로 치환
          const updatedStr = translationsStr.replace(/"ja":/g, '"jp":');
          translations = JSON.parse(updatedStr);
          needsUpdate = true;
        }

        if (needsUpdate) {
          await prisma.uISection.update({
            where: { id: section.id },
            data: { translations: translations }
          });
          updatedSections++;
        }
      }
    }
    console.log(`  - ${updatedSections}개의 UI 섹션 번역 업데이트 완료`);

    console.log('\n✅ 마이그레이션 완료!');
    console.log('================================');
    console.log('요약:');
    console.log(`  - CampaignTranslation: ${campaignTranslationsJa.count}개`);
    console.log(`  - PostTranslation: ${postTranslationsJa.count}개`);
    console.log(`  - Campaign.translations: ${updatedCampaigns}개`);
    console.log(`  - UISection.translations: ${updatedSections}개`);
    console.log('\n⚠️  주의: LanguagePack 테이블의 ja 컬럼명은 그대로 유지됩니다.');
    console.log('   (스키마 변경이 필요하면 별도의 Prisma 마이그레이션 필요)');

  } catch (error) {
    console.error('❌ 마이그레이션 실패:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// 실행
migrateLanguageCodes()
  .then(() => {
    console.log('\n🎉 모든 작업이 성공적으로 완료되었습니다!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 마이그레이션 중 오류 발생:', error);
    process.exit(1);
  });