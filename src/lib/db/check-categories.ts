import { prisma } from "./prisma";

import { logger } from '../logger/production-logger';
export async function checkCategories() {
  try {
    // 모든 카테고리 조회
    const categories = await prisma.category.findMany({
      select: {
        id: true,
        name: true,
        slug: true,
        _count: {
          select: {
            campaigns: true,
          },
        },
      },
    });

    logger.info("=== 카테고리 목록 ===");
    categories.forEach((cat) => {
      logger.info(
        `${cat.name} (${cat.slug}): ${cat._count.campaigns}개 캠페인`,
      );
    });

    // 카테고리별 캠페인 확인
    const campaignsWithCategories = await prisma.campaign.findMany({
      where: {
        status: "ACTIVE",
      },
      select: {
        id: true,
        title: true,
        categories: {
          select: {
            category: {
              select: {
                name: true,
                slug: true,
              },
            },
            isPrimary: true,
          },
        },
      },
      take: 10,
    });

    logger.info("\n=== 캠페인별 카테고리 ===");
    campaignsWithCategories.forEach((campaign) => {
      const cats = campaign.categories
        .map(
          (c) =>
            `${c.category.name}(${c.category.slug})${c.isPrimary ? "*" : ""}`,
        )
        .join(", ");
      logger.info(`${campaign.title}: ${cats || "카테고리 없음"}`);
    });

    // 특정 카테고리 필터 테스트
    const beautyCategory = await prisma.campaign.findMany({
      where: {
        status: "ACTIVE",
        categories: {
          some: {
            category: {
              slug: "beauty",
            },
          },
        },
      },
      select: {
        title: true,
      },
    });

    logger.info("\n=== Beauty 카테고리 캠페인 ===");
    beautyCategory.forEach((c) => logger.info(`- ${c.title}`));

    const hospitalCategory = await prisma.campaign.findMany({
      where: {
        status: "ACTIVE",
        categories: {
          some: {
            category: {
              slug: "hospital",
            },
          },
        },
      },
      select: {
        title: true,
      },
    });

    logger.info("\n=== Hospital 카테고리 캠페인 ===");
    hospitalCategory.forEach((c) => logger.info(`- ${c.title}`));
  } catch (error) {
    logger.error("카테고리 확인 실패:", error);
  } finally {
    await prisma.$disconnect();
  }
}

// 실행
if (require.main === module) {
  checkCategories();
}
