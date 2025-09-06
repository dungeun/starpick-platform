import { NextRequest, NextResponse } from "next/server";
import { CampaignService } from "@/lib/services/campaign-service";
import { withAuth } from "@/lib/api/auth-middleware";
import { createErrorResponse, successResponse } from "@/lib/api/error-handler";

/**
 * 통합 캠페인 API
 * 기존 5개의 중복 API를 하나로 통합
 * - /api/campaigns
 * - /api/home/campaigns
 * - /api/business/campaigns
 * - /api/categories/[slug]/campaigns
 * - /api/campaigns/simple
 */

// GET /api/v2/campaigns - 캠페인 목록 조회
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    // 쿼리 파라미터 파싱
    const filters = {
      businessId: searchParams.get("businessId") || undefined,
      categorySlug: searchParams.get("category") || undefined,
      status: searchParams.get("status") || "ACTIVE",
      platform: searchParams.get("platform") || undefined,
      search: searchParams.get("search") || undefined,
      minReward: searchParams.get("minReward")
        ? parseInt(searchParams.get("minReward")!)
        : undefined,
      maxReward: searchParams.get("maxReward")
        ? parseInt(searchParams.get("maxReward")!)
        : undefined,
      sortBy: (searchParams.get("sortBy") as unknown) || "latest",
      page: parseInt(searchParams.get("page") || "1"),
      limit: parseInt(searchParams.get("limit") || "20"),
    };

    // 서비스 레이어 호출
    const result = await CampaignService.getCampaigns(filters);

    return successResponse(result);
  } catch (error) {
    return createErrorResponse(error, "캠페인 목록을 불러올 수 없습니다.");
  }
}

// POST /api/v2/campaigns - 캠페인 생성 (인증 필요)
export const POST = withAuth(
  async (request, { user }) => {
    try {
      // 비즈니스 계정만 생성 가능
      if (user.type !== "BUSINESS") {
        return NextResponse.json(
          { error: "비즈니스 계정만 캠페인을 생성할 수 있습니다." },
          { status: 403 },
        );
      }

      const body = await request.json();

      // TODO: 캠페인 생성 로직 구현
      // const campaign = await CampaignService.createCampaign(user.businessId, body);

      return successResponse({ message: "캠페인 생성 기능 구현 예정" });
    } catch (error) {
      return createErrorResponse(error, "캠페인 생성에 실패했습니다.");
    }
  },
  { allowedRoles: ["BUSINESS"] },
);
