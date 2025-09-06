"use client";

import {
  useState,
  useEffect,
  lazy,
  Suspense,
  useCallback,
  useMemo,
} from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { apiGet } from "@/lib/api/client";
import AdminLayout from "@/components/admin/AdminLayout";
import { Loader2 } from "lucide-react";

import { logger } from '../../../lib/logger/production-logger';
// Lazy load heavy chart components to reduce initial bundle and memory usage
const ChartComponents = lazy(
  () => import("@/components/admin/analytics/ChartComponents"),
);

interface AnalyticsData {
  overview: {
    totalUsers: number;
    totalCampaigns: number;
    totalRevenue: number;
    totalSettlements: number;
    userGrowth: number;
    revenueGrowth: number;
  };
  userStats: {
    byType: Array<{ type: string; count: number }>;
    byMonth: Array<{ month: string; influencers: number; businesses: number }>;
  };
  campaignStats: {
    byStatus: Array<{ status: string; count: number }>;
    byCategory: Array<{ category: string; count: number }>;
    byMonth: Array<{ month: string; count: number; revenue: number }>;
  };
  revenueStats: {
    byMonth: Array<{
      month: string;
      revenue: number;
      settlements: number;
      profit: number;
    }>;
    byPaymentMethod: Array<{ method: string; amount: number }>;
  };
  topInfluencers: Array<{
    id: string;
    name: string;
    email: string;
    campaigns: number;
    earnings: number;
  }>;
  topCampaigns: Array<{
    id: string;
    title: string;
    business: string;
    revenue: number;
    applications: number;
  }>;
}

