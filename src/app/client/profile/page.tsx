"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useRouter } from "next/navigation";
// import Image from "next/image"; // placeholder URL 문제로 일시적으로 비활성화
import Link from "next/link";
import { logger } from "@/lib/logger/production-logger";

interface MediaItem {
  id: string;
  type: "image" | "video";
  url: string;
  thumbnailUrl?: string;
  title?: string;
  description?: string;
  createdAt: string;
  viewCount?: number;
  likeCount?: number;
}

interface ProfileData {
  id: string;
  companyName: string;
  businessNumber: string;
  description?: string;
  profileImage?: string;
  coverImage?: string;
  website?: string;
  instagram?: string;
  youtube?: string;
  address?: string;
  phone?: string;
  email?: string;
  establishedDate?: string;
  employeeCount?: number;
  mediaItems?: MediaItem[];
  stats?: {
    totalProjects: number;
    activeProjects: number;
    completedProjects: number;
    totalViews: number;
  };
}

export default function ClientProfilePage() {
  const { user, isAuthenticated, authLoading } = useAuth();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"gallery" | "videos">("gallery");
  const [profileData, setProfileData] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [selectedMedia, setSelectedMedia] = useState<MediaItem | null>(null);

  useEffect(() => {
    if (!authLoading && (!isAuthenticated || user?.type !== "CLIENT")) {
      router.push("/login");
    }
  }, [authLoading, isAuthenticated, user, router]);

  useEffect(() => {
    if (user?.type === "CLIENT") {
      fetchProfileData();
      fetchMediaItems("gallery");
    }
  }, [user]);

  const fetchProfileData = async () => {
    try {
      const response = await fetch("/api/client/profile", {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setProfileData(data);
      }
    } catch (error) {
      logger.error("프로필 데이터 로드 실패:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMediaItems = async (type: "gallery" | "videos") => {
    try {
      const response = await fetch(`/api/client/media?type=${type}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setMediaItems(data.items || []);
      }
    } catch (error) {
      logger.error("미디어 아이템 로드 실패:", error);
    }
  };

  useEffect(() => {
    if (user?.type === "CLIENT") {
      fetchMediaItems(activeTab);
    }
  }, [activeTab, user]);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }
  
  if (!isAuthenticated && !authLoading) {
    return null; // 로그인 페이지로 리다이렉트 중
  }

  const mockProfileData: ProfileData = profileData || {
    id: user?.id || "1",
    companyName: user?.name || "스타이벤트",
    businessNumber: "123-45-67890",
    description: "최고의 이벤트를 만들어드립니다. 10년 이상의 경험과 노하우로 성공적인 행사를 보장합니다.",
    profileImage: "https://via.placeholder.com/150",
    coverImage: "https://via.placeholder.com/1200x300",
    website: "https://starevent.co.kr",
    instagram: "@starevent_official",
    youtube: "StarEvent Channel",
    address: "서울시 강남구 테헤란로 123",
    phone: "02-1234-5678",
    email: user?.email || "contact@starevent.co.kr",
    establishedDate: "2015-03-15",
    employeeCount: 25,
    stats: {
      totalProjects: 127,
      activeProjects: 8,
      completedProjects: 119,
      totalViews: 45230,
    }
  };

  const mockGalleryItems: MediaItem[] = [
    { id: "1", type: "image", url: "https://via.placeholder.com/400x400", title: "기업 행사", createdAt: "2024-01-15", viewCount: 1234, likeCount: 89 },
    { id: "2", type: "image", url: "https://via.placeholder.com/400x400", title: "웨딩 이벤트", createdAt: "2024-01-20", viewCount: 2341, likeCount: 156 },
    { id: "3", type: "image", url: "https://via.placeholder.com/400x400", title: "컨퍼런스", createdAt: "2024-02-01", viewCount: 987, likeCount: 67 },
    { id: "4", type: "image", url: "https://via.placeholder.com/400x400", title: "전시회", createdAt: "2024-02-15", viewCount: 3456, likeCount: 234 },
    { id: "5", type: "image", url: "https://via.placeholder.com/400x400", title: "론칭 파티", createdAt: "2024-03-01", viewCount: 2345, likeCount: 178 },
    { id: "6", type: "image", url: "https://via.placeholder.com/400x400", title: "페스티벌", createdAt: "2024-03-10", viewCount: 5678, likeCount: 456 },
  ];

  const mockVideoItems: MediaItem[] = [
    { 
      id: "v1", 
      type: "video", 
      url: "https://www.youtube.com/embed/dQw4w9WgXcQ", 
      thumbnailUrl: "https://via.placeholder.com/400x600",
      title: "2024 신년 행사 하이라이트", 
      createdAt: "2024-01-05", 
      viewCount: 12340, 
      likeCount: 890 
    },
    { 
      id: "v2", 
      type: "video", 
      url: "https://www.youtube.com/embed/dQw4w9WgXcQ", 
      thumbnailUrl: "https://via.placeholder.com/400x600",
      title: "기업 세미나 현장", 
      createdAt: "2024-02-10", 
      viewCount: 8765, 
      likeCount: 543 
    },
    { 
      id: "v3", 
      type: "video", 
      url: "https://www.youtube.com/embed/dQw4w9WgXcQ", 
      thumbnailUrl: "https://via.placeholder.com/400x600",
      title: "웨딩 이벤트 스케치", 
      createdAt: "2024-03-15", 
      viewCount: 23456, 
      likeCount: 1234 
    },
  ];

  const displayMediaItems = activeTab === "gallery" 
    ? (mediaItems.length > 0 ? mediaItems.filter(item => item.type === "image") : mockGalleryItems)
    : (mediaItems.length > 0 ? mediaItems.filter(item => item.type === "video") : mockVideoItems);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 커버 이미지 */}
      <div className="relative h-64 md:h-80 bg-gradient-to-r from-indigo-500 to-purple-600">
        {mockProfileData.coverImage && (
          <img
            src={mockProfileData.coverImage}
            alt="Cover"
            className="w-full h-full object-cover"
          />
        )}
      </div>

      {/* 프로필 헤더 */}
      <div className="max-w-6xl mx-auto px-4 -mt-20 relative z-10">
        <div className="bg-white rounded-lg shadow-lg p-6">
          <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
            {/* 프로필 이미지 */}
            <div className="relative w-32 h-32 md:w-40 md:h-40 rounded-full border-4 border-white shadow-lg overflow-hidden bg-gray-200">
              {mockProfileData.profileImage ? (
                <img
                  src={mockProfileData.profileImage}
                  alt={mockProfileData.companyName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-4xl font-bold text-gray-500">
                  {mockProfileData.companyName.substring(0, 2)}
                </div>
              )}
            </div>

            {/* 프로필 정보 */}
            <div className="flex-1">
              <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
                {mockProfileData.companyName}
              </h1>
              <p className="text-gray-600 mt-2">{mockProfileData.description}</p>
              
              {/* 통계 */}
              <div className="flex flex-wrap gap-6 mt-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-gray-900">
                    {mockProfileData.stats?.totalProjects || 0}
                  </div>
                  <div className="text-sm text-gray-600">전체 프로젝트</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">
                    {mockProfileData.stats?.activeProjects || 0}
                  </div>
                  <div className="text-sm text-gray-600">진행중</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">
                    {mockProfileData.stats?.completedProjects || 0}
                  </div>
                  <div className="text-sm text-gray-600">완료</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-purple-600">
                    {mockProfileData.stats?.totalViews?.toLocaleString() || 0}
                  </div>
                  <div className="text-sm text-gray-600">조회수</div>
                </div>
              </div>

              {/* 연락처 정보 */}
              <div className="flex flex-wrap gap-4 mt-4 text-sm text-gray-600">
                {mockProfileData.website && (
                  <a href={mockProfileData.website} target="_blank" rel="noopener noreferrer" 
                     className="hover:text-indigo-600">
                    🌐 {mockProfileData.website}
                  </a>
                )}
                {mockProfileData.instagram && (
                  <span>📷 {mockProfileData.instagram}</span>
                )}
                {mockProfileData.youtube && (
                  <span>📺 {mockProfileData.youtube}</span>
                )}
                {mockProfileData.email && (
                  <span>✉️ {mockProfileData.email}</span>
                )}
              </div>
            </div>

            {/* 액션 버튼 */}
            <div className="flex flex-col gap-2">
              <Link 
                href="/client/profile/edit"
                className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition text-center"
              >
                프로필 편집
              </Link>
              <Link 
                href="/client/projects/new"
                className="px-6 py-2 bg-white text-indigo-600 border border-indigo-600 rounded-lg hover:bg-indigo-50 transition text-center"
              >
                프로젝트 생성
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* 탭 네비게이션 */}
      <div className="max-w-6xl mx-auto px-4 mt-6">
        <div className="bg-white rounded-lg shadow">
          <div className="flex border-b">
            <button
              onClick={() => setActiveTab("gallery")}
              className={`flex-1 py-4 text-center font-medium transition ${
                activeTab === "gallery"
                  ? "text-indigo-600 border-b-2 border-indigo-600"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              📸 갤러리
            </button>
            <button
              onClick={() => setActiveTab("videos")}
              className={`flex-1 py-4 text-center font-medium transition ${
                activeTab === "videos"
                  ? "text-indigo-600 border-b-2 border-indigo-600"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              🎬 동영상
            </button>
          </div>
        </div>
      </div>

      {/* 미디어 그리드 */}
      <div className="max-w-6xl mx-auto px-4 py-6">
        <div className={`grid ${activeTab === "gallery" ? "grid-cols-3" : "grid-cols-2 md:grid-cols-3"} gap-1 md:gap-2`}>
          {displayMediaItems.map((item) => (
            <div
              key={item.id}
              className={`relative ${activeTab === "videos" ? "aspect-[9/16]" : "aspect-square"} bg-gray-200 cursor-pointer hover:opacity-90 transition`}
              onClick={() => setSelectedMedia(item)}
            >
              {item.type === "image" ? (
                <img
                  src={item.url}
                  alt={item.title || ""}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="relative w-full h-full">
                  <img
                    src={item.thumbnailUrl || "https://via.placeholder.com/400x600"}
                    alt={item.title || ""}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="bg-black bg-opacity-50 rounded-full p-4">
                      <svg className="w-12 h-12 text-white" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M8 5v14l11-7z"/>
                      </svg>
                    </div>
                  </div>
                  {/* 조회수 및 좋아요 오버레이 */}
                  <div className="absolute bottom-2 left-2 text-white text-sm bg-black bg-opacity-50 px-2 py-1 rounded">
                    <span>👁 {item.viewCount?.toLocaleString()}</span>
                    <span className="ml-2">❤️ {item.likeCount}</span>
                  </div>
                </div>
              )}
              
              {/* 호버 시 정보 표시 */}
              <div className="absolute inset-0 bg-black bg-opacity-0 hover:bg-opacity-50 transition flex items-center justify-center opacity-0 hover:opacity-100">
                <div className="text-white text-center p-4">
                  <p className="font-semibold">{item.title}</p>
                  <p className="text-sm mt-2">
                    👁 {item.viewCount?.toLocaleString()} · ❤️ {item.likeCount}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* 미디어 추가 버튼 */}
        <div className="mt-6 text-center">
          <button className="px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition">
            {activeTab === "gallery" ? "사진 추가" : "동영상 추가"}
          </button>
        </div>
      </div>

      {/* 미디어 모달 */}
      {selectedMedia && (
        <div className="fixed inset-0 bg-black bg-opacity-75 z-50 flex items-center justify-center p-4" 
             onClick={() => setSelectedMedia(null)}>
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-auto" 
               onClick={(e) => e.stopPropagation()}>
            {selectedMedia.type === "image" ? (
              <div className="relative w-full h-[600px]">
                <img
                  src={selectedMedia.url}
                  alt={selectedMedia.title || ""}
                  className="w-full h-full object-contain"
                />
              </div>
            ) : (
              <div className="relative w-full aspect-video">
                <iframe
                  src={selectedMedia.url}
                  className="w-full h-full"
                  allowFullScreen
                />
              </div>
            )}
            <div className="p-4">
              <h3 className="text-xl font-semibold">{selectedMedia.title}</h3>
              <p className="text-gray-600 mt-2">{selectedMedia.description}</p>
              <div className="flex gap-4 mt-4 text-sm text-gray-500">
                <span>👁 {selectedMedia.viewCount?.toLocaleString()} 조회</span>
                <span>❤️ {selectedMedia.likeCount} 좋아요</span>
                <span>📅 {new Date(selectedMedia.createdAt).toLocaleDateString()}</span>
              </div>
              <button
                onClick={() => setSelectedMedia(null)}
                className="mt-4 px-4 py-2 bg-gray-200 rounded-lg hover:bg-gray-300 transition"
              >
                닫기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}