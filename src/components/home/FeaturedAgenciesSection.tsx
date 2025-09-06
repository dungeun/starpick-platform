"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import BusinessCard from "@/components/BusinessCard";
import { Building2, ExternalLink } from "lucide-react";
import { logger } from "@/lib/logger/production-logger";

interface AgencyData {
  id: number;
  companyName: string;
  description: string;
  profileImage?: string;
  coverImage?: string;
  website?: string;
  instagram?: string;
  youtube?: string;
  establishedDate?: string;
  employeeCount?: number;
  address?: string;
  yearsExperience?: number;
  isVerified: boolean;
  tags: string[];
}

interface FeaturedAgenciesSectionProps {
  data: {
    title?: string;
    subtitle?: string;
    limit?: number;
    viewMore?: string;
  };
}

const FeaturedAgenciesSection = ({ data }: FeaturedAgenciesSectionProps) => {
  const router = useRouter();
  const [agencies, setAgencies] = useState<AgencyData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // 한국어 텍스트 처리 함수
  const getText = (text: string | undefined, fallback = ""): string => {
    return text || fallback;
  };

  // 기획사 데이터 로드
  useEffect(() => {
    const fetchAgencies = async () => {
      try {
        setLoading(true);
        const response = await fetch(`/api/agencies?limit=${data.limit || 6}&sortBy=rating`);
        const result = await response.json();

        if (result.success) {
          // API 응답 구조에 맞게 데이터 매핑
          const mappedAgencies = (result.data || []).map((agency: any) => ({
            id: agency.id,
            companyName: agency.companyName,
            description: agency.description || "",
            profileImage: agency.logoUrl,
            website: agency.website,
            address: agency.officeAddress,
            isVerified: agency.verified,
            tags: agency.specialties || []
          }));
          setAgencies(mappedAgencies);
        } else {
          setError(result.error || "Failed to load agencies");
        }
      } catch (err) {
        logger.error("Error fetching agencies:", err);
        setError("Failed to load agencies");
      } finally {
        setLoading(false);
      }
    };

    fetchAgencies();
  }, [data.limit]);

  // 기획사 카드 클릭 핸들러
  const handleAgencyClick = (id: number) => {
    logger.info(`Agency clicked: ${id}`);
    router.push(`/agencies/${id}`);
  };

  // 번역 함수 (임시)
  const t = (key: string, fallback?: string) => {
    const translations: Record<string, string> = {
      "business.viewDetails": "상세보기",
      "agencies.viewAll": "모든 기획사 보기",
      "agencies.loading": "기획사를 불러오는 중...",
      "agencies.error": "기획사 정보를 불러올 수 없습니다.",
    };
    return translations[key] || fallback || key;
  };

  if (loading) {
    return (
      <div className="mb-12">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl lg:text-3xl font-bold text-gray-900 mb-2">
              {getText(data.title, "✨ 추천 기획사")}
            </h2>
            <p className="text-gray-600">
              {getText(data.subtitle, "검증된 전문 기획사를 만나보세요")}
            </p>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="h-24 bg-gray-200 animate-pulse"></div>
              <div className="p-4 pt-8 space-y-3">
                <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
                <div className="h-3 bg-gray-200 rounded animate-pulse"></div>
                <div className="h-3 bg-gray-200 rounded w-3/4 animate-pulse"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mb-12">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl lg:text-3xl font-bold text-gray-900 mb-2">
              {getText(data.title, "✨ 추천 기획사")}
            </h2>
            <p className="text-gray-600">
              {getText(data.subtitle, "검증된 전문 기획사를 만나보세요")}
            </p>
          </div>
        </div>
        
        <div className="text-center py-12 bg-gray-50 rounded-xl">
          <Building2 className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-500 mb-4">{t("agencies.error")}</p>
          <button
            onClick={() => window.location.reload()}
            className="text-blue-600 hover:text-blue-800 font-medium"
          >
            다시 시도
          </button>
        </div>
      </div>
    );
  }

  if (!agencies || agencies.length === 0) {
    return (
      <div className="mb-12">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl lg:text-3xl font-bold text-gray-900 mb-2">
              {getText(data.title, "✨ 추천 기획사")}
            </h2>
            <p className="text-gray-600">
              {getText(data.subtitle, "검증된 전문 기획사를 만나보세요")}
            </p>
          </div>
        </div>
        
        <div className="text-center py-12 bg-gray-50 rounded-xl">
          <Building2 className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-500">등록된 기획사가 없습니다.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mb-12">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl lg:text-3xl font-bold text-gray-900 mb-2">
            {getText(data.title, "✨ 추천 기획사")}
          </h2>
          <p className="text-gray-600">
            {getText(data.subtitle, "검증된 전문 기획사를 만나보세요")}
          </p>
        </div>
        
        <Link
          href="/agencies"
          className="hidden sm:flex items-center gap-2 text-blue-600 hover:text-blue-800 font-medium transition-colors"
        >
          {getText(data.viewMore, t("agencies.viewAll"))}
          <ExternalLink className="w-4 h-4" />
        </Link>
      </div>

      {/* 기획사 카드 그리드 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
        {agencies.map((agency, index) => (
          <BusinessCard
            key={agency.id}
            business={{
              id: agency.id,
              company_name: agency.companyName,
              description: agency.description,
              profile_image: agency.profileImage,
              cover_image: agency.coverImage,
              website: agency.website,
              instagram: agency.instagram,
              youtube: agency.youtube,
              established_date: agency.establishedDate,
              employee_count: agency.employeeCount,
              address: agency.address,
            }}
            index={index}
            onClick={handleAgencyClick}
            t={t}
          />
        ))}
      </div>

      {/* 모바일용 "더보기" 버튼 */}
      <div className="sm:hidden text-center">
        <Link
          href="/agencies"
          className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-800 font-medium transition-colors"
        >
          {getText(data.viewMore, t("agencies.viewAll"))}
          <ExternalLink className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
};

export default FeaturedAgenciesSection;