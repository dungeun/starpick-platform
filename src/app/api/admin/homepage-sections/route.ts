import { NextRequest, NextResponse } from "next/server";
import { requireAdminAuth } from "@/lib/admin-auth";
import { homepageManager } from "@/lib/cache/homepage-manager";
import { logger } from "@/lib/logger/production-logger";
import fs from "fs/promises";
import path from "path";

export const dynamic = "force-dynamic";

const HOMEPAGE_JSON_PATH = path.join(
  process.cwd(),
  "public/cache/homepage-unified.json",
);

// GET: 모든 섹션 데이터 조회
export async function GET(request: NextRequest) {
  try {
    const authResult = await requireAdminAuth(request);
    if (authResult.error) {
      return authResult.error;
    }

    const searchParams = request.nextUrl.searchParams;
    const language =
      (searchParams.get("language") as "ko" | "en" | "jp") || "ko";
    const sectionId = searchParams.get("sectionId");

    if (sectionId) {
      // 특정 섹션만 조회
      const homepage = await homepageManager.loadHomepage();
      if (!homepage) {
        return NextResponse.json(
          { error: "Homepage data not found", success: false },
          { status: 404 },
        );
      }

      const section = homepage.sections[sectionId];
      if (!section) {
        return NextResponse.json(
          { error: "Section not found", success: false },
          { status: 404 },
        );
      }

      return NextResponse.json({
        section,
        order: homepage.sectionOrder,
        success: true,
      });
    }

    if (language !== "ko") {
      // 언어별 섹션 데이터
      const sections = await homepageManager.getSectionsByLanguage(language);
      return NextResponse.json({
        sections,
        success: true,
      });
    } else {
      // 전체 Homepage 데이터 (관리용)
      const homepage = await homepageManager.loadHomepage();
      return NextResponse.json({
        homepage,
        success: true,
      });
    }
  } catch (error) {
    logger.error(
      `Error fetching homepage sections: ${error instanceof Error ? error.message : String(error)}`,
    );
    return NextResponse.json(
      { error: "Failed to fetch sections", success: false },
      { status: 500 },
    );
  }
}

// POST: 섹션 업데이트 또는 생성
export async function POST(request: NextRequest) {
  try {
    const authResult = await requireAdminAuth(request);
    if (authResult.error) {
      return authResult.error;
    }

    const body = await request.json();
    const { action, sectionId, type, visible, data, targetLanguage } = body;

    if (action === "translate") {
      // 번역 생성 (미리보기용)
      if (!sectionId || !data || !targetLanguage) {
        return NextResponse.json(
          {
            error:
              "sectionId, data, and targetLanguage are required for translation",
            success: false,
          },
          { status: 400 },
        );
      }

      const translatedData = await homepageManager.generateSectionTranslation(
        sectionId,
        data,
        targetLanguage,
      );

      if (translatedData) {
        return NextResponse.json({
          success: true,
          translatedData,
          message: `Translation generated for ${targetLanguage}`,
        });
      } else {
        return NextResponse.json(
          { error: "Failed to generate translation", success: false },
          { status: 500 },
        );
      }
    } else {
      // 섹션 저장 (JSON 직접 수정)
      if (!sectionId || !type || !data) {
        return NextResponse.json(
          { error: "sectionId, type, and data are required", success: false },
          { status: 400 },
        );
      }

      // JSON 파일 직접 수정
      const homepage = await homepageManager.loadHomepage();
      if (!homepage) {
        return NextResponse.json(
          { error: "Homepage data not found", success: false },
          { status: 404 },
        );
      }

      // 섹션 업데이트
      homepage.sections[sectionId] = {
        type,
        visible: visible !== undefined ? visible : true,
        data,
      };

      // 새 섹션인 경우 순서에 추가
      if (!homepage.sectionOrder.includes(sectionId)) {
        homepage.sectionOrder.push(sectionId);
      }

      // 메타데이터 업데이트
      homepage.metadata.lastUpdated = new Date().toISOString();

      // JSON 파일 저장
      await fs.writeFile(
        HOMEPAGE_JSON_PATH,
        JSON.stringify(homepage, null, 2),
        "utf-8",
      );

      logger.info(`Section ${sectionId} updated successfully`);

      return NextResponse.json({
        success: true,
        message: `Section ${sectionId} saved successfully`,
      });
    }
  } catch (error) {
    logger.error(
      `Error updating homepage section: ${error instanceof Error ? error.message : String(error)}`,
    );
    return NextResponse.json(
      { error: "Failed to update section", success: false },
      { status: 500 },
    );
  }
}

