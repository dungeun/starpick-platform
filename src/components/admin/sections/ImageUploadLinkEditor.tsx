"use client";

import React, { useState, useEffect } from "react";
import {
  Save,
  Plus,
  Trash2,
  Eye,
  EyeOff,
  MoveUp,
  MoveDown,
} from "lucide-react";
import ImageUploadLinkSection from "@/components/home/ImageUploadLinkSection";
import { toast } from "react-hot-toast";

interface ImageCard {
  id: string;
  title: string;
  description: string;
  imageUrl?: string;
  linkUrl?: string;
  gradientFrom: string;
  gradientTo: string;
}

interface ImageUploadLinkData {
  title: {
    ko: string;
    en: string;
    jp: string;
  };
  subtitle: {
    ko: string;
    en: string;
    jp: string;
  };
  cards: ImageCard[];
  maxCards: number;
  isVisible: boolean;
  order: number;
}

interface ImageUploadLinkEditorProps {
  sectionData?: ImageUploadLinkData;
  onSave: (data: ImageUploadLinkData) => void;
  onDelete?: () => void;
  isNew?: boolean;
}

export default function ImageUploadLinkEditor({
  sectionData,
  onSave,
  onDelete,
  isNew = false,
}: ImageUploadLinkEditorProps) {
  const [data, setData] = useState<ImageUploadLinkData>({
    title: {
      ko: "놀러온 특가",
      en: "Special Offers",
      jp: "スペシャルオファー",
    },
    subtitle: {
      ko: "지금 가장 인기있는 특가 상품들을 확인해보세요",
      en: "Check out the most popular special offers right now",
      jp: "今最も人気のあるスペシャルオファーをチェック",
    },
    cards: [
      {
        id: "1",
        title: "서울의 야경을 한눈에\n서울스카이 야간권",
        description: "기본 입장 58% 할인",
        imageUrl: "/images/seoul-sky.jpg",
        linkUrl: "#",
        gradientFrom: "from-purple-600",
        gradientTo: "to-blue-600",
      },
      {
        id: "2",
        title: "신규 태마파크\n잠실의 드라마니아",
        description: "78 가지 놀이기구 무제한 이용권",
        imageUrl: "/images/dramania.jpg",
        linkUrl: "#",
        gradientFrom: "from-emerald-500",
        gradientTo: "to-teal-600",
      },
      {
        id: "3",
        title: "에어부산 국내선\n기간 한정 단독 특가",
        description: "부산/울산 4월 ~ 1000P 적립",
        imageUrl: "/images/airbusan.jpg",
        linkUrl: "#",
        gradientFrom: "from-sky-500",
        gradientTo: "to-blue-600",
      },
      {
        id: "4",
        title: "강릉 씨데이즈 소스\n1박2박 패키지",
        description: "수영장 무료 + 조식",
        imageUrl: "/images/gangneung-hotel.jpg",
        linkUrl: "#",
        gradientFrom: "from-cyan-400",
        gradientTo: "to-blue-500",
      },
    ],
    maxCards: 8,
    isVisible: true,
    order: 0,
    ...sectionData,
  });

  const [activeTab, setActiveTab] = useState<"ko" | "en" | "jp">("ko");
  const [previewMode, setPreviewMode] = useState(false);
  const [hasChanges, setHasChanges] = useState(isNew);

  useEffect(() => {
    if (sectionData) {
      setData({ ...sectionData });
      setHasChanges(false);
    }
  }, [sectionData]);

  const handleInputChange = (
    field: string,
    value: unknown,
    language?: "ko" | "en" | "jp",
  ) => {
    setData((prev) => {
      const newData = { ...prev };
      if (language) {
        newData[field as keyof ImageUploadLinkData] = {
          ...(newData[field as keyof ImageUploadLinkData] as unknown),
          [language]: value,
        };
      } else {
        newData[field as keyof ImageUploadLinkData] = value as unknown;
      }
      return newData;
    });
    setHasChanges(true);
  };

  const handleCardUpdate = (cards: ImageCard[]) => {
    setData((prev) => ({ ...prev, cards }));
    setHasChanges(true);
  };

  const handleSave = async () => {
    try {
      await onSave(data);
      setHasChanges(false);
      toast.success("섹션이 저장되었습니다.");
    } catch (error) {
      toast.error("저장 중 오류가 발생했습니다.");
    }
  };

  const handleDelete = async () => {
    if (onDelete && confirm("이 섹션을 삭제하시겠습니까?")) {
      try {
        await onDelete();
        toast.success("섹션이 삭제되었습니다.");
      } catch (error) {
        toast.error("삭제 중 오류가 발생했습니다.");
      }
    }
  };

  const moveCard = (index: number, direction: "up" | "down") => {
    const newCards = [...data.cards];
    const targetIndex = direction === "up" ? index - 1 : index + 1;

    if (targetIndex >= 0 && targetIndex < newCards.length) {
      [newCards[index], newCards[targetIndex]] = [
        newCards[targetIndex],
        newCards[index],
      ];
      setData((prev) => ({ ...prev, cards: newCards }));
      setHasChanges(true);
    }
  };

  const deleteCard = (cardId: string) => {
    if (confirm("이 카드를 삭제하시겠습니까?")) {
      setData((prev) => ({
        ...prev,
        cards: prev.cards.filter((card) => card.id !== cardId),
      }));
      setHasChanges(true);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border">
      {/* 헤더 */}
      <div className="p-6 border-b">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">
              {isNew ? "새 이미지 링크 섹션" : "이미지 링크 섹션 편집"}
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              이미지 업로드와 링크가 포함된 카드 섹션을 관리합니다
            </p>
          </div>
          <div className="flex space-x-2">
            <button
              onClick={() => setPreviewMode(!previewMode)}
              className={`px-4 py-2 rounded-lg border transition-colors ${
                previewMode
                  ? "bg-blue-50 border-blue-200 text-blue-700"
                  : "bg-white border-gray-300 text-gray-700 hover:bg-gray-50"
              }`}
            >
              {previewMode ? (
                <>
                  <EyeOff className="w-4 h-4 mr-2 inline" />
                  편집 모드
                </>
              ) : (
                <>
                  <Eye className="w-4 h-4 mr-2 inline" />
                  미리보기
                </>
              )}
            </button>
            {hasChanges && (
              <button
                onClick={handleSave}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Save className="w-4 h-4 mr-2 inline" />
                저장
              </button>
            )}
            {onDelete && !isNew && (
              <button
                onClick={handleDelete}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              >
                <Trash2 className="w-4 h-4 mr-2 inline" />
                삭제
              </button>
            )}
          </div>
        </div>
      </div>

      {previewMode ? (
        // 미리보기 모드
        <div className="p-6">
          <ImageUploadLinkSection
            title={data.title[activeTab]}
            subtitle={data.subtitle[activeTab]}
            initialCards={data.cards}
            maxCards={data.maxCards}
            editable={false}
          />
        </div>
      ) : (
        // 편집 모드
        <div className="p-6 space-y-6">
          {/* 기본 설정 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h3 className="text-lg font-medium text-gray-900">기본 설정</h3>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  최대 카드 수
                </label>
                <input
                  type="number"
                  min="1"
                  max="20"
                  value={data.maxCards}
                  onChange={(e) =>
                    handleInputChange("maxCards", parseInt(e.target.value) || 8)
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div className="flex items-center space-x-3">
                <input
                  type="checkbox"
                  id="isVisible"
                  checked={data.isVisible}
                  onChange={(e) =>
                    handleInputChange("isVisible", e.target.checked)
                  }
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <label
                  htmlFor="isVisible"
                  className="text-sm font-medium text-gray-700"
                >
                  섹션 표시
                </label>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  표시 순서
                </label>
                <input
                  type="number"
                  value={data.order}
                  onChange={(e) =>
                    handleInputChange("order", parseInt(e.target.value) || 0)
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
          </div>

          {/* 다국어 텍스트 설정 */}
          <div>
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              텍스트 설정
            </h3>

            {/* 언어 탭 */}
            <div className="flex space-x-1 mb-4">
              {(["ko", "en", "jp"] as const).map((lang) => (
                <button
                  key={lang}
                  onClick={() => setActiveTab(lang)}
                  className={`px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                    activeTab === lang
                      ? "bg-blue-100 text-blue-700 border border-blue-200"
                      : "bg-gray-50 text-gray-600 border border-gray-200 hover:bg-gray-100"
                  }`}
                >
                  {lang === "ko"
                    ? "한국어"
                    : lang === "en"
                      ? "English"
                      : "日本語"}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  섹션 제목
                </label>
                <input
                  type="text"
                  value={data.title[activeTab]}
                  onChange={(e) =>
                    handleInputChange("title", e.target.value, activeTab)
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  섹션 부제목
                </label>
                <textarea
                  value={data.subtitle[activeTab]}
                  onChange={(e) =>
                    handleInputChange("subtitle", e.target.value, activeTab)
                  }
                  rows={2}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                />
              </div>
            </div>
          </div>

          {/* 카드 관리 */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium text-gray-900">카드 관리</h3>
              <span className="text-sm text-gray-500">
                {data.cards.length} / {data.maxCards} 카드
              </span>
            </div>

            <div className="space-y-4">
              {data.cards.map((card, index) => (
                <div
                  key={card.id}
                  className="p-4 border border-gray-200 rounded-lg bg-gray-50"
                >
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-medium text-gray-900">
                      카드 #{index + 1}
                    </h4>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => moveCard(index, "up")}
                        disabled={index === 0}
                        className="p-1 text-gray-400 hover:text-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <MoveUp className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => moveCard(index, "down")}
                        disabled={index === data.cards.length - 1}
                        className="p-1 text-gray-400 hover:text-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <MoveDown className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => deleteCard(card.id)}
                        className="p-1 text-red-400 hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
                    <div>
                      <span className="font-medium text-gray-600">제목:</span>
                      <p className="text-gray-900 truncate" title={card.title}>
                        {card.title}
                      </p>
                    </div>
                    <div>
                      <span className="font-medium text-gray-600">설명:</span>
                      <p
                        className="text-gray-900 truncate"
                        title={card.description}
                      >
                        {card.description || "설명 없음"}
                      </p>
                    </div>
                    <div>
                      <span className="font-medium text-gray-600">이미지:</span>
                      <p className="text-gray-900 truncate">
                        {card.imageUrl ? "이미지 있음" : "이미지 없음"}
                      </p>
                    </div>
                    <div>
                      <span className="font-medium text-gray-600">링크:</span>
                      <p
                        className="text-gray-900 truncate"
                        title={card.linkUrl}
                      >
                        {card.linkUrl || "링크 없음"}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* 편집 가능한 카드 섹션 */}
            <div className="mt-6 p-4 bg-blue-50 rounded-lg">
              <h4 className="text-sm font-medium text-blue-900 mb-3">
                카드 편집 (드래그 & 드롭으로 이미지 업로드, 실시간 편집 가능)
              </h4>
              <ImageUploadLinkSection
                title="카드 편집"
                subtitle="아래에서 직접 카드를 편집할 수 있습니다"
                initialCards={data.cards}
                maxCards={data.maxCards}
                onCardUpdate={handleCardUpdate}
                editable={true}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
