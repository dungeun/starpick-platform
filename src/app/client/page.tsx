"use client";

import React, { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function ClientDashboard() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!authLoading && (!isAuthenticated || (user?.type !== "CLIENT" && user?.type !== "BUSINESS"))) {
      router.push("/login");
    }
  }, [authLoading, isAuthenticated, user, router]);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  const dashboardItems = [
    {
      title: "프로필 관리",
      description: "기획사 프로필과 포트폴리오를 관리하세요",
      icon: "👤",
      href: "/client/profile",
      color: "bg-blue-500"
    },
    {
      title: "프로젝트 관리", 
      description: "진행중인 프로젝트를 확인하고 관리하세요",
      icon: "📋",
      href: "/client/projects",
      color: "bg-green-500"
    },
    {
      title: "매칭 요청",
      description: "새로운 연예인 매칭을 요청하세요",
      icon: "🎯",
      href: "/client/matching/new",
      color: "bg-purple-500"
    },
    {
      title: "매칭 현황",
      description: "진행중인 매칭 상태를 확인하세요",
      icon: "📊",
      href: "/client/matching",
      color: "bg-indigo-500"
    },
    {
      title: "메시지",
      description: "연예인과의 대화를 확인하세요",
      icon: "💬",
      href: "/client/messages",
      color: "bg-pink-500"
    },
    {
      title: "결제 관리",
      description: "결제 내역과 정산을 관리하세요",
      icon: "💳",
      href: "/client/payments",
      color: "bg-yellow-500"
    },
    {
      title: "리뷰 관리",
      description: "프로젝트 리뷰를 작성하고 관리하세요",
      icon: "⭐",
      href: "/client/reviews",
      color: "bg-orange-500"
    },
    {
      title: "설정",
      description: "계정 및 알림 설정을 관리하세요",
      icon: "⚙️",
      href: "/client/settings",
      color: "bg-gray-500"
    }
  ];

  const stats = {
    totalProjects: 12,
    activeProjects: 3,
    completedProjects: 9,
    pendingMatching: 2
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 헤더 */}
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-gray-900">
                  안녕하세요, {user?.name}님! 👋
                </h1>
                <p className="mt-2 text-gray-600">
                  오늘도 멋진 이벤트를 만들어보세요
                </p>
              </div>
              <Link
                href="/client/profile"
                className="px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition"
              >
                내 프로필 보기
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* 통계 카드 */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-1">
                <p className="text-sm text-gray-600">전체 프로젝트</p>
                <p className="text-2xl font-bold text-gray-900">{stats.totalProjects}</p>
              </div>
              <div className="text-3xl">📁</div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-1">
                <p className="text-sm text-gray-600">진행중</p>
                <p className="text-2xl font-bold text-green-600">{stats.activeProjects}</p>
              </div>
              <div className="text-3xl">🚀</div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-1">
                <p className="text-sm text-gray-600">완료됨</p>
                <p className="text-2xl font-bold text-blue-600">{stats.completedProjects}</p>
              </div>
              <div className="text-3xl">✅</div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-1">
                <p className="text-sm text-gray-600">매칭 대기</p>
                <p className="text-2xl font-bold text-purple-600">{stats.pendingMatching}</p>
              </div>
              <div className="text-3xl">⏳</div>
            </div>
          </div>
        </div>
      </div>

      {/* 대시보드 메뉴 그리드 */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">빠른 메뉴</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {dashboardItems.map((item) => (
            <Link
              key={item.title}
              href={item.href}
              className="bg-white rounded-lg shadow-md hover:shadow-lg transition-all duration-200 overflow-hidden group"
            >
              <div className={`h-2 ${item.color}`}></div>
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-4xl">{item.icon}</span>
                  <svg
                    className="w-5 h-5 text-gray-400 group-hover:text-gray-600 transition"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 5l7 7-7 7"
                    />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {item.title}
                </h3>
                <p className="text-sm text-gray-600">{item.description}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* 최근 활동 */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
        <div className="bg-white rounded-lg shadow">
          <div className="p-6 border-b">
            <h2 className="text-xl font-semibold text-gray-900">최근 활동</h2>
          </div>
          <div className="p-6">
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <div className="flex-1">
                  <p className="text-sm text-gray-900">새로운 매칭 요청이 승인되었습니다</p>
                  <p className="text-xs text-gray-500">2시간 전</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                <div className="flex-1">
                  <p className="text-sm text-gray-900">김스타님이 메시지를 보냈습니다</p>
                  <p className="text-xs text-gray-500">5시간 전</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                <div className="flex-1">
                  <p className="text-sm text-gray-900">프로젝트 '웨딩 이벤트'가 완료되었습니다</p>
                  <p className="text-xs text-gray-500">어제</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}