import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Campaign, ApiResponse, PaginatedResponse } from "@/types/api";
import { performanceMonitor } from "@/lib/monitoring/performance";

// 쿼리 키 상수
export const CAMPAIGN_KEYS = {
  all: ["campaigns"] as const,
  lists: () => [...CAMPAIGN_KEYS.all, "list"] as const,
  list: (filters: unknown) => [...CAMPAIGN_KEYS.lists(), filters] as const,
  details: () => [...CAMPAIGN_KEYS.all, "detail"] as const,
  detail: (id: string) => [...CAMPAIGN_KEYS.details(), id] as const,
  likes: (id: string) => [...CAMPAIGN_KEYS.detail(id), "likes"] as const,
  applications: (id: string) =>
    [...CAMPAIGN_KEYS.detail(id), "applications"] as const,
};

// API 호출 함수들 (성능 모니터링 일시적으로 비활성화)
async function fetchCampaigns(params: URLSearchParams) {
  const response = await fetch(`/api/v2/campaigns?${params}`);
  if (!response.ok) throw new Error("Failed to fetch campaigns");
  return response.json();
}

async function fetchCampaignById(id: string) {
  const response = await fetch(`/api/v2/campaigns/${id}`);
  if (!response.ok) throw new Error("Failed to fetch campaign");
  return response.json();
}

async function toggleCampaignLike(id: string) {
  const token = localStorage.getItem("auth-token");
  const response = await fetch(`/api/v2/campaigns/${id}/like`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  if (!response.ok) throw new Error("Failed to toggle like");
  return response.json();
}

async function applyCampaign(id: string, data: unknown) {
  const token = localStorage.getItem("auth-token");
  const response = await fetch(`/api/v2/campaigns/${id}/apply`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error("Failed to apply");
  return response.json();
}

// 캠페인 목록 조회 훅
export function useCampaigns(filters?: {
  businessId?: string;
  category?: string;
  status?: string;
  platform?: string;
  search?: string;
  sortBy?: string;
  page?: number;
  limit?: number;
}) {
  const params = new URLSearchParams();

  if (filters) {
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        params.append(key, String(value));
      }
    });
  }

  return useQuery({
    queryKey: CAMPAIGN_KEYS.list(filters || {}),
    queryFn: () => fetchCampaigns(params),
    // 30초마다 자동 리페치
    refetchInterval: 30000,
  });
}

// 캠페인 상세 조회 훅
export function useCampaign(id: string) {
  return useQuery({
    queryKey: CAMPAIGN_KEYS.detail(id),
    queryFn: () => fetchCampaignById(id),
    enabled: !!id,
  });
}

// 캠페인 좋아요 토글 훅
export function useCampaignLike(campaignId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => toggleCampaignLike(campaignId),
    onMutate: async () => {
      // 낙관적 업데이트
      await queryClient.cancelQueries({
        queryKey: CAMPAIGN_KEYS.detail(campaignId),
      });

      const previousCampaign = queryClient.getQueryData(
        CAMPAIGN_KEYS.detail(campaignId),
      );

      queryClient.setQueryData(
        CAMPAIGN_KEYS.detail(campaignId),
        (old: unknown) => ({
          ...old,
          data: {
            ...old?.data,
            isLiked: !old?.data?.isLiked,
            stats: {
              ...old?.data?.stats,
              likes: old?.data?.isLiked
                ? (old?.data?.stats?.likes || 0) - 1
                : (old?.data?.stats?.likes || 0) + 1,
            },
          },
        }),
      );

      return { previousCampaign };
    },
    onError: (err, variables, context) => {
      // 에러시 롤백
      if (context?.previousCampaign) {
        queryClient.setQueryData(
          CAMPAIGN_KEYS.detail(campaignId),
          context.previousCampaign,
        );
      }
    },
    onSettled: () => {
      // 서버 데이터로 동기화
      queryClient.invalidateQueries({
        queryKey: CAMPAIGN_KEYS.detail(campaignId),
      });
      queryClient.invalidateQueries({ queryKey: CAMPAIGN_KEYS.lists() });
    },
  });
}

// 캠페인 지원 훅
export function useCampaignApply(campaignId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: unknown) => applyCampaign(campaignId, data),
    onSuccess: () => {
      // 캠페인 상세 및 목록 갱신
      queryClient.invalidateQueries({
        queryKey: CAMPAIGN_KEYS.detail(campaignId),
      });
      queryClient.invalidateQueries({ queryKey: CAMPAIGN_KEYS.lists() });

      // 성공 메시지
      alert("캠페인 지원이 완료되었습니다!");
    },
    onError: (error: Error | unknown) => {
      // 에러 메시지
      alert(error.message || "캠페인 지원에 실패했습니다.");
    },
  });
}

// 캠페인 프리페치 훅 (서버 사이드용)
export function usePrefetchCampaigns() {
  const queryClient = useQueryClient();

  return {
    prefetchList: (filters?: unknown) =>
      queryClient.prefetchQuery({
        queryKey: CAMPAIGN_KEYS.list(filters || {}),
        queryFn: () => fetchCampaigns(new URLSearchParams(filters)),
      }),
    prefetchDetail: (id: string) =>
      queryClient.prefetchQuery({
        queryKey: CAMPAIGN_KEYS.detail(id),
        queryFn: () => fetchCampaignById(id),
      }),
  };
}