export default function AdminAnalyticsPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState("30days");
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);

  // Memoized auth check to prevent unnecessary re-renders
  const isAuthorized = useMemo(() => {
    return !authLoading && isAuthenticated && user?.type === "ADMIN";
  }, [authLoading, isAuthenticated, user?.type]);

  // Optimized fetch function with error handling and cleanup
  const fetchAnalytics = useCallback(async () => {
    if (!isAuthorized) return;

    try {
      setLoading(true);
      setError(null);

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s timeout

      const response = await apiGet(`/api/admin/analytics?range=${dateRange}`, {
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (response.ok) {
        const data = await response.json();
        setAnalyticsData(data);
      } else {
        setError("통계 데이터 조회 실패");
      }
    } catch (error: Error | unknown) {
      if (error.name === "AbortError") {
        setError("요청 시간이 초과되었습니다. 페이지를 새로고침해주세요.");
      } else {
        setError("통계 데이터 조회 중 오류가 발생했습니다.");
      }
      logger.error("Analytics fetch error:", error);
    } finally {
      setLoading(false);
    }
  }, [dateRange, isAuthorized]);

  // Auth redirect effect
  useEffect(() => {
    if (!authLoading && (!isAuthenticated || user?.type !== "ADMIN")) {
      router.push("/login");
      return;
    }
  }, [authLoading, isAuthenticated, user, router]);

  // Data fetching effect
  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  // Loading state
  if (authLoading || loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center h-96">
          <div className="flex flex-col items-center">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
            <p className="mt-4 text-sm text-gray-600">
              {authLoading ? "인증 확인 중..." : "통계 데이터 로딩 중..."}
            </p>
          </div>
        </div>
      </AdminLayout>
    );
  }

  // Error state
  if (error || !analyticsData) {
    return (
      <AdminLayout>
        <div className="text-center py-12">
          <div className="bg-red-50 border border-red-200 rounded-lg p-6 max-w-md mx-auto">
            <p className="text-red-800 mb-4">
              {error || "데이터를 불러올 수 없습니다."}
            </p>
            <button
              onClick={fetchAnalytics}
              className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
            >
              다시 시도
            </button>
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* 헤더 */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">통계 분석</h1>
            <p className="mt-2 text-gray-600">
              플랫폼의 전체 현황과 성과를 분석합니다.
            </p>
          </div>
          <div className="flex space-x-2">
            <button
              onClick={() => setDateRange("7days")}
              className={`px-4 py-2 text-sm rounded-md ${
                dateRange === "7days"
                  ? "bg-indigo-600 text-white"
                  : "bg-white text-gray-700 border border-gray-300 hover:bg-gray-50"
              }`}
            >
              7일
            </button>
            <button
              onClick={() => setDateRange("30days")}
              className={`px-4 py-2 text-sm rounded-md ${
                dateRange === "30days"
                  ? "bg-indigo-600 text-white"
                  : "bg-white text-gray-700 border border-gray-300 hover:bg-gray-50"
              }`}
            >
              30일
            </button>
            <button
              onClick={() => setDateRange("90days")}
              className={`px-4 py-2 text-sm rounded-md ${
                dateRange === "90days"
                  ? "bg-indigo-600 text-white"
                  : "bg-white text-gray-700 border border-gray-300 hover:bg-gray-50"
              }`}
            >
              90일
            </button>
            <button
              onClick={() => setDateRange("1year")}
              className={`px-4 py-2 text-sm rounded-md ${
                dateRange === "1year"
                  ? "bg-indigo-600 text-white"
                  : "bg-white text-gray-700 border border-gray-300 hover:bg-gray-50"
              }`}
            >
              1년
            </button>
          </div>
        </div>

        {/* 개요 카드 */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">총 사용자</p>
                <p className="text-2xl font-bold text-gray-900 mt-2">
                  {analyticsData.overview.totalUsers.toLocaleString()}
                </p>
                <p className="text-sm text-green-600 mt-1">
                  +{analyticsData.overview.userGrowth}% 증가
                </p>
              </div>
              <div className="p-3 bg-blue-100 rounded-full">
                <svg
                  className="w-8 h-8 text-blue-600"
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
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">총 캠페인</p>
                <p className="text-2xl font-bold text-gray-900 mt-2">
                  {analyticsData.overview.totalCampaigns.toLocaleString()}
                </p>
                <p className="text-sm text-gray-500 mt-1">진행중 캠페인</p>
              </div>
              <div className="p-3 bg-green-100 rounded-full">
                <svg
                  className="w-8 h-8 text-green-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z"
                  />
                </svg>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">총 매출</p>
                <p className="text-2xl font-bold text-gray-900 mt-2">
                  ₩{analyticsData.overview.totalRevenue.toLocaleString()}
                </p>
                <p className="text-sm text-green-600 mt-1">
                  +{analyticsData.overview.revenueGrowth}% 증가
                </p>
              </div>
              <div className="p-3 bg-yellow-100 rounded-full">
                <svg
                  className="w-8 h-8 text-yellow-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">총 정산</p>
                <p className="text-2xl font-bold text-gray-900 mt-2">
                  ₩{analyticsData.overview.totalSettlements.toLocaleString()}
                </p>
                <p className="text-sm text-gray-500 mt-1">인플루언서 정산</p>
              </div>
              <div className="p-3 bg-purple-100 rounded-full">
                <svg
                  className="w-8 h-8 text-purple-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z"
                  />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* 차트 섹션 - 지연 로딩으로 메모리 사용량 최적화 */}
        <Suspense
          fallback={
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="bg-white rounded-lg shadow p-6">
                  <div className="animate-pulse">
                    <div className="h-4 bg-gray-200 rounded mb-4"></div>
                    <div className="h-64 bg-gray-100 rounded"></div>
                  </div>
                </div>
              ))}
            </div>
          }
        >
          <ChartComponents data={analyticsData} />
        </Suspense>

        {/* 테이블 섹션 - 최적화된 렌더링 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
          {/* TOP 인플루언서 */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4">TOP 인플루언서</h2>
            <div className="space-y-3">
              {analyticsData.topInfluencers
                .slice(0, 5)
                .map((influencer, index) => (
                  <div
                    key={influencer.id}
                    className="flex items-center justify-between py-2 border-b last:border-b-0"
                  >
                    <div className="flex items-center">
                      <span className="text-lg font-bold text-gray-400 mr-3">
                        {index + 1}
                      </span>
                      <div>
                        <div className="font-medium text-sm">
                          {influencer.name}
                        </div>
                        <div className="text-xs text-gray-500">
                          {influencer.email}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-medium text-sm">
                        ₩{influencer.earnings.toLocaleString()}
                      </div>
                      <div className="text-xs text-gray-500">
                        {influencer.campaigns}개 캠페인
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </div>

          {/* TOP 캠페인 */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4">TOP 캠페인</h2>
            <div className="space-y-3">
              {analyticsData.topCampaigns.slice(0, 5).map((campaign, index) => (
                <div
                  key={campaign.id}
                  className="flex items-center justify-between py-2 border-b last:border-b-0"
                >
                  <div className="flex items-center">
                    <span className="text-lg font-bold text-gray-400 mr-3">
                      {index + 1}
                    </span>
                    <div>
                      <div className="font-medium text-sm">
                        {campaign.title}
                      </div>
                      <div className="text-xs text-gray-500">
                        {campaign.business}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-medium text-sm">
                      ₩{campaign.revenue.toLocaleString()}
                    </div>
                    <div className="text-xs text-gray-500">
                      {campaign.applications}개 지원
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
