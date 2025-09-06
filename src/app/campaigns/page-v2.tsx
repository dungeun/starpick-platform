"use client";

import Link from "next/link";
import { useState, useEffect, useCallback } from "react";
import PageLayout from "@/components/layouts/PageLayout";
import { useLanguage } from "@/hooks/useLanguage";
import { useCampaigns } from "@/hooks/queries/useCampaigns";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { AuthService } from "@/lib/auth";
import { logger } from "@/lib/logger/production-logger";

import { logger } from '../../lib/logger/production-logger';
interface CampaignListItem {
  id: string;
  title: string;
  brand_name: string;
  description: string;
  budget: number;
  deadline: string;
  category: string;
  platforms: string[];
  required_followers: number;
  location: string;
  view_count: number;
  applicant_count: number;
  image_url: string;
  tags: string[];
  status: string;
  created_at: string;
  start_date: string;
  end_date: string;
  requirements: string;
  application_deadline: string;
}

export default function CampaignsPageV2() {
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedSort, setSelectedSort] = useState("latest");
  const [selectedPlatform, setSelectedPlatform] = useState("all");
  const [viewType] = useState("image");
  const [favorites, setFavorites] = useState<string[]>([]);

  const { t } = useLanguage();

  // 무한 스크롤을 위한 useInfiniteQuery
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    error,
    refetch,
  } = useInfiniteQuery({
    queryKey: ["campaigns", selectedCategory, selectedPlatform, selectedSort],
    queryFn: async ({ pageParam = 1 }) => {
      const params = new URLSearchParams({
        page: pageParam.toString(),
        limit: "20",
        category: selectedCategory !== "all" ? selectedCategory : "",
        platform: selectedPlatform !== "all" ? selectedPlatform : "",
        sortBy: selectedSort,
        status: "ACTIVE",
      });

      const response = await fetch(`/api/v2/campaigns?${params}`);
      if (!response.ok) throw new Error("Failed to fetch campaigns");

      const result = await response.json();
      return {
        campaigns: result.data || [],
        pagination: result.pagination,
      };
    },
    getNextPageParam: (lastPage) => {
      if (!lastPage.pagination) return undefined;
      const { page, totalPages } = lastPage.pagination;
      return page < totalPages ? page + 1 : undefined;
    },
    initialPageParam: 1,
  });

  // 카테고리 통계 가져오기
  const { data: categoryStats } = useQuery({
    queryKey: ["campaign-stats"],
    queryFn: async () => {
      const response = await fetch("/api/v2/campaigns/stats");
      if (!response.ok) throw new Error("Failed to fetch stats");
      return response.json();
    },
  });

  // 좋아요한 캠페인 가져오기
  const { data: likedCampaigns } = useQuery({
    queryKey: ["liked-campaigns"],
    queryFn: async () => {
      const token =
        localStorage.getItem("accessToken") ||
        localStorage.getItem("auth-token");
      if (!token) return [];

      const response = await fetch("/api/v2/campaigns/liked", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) return [];
      const result = await response.json();
      return result.data?.campaigns?.map((c: unknown) => c.id) || [];
    },
    enabled:
      !!localStorage.getItem("accessToken") ||
      !!localStorage.getItem("auth-token"),
  });

  useEffect(() => {
    if (likedCampaigns) {
      setFavorites(likedCampaigns);
    }
  }, [likedCampaigns]);

  // 모든 페이지의 캠페인을 평탄화
  const campaigns = data?.pages.flatMap((page) => page.campaigns) || [];
  const totalCount = data?.pages[0]?.pagination?.total || 0;

  const categories = [
    { id: "all", name: t("campaigns.category.all", "전체"), count: totalCount },
    {
      id: "패션",
      name: t("campaigns.category.fashion", "패션"),
      count: categoryStats?.categories?.["패션"] || 0,
    },
    {
      id: "뷰티",
      name: t("campaigns.category.beauty", "뷰티"),
      count: categoryStats?.categories?.["뷰티"] || 0,
    },
    {
      id: "음식",
      name: t("campaigns.category.food", "음식"),
      count: categoryStats?.categories?.["음식"] || 0,
    },
    {
      id: "여행",
      name: t("campaigns.category.travel", "여행"),
      count: categoryStats?.categories?.["여행"] || 0,
    },
    {
      id: "기술",
      name: t("campaigns.category.tech", "기술"),
      count: categoryStats?.categories?.["기술"] || 0,
    },
    {
      id: "라이프스타일",
      name: t("campaigns.category.lifestyle", "라이프스타일"),
      count: categoryStats?.categories?.["라이프스타일"] || 0,
    },
    {
      id: "스포츠",
      name: t("campaigns.category.sports", "스포츠"),
      count: categoryStats?.categories?.["스포츠"] || 0,
    },
    {
      id: "게임",
      name: t("campaigns.category.game", "게임"),
      count: categoryStats?.categories?.["게임"] || 0,
    },
    {
      id: "교육",
      name: t("campaigns.category.education", "교육"),
      count: categoryStats?.categories?.["교육"] || 0,
    },
    {
      id: "기타",
      name: t("campaigns.category.etc", "기타"),
      count: categoryStats?.categories?.["기타"] || 0,
    },
  ];

  const sortOptions = [
    { value: "latest", label: t("campaigns.sort.latest", "최신순") },
    { value: "deadline", label: t("campaigns.sort.deadline", "마감임박순") },
    { value: "popular", label: t("campaigns.sort.popular", "인기순") },
    { value: "reward", label: t("campaigns.sort.reward", "리워드순") },
  ];

  const platformOptions = [
    { value: "all", label: t("campaigns.platform.all", "전체 플랫폼") },
    { value: "instagram", label: "Instagram" },
    { value: "youtube", label: "YouTube" },
    { value: "tiktok", label: "TikTok" },
    { value: "blog", label: t("campaigns.platform.blog", "블로그") },
  ];

  const toggleFavorite = async (campaignId: string) => {
    try {
      const token =
        localStorage.getItem("accessToken") ||
        localStorage.getItem("auth-token");
      const response = await fetch(`/api/v2/campaigns/${campaignId}/like`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        if (data.liked) {
          setFavorites([...favorites, campaignId]);
        } else {
          setFavorites(favorites.filter((id) => id !== campaignId));
        }
      }
    } catch (error) {
      logger.error("Error toggling favorite:", error);
    }
  };

  return (
    <PageLayout>
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-gray-900">
        {/* 헤더 */}
        <div className="bg-gray-900/50 backdrop-blur border-b border-gray-800">
          <div className="container mx-auto px-4 py-6">
            <h1 className="text-3xl font-bold text-white mb-2">
              {t("campaigns.title", "캠페인 목록")}
            </h1>
            <p className="text-gray-400">
              {t("campaigns.subtitle", "다양한 브랜드의 캠페인에 참여해보세요")}
            </p>
          </div>
        </div>

        {/* 카테고리 탭 */}
        <div className="bg-gray-900/30 backdrop-blur border-b border-gray-800 sticky top-0 z-10">
          <div className="container mx-auto px-4">
            <div className="flex overflow-x-auto py-4 gap-2 scrollbar-thin scrollbar-thumb-gray-700">
              {categories.map((category) => (
                <button
                  key={category.id}
                  onClick={() => setSelectedCategory(category.id)}
                  className={`px-4 py-2 rounded-full whitespace-nowrap transition-all ${
                    selectedCategory === category.id
                      ? "bg-cyan-600 text-white"
                      : "bg-gray-800 text-gray-300 hover:bg-gray-700"
                  }`}
                >
                  {category.name}
                  {category.count > 0 && (
                    <span className="ml-2 text-xs opacity-75">
                      ({category.count})
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 필터 바 */}
        <div className="container mx-auto px-4 py-4">
          <div className="flex flex-wrap gap-3 items-center justify-between">
            <div className="flex gap-3">
              <select
                value={selectedPlatform}
                onChange={(e) => setSelectedPlatform(e.target.value)}
                className="px-4 py-2 bg-gray-800 text-white rounded-lg border border-gray-700 focus:border-cyan-500 focus:outline-none"
              >
                {platformOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>

              <select
                value={selectedSort}
                onChange={(e) => setSelectedSort(e.target.value)}
                className="px-4 py-2 bg-gray-800 text-white rounded-lg border border-gray-700 focus:border-cyan-500 focus:outline-none"
              >
                {sortOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="text-gray-400 text-sm">
              {t("campaigns.total", "총")} {totalCount}
              {t("campaigns.count", "개")}
            </div>
          </div>
        </div>

        {/* 캠페인 그리드 */}
        <div className="container mx-auto px-4 pb-8">
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {[...Array(8)].map((_, i) => (
                <div
                  key={i}
                  className="bg-gray-800 rounded-xl overflow-hidden animate-pulse"
                >
                  <div className="h-48 bg-gray-700" />
                  <div className="p-4">
                    <div className="h-4 bg-gray-700 rounded mb-2" />
                    <div className="h-3 bg-gray-700 rounded w-2/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="text-center py-12">
              <p className="text-red-400">
                {t("error.loading", "데이터를 불러오는 중 오류가 발생했습니다")}
              </p>
              <button
                onClick={() => refetch()}
                className="mt-4 px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700"
              >
                {t("action.retry", "다시 시도")}
              </button>
            </div>
          ) : campaigns.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-400">
                {t("campaigns.empty", "등록된 캠페인이 없습니다")}
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {campaigns.map((campaign: unknown) => (
                  <Link
                    key={campaign.id}
                    href={`/campaigns/${campaign.id}`}
                    className="group relative bg-gray-800 rounded-xl overflow-hidden hover:transform hover:scale-105 transition-all duration-300"
                  >
                    {/* 이미지 */}
                    <div className="relative h-48 bg-gray-700">
                      {campaign.thumbnailUrl ? (
                        <img
                          src={campaign.thumbnailUrl}
                          alt={campaign.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-600">
                          <svg
                            className="w-12 h-12"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                            />
                          </svg>
                        </div>
                      )}

                      {/* 좋아요 버튼 */}
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          toggleFavorite(campaign.id);
                        }}
                        className="absolute top-2 right-2 p-2 bg-black/50 rounded-full hover:bg-black/70 transition-colors"
                      >
                        <svg
                          className={`w-5 h-5 ${
                            favorites.includes(campaign.id)
                              ? "text-red-500 fill-current"
                              : "text-white"
                          }`}
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                          />
                        </svg>
                      </button>

                      {/* 상태 배지 */}
                      {campaign.status === "NEW" && (
                        <span className="absolute top-2 left-2 px-2 py-1 bg-green-500 text-white text-xs rounded-full">
                          NEW
                        </span>
                      )}
                    </div>

                    {/* 콘텐츠 */}
                    <div className="p-4">
                      <h3 className="font-semibold text-white mb-2 line-clamp-2">
                        {campaign.title}
                      </h3>
                      <p className="text-sm text-gray-400 mb-3">
                        {campaign.business?.name || campaign.brand_name}
                      </p>

                      <div className="flex items-center justify-between text-xs text-gray-500">
                        <span className="flex items-center gap-1">
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                            />
                          </svg>
                          {campaign.stats?.applications || 0}명 지원
                        </span>
                        <span>
                          {campaign.reward
                            ? `₩${campaign.reward.toLocaleString()}`
                            : "협의"}
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>

              {/* 더보기 버튼 */}
              {hasNextPage && (
                <div className="text-center mt-8">
                  <button
                    onClick={() => fetchNextPage()}
                    disabled={isFetchingNextPage}
                    className="px-6 py-3 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 disabled:opacity-50"
                  >
                    {isFetchingNextPage
                      ? t("loading", "로딩 중...")
                      : t("action.loadMore", "더보기")}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </PageLayout>
  );
}
