"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { AuthService } from "@/lib/auth";
import { apiGet, apiPost } from "@/lib/api/client";
import { logger } from "@/lib/logger/production-logger";
import {
  Search,
  Filter,
  Users,
  MessageCircle,
  Instagram,
  Youtube,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

interface Influencer {
  id: string;
  name: string;
  email: string;
  profile?: {
    profileImage?: string;
    bio?: string;
    instagram?: string;
    youtube?: string;
    instagramFollowers?: number;
    youtubeSubscribers?: number;
    averageEngagementRate?: number;
    categories?: string[];
  };
}

export default function BusinessInfluencersPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [influencers, setInfluencers] = useState<Influencer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showContactModal, setShowContactModal] = useState(false);
  const [selectedInfluencer, setSelectedInfluencer] = useState<Influencer | null>(null);

  // Contact Modal State
  const [contactData, setContactData] = useState({
    campaignTitle: "",
    message: "",
    budget: "",
    timeline: "",
  });
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        let currentUser = AuthService.getCurrentUser();
        
        if (!currentUser) {
          const storedUser = localStorage.getItem("user");
          if (!storedUser) {
            router.push("/login");
            return;
          }
          currentUser = JSON.parse(storedUser);
        }

        if (currentUser?.type?.toUpperCase() !== "BUSINESS" && currentUser?.type?.toUpperCase() !== "ADMIN") {
          router.push("/login");
          return;
        }

        setUser(currentUser);
        await fetchInfluencers();
      } catch (error) {
        logger.error("Auth check error:", error as Error);
        router.push("/login");
      }
    };

    checkAuth();
  }, []);

  const fetchInfluencers = async (page = 1) => {
    try {
      setLoading(true);
      
      const params = new URLSearchParams({
        page: page.toString(),
        limit: "12",
        ...(searchQuery && { search: searchQuery }),
        ...(selectedCategory && { category: selectedCategory }),
      });

      const response = await apiGet(`/api/users/influencers?${params}`);
      
      if (response.ok) {
        const data = await response.json();
        setInfluencers(data.influencers || []);
        setTotalPages(data.pagination?.totalPages || 1);
        setCurrentPage(page);
      } else {
        console.error("Failed to fetch influencers");
      }
    } catch (error) {
      logger.error("Influencers fetch error:", error as Error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setCurrentPage(1);
    fetchInfluencers(1);
  };

  const handleContactInfluencer = (influencer: Influencer) => {
    setSelectedInfluencer(influencer);
    setShowContactModal(true);
    setContactData({
      campaignTitle: "",
      message: "",
      budget: "",
      timeline: "",
    });
  };

  const sendCollaborationRequest = async () => {
    if (!selectedInfluencer) return;

    setIsLoading(true);
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        alert("로그인이 필요합니다.");
        router.push("/login");
        return;
      }

      const response = await fetch("/api/collaboration-requests", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify({
          influencerId: selectedInfluencer.id,
          campaignTitle: contactData.campaignTitle,
          message: contactData.message,
          budget: contactData.budget,
          timeline: contactData.timeline,
        }),
      });

      const result = await response.json();

      if (response.ok && result.success) {
        alert("협업 요청이 성공적으로 전송되었습니다!");
        setShowContactModal(false);
        setSelectedInfluencer(null);
      } else {
        alert(result.error || "협업 요청 전송에 실패했습니다.");
      }
    } catch (error) {
      console.error("Collaboration request error:", error);
      alert("협업 요청 전송 중 오류가 발생했습니다.");
    } finally {
      setIsLoading(false);
    }
  };

  const ContactModal = () => (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold">
              {selectedInfluencer?.name}님께 협업 제안
            </h2>
            <button
              onClick={() => setShowContactModal(false)}
              className="p-2 hover:bg-gray-100 rounded-lg"
            >
              ×
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          <div>
            <h3 className="text-lg font-semibold mb-4">캠페인 정보</h3>
            <input
              type="text"
              value={contactData.campaignTitle}
              onChange={(e) => setContactData({ ...contactData, campaignTitle: e.target.value })}
              className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
              placeholder="캠페인 제목을 입력해주세요"
            />
          </div>

          <div>
            <h3 className="text-lg font-semibold mb-4">메시지</h3>
            <textarea
              value={contactData.message}
              onChange={(e) => setContactData({ ...contactData, message: e.target.value })}
              rows={6}
              className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
              placeholder="캠페인에 대한 설명과 협업 제안 내용을 작성해주세요..."
            />
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <h3 className="text-lg font-semibold mb-4">예산</h3>
              <input
                type="text"
                value={contactData.budget}
                onChange={(e) => setContactData({ ...contactData, budget: e.target.value })}
                className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
                placeholder="₩1,000,000"
              />
            </div>
            <div>
              <h3 className="text-lg font-semibold mb-4">일정</h3>
              <input
                type="text"
                value={contactData.timeline}
                onChange={(e) => setContactData({ ...contactData, timeline: e.target.value })}
                className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
                placeholder="예: 7월 20일 ~ 8월 20일"
              />
            </div>
          </div>

          <div className="flex gap-4">
            <button
              onClick={() => setShowContactModal(false)}
              className="flex-1 px-6 py-3 border border-gray-300 rounded-lg font-medium hover:bg-gray-50"
            >
              취소
            </button>
            <button
              onClick={sendCollaborationRequest}
              disabled={isLoading || !contactData.campaignTitle || !contactData.message}
              className="flex-1 px-6 py-3 bg-cyan-600 text-white rounded-lg font-medium hover:bg-cyan-700 disabled:bg-gray-400"
            >
              {isLoading ? "전송 중..." : "협업 요청 보내기"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  if (!user) {
    return <div className="flex justify-center items-center h-screen">로딩 중...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">인플루언서 찾기</h1>
          <p className="text-gray-600">원하는 인플루언서를 찾아 협업을 제안해보세요</p>
        </div>

        {/* Search & Filter */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-8">
          <form onSubmit={handleSearch} className="flex gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="인플루언서 이름 또는 키워드로 검색"
                  className="w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-cyan-500"
                />
              </div>
            </div>
            <button
              type="submit"
              className="px-6 py-3 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700"
            >
              검색
            </button>
          </form>
        </div>

        {/* Influencers Grid */}
        {loading ? (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-600"></div>
          </div>
        ) : (
          <>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              {influencers.map((influencer) => (
                <div
                  key={influencer.id}
                  className="bg-white rounded-lg shadow-sm p-6 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-center mb-4">
                    <img
                      src={influencer.profile?.profileImage || "/default-avatar.png"}
                      alt={influencer.name}
                      className="w-16 h-16 rounded-full object-cover mr-4"
                    />
                    <div>
                      <h3 className="text-lg font-semibold">{influencer.name}</h3>
                      <p className="text-gray-600 text-sm">{influencer.email}</p>
                    </div>
                  </div>

                  {influencer.profile?.bio && (
                    <p className="text-gray-700 text-sm mb-4 line-clamp-3">
                      {influencer.profile.bio}
                    </p>
                  )}

                  <div className="flex items-center gap-4 mb-4 text-sm text-gray-600">
                    {influencer.profile?.instagram && (
                      <div className="flex items-center">
                        <Instagram className="w-4 h-4 mr-1" />
                        {(influencer.profile.instagramFollowers || 0).toLocaleString()}
                      </div>
                    )}
                    {influencer.profile?.youtube && (
                      <div className="flex items-center">
                        <Youtube className="w-4 h-4 mr-1" />
                        {(influencer.profile.youtubeSubscribers || 0).toLocaleString()}
                      </div>
                    )}
                  </div>

                  <button
                    onClick={() => handleContactInfluencer(influencer)}
                    className="w-full px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 inline mr-2" />
                    협업 제안하기
                  </button>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex justify-center items-center gap-2">
                <button
                  onClick={() => fetchInfluencers(currentPage - 1)}
                  disabled={currentPage <= 1}
                  className="p-2 rounded-lg border disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <span className="px-4 py-2">
                  {currentPage} / {totalPages}
                </span>
                <button
                  onClick={() => fetchInfluencers(currentPage + 1)}
                  disabled={currentPage >= totalPages}
                  className="p-2 rounded-lg border disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {showContactModal && <ContactModal />}
    </div>
  );
}