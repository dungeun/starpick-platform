import { NextRequest } from "next/server";
import { CampaignService } from "@/lib/services/campaign-service";
import { withAuth } from "@/lib/api/auth-middleware";
import { createErrorResponse, successResponse } from "@/lib/api/error-handler";

/**
 * 캠페인 좋아요 API (트랜잭션 처리로 동기화 문제 해결)
 */

// POST /api/v2/campaigns/[id]/like - 좋아요 토글
export const POST = withAuth(async (request, { params, user }) => {
  try {
    const result = await CampaignService.toggleCampaignLike(params.id, user.id);

    return successResponse(result);
  } catch (error) {
    return createErrorResponse(error, "좋아요 처리에 실패했습니다.");
  }
});