// PUT: 섹션 순서 변경
export async function PUT(request: NextRequest) {
  try {
    const authResult = await requireAdminAuth(request);
    if (authResult.error) {
      return authResult.error;
    }

    const body = await request.json();
    const { sectionOrder, customSections } = body;

    if (!Array.isArray(sectionOrder)) {
      return NextResponse.json(
        { error: "sectionOrder must be an array", success: false },
        { status: 400 },
      );
    }

    const homepage = await homepageManager.loadHomepage();
    if (!homepage) {
      return NextResponse.json(
        { error: "Homepage data not found", success: false },
        { status: 404 },
      );
    }

    // 순서 업데이트 - 객체 배열을 문자열 배열로 변환하고 섹션의 visible 상태 업데이트
    if (Array.isArray(sectionOrder)) {
      // sectionOrder가 객체 배열인 경우 (SectionOrderTabV2에서 전송)
      if (
        sectionOrder.length > 0 &&
        typeof sectionOrder[0] === "object" &&
        sectionOrder[0].id
      ) {
        // 순서 정보를 문자열 배열로 변환 (order 기준 정렬)
        homepage.sectionOrder = sectionOrder
          .sort((a, b) => (a.order || 0) - (b.order || 0)) // order로 정렬
          .map((item) => item.id); // id만 추출

        // 각 섹션의 visible 상태 업데이트
        sectionOrder.forEach((item) => {
          if (homepage.sections[item.id]) {
            homepage.sections[item.id].visible = item.visible !== false;
          }
        });
      } else {
        // 이미 문자열 배열인 경우
        homepage.sectionOrder = sectionOrder;
      }
    }

    // 커스텀 섹션도 업데이트 (제공된 경우)
    if (customSections !== undefined) {
      homepage.customSections = customSections;
    }

    homepage.metadata.orderedAt = new Date().toISOString();
    homepage.metadata.lastUpdated = new Date().toISOString();

    // JSON 파일 저장
    await fs.writeFile(
      HOMEPAGE_JSON_PATH,
      JSON.stringify(homepage, null, 2),
      "utf-8",
    );

    logger.info("Section order updated successfully");

    const message =
      customSections !== undefined
        ? "Section order and custom sections updated successfully"
        : "Section order updated successfully";

    return NextResponse.json({
      success: true, 
      message
    });
  } catch (error) {
    logger.error(
      `Error updating section order: ${error instanceof Error ? error.message : String(error)}`,
    );
    return NextResponse.json(
      { error: "Failed to update section order", success: false },
      { status: 500 },
    );
  }
}

// DELETE: 섹션 삭제
export async function DELETE(request: NextRequest) {
  try {
    const authResult = await requireAdminAuth(request);
    if (authResult.error) {
      return authResult.error;
    }

    const searchParams = request.nextUrl.searchParams;
    const sectionId = searchParams.get("sectionId");

    if (!sectionId) {
      return NextResponse.json(
        { error: "sectionId is required", success: false },
        { status: 400 },
      );
    }

    const homepage = await homepageManager.loadHomepage();
    if (!homepage) {
      return NextResponse.json(
        { error: "Homepage data not found", success: false },
        { status: 404 },
      );
    }

    // 섹션 삭제
    delete homepage.sections[sectionId];

    // 순서에서도 제거
    homepage.sectionOrder = homepage.sectionOrder.filter(
      (id) => id !== sectionId,
    );

    // 메타데이터 업데이트
    homepage.metadata.lastUpdated = new Date().toISOString();

    // JSON 파일 저장
    await fs.writeFile(
      HOMEPAGE_JSON_PATH,
      JSON.stringify(homepage, null, 2),
      "utf-8",
    );

    logger.info(`Section ${sectionId} deleted successfully`);

    return NextResponse.json({
      success: true,
      message: `Section ${sectionId} deleted successfully`,
    });
  } catch (error) {
    logger.error(
      `Error deleting section: ${error instanceof Error ? error.message : String(error)}`,
    );
    return NextResponse.json(
      { error: "Failed to delete section", success: false },
      { status: 500 },
    );
  }
}
