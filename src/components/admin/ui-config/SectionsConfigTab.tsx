"use client";

import { useState, useEffect } from "react";
import { Eye, EyeOff, Settings } from "lucide-react";

interface Section {
  id: string;
  name: string;
  description: string;
  visible: boolean;
  order: number;
  type: string;
  editUrl: string;
}

// 하드코딩된 섹션 정보 (나중에 데이터베이스와 연동 가능)
const sectionInfo: Record<string, { name: string; description: string; editUrl: string }> = {
  main: {
    name: "🏠 메인 페이지 섹션",
    description: "메인 페이지 전체 섹션 구성 및 순서 관리",
    editUrl: "/admin/ui-config/sections/main",
  },
  hero: {
    name: "히어로 배너",
    description: "메인 배너 슬라이드 (2단 구성)",
    editUrl: "/admin/ui-config/sections/hero",
  },
  category: {
    name: "카테고리 메뉴",
    description: "카테고리별 아이콘 그리드 (DB 연동)",
    editUrl: "/admin/ui-config/sections/category",
  },
  quicklinks: {
    name: "바로가기 링크",
    description: "빠른 접근 링크 3개",
    editUrl: "/admin/ui-config/sections/quicklinks",
  },
  promo: {
    name: "프로모션 배너",
    description: "이벤트 및 공지 배너",
    editUrl: "/admin/ui-config/sections/promo",
  },
  ranking: {
    name: "실시간 랭킹",
    description: "인기/마감임박 캠페인 TOP 4",
    editUrl: "/admin/ui-config/sections/ranking",
  },
  recommended: {
    name: "추천 캠페인",
    description: "큐레이션된 캠페인 목록",
    editUrl: "/admin/ui-config/sections/recommended",
  },
  "active-campaigns": {
    name: "진행 중인 캠페인",
    description: "지금 참여할 수 있는 캠페인 목록",
    editUrl: "/admin/ui-config/sections/active-campaigns",
  },
  cta: {
    name: "하단 CTA",
    description: "회원가입 유도 영역",
    editUrl: "/admin/ui-config/sections/cta",
  },
};

export function SectionsConfigTab() {
  const sections = Object.entries(sectionInfo).map(([id, info], index) => ({
    id,
    name: info.name,
    description: info.description,
    editUrl: info.editUrl,
    status: id === "main" ? "fixed" : "active",
    order: index
  }));

  return (
    <div className="space-y-6">
      {/* 섹션 목록 */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold">홈페이지 섹션 관리</h2>
          <button
            onClick={() =>
              (window.location.href = "/admin/ui-config/sections/new")
            }
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            새 섹션 추가
          </button>
        </div>

        <div className="space-y-4">
          {sections.map((section) => (
            <div
              key={section.id}
              className="border rounded-lg p-4 hover:shadow-md transition-shadow"
            >
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="font-semibold text-gray-900">
                    {section.name}
                  </h3>
                  <p className="text-sm text-gray-600">{section.description}</p>
                </div>
                <div className="flex items-center space-x-2">
                  <span
                    className={`px-2 py-1 text-xs font-medium rounded ${
                      section.status === "active"
                        ? "bg-green-100 text-green-800"
                        : section.status === "fixed"
                          ? "bg-gray-100 text-gray-800"
                          : "bg-red-100 text-red-800"
                    }`}
                  >
                    {section.status === "active"
                      ? "활성"
                      : section.status === "fixed"
                        ? "고정"
                        : "비활성"}
                  </span>
                  <button
                    onClick={() => (window.location.href = section.editUrl)}
                    className="text-blue-600 hover:text-blue-800"
                  >
                    편집
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
