"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { Star, Users, Calendar, MapPin, Search, Filter } from "lucide-react";
import { serviceConfig } from "@/config/service.config";

// StarPick 전용 타입 정의
interface Entertainer {
  id: string;
  stageName: string;
  category: string;
  profileImageUrl?: string;
  averageRating: number;
  ratingCount: number;
  performanceRegions: string[];
  priceRangeMin?: number;
  priceRangeMax?: number;
  verified: boolean;
  trustScore: number;
  totalApplications: number;
}

interface EventRequest {
  id: string;
  title: string;
  description: string;
  eventType: string;
  category: string;
  eventDate: string;
  location: string;
  budget?: number;
  budgetType: string;
  eventImageUrl?: string;
  status: string;
  viewCount: number;
}

interface Agency {
  id: string;
  companyName: string;
  profileImageUrl?: string;
  entertainersCount: number;
  successfulMatches: number;
  averageRating: number;
  verified: boolean;
}

interface StarPickHomePageProps {
  initialEntertainers?: Entertainer[];
  initialEventRequests?: EventRequest[];
  initialAgencies?: Agency[];
  staticTexts?: Record<string, string>;
}

export default function StarPickHomePage({
  initialEntertainers = [],
  initialEventRequests = [],
  initialAgencies = [],
  staticTexts = {}
}: StarPickHomePageProps) {
  const [entertainers] = useState<Entertainer[]>(initialEntertainers);
  const [eventRequests] = useState<EventRequest[]>(initialEventRequests);
  const [agencies] = useState<Agency[]>(initialAgencies);
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");

  // 카테고리별 연예인 필터링
  const filteredEntertainers = useMemo(() => {
    if (selectedCategory === "ALL") return entertainers;
    return entertainers.filter(e => e.category === selectedCategory);
  }, [entertainers, selectedCategory]);

  // 신뢰 배지 획득
  const getTrustBadge = (score: number) => {
    if (score >= 95) return serviceConfig.trustBadges.DIAMOND;
    if (score >= 90) return serviceConfig.trustBadges.GOLD;
    if (score >= 80) return serviceConfig.trustBadges.SILVER;
    if (score >= 70) return serviceConfig.trustBadges.BRONZE;
    return serviceConfig.trustBadges.NEW;
  };

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-blue-600 to-purple-600 text-white py-20">
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-5xl font-bold mb-6">
            {serviceConfig.text.title}
          </h1>
          <p className="text-xl mb-8 max-w-2xl mx-auto">
            {serviceConfig.text.description}
          </p>
          <div className="flex justify-center gap-4 mb-12">
            <Link
              href="/entertainers"
              className="bg-white text-blue-600 px-8 py-3 rounded-lg font-semibold hover:bg-gray-100 transition-colors"
            >
              연예인 찾기
            </Link>
            <Link
              href="/event-requests/new"
              className="bg-blue-700 border border-blue-500 px-8 py-3 rounded-lg font-semibold hover:bg-blue-800 transition-colors"
            >
              행사 의뢰하기
            </Link>
          </div>
          
          {/* 통계 */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            <div className="text-center">
              <div className="text-3xl font-bold mb-2">{entertainers.length}+</div>
              <div className="text-blue-200">등록된 연예인</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold mb-2">{agencies.length}+</div>
              <div className="text-blue-200">파트너 기획사</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold mb-2">
                {agencies.reduce((sum, agency) => sum + agency.successfulMatches, 0)}+
              </div>
              <div className="text-blue-200">성공한 매칭</div>
            </div>
          </div>
        </div>
      </section>

      {/* 카테고리 섹션 */}
      <section className="py-16 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              연예인 카테고리
            </h2>
            <p className="text-gray-600">
              다양한 분야의 전문 연예인들을 만나보세요
            </p>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 mb-8">
            <button
              onClick={() => setSelectedCategory("ALL")}
              className={`p-4 rounded-lg border-2 transition-colors ${
                selectedCategory === "ALL"
                  ? "border-blue-500 bg-blue-50 text-blue-600"
                  : "border-gray-200 hover:border-gray-300"
              }`}
            >
              <div className="text-2xl mb-2">⭐</div>
              <div className="font-medium">전체</div>
            </button>
            {Object.entries(serviceConfig.categories).map(([key, category]) => (
              <button
                key={key}
                onClick={() => setSelectedCategory(key)}
                className={`p-4 rounded-lg border-2 transition-colors ${
                  selectedCategory === key
                    ? "border-blue-500 bg-blue-50 text-blue-600"
                    : "border-gray-200 hover:border-gray-300"
                }`}
              >
                <div className="text-2xl mb-2">{category.icon}</div>
                <div className="font-medium">{category.label}</div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 인기 연예인 섹션 */}
      <section className="py-16 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="flex justify-between items-center mb-12">
            <div>
              <h2 className="text-3xl font-bold text-gray-900 mb-4">
                인기 연예인
              </h2>
              <p className="text-gray-600">
                높은 평점과 풍부한 경험을 가진 연예인들
              </p>
            </div>
            <Link
              href="/entertainers"
              className="text-blue-600 hover:text-blue-700 font-medium"
            >
              전체 보기 →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredEntertainers.slice(0, 8).map((entertainer) => {
              const badge = getTrustBadge(entertainer.trustScore);
              return (
                <Link
                  key={entertainer.id}
                  href={`/entertainers/${entertainer.id}`}
                  className="bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow p-6 group"
                >
                  <div className="text-center">
                    <div className="w-20 h-20 bg-gray-200 rounded-full mx-auto mb-4 overflow-hidden">
                      {entertainer.profileImageUrl ? (
                        <Image
                          src={entertainer.profileImageUrl}
                          alt={entertainer.stageName}
                          width={80}
                          height={80}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-400">
                          <Users className="w-8 h-8" />
                        </div>
                      )}
                    </div>
                    
                    <h3 className="font-bold text-lg mb-1 group-hover:text-blue-600">
                      {entertainer.stageName}
                    </h3>
                    
                    <div className="text-sm text-gray-500 mb-2">
                      {serviceConfig.categories[entertainer.category as keyof typeof serviceConfig.categories]?.label || entertainer.category}
                    </div>
                    
                    <div className="flex items-center justify-center gap-1 mb-2">
                      <Star className="w-4 h-4 text-yellow-400 fill-current" />
                      <span className="text-sm font-medium">
                        {entertainer.averageRating.toFixed(1)}
                      </span>
                      <span className="text-xs text-gray-400">
                        ({entertainer.ratingCount}개)
                      </span>
                    </div>
                    
                    <div className="text-xs mb-2" style={{ color: badge.color }}>
                      {badge.label}
                    </div>
                    
                    {entertainer.verified && (
                      <div className="text-xs text-green-600 mb-2">
                        ✓ 인증 완료
                      </div>
                    )}
                    
                    <div className="text-xs text-gray-500">
                      총 {entertainer.totalApplications}건 지원
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 최신 행사 의뢰 섹션 */}
      <section className="py-16 bg-white">
        <div className="container mx-auto px-4">
          <div className="flex justify-between items-center mb-12">
            <div>
              <h2 className="text-3xl font-bold text-gray-900 mb-4">
                최신 행사 의뢰
              </h2>
              <p className="text-gray-600">
                새로 등록된 행사 의뢰를 확인해보세요
              </p>
            </div>
            <Link
              href="/event-requests"
              className="text-blue-600 hover:text-blue-700 font-medium"
            >
              전체 보기 →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {eventRequests.slice(0, 6).map((request) => (
              <Link
                key={request.id}
                href={`/event-requests/${request.id}`}
                className="bg-white border border-gray-200 rounded-lg hover:shadow-md transition-shadow p-6 group"
              >
                <div className="mb-4">
                  {request.eventImageUrl && (
                    <div className="w-full h-32 bg-gray-200 rounded-lg mb-4 overflow-hidden">
                      <Image
                        src={request.eventImageUrl}
                        alt={request.title}
                        width={300}
                        height={128}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  
                  <h3 className="font-bold text-lg mb-2 group-hover:text-blue-600 line-clamp-1">
                    {request.title}
                  </h3>
                  
                  <p className="text-gray-600 text-sm mb-3 line-clamp-2">
                    {request.description}
                  </p>
                  
                  <div className="flex items-center gap-4 text-xs text-gray-500">
                    <div className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {new Date(request.eventDate).toLocaleDateString('ko-KR')}
                    </div>
                    <div className="flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {request.location}
                    </div>
                  </div>
                  
                  <div className="mt-3 flex justify-between items-center">
                    <div className="text-sm">
                      <span className="text-gray-500">예산: </span>
                      {request.budget 
                        ? `${request.budget.toLocaleString()}원`
                        : request.budgetType
                      }
                    </div>
                    <div className="text-xs text-gray-400">
                      조회 {request.viewCount}회
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 우수 기획사 섹션 */}
      <section className="py-16 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              파트너 기획사
            </h2>
            <p className="text-gray-600">
              신뢰할 수 있는 검증된 기획사들과 함께합니다
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {agencies.slice(0, 8).map((agency) => (
              <div
                key={agency.id}
                className="bg-white rounded-lg shadow-sm p-6 text-center"
              >
                <div className="w-16 h-16 bg-gray-200 rounded-full mx-auto mb-4 overflow-hidden">
                  {agency.profileImageUrl ? (
                    <Image
                      src={agency.profileImageUrl}
                      alt={agency.companyName}
                      width={64}
                      height={64}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-400">
                      <Users className="w-6 h-6" />
                    </div>
                  )}
                </div>
                
                <h3 className="font-bold text-lg mb-2">
                  {agency.companyName}
                </h3>
                
                {agency.verified && (
                  <div className="text-xs text-green-600 mb-2">
                    ✓ 인증 기획사
                  </div>
                )}
                
                <div className="text-sm text-gray-600 mb-2">
                  소속 연예인 {agency.entertainersCount}명
                </div>
                
                <div className="flex items-center justify-center gap-1 mb-2">
                  <Star className="w-4 h-4 text-yellow-400 fill-current" />
                  <span className="text-sm font-medium">
                    {agency.averageRating.toFixed(1)}
                  </span>
                </div>
                
                <div className="text-xs text-gray-500">
                  성공 매칭 {agency.successfulMatches}건
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}