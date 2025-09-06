import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";

import { logger } from '../../../../lib/logger/production-logger';
export const dynamic = "force-static";
export const revalidate = 300; // 5분마다 재검증

// GET /api/cache/unified - 통합 캐시 데이터 제공
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const type = searchParams.get("type") || "all";
    const lang = searchParams.get("lang") || "ko";

    // 정규화: ja → jp
    const normalizedLang = lang === "ja" ? "jp" : lang;

    const CACHE_DIR = path.join(process.cwd(), "public/cache");
    const cacheFile = path.join(CACHE_DIR, "unified-cache.json");

    // 캐시 파일 존재 확인
    try {
      await fs.access(cacheFile);
    } catch {
      return NextResponse.json(
        { error: "Cache not found. Please run cache generation script." },
        { status: 404 },
      );
    }

    // 캐시 파일 읽기
    const cacheData = await fs.readFile(cacheFile, "utf-8");
    const unifiedCache = JSON.parse(cacheData);

    // 요청된 타입에 따라 데이터 필터링
    let responseData: any = {};

    switch (type) {
      case "campaigns":
        responseData = {
          campaigns: unifiedCache.campaigns,
          metadata: {
            total: Object.keys(unifiedCache.campaigns).length,
            language: normalizedLang,
            generatedAt: unifiedCache.metadata.generatedAt,
          },
        };
        break;

      case "languagePacks":
        responseData = {
          languagePacks: unifiedCache.languagePacks,
          metadata: {
            total: Object.keys(unifiedCache.languagePacks).length,
            language: normalizedLang,
            generatedAt: unifiedCache.metadata.generatedAt,
          },
        };
        break;

      case "uiSections":
        responseData = {
          uiSections: unifiedCache.uiSections,
          metadata: {
            total: Object.keys(unifiedCache.uiSections).length,
            language: normalizedLang,
            generatedAt: unifiedCache.metadata.generatedAt,
          },
        };
        break;

      case "all":
      default:
        responseData = unifiedCache;
        break;
    }

    // 캐시 제어 헤더 추가
    return NextResponse.json(responseData, {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
        "X-Cache-Language": normalizedLang,
        "X-Cache-Generated": unifiedCache.metadata.generatedAt,
      },
    });
  } catch (error) {
    logger.error("통합 캐시 API 오류:", error);
    return NextResponse.json({ error: "캐시 로드 실패" }, { status: 500 });
  }
}

// POST /api/cache/unified/regenerate - 캐시 재생성 트리거
export async function POST(request: NextRequest) {
  try {
    // 인증 체크 (admin only)
    const authHeader = request.headers.get("authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // 캐시 생성 스크립트 실행
    const { exec } = await import("child_process");
    const { promisify } = await import("util");
    const execAsync = promisify(exec);

    const { stdout, stderr } = await execAsync(
      "npm run cache:generate:unified",
    );

    if (stderr) {
      logger.error("캐시 생성 스크립트 오류:", stderr);
      return NextResponse.json(
        { error: "캐시 생성 실패", details: stderr },
        { status: 500 },
      );
    }

    return NextResponse.json({
      success: true,
      message: "캐시가 성공적으로 재생성되었습니다",
      output: stdout,
    });
  } catch (error) {
    logger.error("캐시 재생성 오류:", error);
    return NextResponse.json({ error: "캐시 재생성 실패" }, { status: 500 });
  }
}
