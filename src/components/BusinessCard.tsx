import { memo } from "react";
import Image from "next/image";
import Link from "next/link";
import { Building2, Globe, Users, Calendar } from "lucide-react";

// 기획사 프로필 인터페이스
interface BusinessProfile {
  id: number;
  company_name: string;
  description: string;
  profile_image?: string;
  cover_image?: string;
  website?: string;
  instagram?: string;
  youtube?: string;
  established_date?: string;
  employee_count?: number;
  address?: string;
}

interface BusinessCardProps {
  business: BusinessProfile;
  index: number;
  onClick: (id: number) => void;
  t: (key: string, fallback?: string) => string;
}

const BusinessCard = memo(
  ({ business, index, onClick, t }: BusinessCardProps) => {
    // 설립년도 계산
    const getYearsSinceEstablished = () => {
      if (!business.established_date) return null;
      const established = new Date(business.established_date);
      const now = new Date();
      const years = now.getFullYear() - established.getFullYear();
      return years > 0 ? years : null;
    };

    // 짧은 설명 생성 (최대 80자)
    const getShortDescription = (desc: string) => {
      if (!desc) return "";
      return desc.length > 80 ? desc.slice(0, 80) + "..." : desc;
    };

    const yearsExperience = getYearsSinceEstablished();

    return (
      <div
        className="group relative bg-white rounded-2xl shadow-sm hover:shadow-lg border border-gray-100 overflow-hidden transition-all duration-300 cursor-pointer hover:-translate-y-1"
        onClick={() => onClick(business.id)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onClick(business.id);
          }
        }}
      >
        {/* 커버 이미지 or 기본 그라데이션 */}
        <div className="relative h-24 bg-gradient-to-r from-blue-500 to-purple-600 overflow-hidden">
          {business.cover_image ? (
            <Image
              src={business.cover_image}
              alt={`${business.company_name} 커버`}
              fill
              className="object-cover"
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-purple-600" />
          )}
          
          {/* 프로필 이미지 */}
          <div className="absolute -bottom-6 left-4">
            <div className="relative w-12 h-12 rounded-full border-3 border-white bg-white shadow-sm overflow-hidden">
              {business.profile_image ? (
                <Image
                  src={business.profile_image}
                  alt={`${business.company_name} 프로필`}
                  fill
                  className="object-cover"
                  sizes="48px"
                />
              ) : (
                <div className="w-full h-full bg-gray-100 flex items-center justify-center">
                  <Building2 className="w-6 h-6 text-gray-400" />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 컨텐츠 */}
        <div className="p-4 pt-8">
          {/* 회사명 */}
          <h3 className="font-semibold text-lg text-gray-900 mb-1 group-hover:text-blue-600 transition-colors">
            {business.company_name}
          </h3>

          {/* 설명 */}
          <p className="text-sm text-gray-600 mb-3 leading-relaxed">
            {getShortDescription(business.description || "")}
          </p>

          {/* 메타 정보 */}
          <div className="space-y-2">
            {/* 경력 */}
            {yearsExperience && (
              <div className="flex items-center text-xs text-gray-500">
                <Calendar className="w-3 h-3 mr-1" />
                <span>{yearsExperience}년 경력</span>
              </div>
            )}

            {/* 직원 수 */}
            {business.employee_count && (
              <div className="flex items-center text-xs text-gray-500">
                <Users className="w-3 h-3 mr-1" />
                <span>직원 {business.employee_count}명</span>
              </div>
            )}

            {/* 웹사이트 */}
            {business.website && (
              <div className="flex items-center text-xs text-gray-500">
                <Globe className="w-3 h-3 mr-1" />
                <span className="truncate">{business.website.replace(/^https?:\/\//, '')}</span>
              </div>
            )}
          </div>

          {/* 액션 버튼 */}
          <div className="mt-4 flex items-center justify-between">
            <div className="flex space-x-2">
              {/* 소셜 미디어 링크 */}
              {business.instagram && (
                <a
                  href={`https://instagram.com/${business.instagram}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-pink-500 hover:text-pink-600 transition-colors"
                  onClick={(e) => e.stopPropagation()}
                >
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                  </svg>
                </a>
              )}
              
              {business.youtube && (
                <a
                  href={`https://youtube.com/${business.youtube}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-red-500 hover:text-red-600 transition-colors"
                  onClick={(e) => e.stopPropagation()}
                >
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                  </svg>
                </a>
              )}
            </div>

            <button className="text-xs font-medium text-blue-600 hover:text-blue-800 transition-colors">
              {t("business.viewDetails", "상세보기")}
            </button>
          </div>
        </div>

        {/* 호버 효과 */}
        <div className="absolute inset-0 ring-2 ring-blue-500 ring-opacity-0 group-hover:ring-opacity-100 rounded-2xl transition-all duration-300 pointer-events-none" />
      </div>
    );
  }
);

BusinessCard.displayName = "BusinessCard";

export default BusinessCard;