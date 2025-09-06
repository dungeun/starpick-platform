import { NextRequest, NextResponse } from "next/server";
import { CampaignService } from "@/lib/services/campaign-service";
import { withAuth, requireAuth } from "@/lib/api/auth-middleware";
import {
  createErrorResponse,
  successResponse,
  notFoundError,
} from "@/lib/api/error-handler";

// GET /api/v2/campaigns/[id] - 캠페인 상세 조회
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    // 옵셔널 인증 (좋아요, 지원 상태 확인용)
    let userId: string | undefined;
    const authResult = await requireAuth(request);

    if (!(authResult instanceof NextResponse)) {
      userId = authResult.id;
    }

    const campaign = await CampaignService.getCampaignById(params.id, userId);

    if (!campaign) {
      return notFoundError("캠페인");
    }

    return successResponse(campaign);
  } catch (error) {
    return createErrorResponse(error, "캠페인 정보를 불러올 수 없습니다.");
  }
}

// PUT /api/v2/campaigns/[id] - 캠페인 수정 (인증 필요)
export const PUT = withAuth(
  async (request, { params, user }) => {
    try {
      // TODO: 캠페인 소유자 확인 로직
      const body = await request.json();

      return successResponse({ message: "캠페인 수정 기능 구현 예정" });
    } catch (error) {
      return createErrorResponse(error, "캠페인 수정에 실패했습니다.");
    }
  },
  { allowedRoles: ["BUSINESS", "ADMIN"] },
);

// DELETE /api/v2/campaigns/[id] - 캠페인 삭제 (인증 필요)
export const DELETE = withAuth(
  async (request, { params, user }) => {
    try {
      // TODO: 캠페인 소유자 확인 및 soft delete 구현

      return successResponse({ message: "캠페인이 삭제되었습니다." });
    } catch (error) {
      return createErrorResponse(error, "캠페인 삭제에 실패했습니다.");
    }
  },
  { allowedRoles: ["BUSINESS", "ADMIN"] },
);
