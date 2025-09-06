"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Search, Building2, MapPin, Star, ExternalLink, Filter, ArrowUpRight } from "lucide-react";
import { logger } from "@/lib/logger/production-logger";
import { EventRequestButton } from "@/components/ui/event-request-button";

interface Agency {
  id: string;
  companyName: string;
  description: string;
  officeAddress: string;
  logoUrl?: string;
  website?: string;
  verified: boolean;
  averageRating: number;
  totalRatings: number;
  specialties: string[];
  totalEvents: number;
  completedEvents: number;
  createdAt: string;
}

export default function AgenciesPage() {
  const [agencies, setAgencies] = useState<Agency[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRegion, setSelectedRegion] = useState("전국");
  const [sortBy, setSortBy] = useState("latest");

  useEffect(() => {
    const fetchAgencies = async () => {
      try {
        setLoading(true);
        const params = new URLSearchParams({
          search: searchQuery,
          region: selectedRegion === "전국" ? "" : selectedRegion,
          sortBy,
          limit: "20",
        });

        const response = await fetch(`/api/agencies?${params}`);
        const result = await response.json();

        if (result.success) {
          setAgencies(result.data || []);
        } else {
          logger.error("Failed to fetch agencies:", result.error);
        }
      } catch (error) {
        logger.error("Error fetching agencies:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchAgencies();
  }, [searchQuery, selectedRegion, sortBy]);

  const regions = ["전국", "서울", "경기", "인천", "부산", "대구", "광주", "대전", "울산", "강원", "충북", "충남", "전북", "전남", "경북", "경남", "제주"];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 헤더 섹션 */}
      <section className="bg-white border-b">
        <div className="container mx-auto px-4 sm:px-6 py-8">
          <div className="text-center mb-8">
            <h1 className="text-3xl lg:text-4xl font-bold text-gray-900 mb-4">
              🏢 전문 기획사
            </h1>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              검증된 전문 기획사와 함께 성공적인 이벤트를 만들어보세요
            </p>
          </div>

          {/* 검색 및 필터 */}
          <div className="max-w-4xl mx-auto">
            <div className="flex flex-col lg:flex-row gap-4 mb-6">
              {/* 검색바 */}
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  placeholder="기획사명, 서비스 분야로 검색..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* 지역 필터 */}
              <select
                value={selectedRegion}
                onChange={(e) => setSelectedRegion(e.target.value)}
                className="px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {regions.map((region) => (
                  <option key={region} value={region}>
                    {region}
                  </option>
                ))}
              </select>

              {/* 정렬 */}
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="latest">최신순</option>
                <option value="rating">평점순</option>
                <option value="verified">인증순</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* 기획사 목록 */}
      <section className="py-8">
        <div className="container mx-auto px-4 sm:px-6">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                  <div className="animate-pulse">
                    <div className="w-16 h-16 bg-gray-200 rounded-lg mb-4"></div>
                    <div className="h-4 bg-gray-200 rounded mb-2"></div>
                    <div className="h-3 bg-gray-200 rounded mb-4"></div>
                    <div className="h-3 bg-gray-200 rounded w-2/3"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : agencies.length === 0 ? (
            <div className="text-center py-16">
              <Building2 className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                검색 결과가 없습니다
              </h3>
              <p className="text-gray-600">다른 검색어나 필터를 사용해보세요.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {agencies.map((agency) => (
                <div
                  key={agency.id}
                  className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-lg transition-all duration-200"
                >
                  <div className="flex items-start justify-between mb-4">
                    <Link href={`/agencies/${agency.id}`} className="flex items-center space-x-3 flex-1 min-w-0">
                      <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                        {agency.logoUrl ? (
                          <img
                            src={agency.logoUrl}
                            alt={agency.companyName}
                            className="w-12 h-12 rounded-lg object-cover"
                          />
                        ) : (
                          <Building2 className="w-6 h-6 text-white" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-gray-900 truncate">
                          {agency.companyName}
                        </h3>
                        {agency.verified && (
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                            ✓ 인증업체
                          </span>
                        )}
                      </div>
                    </Link>
                    <ArrowUpRight className="w-4 h-4 text-gray-400" />
                  </div>

                  <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                    {agency.description || "전문 기획사입니다."}
                  </p>

                  {agency.officeAddress && (
                    <div className="flex items-center text-gray-500 text-sm mb-3">
                      <MapPin className="w-4 h-4 mr-1" />
                      <span className="truncate">{agency.officeAddress}</span>
                    </div>
                  )}

                  {agency.specialties && agency.specialties.length > 0 && (
                    <div className="flex flex-wrap gap-1 mb-4">
                      {agency.specialties.slice(0, 3).map((specialty, index) => (
                        <span
                          key={index}
                          className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded-full"
                        >
                          {specialty}
                        </span>
                      ))}
                      {agency.specialties.length > 3 && (
                        <span className="px-2 py-1 bg-gray-100 text-gray-500 text-xs rounded-full">
                          +{agency.specialties.length - 3}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-4 border-t border-gray-100 mb-4">
                    <div className="flex items-center space-x-4">
                      {agency.averageRating > 0 && (
                        <div className="flex items-center">
                          <Star className="w-4 h-4 text-yellow-400 fill-current" />
                          <span className="text-sm font-medium text-gray-900 ml-1">
                            {agency.averageRating.toFixed(1)}
                          </span>
                          <span className="text-sm text-gray-500 ml-1">
                            ({agency.totalRatings})
                          </span>
                        </div>
                      )}
                      {agency.completedEvents > 0 && (
                        <div className="text-sm text-gray-500">
                          완료 {agency.completedEvents}건
                        </div>
                      )}
                    </div>
                    {agency.website && (
                      <ExternalLink className="w-4 h-4 text-gray-400" />
                    )}
                  </div>
                  
                  {/* 행사 요청 버튼 */}
                  <EventRequestButton
                    agencyId={parseInt(agency.id)}
                    agencyName={agency.companyName}
                    agencyImage={agency.logoUrl}
                    onRequestSent={() => {
                      console.log(`행사 요청이 ${agency.companyName}에게 전송되었습니다.`);
                    }}
                  />
                </div>
              ))}
            </div>
          )}

          {/* 페이지네이션은 향후 구현 */}
        </div>
      </section>
    </div>
  );
}