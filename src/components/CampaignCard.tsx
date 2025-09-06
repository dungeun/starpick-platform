import { memo } from "react";
import Image from "next/image";
import { UnifiedCampaign } from "@/types/campaign-unified";

// 레거시 호환성을 위한 인터페이스
interface LegacyCampaign {
  id: string;
  title: string;
  brand: string;
  applicants: number;
  maxApplicants: number;
  deadline: number;
  budget: string;
  campaignType?: string;
  reviewPrice?: number;
  imageUrl?: string;
}

interface CampaignCardProps {
  campaign: UnifiedCampaign | LegacyCampaign;
  index: number;
  onClick: (id: string) => void;
  t: (key: string, fallback?: string) => string;
}

// 캠페인 데이터 정규화 함수
const normalizeCampaign = (campaign: UnifiedCampaign | LegacyCampaign) => {
  // UnifiedCampaign인지 확인
  if ("daysLeft" in campaign && "budgetDisplay" in campaign) {
    const unified = campaign as UnifiedCampaign;
    return {
      id: unified.id,
      title: unified.title,
      brand: unified.brand,
      applicants: unified.applicants,
      maxApplicants: unified.maxApplicants,
      deadline: unified.daysLeft,
      budget: unified.budgetDisplay,
      campaignType: unified.tags.includes("REVIEW") ? "REVIEW" : undefined,
      reviewPrice: undefined, // UnifiedCampaign에는 reviewPrice가 없음
      imageUrl: unified.imageUrl || undefined,
    };
  } else {
    // LegacyCampaign
    return campaign as LegacyCampaign;
  }
};

const CampaignCard = memo(
  ({ campaign, index, onClick, t }: CampaignCardProps) => {
    const normalizedCampaign = normalizeCampaign(campaign);

    return (
      <div
        onClick={() => onClick(normalizedCampaign.id)}
        className="bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-lg transition-shadow cursor-pointer campaign-card"
        style={{ pointerEvents: "auto" }}
      >
        <div className="aspect-square bg-gradient-to-br from-indigo-500 to-purple-600 relative campaign-image">
          {normalizedCampaign.imageUrl ? (
            <Image
              src={normalizedCampaign.imageUrl}
              alt={normalizedCampaign.title}
              fill
              className="object-cover"
              loading={index < 4 ? "eager" : "lazy"}
              quality={75}
              sizes="(max-width: 768px) 50vw, 25vw"
              unoptimized={normalizedCampaign.imageUrl.includes(
                "blob.vercel-storage.com",
              )}
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-indigo-500 to-purple-600" />
          )}
          <div className="absolute top-3 left-3 flex flex-col gap-1">
            <span className="bg-white/90 backdrop-blur px-2 py-1 rounded text-xs font-medium">
              {t("campaign.deadline", "D-{days}").replace(
                "{days}",
                normalizedCampaign.deadline.toString(),
              )}
            </span>
            {normalizedCampaign.campaignType === "REVIEW" && (
              <span className="bg-orange-500 text-white px-2 py-1 rounded text-xs font-medium">
                {t("campaign.review_type", "구매평")}
              </span>
            )}
          </div>
        </div>
        <div className="p-3 md:p-4">
          <p className="text-xs md:text-sm text-gray-600 mb-1">
            {normalizedCampaign.brand}
          </p>
          <h3 className="font-semibold text-gray-900 mb-2 line-clamp-2 text-sm md:text-base">
            {normalizedCampaign.title}
          </h3>
          <div className="flex items-center justify-between">
            <span className="text-xs md:text-sm text-gray-500">
              {t("campaign.applicants_count", "{current}/{max}명")
                .replace("{current}", normalizedCampaign.applicants.toString())
                .replace("{max}", normalizedCampaign.maxApplicants.toString())}
            </span>
            <div className="text-right">
              {normalizedCampaign.campaignType === "REVIEW" &&
              normalizedCampaign.reviewPrice ? (
                <div className="flex flex-col">
                  <span className="text-xs text-gray-400">
                    {t("campaign.review_price_label", "구매평 단가")}
                  </span>
                  <span className="text-xs md:text-sm font-medium text-orange-600">
                    ₩{normalizedCampaign.reviewPrice.toLocaleString()}
                  </span>
                </div>
              ) : (
                <span className="text-xs md:text-sm font-medium text-blue-600">
                  {normalizedCampaign.budget}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  },
);

CampaignCard.displayName = "CampaignCard";

export default CampaignCard;
