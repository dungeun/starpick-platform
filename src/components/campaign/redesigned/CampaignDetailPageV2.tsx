"use client";

import { useState, useEffect, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useUserData } from "@/contexts/UserDataContext";
import { useCampaignFromCache } from "@/hooks/useCampaignFromCache";
import { invalidateCache } from "@/hooks/useCachedData";
import PageLayout from "@/components/layouts/PageLayout";
import CampaignApplyModal from "@/components/campaign/CampaignApplyModal";
import { logger } from '../../../lib/logger/production-logger';
import {
  Calendar,
  Clock,
  Users,
  DollarSign,
  Heart,
  Share2,
  ArrowLeft,
  TrendingUp,
  CheckCircle,
  AlertCircle,
  Eye,
  MessageCircle,
  Instagram,
  Youtube,
  Package,
  FileText,
  Target,
  Award,
  Sparkles,
} from "lucide-react";

// Campaign interface (기존과 동일하게 유지)
interface CampaignQuestion {
  id: string;
  question: string;
  type: string;
  required: boolean;
  options?: unknown;
  order?: number;
}

interface Campaign {
  id: string;
  title: string;
  description: string;
  business: {
    id: string;
    name: string;
    logo: string | null;
    category: string;
  };
  categories?: Array<{
    id: string;
    categoryId: string;
    isPrimary: boolean;
    category: {
      id: string;
      name: string;
      slug: string;
      level: number;
    };
  }>;
  platforms: string[];
  budget: number | { amount: number; type: string; currency: string };
  budgetType?: string;
  targetFollowers: number;
  maxApplicants: number;
  startDate: string;
  endDate: string;
  requirements: string | null;
  hashtags: string[];
  imageUrl: string | null;
  headerImageUrl: string | null;
  thumbnailImageUrl: string | null;
  detailImages: string[];
  productImages: string[] | null;
  status: string;
  createdAt: string;
  applicationStartDate?: string | null;
  applicationEndDate?: string | null;
  contentStartDate?: string | null;
  contentEndDate?: string | null;
  resultAnnouncementDate?: string | null;
  provisionDetails?: string | null;
  campaignMission?: string | null;
  keywords?: string | null;
  additionalNotes?: string | null;
  announcementDate?: string | null;
  _count: {
    applications: number;
    likes: number;
  };
  applications?: Array<{
    id: string;
    status: string;
    influencer: {
      id: string;
      name: string;
      profileImage: string | null;
    };
  }>;
  isLiked?: boolean;
  hasApplied?: boolean;
  applicationStatus?: string;
  campaignQuestions?: CampaignQuestion[];
  target?: {
    followers?: {
      min?: number;
      max?: number;
    };
    maxApplicants?: number;
  };
  schedule?: {
    application?: {
      startDate?: string;
      endDate?: string;
    };
    campaign?: {
      startDate?: string;
      endDate?: string;
    };
    content?: {
      startDate?: string;
      endDate?: string;
    };
    announcement?: {
      date?: string;
      resultDate?: string;
    };
  };
  media?: {
    images?: unknown;
  };
  content?: {
    requirements?: string;
    provisionDetails?: string;
    mission?: string;
    keywords?: string[];
    additionalNotes?: string;
    hashtags?: string[];
  };
}

