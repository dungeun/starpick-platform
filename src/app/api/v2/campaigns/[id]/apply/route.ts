import { NextRequest } from "next/server";
import { CampaignService } from "@/lib/services/campaign-service";
import { withAuth } from "@/lib/api/auth-middleware";
import {
  createErrorResponse,
  successResponse,
  validationError,
} from "@/lib/api/error-handler";

/**
 * 캠페인 지원 API (트랜잭션 처리로 데이터 일관성 보장)
 */

// POST /api/v2/campaigns/[id]/apply - 캠페인 지원
export const POST = withAuth(
  async (request, { params, user }) => {
    try {
      // 인플루언서만 지원 가능
      if (user.type !== "INFLUENCER") {
        return validationError(
          "인플루언서 계정만 캠페인에 지원할 수 있습니다.",
        );
      }

      const body = await request.json();

      // 필수 필드 검증
      if (!body.message) {
        return validationError("지원 메시지를 입력해주세요.", "message");
      }

      const application = await CampaignService.applyCampaign(
        params.id,
        user.id,
        {
          message: body.message,
          proposedContent: body.proposedContent,
          previousWork: body.previousWork,
          expectedDeliveryDate: body.expectedDeliveryDate,
        },
      );

      // 캠페인 통계 업데이트
      await CampaignService.updateCampaignStats(params.id);

      return successResponse({
        applicationId: application.id,
        message: "캠페인 지원이 완료되었습니다.",
      });
    } catch (error: Error | unknown) {
      // 비즈니스 로직 에러는 그대로 전달
      if (
        error.message.includes("이미 지원") ||
        error.message.includes("종료") ||
        error.message.includes("초과")
      ) {
        return validationError(error.message);
      }

      return createErrorResponse(error, "캠페인 지원에 실패했습니다.");
    }
  },
  { allowedRoles: ["INFLUENCER"] },
);
