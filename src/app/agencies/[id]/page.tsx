"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { 
  Building2, 
  MapPin, 
  Star, 
  ExternalLink, 
  Phone, 
  Mail, 
  Calendar,
  Users,
  TrendingUp,
  ChevronLeft,
  Play,
  Image as ImageIcon,
  LayoutGrid,
  List,
  Heart,
  Share2,
  MessageCircle,
  Lock
} from "lucide-react";
import { logger } from "@/lib/logger/production-logger";
import { EventRequestButton } from "@/components/ui/event-request-button";

interface Agency {
  id: string;
  companyName: string;
  description: string;
  officeAddress: string;
  logoUrl?: string;
  website?: string;
  phone?: string;
  businessNumber?: string;
  representative?: string;
  verified: boolean;
  averageRating: number;
  totalRatings: number;
  specialties: string[];
  totalEvents: number;
  completedEvents: number;
  verifiedAt?: string;
  verifiedBy?: string;
  trustScore?: number;
  createdAt: string;
  updatedAt: string;
}

interface PortfolioMedia {
  id: string;
  type: 'image' | 'video';
  url: string;
  thumbnailUrl?: string;
  title?: string;
  description?: string;
  createdAt: string;
}

export default function AgencyDetailPage() {
  const params = useParams();
  const router = useRouter();
  const agencyId = params.id as string;

  const [agency, setAgency] = useState<Agency | null>(null);
  const [portfolio, setPortfolio] = useState<PortfolioMedia[]>([]);
  const [loading, setLoading] = useState(true);
  const [portfolioLoading, setPortfolioLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [selectedTab, setSelectedTab] = useState('overview');

  useEffect(() => {
    const fetchAgency = async () => {
      try {
        setLoading(true);
        const response = await fetch(`/api/agencies/${agencyId}`);
        const result = await response.json();

        if (result.success && result.data) {
          setAgency(result.data);
        } else {
          logger.error("Agency not found:", result.error);
          // 404 페이지로 리다이렉트 또는 에러 처리
        }
      } catch (error) {
        logger.error("Error fetching agency:", error);
      } finally {
        setLoading(false);
      }
    };

    const fetchPortfolio = async () => {
      try {
        setPortfolioLoading(true);
        // 임시 데이터 - 실제로는 API에서 가져와야 함
        const mockPortfolio: PortfolioMedia[] = [
          {
            id: '1',
            type: 'image',
            url: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800',
            title: '브랜드 이벤트 기획',
            description: '대형 브랜드 런칭 이벤트 성공사례',
            createdAt: '2024-01-15',
          },
          {
            id: '2',
            type: 'image', 
            url: 'https://images.unsplash.com/photo-1511578314322-379afb476865?w=800',
            title: '콘서트 기획',
            description: '아티스트 콘서트 완벽 기획',
            createdAt: '2024-01-10',
          },
          {
            id: '3',
            type: 'video',
            url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
            thumbnailUrl: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=800',
            title: '이벤트 하이라이트',
            description: '성공적인 이벤트 진행 영상',
            createdAt: '2024-01-05',
          },
          {
            id: '4',
            type: 'image',
            url: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=800',
            title: '전시회 기획',
            description: '문화 전시회 기획 및 운영',
            createdAt: '2023-12-20',
          },
          {
            id: '5',
            type: 'image',
            url: 'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?w=800',
            title: '페스티벌 기획',
            description: '야외 음악 페스티벌 성공 사례',
            createdAt: '2023-12-15',
          },
          {
            id: '6',
            type: 'image',
            url: 'https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?w=800',
            title: '기업 행사',
            description: '대기업 창립 기념 행사',
            createdAt: '2023-12-10',
          },
        ];
        
        setPortfolio(mockPortfolio);
      } catch (error) {
        logger.error("Error fetching portfolio:", error);
      } finally {
        setPortfolioLoading(false);
      }
    };

    if (agencyId) {
      fetchAgency();
      fetchPortfolio();
    }
  }, [agencyId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto px-4 py-8">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/4 mb-6"></div>
            <div className="bg-white rounded-xl p-8 mb-6">
              <div className="flex items-start space-x-6">
                <div className="w-24 h-24 bg-gray-200 rounded-xl"></div>
                <div className="flex-1">
                  <div className="h-6 bg-gray-200 rounded w-1/2 mb-2"></div>
                  <div className="h-4 bg-gray-200 rounded w-1/3 mb-4"></div>
                  <div className="h-4 bg-gray-200 rounded w-full mb-2"></div>
                  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!agency) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Building2 className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            기획사를 찾을 수 없습니다
          </h2>
          <p className="text-gray-600 mb-4">
            요청하신 기획사 정보가 존재하지 않습니다.
          </p>
          <Link
            href="/agencies"
            className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            기획사 목록으로
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 뒤로가기 버튼 */}
      <div className="bg-white border-b">
        <div className="max-w-[1450px] mx-auto px-4 py-4">
          <button
            onClick={() => router.back()}
            className="flex items-center text-gray-600 hover:text-gray-900"
          >
            <ChevronLeft className="w-5 h-5 mr-1" />
            뒤로가기
          </button>
        </div>
      </div>

      <div className="max-w-[1450px] mx-auto px-4 py-8">
        {/* 기획사 기본 정보 */}
        <div className="bg-white rounded-xl shadow-sm p-8 mb-6">
          <div className="flex flex-col lg:flex-row lg:items-start space-y-6 lg:space-y-0 lg:space-x-8">
            {/* 로고 */}
            <div className="flex-shrink-0">
              <div className="w-24 h-24 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
                {agency.logoUrl ? (
                  <img
                    src={agency.logoUrl}
                    alt={agency.companyName}
                    className="w-24 h-24 rounded-xl object-cover"
                  />
                ) : (
                  <Building2 className="w-12 h-12 text-white" />
                )}
              </div>
            </div>

            {/* 기본 정보 */}
            <div className="flex-1 min-w-0">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4">
                <div className="flex items-center space-x-3 mb-2 sm:mb-0">
                  <h1 className="text-2xl lg:text-3xl font-bold text-gray-900">
                    {agency.companyName}
                  </h1>
                  {agency.verified && (
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
                      ✓ 인증업체
                    </span>
                  )}
                </div>
                <div className="flex items-center space-x-2">
                  <button className="p-2 text-gray-400 hover:text-red-500 rounded-lg hover:bg-gray-100">
                    <Heart className="w-5 h-5" />
                  </button>
                  <button className="p-2 text-gray-400 hover:text-blue-500 rounded-lg hover:bg-gray-100">
                    <Share2 className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <p className="text-gray-600 mb-4 leading-relaxed">
                {agency.description || "전문 기획사입니다."}
              </p>

              {/* 기본 정보 그리드 */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <div className="flex items-center text-gray-500">
                  <MapPin className="w-4 h-4 mr-2 flex-shrink-0" />
                  <div className="flex items-center">
                    <Lock className="w-3 h-3 mr-1" />
                    <span className="text-sm">섭외 이후 공개</span>
                  </div>
                </div>
                
                <div className="flex items-center text-gray-500">
                  <Phone className="w-4 h-4 mr-2 flex-shrink-0" />
                  <div className="flex items-center">
                    <Lock className="w-3 h-3 mr-1" />
                    <span className="text-sm">섭외 이후 공개</span>
                  </div>
                </div>

                {agency.averageRating && Number(agency.averageRating) > 0 && (
                  <div className="flex items-center">
                    <Star className="w-4 h-4 text-yellow-400 fill-current mr-2" />
                    <span className="text-sm font-medium text-gray-900">
                      {Number(agency.averageRating).toFixed(1)}
                    </span>
                    <span className="text-sm text-gray-500 ml-1">
                      ({agency.totalRatings || 0}개)
                    </span>
                  </div>
                )}

                {agency.completedEvents > 0 && (
                  <div className="flex items-center text-gray-600">
                    <TrendingUp className="w-4 h-4 mr-2 flex-shrink-0" />
                    <span className="text-sm">완료 {agency.completedEvents}건</span>
                  </div>
                )}
              </div>

              {/* 전문 분야 */}
              {agency.specialties && agency.specialties.length > 0 && (
                <div className="mb-6">
                  <h3 className="text-sm font-medium text-gray-900 mb-2">전문 분야</h3>
                  <div className="flex flex-wrap gap-2">
                    {agency.specialties.map((specialty, index) => (
                      <span
                        key={index}
                        className="px-3 py-1 bg-blue-100 text-blue-800 text-sm rounded-full"
                      >
                        {specialty}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* CTA 버튼들 */}
              <div className="flex flex-col sm:flex-row gap-3">
                <EventRequestButton 
                  agencyId={Number(agency.id)}
                  agencyName={agency.companyName}
                  agencyImage={agency.logoUrl}
                />
                {agency.website && (
                  <a
                    href={agency.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center px-6 py-3 border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 font-medium"
                  >
                    <ExternalLink className="w-4 h-4 mr-2" />
                    웹사이트 방문
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* 탭 네비게이션 */}
        <div className="bg-white rounded-xl shadow-sm mb-6">
          <div className="border-b border-gray-200">
            <nav className="flex space-x-8 px-8">
              <button
                onClick={() => setSelectedTab('overview')}
                className={`py-4 border-b-2 font-medium text-sm transition-colors ${
                  selectedTab === 'overview'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                개요
              </button>
              <button
                onClick={() => setSelectedTab('portfolio')}
                className={`py-4 border-b-2 font-medium text-sm transition-colors ${
                  selectedTab === 'portfolio'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                포트폴리오
              </button>
              <button
                onClick={() => setSelectedTab('reviews')}
                className={`py-4 border-b-2 font-medium text-sm transition-colors ${
                  selectedTab === 'reviews'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                리뷰
              </button>
            </nav>
          </div>

          <div className="p-8">
            {selectedTab === 'overview' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">
                    기획사 소개
                  </h3>
                  <p className="text-gray-600 leading-relaxed">
                    {agency.description || "상세한 소개 정보가 준비 중입니다."}
                  </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div>
                    <h4 className="font-medium text-gray-900 mb-3">기본 정보</h4>
                    <div className="space-y-2">
                      {agency.representative && (
                        <div className="flex justify-between">
                          <span className="text-gray-500">대표자</span>
                          <span className="text-gray-900">{agency.representative}</span>
                        </div>
                      )}
                      {agency.businessNumber && (
                        <div className="flex justify-between">
                          <span className="text-gray-500">사업자번호</span>
                          <span className="text-gray-900">{agency.businessNumber}</span>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span className="text-gray-500">등록일</span>
                        <span className="text-gray-900">
                          {new Date(agency.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h4 className="font-medium text-gray-900 mb-3">활동 통계</h4>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-gray-500">총 프로젝트</span>
                        <span className="text-gray-900">{agency.totalEvents}건</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">완료 프로젝트</span>
                        <span className="text-gray-900">{agency.completedEvents}건</span>
                      </div>
                      {agency.averageRating > 0 && (
                        <div className="flex justify-between">
                          <span className="text-gray-500">평점</span>
                          <span className="text-gray-900">{agency.averageRating.toFixed(1)}/5.0</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {selectedTab === 'portfolio' && (
              <div>
                {/* 포트폴리오 헤더 */}
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-semibold text-gray-900">
                    포트폴리오
                  </h3>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => setViewMode('grid')}
                      className={`p-2 rounded-lg ${
                        viewMode === 'grid' 
                          ? 'bg-blue-100 text-blue-600' 
                          : 'text-gray-400 hover:text-gray-600'
                      }`}
                    >
                      <LayoutGrid className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setViewMode('list')}
                      className={`p-2 rounded-lg ${
                        viewMode === 'list' 
                          ? 'bg-blue-100 text-blue-600' 
                          : 'text-gray-400 hover:text-gray-600'
                      }`}
                    >
                      <List className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* 포트폴리오 그리드 - Instagram 스타일 */}
                {portfolioLoading ? (
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    {[...Array(6)].map((_, i) => (
                      <div key={i} className="aspect-square bg-gray-200 rounded-lg animate-pulse"></div>
                    ))}
                  </div>
                ) : portfolio.length === 0 ? (
                  <div className="text-center py-12">
                    <ImageIcon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500">포트폴리오가 준비 중입니다.</p>
                  </div>
                ) : (
                  <div className={viewMode === 'grid' 
                    ? "grid grid-cols-2 md:grid-cols-3 gap-4" 
                    : "space-y-4"
                  }>
                    {portfolio.map((item) => (
                      <div
                        key={item.id}
                        className={viewMode === 'grid' 
                          ? "group relative aspect-square rounded-lg overflow-hidden cursor-pointer"
                          : "flex items-center space-x-4 p-4 border border-gray-200 rounded-lg hover:bg-gray-50"
                        }
                      >
                        <div className={viewMode === 'grid' ? "relative w-full h-full" : "flex-shrink-0"}>
                          <img
                            src={item.type === 'video' ? item.thumbnailUrl || item.url : item.url}
                            alt={item.title || '포트폴리오'}
                            className={viewMode === 'grid' 
                              ? "w-full h-full object-cover transition-transform group-hover:scale-105"
                              : "w-20 h-20 object-cover rounded-lg"
                            }
                          />
                          {item.type === 'video' && viewMode === 'grid' && (
                            <div className="absolute inset-0 flex items-center justify-center">
                              <div className="w-12 h-12 bg-black bg-opacity-50 rounded-full flex items-center justify-center">
                                <Play className="w-6 h-6 text-white ml-1" />
                              </div>
                            </div>
                          )}
                        </div>
                        
                        {viewMode === 'grid' ? (
                          <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-all flex items-end justify-start p-4">
                            <div className="text-white opacity-0 group-hover:opacity-100 transition-opacity">
                              <h4 className="font-medium text-sm mb-1">{item.title}</h4>
                              <p className="text-xs opacity-90">{item.description}</p>
                            </div>
                          </div>
                        ) : (
                          <div className="flex-1 min-w-0">
                            <h4 className="font-medium text-gray-900 mb-1">{item.title}</h4>
                            <p className="text-sm text-gray-600 mb-2">{item.description}</p>
                            <div className="flex items-center justify-between">
                              <span className="text-xs text-gray-500">
                                {new Date(item.createdAt).toLocaleDateString()}
                              </span>
                              {item.type === 'video' && (
                                <Play className="w-4 h-4 text-gray-400" />
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {selectedTab === 'reviews' && (
              <div className="text-center py-12">
                <Star className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">리뷰 기능이 준비 중입니다.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}