export default function CampaignDetailPageV2() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const { user } = useAuth();
  const { profileData } = useUserData();

  const [showApplyModal, setShowApplyModal] = useState(false);
  const [isLiked, setIsLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [showFloatingCTA, setShowFloatingCTA] = useState(false);
  const [activeSection, setActiveSection] = useState("overview");

  const {
    data: campaign,
    isLoading,
    error,
    refetch: refetchCampaign,
  } = useCampaignFromCache(params.id as string);

  useEffect(() => {
    if (campaign) {
      setIsLiked(campaign.isLiked || false);
      setLikeCount(campaign._count?.likes || 0);
    }
  }, [campaign]);

  // 스크롤에 따른 Floating CTA 표시/숨김 및 섹션 하이라이트
  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY;
      const windowHeight = window.innerHeight;
      setShowFloatingCTA(scrollY > windowHeight * 0.5);

      // 현재 보고 있는 섹션 감지
      const sections = [
        "overview",
        "product",
        "requirements",
        "schedule",
        "details",
      ];
      const scrollPosition = window.scrollY + 100; // 네비게이션 높이 고려

      for (const section of sections) {
        const element = document.getElementById(section);
        if (element) {
          const { top, bottom } = element.getBoundingClientRect();
          const elementTop = top + window.scrollY;
          const elementBottom = bottom + window.scrollY;

          if (scrollPosition >= elementTop && scrollPosition < elementBottom) {
            setActiveSection(section);
            break;
          }
        }
      }
    };

    window.addEventListener("scroll", handleScroll);
    handleScroll(); // 초기 실행
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // 기존 핸들러들 (동일하게 유지)
  const handleLike = async () => {
    if (!user) {
      toast({
        title: "로그인 필요",
        description: "관심 캠페인 추가를 위해 로그인이 필요합니다.",
        variant: "destructive",
      });
      router.push("/login");
      return;
    }

    try {
      const response = await fetch(`/api/campaigns/${params.id}/like`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("accessToken") || ""}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error("Failed to toggle like");
      }

      const data = await response.json();
      setIsLiked(data.saved !== false);
      setLikeCount(data.likeCount || 0);

      invalidateCache(`campaign_${params.id}_${user?.id}`);

      for (let page = 1; page <= 10; page++) {
        invalidateCache(`saved_campaigns_${user?.id}_${page}_20`);
      }

      toast({
        title: data.saved !== false ? "관심 캠페인 추가" : "관심 캠페인 제거",
        description:
          data.saved !== false ? "마이페이지에서 확인할 수 있습니다." : "",
      });
    } catch (error) {
      logger.error("Error toggling like:", error);
      toast({
        title: "오류",
        description:
          error instanceof Error
            ? error.message
            : "좋아요 처리 중 문제가 발생했습니다.",
        variant: "destructive",
      });
    }
  };

  const handleApplySuccess = () => {
    setShowApplyModal(false);
    invalidateCache(`campaign_${params.id}_${user?.id}`);
    refetchCampaign();
  };

  const handleShare = async () => {
    const url = window.location.href;

    if (navigator.share) {
      try {
        await navigator.share({
          title: campaign?.title,
          text: campaign?.description,
          url: url,
        });
      } catch (error) {
        logger.error("Error sharing:", error);
      }
    } else {
      navigator.clipboard.writeText(url);
      toast({
        title: "링크 복사됨",
        description: "캠페인 링크가 클립보드에 복사되었습니다.",
      });
    }
  };

  // 스크롤 기반 섹션 하이라이트
  useEffect(() => {
    const handleScroll = () => {
      const sections = [
        "overview",
        "product",
        "requirements",
        "schedule",
        "details",
      ];
      const scrollPosition = window.scrollY + 100; // 100px offset for header

      for (const section of sections) {
        const element = document.getElementById(section);
        if (element) {
          const { offsetTop, offsetHeight } = element;
          if (
            scrollPosition >= offsetTop &&
            scrollPosition < offsetTop + offsetHeight
          ) {
            setActiveSection(section);
            break;
          }
        }
      }
    };

    window.addEventListener("scroll", handleScroll);
    handleScroll(); // 초기 실행

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  // 계산된 값들 (기존과 동일)
  const calculateDaysLeft = (endDate: string) => {
    if (!endDate || endDate === "null" || endDate === "undefined") return 0;
    const end = new Date(endDate);
    if (isNaN(end.getTime())) return 0;
    const now = new Date();
    const diff = end.getTime() - now.getTime();
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    return days > 0 ? days : 0;
  };

  const daysLeft = useMemo(() => {
    if (!campaign) return 0;
    let applicationEndDate: string | null = null;
    let campaignEndDate: string | null = null;

    if (campaign.schedule?.application?.endDate) {
      applicationEndDate = campaign.schedule.application.endDate;
    }
    if (campaign.schedule?.campaign?.endDate) {
      campaignEndDate = campaign.schedule.campaign.endDate;
    }

    if (
      !applicationEndDate &&
      campaign.applicationEndDate &&
      campaign.applicationEndDate !== "null" &&
      campaign.applicationEndDate !== "undefined" &&
      campaign.applicationEndDate.trim() !== ""
    ) {
      applicationEndDate = campaign.applicationEndDate;
    }
    if (!campaignEndDate && campaign.endDate) {
      campaignEndDate = campaign.endDate;
    }

    const relevantEndDate = applicationEndDate || campaignEndDate;
    return relevantEndDate ? calculateDaysLeft(relevantEndDate) : 0;
  }, [
    campaign?.schedule?.application?.endDate,
    campaign?.applicationEndDate,
    campaign?.endDate,
    campaign?.id,
  ]);

  const applicationHasStarted = useMemo(() => {
    if (!campaign?.applicationStartDate) return true;
    const startDate = new Date(campaign.applicationStartDate);
    const now = new Date();
    return now >= startDate;
  }, [campaign?.applicationStartDate]);

  const isApplicationPeriodActive = useMemo(() => {
    return applicationHasStarted && daysLeft > 0;
  }, [applicationHasStarted, daysLeft]);

  const applicationProgress = useMemo(() => {
    if (!campaign) return 0;
    const maxApplicants =
      campaign.target?.maxApplicants || campaign.maxApplicants || 1;
    return ((campaign._count?.applications || 0) / maxApplicants) * 100;
  }, [
    campaign?._count?.applications,
    campaign?.target?.maxApplicants,
    campaign?.maxApplicants,
  ]);

  // 유틸리티 함수들
  const getPlatformIcon = (platform: string) => {
    switch (platform) {
      case "INSTAGRAM":
        return <Instagram className="w-4 h-4" />;
      case "YOUTUBE":
        return <Youtube className="w-4 h-4" />;
      default:
        return null;
    }
  };

  const formatDate = (dateString: string | null | undefined) => {
    if (!dateString || dateString === "null" || dateString === "undefined") {
      return "미정";
    }
    const date = new Date(dateString);
    if (isNaN(date.getTime())) {
      return "미정";
    }
    return date.toLocaleDateString("ko-KR", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const formatBudget = () => {
    const budget = campaign?.budget;
    if (typeof budget === "number") {
      return budget.toLocaleString();
    } else if (budget && typeof budget === "object" && budget.amount) {
      return budget.amount.toLocaleString();
    }
    return "0";
  };

  if (isLoading) {
    return (
      <PageLayout>
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
          <div className="flex flex-col items-center gap-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
            <p className="text-gray-600">캠페인 정보를 불러오는 중...</p>
          </div>
        </div>
      </PageLayout>
    );
  }

  if (!campaign) {
    return (
      <PageLayout>
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-50 to-pink-100">
          <div className="text-center">
            <div className="w-24 h-24 mx-auto mb-6 bg-red-100 rounded-full flex items-center justify-center">
              <AlertCircle className="w-12 h-12 text-red-500" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">
              캠페인을 찾을 수 없습니다
            </h1>
            <p className="text-gray-600 mb-6">
              요청하신 캠페인이 존재하지 않거나 삭제되었습니다.
            </p>
            <Button
              asChild
              className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
            >
              <Link href="/campaigns">캠페인 목록으로 돌아가기</Link>
            </Button>
          </div>
        </div>
      </PageLayout>
    );
  }

  return (
    <PageLayout>
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
        {/* 개선된 헤더 - 높이 축소 및 컴팩트 디자인 */}
        <div className="relative h-64 bg-gradient-to-br from-blue-600 via-indigo-700 to-purple-800 overflow-hidden">
          {(() => {
            const imageUrl =
              campaign.headerImageUrl ||
              campaign.thumbnailImageUrl ||
              campaign.imageUrl;
            if (
              imageUrl &&
              imageUrl.trim() &&
              imageUrl !== "null" &&
              imageUrl !== "undefined"
            ) {
              return (
                <>
                  <Image
                    src={imageUrl}
                    alt={campaign.title}
                    fill
                    className="object-cover opacity-60"
                    priority={true}
                    quality={85}
                    sizes="100vw"
                    unoptimized={imageUrl.includes("blob.vercel-storage.com")}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/30" />
                </>
              );
            }
            return (
              <div className="absolute inset-0 bg-gradient-to-br from-blue-600 via-indigo-700 to-purple-800" />
            );
          })()}

          {/* 네비게이션 바 */}
          <div className="absolute top-0 left-0 right-0 z-10 p-4">
            <div className="flex items-center justify-between">
              <Button
                variant="ghost"
                className="text-white hover:bg-white/20 backdrop-blur-sm rounded-full"
                onClick={() => router.back()}
              >
                <ArrowLeft className="w-5 h-5 mr-2" />
                뒤로가기
              </Button>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-white hover:bg-white/20 backdrop-blur-sm rounded-full"
                  onClick={handleShare}
                >
                  <Share2 className="w-5 h-5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className={`text-white hover:bg-white/20 backdrop-blur-sm rounded-full ${isLiked ? "text-red-400" : ""}`}
                  onClick={handleLike}
                >
                  <Heart
                    className={`w-5 h-5 ${isLiked ? "fill-current" : ""}`}
                  />
                </Button>
              </div>
            </div>
          </div>

          {/* 타이틀 영역 */}
          <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
            <div className="flex items-center gap-3 mb-2">
              <Badge
                className={`${
                  campaign.status === "ACTIVE"
                    ? "bg-green-500/90 text-white border-green-400"
                    : "bg-gray-500/90 text-white border-gray-400"
                } backdrop-blur-sm`}
              >
                {campaign.status === "ACTIVE" ? "모집 중" : "모집 완료"}
              </Badge>
              <div className="flex items-center gap-2">
                {campaign.platforms.map((platform: unknown, index: number) => (
                  <div
                    key={index}
                    className="flex items-center gap-1 bg-white/20 backdrop-blur-sm px-2 py-1 rounded-full"
                  >
                    {getPlatformIcon(
                      typeof platform === "string"
                        ? platform
                        : platform?.name || "",
                    )}
                    <span className="text-xs font-medium">
                      {typeof platform === "string"
                        ? platform.toLowerCase()
                        : (platform?.name || "").toLowerCase()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <h1 className="text-2xl md:text-3xl font-bold mb-2 leading-tight">
              {campaign.title}
            </h1>
            <Link
              href={`/business/${campaign.business?.id || ""}`}
              className="inline-flex items-center gap-2 text-white/90 hover:text-white transition-colors"
            >
              <div className="w-8 h-8 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
                {campaign.business?.logo ? (
                  <Image
                    src={campaign.business.logo}
                    alt={campaign.business.name}
                    width={32}
                    height={32}
                    className="rounded-full"
                  />
                ) : (
                  <Users className="w-4 h-4" />
                )}
              </div>
              <span className="font-medium">{campaign.business?.name}</span>
            </Link>
          </div>
        </div>

        {/* 핵심 정보 카드 */}
        <div className="container mx-auto px-4 -mt-8 relative z-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            {/* 예산 카드 */}
            <Card className="bg-white/95 backdrop-blur-sm border-0 shadow-xl">
              <CardContent className="p-6 text-center">
                <div className="flex items-center justify-center w-12 h-12 bg-green-100 rounded-full mx-auto mb-3">
                  <DollarSign className="w-6 h-6 text-green-600" />
                </div>
                <p className="text-sm text-gray-600 mb-1">총 예산</p>
                <p className="text-2xl font-bold text-gray-900">
                  ₩{formatBudget()}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  {campaign.budgetType === "FREE" && "무료 캠페인"}
                  {campaign.budgetType === "PAID" && "유료 캠페인"}
                  {campaign.budgetType === "REVIEW" && "구매평 캠페인"}
                  {!campaign.budgetType && "무료 캠페인"}
                </p>
              </CardContent>
            </Card>

            {/* 모집 현황 카드 */}
            <Card className="bg-white/95 backdrop-blur-sm border-0 shadow-xl">
              <CardContent className="p-6 text-center">
                <div className="flex items-center justify-center w-12 h-12 bg-blue-100 rounded-full mx-auto mb-3">
                  <Users className="w-6 h-6 text-blue-600" />
                </div>
                <p className="text-sm text-gray-600 mb-1">모집 현황</p>
                <p className="text-2xl font-bold text-gray-900">
                  {campaign._count?.applications || 0}/
                  {campaign.target?.maxApplicants ||
                    campaign.maxApplicants ||
                    0}
                </p>
                <div className="mt-2">
                  <Progress value={applicationProgress} className="h-2" />
                  <p className="text-xs text-gray-500 mt-1">
                    {Math.round(applicationProgress)}% 달성
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* 마감일 카드 */}
            <Card className="bg-white/95 backdrop-blur-sm border-0 shadow-xl">
              <CardContent className="p-6 text-center">
                <div
                  className={`flex items-center justify-center w-12 h-12 rounded-full mx-auto mb-3 ${
                    daysLeft <= 3 ? "bg-red-100" : "bg-orange-100"
                  }`}
                >
                  <Clock
                    className={`w-6 h-6 ${daysLeft <= 3 ? "text-red-600" : "text-orange-600"}`}
                  />
                </div>
                <p className="text-sm text-gray-600 mb-1">남은 시간</p>
                <p
                  className={`text-2xl font-bold ${daysLeft <= 3 ? "text-red-600" : "text-gray-900"}`}
                >
                  {!applicationHasStarted
                    ? "대기중"
                    : daysLeft > 0
                      ? `${daysLeft}일`
                      : "마감"}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  {campaign.applicationEndDate
                    ? "신청 마감까지"
                    : "캠페인 마감까지"}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* 메인 액션 버튼 */}
          <div className="mb-8">
            {user?.type === "INFLUENCER" && (
              <div className="flex gap-4">
                {campaign.hasApplied === true ? (
                  <Card className="flex-1 bg-gradient-to-r from-green-50 to-emerald-50 border-green-200">
                    <CardContent className="p-4 text-center">
                      <CheckCircle className="w-8 h-8 mx-auto mb-2 text-green-600" />
                      <p className="font-semibold text-green-800">
                        {campaign.applicationStatus === "PENDING" &&
                          "지원 완료 (검토 중)"}
                        {campaign.applicationStatus === "APPROVED" && "승인됨"}
                        {campaign.applicationStatus === "REJECTED" && "거절됨"}
                        {!campaign.applicationStatus && "상태 확인 중..."}
                      </p>
                    </CardContent>
                  </Card>
                ) : (
                  <Button
                    className="flex-1 h-14 text-lg font-semibold bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-lg"
                    onClick={() => setShowApplyModal(true)}
                    disabled={
                      campaign.status !== "ACTIVE" ||
                      !isApplicationPeriodActive ||
                      (campaign._count?.applications || 0) >=
                        (campaign.target?.maxApplicants ||
                          campaign.maxApplicants ||
                          0)
                    }
                  >
                    <Sparkles className="w-6 h-6 mr-2" />
                    {campaign.status !== "ACTIVE"
                      ? "캠페인 종료됨"
                      : !applicationHasStarted
                        ? "신청 대기중"
                        : !isApplicationPeriodActive
                          ? "모집 마감됨"
                          : (campaign._count?.applications || 0) >=
                              (campaign.target?.maxApplicants ||
                                campaign.maxApplicants ||
                                0)
                            ? "모집 완료됨"
                            : "캠페인 지원하기"}
                  </Button>
                )}
                <Button
                  variant="outline"
                  size="icon"
                  className="h-14 w-14 border-2"
                  onClick={handleLike}
                >
                  <Heart
                    className={`w-6 h-6 ${isLiked ? "fill-current text-red-500" : ""}`}
                  />
                </Button>
              </div>
            )}

            {user?.type === "BUSINESS" &&
              campaign.business &&
              user?.id === campaign.business.id && (
                <div className="flex gap-4">
                  <Link
                    href={`/business/campaigns/${campaign.id}/edit`}
                    className="flex-1"
                  >
                    <Button className="w-full h-14 text-lg font-semibold bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700">
                      캠페인 수정
                    </Button>
                  </Link>
                  <Link
                    href={`/business/campaigns/${campaign.id}/applicants`}
                    className="flex-1"
                  >
                    <Button
                      variant="outline"
                      className="w-full h-14 text-lg font-semibold border-2"
                    >
                      지원자 관리 ({campaign._count?.applications || 0}명)
                    </Button>
                  </Link>
                </div>
              )}
          </div>

          {/* 섹션 네비게이션 (스크롤 시 상단 고정) */}
          <div className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b shadow-sm mb-8">
            <div className="flex items-center justify-center gap-2 p-4">
              <a
                href="#overview"
                onClick={(e) => {
                  e.preventDefault();
                  document
                    .getElementById("overview")
                    ?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
                className={`flex flex-col items-center gap-1 px-4 py-2 rounded-lg transition-all cursor-pointer ${
                  activeSection === "overview"
                    ? "bg-blue-100 text-blue-700"
                    : "hover:bg-gray-100 text-gray-600"
                }`}
              >
                <Eye
                  className={`w-4 h-4 ${activeSection === "overview" ? "text-blue-600" : ""}`}
                />
                <span className="text-xs font-medium">개요</span>
              </a>
              <a
                href="#product"
                onClick={(e) => {
                  e.preventDefault();
                  document
                    .getElementById("product")
                    ?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
                className={`flex flex-col items-center gap-1 px-4 py-2 rounded-lg transition-all cursor-pointer ${
                  activeSection === "product"
                    ? "bg-green-100 text-green-700"
                    : "hover:bg-gray-100 text-gray-600"
                }`}
              >
                <Package
                  className={`w-4 h-4 ${activeSection === "product" ? "text-green-600" : ""}`}
                />
                <span className="text-xs font-medium">제품정보</span>
              </a>
              <a
                href="#requirements"
                onClick={(e) => {
                  e.preventDefault();
                  document
                    .getElementById("requirements")
                    ?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
                className={`flex flex-col items-center gap-1 px-4 py-2 rounded-lg transition-all cursor-pointer ${
                  activeSection === "requirements"
                    ? "bg-orange-100 text-orange-700"
                    : "hover:bg-gray-100 text-gray-600"
                }`}
              >
                <Target
                  className={`w-4 h-4 ${activeSection === "requirements" ? "text-orange-600" : ""}`}
                />
                <span className="text-xs font-medium">참여방법</span>
              </a>
              <a
                href="#schedule"
                onClick={(e) => {
                  e.preventDefault();
                  document
                    .getElementById("schedule")
                    ?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
                className={`flex flex-col items-center gap-1 px-4 py-2 rounded-lg transition-all cursor-pointer ${
                  activeSection === "schedule"
                    ? "bg-indigo-100 text-indigo-700"
                    : "hover:bg-gray-100 text-gray-600"
                }`}
              >
                <Calendar
                  className={`w-4 h-4 ${activeSection === "schedule" ? "text-indigo-600" : ""}`}
                />
                <span className="text-xs font-medium">일정</span>
              </a>
              <a
                href="#details"
                onClick={(e) => {
                  e.preventDefault();
                  document
                    .getElementById("details")
                    ?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
                className={`flex flex-col items-center gap-1 px-4 py-2 rounded-lg transition-all cursor-pointer ${
                  activeSection === "details"
                    ? "bg-gray-200 text-gray-700"
                    : "hover:bg-gray-100 text-gray-600"
                }`}
              >
                <FileText
                  className={`w-4 h-4 ${activeSection === "details" ? "text-gray-600" : ""}`}
                />
                <span className="text-xs font-medium">상세정보</span>
              </a>
            </div>
          </div>

          {/* 모든 섹션 동시 표시 */}
          <div className="space-y-8">
            {/* 개요 섹션 */}
            <Card
              id="overview"
              className="bg-white/95 backdrop-blur-sm border-0 shadow-xl scroll-mt-20"
            >
              <CardHeader>
                <CardTitle className="text-2xl font-bold flex items-center gap-2">
                  <Eye className="w-6 h-6 text-blue-600" />
                  개요
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="space-y-6">
                  {/* 캠페인 설명 */}
                  <div>
                    <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-blue-600" />
                      캠페인 소개
                    </h3>
                    <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-6">
                      <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                        {campaign.description && campaign.description.trim()
                          ? campaign.description
                          : "캠페인 설명이 제공되지 않았습니다."}
                      </p>
                    </div>
                  </div>

                  {/* 주요 정보 그리드 */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Card className="border-blue-200 bg-blue-50/50">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-3 mb-2">
                          <TrendingUp className="w-5 h-5 text-blue-600" />
                          <span className="font-semibold text-gray-900">
                            최소 팔로워
                          </span>
                        </div>
                        <p className="text-2xl font-bold text-blue-600">
                          {(
                            campaign.target?.followers?.min ||
                            campaign.targetFollowers ||
                            0
                          ).toLocaleString()}
                          명
                        </p>
                      </CardContent>
                    </Card>

                    <Card className="border-purple-200 bg-purple-50/50">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-3 mb-2">
                          <Heart className="w-5 h-5 text-purple-600" />
                          <span className="font-semibold text-gray-900">
                            관심도
                          </span>
                        </div>
                        <p className="text-2xl font-bold text-purple-600">
                          {likeCount}명
                        </p>
                      </CardContent>
                    </Card>
                  </div>

                  {/* 해시태그 */}
                  {campaign.hashtags && campaign.hashtags.length > 0 && (
                    <div>
                      <h4 className="font-semibold text-gray-900 mb-3">
                        # 추천 해시태그
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {campaign.hashtags.map((tag: string, index: number) => (
                          <Badge
                            key={index}
                            variant="outline"
                            className="bg-white border-blue-200 text-blue-700"
                          >
                            #{tag}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* 제품정보 섹션 */}
            <Card
              id="product"
              className="bg-white/95 backdrop-blur-sm border-0 shadow-xl scroll-mt-20"
            >
              <CardHeader>
                <CardTitle className="text-2xl font-bold flex items-center gap-2">
                  <Package className="w-6 h-6 text-green-600" />
                  제품정보
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                {campaign?.media?.images ? (
                  <div className="space-y-6">
                    <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                      <Package className="w-5 h-5 text-green-600" />
                      제품 이미지
                    </h3>
                    {(() => {
                      let images: string[] = [];
                      if (Array.isArray(campaign.media.images)) {
                        images = campaign.media.images
                          .map((img: unknown) => {
                            if (typeof img === "object" && img.url)
                              return img.url;
                            if (typeof img === "string") return img;
                            return "";
                          })
                          .filter((url: string) => url.trim() !== "");
                      }

                      if (images.length === 0) {
                        return (
                          <div className="text-center py-16 bg-gradient-to-br from-gray-50 to-blue-50 rounded-xl border-2 border-dashed border-gray-300">
                            <Package className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                            <h3 className="text-lg font-medium text-gray-900 mb-2">
                              제품 이미지가 없습니다
                            </h3>
                            <p className="text-gray-500">
                              업체에서 제품 이미지를 준비 중입니다.
                            </p>
                          </div>
                        );
                      }

                      return (
                        <div className="grid gap-6">
                          {images.map((imageUrl: string, index: number) => (
                            <Card
                              key={index}
                              className="overflow-hidden border-2 shadow-lg hover:shadow-xl transition-shadow"
                            >
                              <img
                                src={imageUrl}
                                alt={`제품 이미지 ${index + 1}`}
                                className="w-full h-auto object-contain max-h-96 bg-white"
                                loading="lazy"
                              />
                            </Card>
                          ))}
                        </div>
                      );
                    })()}
                  </div>
                ) : (
                  <div className="text-center py-16 bg-gradient-to-br from-gray-50 to-blue-50 rounded-xl border-2 border-dashed border-gray-300">
                    <Package className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                      제품 이미지가 없습니다
                    </h3>
                    <p className="text-gray-500">
                      업체에서 제품 이미지를 준비 중입니다.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* 참여방법 섹션 */}
            <Card
              id="requirements"
              className="bg-white/95 backdrop-blur-sm border-0 shadow-xl scroll-mt-20"
            >
              <CardHeader>
                <CardTitle className="text-2xl font-bold flex items-center gap-2">
                  <Target className="w-6 h-6 text-orange-600" />
                  참여방법
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="space-y-6">
                  <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                    <Target className="w-5 h-5 text-orange-600" />
                    참여 방법 및 요구사항
                  </h3>

                  {campaign.content?.requirements && (
                    <Card className="border-orange-200 bg-orange-50/50">
                      <CardContent className="p-6">
                        <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                          <CheckCircle className="w-5 h-5 text-orange-600" />
                          필수 요구사항
                        </h4>
                        <div className="bg-white p-4 rounded-lg border border-orange-200">
                          <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                            {campaign.content.requirements}
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {campaign.content?.mission && (
                    <Card className="border-blue-200 bg-blue-50/50">
                      <CardContent className="p-6">
                        <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                          <Award className="w-5 h-5 text-blue-600" />
                          캠페인 미션
                        </h4>
                        <div className="bg-white p-4 rounded-lg border border-blue-200">
                          <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                            {campaign.content.mission}
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {campaign.content?.provisionDetails && (
                    <Card className="border-green-200 bg-green-50/50">
                      <CardContent className="p-6">
                        <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                          <Package className="w-5 h-5 text-green-600" />
                          제공 내역
                        </h4>
                        <div className="bg-white p-4 rounded-lg border border-green-200">
                          <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                            {campaign.content.provisionDetails}
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {campaign.content?.keywords &&
                    Array.isArray(campaign.content.keywords) &&
                    campaign.content.keywords.length > 0 && (
                      <Card className="border-purple-200 bg-purple-50/50">
                        <CardContent className="p-6">
                          <h4 className="font-semibold text-gray-900 mb-3">
                            🔑 포함 키워드
                          </h4>
                          <div className="flex flex-wrap gap-2">
                            {campaign.content.keywords.map(
                              (keyword: string, index: number) => (
                                <Badge
                                  key={index}
                                  className="bg-purple-100 text-purple-700 border-purple-200"
                                >
                                  {keyword}
                                </Badge>
                              ),
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    )}
                </div>
              </CardContent>
            </Card>

            {/* 일정 섹션 */}
            <Card
              id="schedule"
              className="bg-white/95 backdrop-blur-sm border-0 shadow-xl scroll-mt-20"
            >
              <CardHeader>
                <CardTitle className="text-2xl font-bold flex items-center gap-2">
                  <Calendar className="w-6 h-6 text-indigo-600" />
                  일정
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="space-y-6">
                  <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-indigo-600" />
                    캠페인 일정
                  </h3>

                  <div className="space-y-4">
                    {/* 신청 기간 */}
                    {(campaign.schedule?.application?.startDate ||
                      campaign.applicationStartDate) && (
                      <Card className="border-blue-200 bg-blue-50/50">
                        <CardContent className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="w-3 h-3 bg-blue-600 rounded-full"></div>
                            <div className="flex-1">
                              <h4 className="font-semibold text-gray-900">
                                신청 기간
                              </h4>
                              <p className="text-gray-600">
                                {formatDate(
                                  campaign.schedule?.application?.startDate ||
                                    campaign.applicationStartDate,
                                )}{" "}
                                ~{" "}
                                {formatDate(
                                  campaign.schedule?.application?.endDate ||
                                    campaign.applicationEndDate,
                                )}
                              </p>
                            </div>
                            <Clock className="w-5 h-5 text-blue-600" />
                          </div>
                        </CardContent>
                      </Card>
                    )}

                    {/* 인플루언서 발표 */}
                    {(campaign.schedule?.announcement?.date ||
                      campaign.announcementDate) && (
                      <Card className="border-green-200 bg-green-50/50">
                        <CardContent className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="w-3 h-3 bg-green-600 rounded-full"></div>
                            <div className="flex-1">
                              <h4 className="font-semibold text-gray-900">
                                인플루언서 발표
                              </h4>
                              <p className="text-gray-600">
                                {formatDate(
                                  campaign.schedule?.announcement?.date ||
                                    campaign.announcementDate,
                                )}
                              </p>
                            </div>
                            <CheckCircle className="w-5 h-5 text-green-600" />
                          </div>
                        </CardContent>
                      </Card>
                    )}

                    {/* 캠페인 기간 */}
                    <Card className="border-purple-200 bg-purple-50/50">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-3 h-3 bg-purple-600 rounded-full"></div>
                          <div className="flex-1">
                            <h4 className="font-semibold text-gray-900">
                              캠페인 진행 기간
                            </h4>
                            <p className="text-gray-600">
                              {formatDate(
                                campaign.schedule?.campaign?.startDate ||
                                  campaign.startDate,
                              )}{" "}
                              ~{" "}
                              {formatDate(
                                campaign.schedule?.campaign?.endDate ||
                                  campaign.endDate,
                              )}
                            </p>
                          </div>
                          <Calendar className="w-5 h-5 text-purple-600" />
                        </div>
                      </CardContent>
                    </Card>

                    {/* 콘텐츠 등록 기간 */}
                    {(campaign.schedule?.content?.startDate ||
                      campaign.contentStartDate) && (
                      <Card className="border-orange-200 bg-orange-50/50">
                        <CardContent className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="w-3 h-3 bg-orange-600 rounded-full"></div>
                            <div className="flex-1">
                              <h4 className="font-semibold text-gray-900">
                                콘텐츠 등록 기간
                              </h4>
                              <p className="text-gray-600">
                                {formatDate(
                                  campaign.schedule?.content?.startDate ||
                                    campaign.contentStartDate,
                                )}{" "}
                                ~{" "}
                                {formatDate(
                                  campaign.schedule?.content?.endDate ||
                                    campaign.contentEndDate,
                                )}
                              </p>
                            </div>
                            <FileText className="w-5 h-5 text-orange-600" />
                          </div>
                        </CardContent>
                      </Card>
                    )}

                    {/* 결과 발표 */}
                    {(campaign.schedule?.announcement?.resultDate ||
                      campaign.resultAnnouncementDate) && (
                      <Card className="border-red-200 bg-red-50/50">
                        <CardContent className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="w-3 h-3 bg-red-600 rounded-full"></div>
                            <div className="flex-1">
                              <h4 className="font-semibold text-gray-900">
                                결과 발표
                              </h4>
                              <p className="text-gray-600">
                                {formatDate(
                                  campaign.schedule?.announcement?.resultDate ||
                                    campaign.resultAnnouncementDate,
                                )}
                              </p>
                            </div>
                            <Award className="w-5 h-5 text-red-600" />
                          </div>
                        </CardContent>
                      </Card>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* 상세정보 섹션 */}
            <Card
              id="details"
              className="bg-white/95 backdrop-blur-sm border-0 shadow-xl scroll-mt-20"
            >
              <CardHeader>
                <CardTitle className="text-2xl font-bold flex items-center gap-2">
                  <FileText className="w-6 h-6 text-gray-600" />
                  상세정보
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="space-y-6">
                  <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                    <FileText className="w-5 h-5 text-gray-600" />
                    추가 정보
                  </h3>

                  {campaign.content?.additionalNotes && (
                    <Card className="border-gray-200 bg-gray-50/50">
                      <CardContent className="p-6">
                        <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                          <AlertCircle className="w-5 h-5 text-gray-600" />
                          추가 안내사항
                        </h4>
                        <div className="bg-white p-4 rounded-lg border border-gray-200">
                          <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                            {campaign.content.additionalNotes}
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* 주의사항 */}
                  <Card className="border-yellow-200 bg-yellow-50/50">
                    <CardContent className="p-6">
                      <div className="flex items-start gap-3">
                        <AlertCircle className="w-6 h-6 text-yellow-600 flex-shrink-0 mt-0.5" />
                        <div>
                          <h4 className="font-semibold text-yellow-900 mb-3">
                            주의사항
                          </h4>
                          <ul className="space-y-2 text-sm text-yellow-800">
                            <li className="flex items-start gap-2">
                              <span className="text-yellow-600 font-bold">
                                •
                              </span>
                              허위 정보 작성 시 불이익이 있을 수 있습니다.
                            </li>
                            <li className="flex items-start gap-2">
                              <span className="text-yellow-600 font-bold">
                                •
                              </span>
                              캠페인 승인 후 취소 시 패널티가 부과됩니다.
                            </li>
                            <li className="flex items-start gap-2">
                              <span className="text-yellow-600 font-bold">
                                •
                              </span>
                              콘텐츠 제작 가이드라인을 반드시 준수해주세요.
                            </li>
                          </ul>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Floating CTA 버튼 */}
        {showFloatingCTA &&
          user?.type === "INFLUENCER" &&
          !campaign.hasApplied && (
            <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 z-50 animate-in slide-in-from-bottom-2">
              <Button
                className="px-8 py-4 text-lg font-semibold bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-2xl rounded-full border-2 border-white"
                onClick={() => setShowApplyModal(true)}
                disabled={
                  campaign.status !== "ACTIVE" ||
                  !isApplicationPeriodActive ||
                  (campaign._count?.applications || 0) >=
                    (campaign.target?.maxApplicants ||
                      campaign.maxApplicants ||
                      0)
                }
              >
                <Sparkles className="w-5 h-5 mr-2" />
                지원하기
              </Button>
            </div>
          )}
      </div>

      <CampaignApplyModal
        isOpen={showApplyModal}
        onClose={() => setShowApplyModal(false)}
        campaign={campaign}
        onSuccess={handleApplySuccess}
      />
    </PageLayout>
  );
}
