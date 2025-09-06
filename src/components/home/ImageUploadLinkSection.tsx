"use client";

import React, { useState, useRef, useCallback } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Upload,
  Link as LinkIcon,
  X,
  Plus,
} from "lucide-react";
import Image from "next/image";
import { useDropzone } from "react-dropzone";

interface ImageCard {
  id: string;
  title: string;
  description: string;
  imageUrl?: string;
  linkUrl?: string;
  gradientFrom: string;
  gradientTo: string;
  isUploading?: boolean;
}

interface ImageUploadLinkSectionProps {
  title?: string;
  subtitle?: string;
  initialCards?: ImageCard[];
  maxCards?: number;
  onCardUpdate?: (cards: ImageCard[]) => void;
  editable?: boolean;
}

const defaultCards: ImageCard[] = [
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
];

export default function ImageUploadLinkSection({
  title = "놀러온 특가",
  subtitle = "지금 가장 인기있는 특가 상품들을 확인해보세요",
  initialCards = defaultCards,
  maxCards = 8,
  onCardUpdate,
  editable = false,
}: ImageUploadLinkSectionProps) {
  const [cards, setCards] = useState<ImageCard[]>(initialCards);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newCard, setNewCard] = useState<Partial<ImageCard>>({
    title: "",
    description: "",
    linkUrl: "",
    gradientFrom: "from-purple-600",
    gradientTo: "to-blue-600",
  });

  const scrollRef = useRef<HTMLDivElement>(null);

  // 이미지 업로드 핸들러
  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setNewCard((prev) => ({
          ...prev,
          imageUrl: e.target?.result as string,
        }));
      };
      reader.readAsDataURL(file);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "image/*": [".jpeg", ".jpg", ".png", ".webp"],
    },
    multiple: false,
    maxSize: 5 * 1024 * 1024, // 5MB
  });

  // 슬라이더 네비게이션
  const scrollToIndex = (index: number) => {
    if (scrollRef.current) {
      const cardWidth = scrollRef.current.scrollWidth / cards.length;
      scrollRef.current.scrollTo({
        left: cardWidth * index,
        behavior: "smooth",
      });
      setCurrentIndex(index);
    }
  };

  const nextSlide = () => {
    const newIndex = (currentIndex + 1) % Math.ceil(cards.length / 4);
    scrollToIndex(newIndex * 4);
  };

  const prevSlide = () => {
    const newIndex =
      currentIndex === 0 ? Math.ceil(cards.length / 4) - 1 : currentIndex - 1;
    scrollToIndex(newIndex * 4);
  };

  // 카드 추가
  const handleAddCard = () => {
    if (cards.length >= maxCards) return;

    if (newCard.title && (newCard.imageUrl || newCard.linkUrl)) {
      const card: ImageCard = {
        id: Date.now().toString(),
        title: newCard.title,
        description: newCard.description || "",
        imageUrl: newCard.imageUrl,
        linkUrl: newCard.linkUrl,
        gradientFrom: newCard.gradientFrom || "from-purple-600",
        gradientTo: newCard.gradientTo || "to-blue-600",
      };

      const updatedCards = [...cards, card];
      setCards(updatedCards);
      onCardUpdate?.(updatedCards);

      // 폼 리셋
      setNewCard({
        title: "",
        description: "",
        linkUrl: "",
        gradientFrom: "from-purple-600",
        gradientTo: "to-blue-600",
      });
      setShowAddForm(false);
    }
  };

  // 카드 삭제
  const handleDeleteCard = (cardId: string) => {
    const updatedCards = cards.filter((card) => card.id !== cardId);
    setCards(updatedCards);
    onCardUpdate?.(updatedCards);
  };

  return (
    <section className="py-16 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* 헤더 */}
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">{title}</h2>
          <p className="text-lg text-gray-600">{subtitle}</p>
        </div>

        {/* 슬라이더 컨테이너 */}
        <div className="relative">
          {/* 네비게이션 버튼 */}
          {cards.length > 4 && (
            <>
              <button
                onClick={prevSlide}
                className="absolute left-0 top-1/2 -translate-y-1/2 z-10 p-2 rounded-full bg-white shadow-lg hover:shadow-xl transition-all duration-200 -ml-6 hidden lg:block"
                aria-label="이전 슬라이드"
              >
                <ChevronLeft className="w-6 h-6 text-gray-600" />
              </button>
              <button
                onClick={nextSlide}
                className="absolute right-0 top-1/2 -translate-y-1/2 z-10 p-2 rounded-full bg-white shadow-lg hover:shadow-xl transition-all duration-200 -mr-6 hidden lg:block"
                aria-label="다음 슬라이드"
              >
                <ChevronRight className="w-6 h-6 text-gray-600" />
              </button>
            </>
          )}

          {/* 카드 그리드 */}
          <div
            ref={scrollRef}
            className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:overflow-x-auto lg:scroll-smooth lg:scrollbar-hide"
            style={{ scrollSnapType: "x mandatory" }}
          >
            {cards.map((card) => (
              <div
                key={card.id}
                className="group relative bg-gradient-to-br cursor-pointer transform transition-all duration-300 hover:scale-[1.02] hover:shadow-xl rounded-2xl overflow-hidden min-h-[280px]"
                style={{ scrollSnapAlign: "start" }}
              >
                {/* 그라데이션 배경 */}
                <div
                  className={`absolute inset-0 bg-gradient-to-br ${card.gradientFrom} ${card.gradientTo} opacity-90`}
                />

                {/* 배경 이미지 */}
                {card.imageUrl && (
                  <div className="absolute inset-0">
                    <Image
                      src={card.imageUrl}
                      alt={card.title}
                      fill
                      className="object-cover"
                      sizes="(max-width: 768px) 50vw, 25vw"
                    />
                    <div className="absolute inset-0 bg-black bg-opacity-30" />
                  </div>
                )}

                {/* 카드 내용 */}
                <div className="relative h-full p-6 flex flex-col justify-between text-white">
                  <div className="space-y-2">
                    <h3 className="text-lg font-bold leading-tight whitespace-pre-line">
                      {card.title}
                    </h3>
                    {card.description && (
                      <p className="text-sm opacity-90 leading-relaxed">
                        {card.description}
                      </p>
                    )}
                  </div>

                  {/* 링크 아이콘 */}
                  {card.linkUrl && (
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2 text-sm">
                        <LinkIcon className="w-4 h-4" />
                        <span>자세히 보기</span>
                      </div>
                      <div className="w-8 h-8 bg-white bg-opacity-20 rounded-full flex items-center justify-center group-hover:bg-opacity-30 transition-all">
                        <ChevronRight className="w-4 h-4" />
                      </div>
                    </div>
                  )}
                </div>

                {/* 삭제 버튼 (편집 모드) */}
                {editable && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteCard(card.id);
                    }}
                    className="absolute top-3 right-3 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-all duration-200 hover:bg-red-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}

                {/* 클릭 가능한 오버레이 */}
                {card.linkUrl && (
                  <a
                    href={card.linkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="absolute inset-0 z-10"
                    aria-label={`${card.title} 링크로 이동`}
                  />
                )}
              </div>
            ))}

            {/* 카드 추가 버튼 (편집 모드) */}
            {editable && cards.length < maxCards && (
              <div
                onClick={() => setShowAddForm(true)}
                className="group relative bg-gray-100 border-2 border-dashed border-gray-300 cursor-pointer transform transition-all duration-300 hover:scale-[1.02] hover:border-blue-400 hover:bg-blue-50 rounded-2xl overflow-hidden min-h-[280px] flex items-center justify-center"
              >
                <div className="text-center">
                  <Plus className="w-12 h-12 text-gray-400 group-hover:text-blue-500 mx-auto mb-3" />
                  <p className="text-gray-500 group-hover:text-blue-600 font-medium">
                    새 카드 추가
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 인디케이터 (모바일) */}
        {cards.length > 2 && (
          <div className="flex justify-center mt-8 space-x-2 lg:hidden">
            {Array.from({ length: Math.ceil(cards.length / 2) }).map(
              (_, index) => (
                <button
                  key={index}
                  onClick={() => scrollToIndex(index * 2)}
                  className={`w-2 h-2 rounded-full transition-all ${
                    Math.floor(currentIndex / 2) === index
                      ? "bg-blue-600 w-6"
                      : "bg-gray-300"
                  }`}
                />
              ),
            )}
          </div>
        )}

        {/* 카드 추가 폼 모달 */}
        {showAddForm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-xl font-bold text-gray-900">
                    새 카드 추가
                  </h3>
                  <button
                    onClick={() => setShowAddForm(false)}
                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    <X className="w-5 h-5 text-gray-500" />
                  </button>
                </div>

                <div className="space-y-4">
                  {/* 이미지 업로드 */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      배경 이미지
                    </label>
                    <div
                      {...getRootProps()}
                      className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
                        isDragActive
                          ? "border-blue-400 bg-blue-50"
                          : "border-gray-300 hover:border-gray-400"
                      }`}
                    >
                      <input {...getInputProps()} />
                      {newCard.imageUrl ? (
                        <div className="space-y-2">
                          <img
                            src={newCard.imageUrl}
                            alt="미리보기"
                            className="w-full h-32 object-cover rounded-lg"
                          />
                          <p className="text-sm text-green-600">
                            이미지가 업로드되었습니다
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <Upload className="w-8 h-8 text-gray-400 mx-auto" />
                          <p className="text-sm text-gray-600">
                            클릭하거나 드래그하여 이미지 업로드
                          </p>
                          <p className="text-xs text-gray-500">
                            PNG, JPG, WEBP (최대 5MB)
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 제목 */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      제목 *
                    </label>
                    <textarea
                      value={newCard.title}
                      onChange={(e) =>
                        setNewCard((prev) => ({
                          ...prev,
                          title: e.target.value,
                        }))
                      }
                      placeholder="줄바꿈은 \n으로 표현"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                      rows={2}
                      required
                    />
                  </div>

                  {/* 설명 */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      설명
                    </label>
                    <textarea
                      value={newCard.description}
                      onChange={(e) =>
                        setNewCard((prev) => ({
                          ...prev,
                          description: e.target.value,
                        }))
                      }
                      placeholder="카드 설명을 입력하세요"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                      rows={2}
                    />
                  </div>

                  {/* 링크 URL */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      링크 URL
                    </label>
                    <input
                      type="url"
                      value={newCard.linkUrl}
                      onChange={(e) =>
                        setNewCard((prev) => ({
                          ...prev,
                          linkUrl: e.target.value,
                        }))
                      }
                      placeholder="https://example.com"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  {/* 그라데이션 색상 */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      배경 색상
                    </label>
                    <div className="grid grid-cols-4 gap-2">
                      {[
                        {
                          from: "from-purple-600",
                          to: "to-blue-600",
                          preview:
                            "bg-gradient-to-br from-purple-600 to-blue-600",
                        },
                        {
                          from: "from-emerald-500",
                          to: "to-teal-600",
                          preview:
                            "bg-gradient-to-br from-emerald-500 to-teal-600",
                        },
                        {
                          from: "from-sky-500",
                          to: "to-blue-600",
                          preview: "bg-gradient-to-br from-sky-500 to-blue-600",
                        },
                        {
                          from: "from-cyan-400",
                          to: "to-blue-500",
                          preview:
                            "bg-gradient-to-br from-cyan-400 to-blue-500",
                        },
                        {
                          from: "from-pink-500",
                          to: "to-rose-500",
                          preview:
                            "bg-gradient-to-br from-pink-500 to-rose-500",
                        },
                        {
                          from: "from-orange-500",
                          to: "to-red-500",
                          preview:
                            "bg-gradient-to-br from-orange-500 to-red-500",
                        },
                        {
                          from: "from-indigo-500",
                          to: "to-purple-600",
                          preview:
                            "bg-gradient-to-br from-indigo-500 to-purple-600",
                        },
                        {
                          from: "from-green-500",
                          to: "to-emerald-600",
                          preview:
                            "bg-gradient-to-br from-green-500 to-emerald-600",
                        },
                      ].map((gradient, index) => (
                        <button
                          key={index}
                          onClick={() =>
                            setNewCard((prev) => ({
                              ...prev,
                              gradientFrom: gradient.from,
                              gradientTo: gradient.to,
                            }))
                          }
                          className={`w-full h-8 rounded-lg ${gradient.preview} border-2 ${
                            newCard.gradientFrom === gradient.from
                              ? "border-gray-900"
                              : "border-transparent"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* 버튼 */}
                <div className="flex space-x-3 mt-6">
                  <button
                    onClick={() => setShowAddForm(false)}
                    className="flex-1 py-2 px-4 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    취소
                  </button>
                  <button
                    onClick={handleAddCard}
                    disabled={
                      !newCard.title || (!newCard.imageUrl && !newCard.linkUrl)
                    }
                    className="flex-1 py-2 px-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                  >
                    추가하기
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
