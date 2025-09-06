"use client";

import Link from "next/link";
import Image from "next/image";
import { Trophy, Medal, Award, Users, Calendar, Star, Zap } from "lucide-react";
import { useLanguage } from "@/hooks/useLanguage";
import { useEffect, useState } from "react";
import {
  UnifiedCampaign,
  CampaignDataMapper,
  RawCampaignFromDB,
} from "@/types/campaign-unified";
import { useCampaigns } from "@/hooks/queries/useCampaigns";

// JSON 파일에서 오는 정적 랭킹 데이터 (레거시)
interface LegacyStaticRankingCampaign {
  id: string;
  rank: number;
  title: {
    ko: string;
    en: string;
    jp: string;
  };
  brand: string;
  category: string;
  image: string;
  participants: number;
  dueDate: string;
  isHot: boolean;
}

interface RankingSectionProps {
  data: {
    title: {
      ko: string;
      en: string;
      jp: string;
    };
    subtitle: {
      ko: string;
      en: string;
      jp: string;
    };
    sectionName?: {
      ko: string;
      en: string;
      jp: string;
    };
    campaigns: LegacyStaticRankingCampaign[]; // 정적 데이터 (폴백용)
  };
}

export default function RankingSection({ data }: RankingSectionProps) {
  const { currentLanguage: language } = useLanguage();
  // Map 'ja' to 'jp' for data indexing
  const dataLanguage =
    language === "ja" ? "jp" : (language as "ko" | "en" | "jp");
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  // React Query로 인기 캠페인 데이터 가져오기
  const {
    data: campaignResponse,
    isLoading,
    error,
    refetch,
  } = useCampaigns({
    status: "ACTIVE",
    sortBy: "likes", // 좋아요 순으로 정렬
    limit: 5,
  });

  // 캠페인 데이터 변환
  const campaigns =
    campaignResponse?.data?.campaigns?.map((campaign: unknown) =>
      CampaignDataMapper.fromApiResponse(campaign),
    ) || [];

  // 랭킹 정보 추가
  const rankedCampaigns = campaigns.map((campaign, index) => ({
    ...campaign,
    rank: index + 1,
  }));

  // 30초마다 실시간 업데이트
  useEffect(() => {
    const interval = setInterval(() => {
      refetch();
      setLastUpdated(new Date());
    }, 30000);

    return () => clearInterval(interval);
  }, [refetch]);

  const getRankIcon = (rank: number) => {
    return <span className="text-lg font-bold text-gray-700">{rank}</span>;
  };

  const getRankBadgeColor = (rank: number) => {
    return "bg-white border border-gray-200 text-gray-700";
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = date.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays <= 0) {
      return language === "ko" ? "마감" : language === "en" ? "Closed" : "마감";
    } else if (diffDays === 1) {
      return language === "ko"
        ? "D-1"
        : language === "en"
          ? "1 day left"
          : "D-1";
    } else {
      return language === "ko"
        ? `D-${diffDays}`
        : language === "en"
          ? `${diffDays} days left`
          : `D-${diffDays}`;
    }
  };

  const formatDeadline = (deadline: number) => {
    if (deadline === 0) {
      return language === "ko"
        ? "오늘 마감"
        : language === "en"
          ? "Due today"
          : "오늘 마감";
    } else if (deadline === 1) {
      return language === "ko"
        ? "D-1"
        : language === "en"
          ? "1 day left"
          : "D-1";
    } else {
      return language === "ko"
        ? `D-${deadline}`
        : language === "en"
          ? `${deadline} days left`
          : `D-${deadline}`;
    }
  };

  const formatLastUpdated = () => {
    const diff = Math.floor(
      (new Date().getTime() - lastUpdated.getTime()) / 1000,
    );
    if (diff < 60) return `${diff}초 전 업데이트`;
    const minutes = Math.floor(diff / 60);
    return `${minutes}분 전 업데이트`;
  };

  return (
    <section className="py-16 bg-gradient-to-br from-blue-50 to-purple-50">
      {/* 섹션명 - 관리자에서 설정 가능 */}
      {data.sectionName && (
        <div className="max-w-none mx-auto px-4 sm:px-6 lg:px-12 xl:px-16 mb-8">
          <h2 className="text-2xl font-bold text-gray-900 text-left">
            {data.sectionName[dataLanguage]}
          </h2>
        </div>
      )}

      <div className="max-w-none mx-auto px-4 sm:px-6 lg:px-12 xl:px-16">
        {/* 헤더 */}
        <div className="text-center mb-12">
          <div className="flex items-center justify-center gap-3 mb-4">
            <h2 className="text-3xl font-bold text-gray-900">
              {data.title[dataLanguage]}
            </h2>
            <Zap className="w-6 h-6 text-blue-600" />
          </div>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto mb-4">
            {data.subtitle[dataLanguage]}
          </p>
          <div className="flex items-center justify-center gap-2 text-sm text-blue-600 font-medium">
            <div className="w-2 h-2 bg-blue-600 rounded-full animate-pulse"></div>
            <span>실시간 업데이트 • {formatLastUpdated()}</span>
          </div>
        </div>

        {/* 로딩 상태 */}
        {isLoading && (
          <div className="text-center py-8">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <p className="mt-2 text-gray-600">인기 캠페인을 불러오는 중...</p>
          </div>
        )}

        {/* 에러 상태 */}
        {error && !isLoading && (
          <div className="text-center py-8">
            <p className="text-red-600 mb-2">
              인기 캠페인을 불러오는데 실패했습니다
            </p>
            <p className="text-sm text-gray-500">{error}</p>
          </div>
        )}

        {/* 랭킹 리스트 */}
        {!isLoading && !error && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-6xl mx-auto">
            {/* 통합된 캠페인 데이터 표시 */}
            {rankedCampaigns.length > 0
              ? rankedCampaigns.map((campaign, index) => (
                  <Link
                    key={campaign.id}
                    href={`/campaigns/${campaign.id}`}
                    className="group block"
                  >
                    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-lg transition-all duration-300 group-hover:scale-[1.01]">
                      <div className="flex items-center p-6">
                        {/* 랭킹 번호와 아이콘 */}
                        <div className="flex-shrink-0 mr-6">
                          <div
                            className={`w-16 h-16 rounded-full flex items-center justify-center ${getRankBadgeColor(campaign.rank || index + 1)}`}
                          >
                            {getRankIcon(campaign.rank || index + 1)}
                          </div>
                        </div>

                        {/* 캠페인 이미지 */}
                        <div className="flex-shrink-0 mr-6">
                          <div className="relative w-20 h-20 rounded-lg overflow-hidden bg-gray-100">
                            {campaign.imageUrl &&
                            !campaign.imageUrl.includes("picsum.photos") &&
                            !campaign.imageUrl.includes("loremflickr.com") ? (
                              <Image
                                src={campaign.imageUrl}
                                alt={campaign.title}
                                fill
                                className="object-cover group-hover:scale-105 transition-transform duration-300"
                                sizes="80px"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-gray-400">
                                <Trophy className="w-8 h-8 opacity-50" />
                              </div>
                            )}
                            {campaign.daysLeft <= 7 &&
                              campaign.daysLeft > 0 && (
                                <div className="absolute top-1 right-1">
                                  <span className="px-1 py-0.5 bg-red-500 text-white text-xs font-semibold rounded">
                                    🔥
                                  </span>
                                </div>
                              )}
                          </div>
                        </div>

                        {/* 캠페인 정보 */}
                        <div className="flex-grow min-w-0">
                          <div className="flex items-start justify-between">
                            <div className="min-w-0 flex-1">
                              {/* 브랜드 */}
                              <div className="text-sm text-gray-500 mb-1">
                                {campaign.brand}
                              </div>

                              {/* 제목 */}
                              <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-1 group-hover:text-blue-600 transition-colors">
                                {campaign.title}
                              </h3>

                              {/* 통계 정보 */}
                              <div className="flex items-center gap-4 text-sm text-gray-600">
                                <div className="flex items-center gap-1">
                                  <Users className="w-4 h-4" />
                                  <span>
                                    {language === "ko"
                                      ? `${campaign.applicants}명 참여`
                                      : language === "en"
                                        ? `${campaign.applicants} participants`
                                        : `${campaign.applicants}명 참여`}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <Calendar className="w-4 h-4" />
                                  <span>
                                    {formatDeadline(campaign.daysLeft)}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded-full text-xs capitalize">
                                    #{campaign.category}
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* 순위 표시 */}
                            <div className="flex-shrink-0 ml-4">
                              <div className="text-right">
                                <div className="text-2xl font-bold text-blue-600">
                                  #{campaign.rank || index + 1}
                                </div>
                                <div className="text-xs text-gray-500 mt-1">
                                  {language === "ko"
                                    ? "순위"
                                    : language === "en"
                                      ? "Rank"
                                      : "순위"}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </Link>
                ))
              : // 데이터베이스 캠페인이 없으면 정적 데이터 표시
                data.campaigns.map((campaign, index) => (
                  <Link
                    key={campaign.id}
                    href={`/campaigns/${campaign.id}`}
                    className="group block"
                  >
                    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-lg transition-all duration-300 group-hover:scale-[1.01]">
                      <div className="flex items-center p-6">
                        {/* 랭킹 번호와 아이콘 */}
                        <div className="flex-shrink-0 mr-6">
                          <div
                            className={`w-16 h-16 rounded-full flex items-center justify-center ${getRankBadgeColor(campaign.rank)}`}
                          >
                            {getRankIcon(campaign.rank)}
                          </div>
                        </div>

                        {/* 캠페인 이미지 */}
                        <div className="flex-shrink-0 mr-6">
                          <div className="relative w-20 h-20 rounded-lg overflow-hidden bg-gray-100">
                            {campaign.image ? (
                              <Image
                                src={campaign.image}
                                alt={campaign.title[dataLanguage]}
                                fill
                                className="object-cover group-hover:scale-105 transition-transform duration-300"
                                sizes="80px"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-gray-400">
                                <Trophy className="w-8 h-8 opacity-50" />
                              </div>
                            )}
                            {campaign.isHot && (
                              <div className="absolute top-1 right-1">
                                <span className="px-1 py-0.5 bg-red-500 text-white text-xs font-semibold rounded">
                                  🔥
                                </span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* 캠페인 정보 */}
                        <div className="flex-grow min-w-0">
                          <div className="flex items-start justify-between">
                            <div className="min-w-0 flex-1">
                              {/* 브랜드 */}
                              <div className="text-sm text-gray-500 mb-1">
                                {campaign.brand}
                              </div>

                              {/* 제목 */}
                              <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-1 group-hover:text-blue-600 transition-colors">
                                {campaign.title[dataLanguage]}
                              </h3>

                              {/* 통계 정보 */}
                              <div className="flex items-center gap-4 text-sm text-gray-600">
                                <div className="flex items-center gap-1">
                                  <Users className="w-4 h-4" />
                                  <span>
                                    {language === "ko"
                                      ? `${campaign.participants}명 참여`
                                      : language === "en"
                                        ? `${campaign.participants} participants`
                                        : `${campaign.participants}명 참여`}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <Calendar className="w-4 h-4" />
                                  <span>{formatDate(campaign.dueDate)}</span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded-full text-xs capitalize">
                                    #{campaign.category}
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* 순위 표시 */}
                            <div className="flex-shrink-0 ml-4">
                              <div className="text-right">
                                <div className="text-2xl font-bold text-blue-600">
                                  #{campaign.rank}
                                </div>
                                <div className="text-xs text-gray-500 mt-1">
                                  {language === "ko"
                                    ? "순위"
                                    : language === "en"
                                      ? "Rank"
                                      : "순위"}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
          </div>
        )}

        {/* 캠페인이 없을 때 */}
        {!isLoading &&
          !error &&
          rankedCampaigns.length === 0 &&
          data.campaigns.length === 0 && (
            <div className="text-center py-12">
              <div className="mx-auto mb-4 w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center">
                <Trophy className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                인기 캠페인이 없습니다
              </h3>
              <p className="text-gray-500 mb-6">
                참여자가 많은 캠페인이 등록되면 여기에 표시됩니다.
              </p>
            </div>
          )}

        {/* 더보기 버튼 */}
        {!isLoading &&
          !error &&
          (rankedCampaigns.length > 0 || data.campaigns.length > 0) && (
            <div className="text-center mt-12">
              <Link
                href="/campaigns?sort=popular"
                className="inline-flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold rounded-lg hover:from-blue-700 hover:to-purple-700 transition-all"
              >
                <Trophy className="w-4 h-4" />
                {language === "ko"
                  ? "전체 랭킹 보기"
                  : language === "en"
                    ? "View All Rankings"
                    : "全てのランキングを見る"}
              </Link>
            </div>
          )}
      </div>
    </section>
  );
}
