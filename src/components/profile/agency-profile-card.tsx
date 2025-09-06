'use client';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { EventRequestButton } from '@/components/ui/event-request-button';
import { Star, MapPin, Calendar, Users, Award } from 'lucide-react';

interface AgencyProfileCardProps {
  agency: {
    id: number;
    name: string;
    profileImage?: string;
    description?: string;
    category?: string;
    location?: string;
    rating?: number;
    totalRatings?: number;
    completedEvents?: number;
    badges?: string[];
    portfolios?: Array<{
      id: number;
      title: string;
      imageUrl: string;
      eventDate?: string;
    }>;
    media?: Array<{
      id: number;
      mediaUrl: string;
      mediaType: 'IMAGE' | 'VIDEO';
      description?: string;
    }>;
  };
}

export function AgencyProfileCard({ agency }: AgencyProfileCardProps) {
  const {
    id,
    name,
    profileImage,
    description,
    category,
    location,
    rating,
    totalRatings,
    completedEvents,
    badges,
    portfolios,
    media
  } = agency;

  const displayRating = rating ? (rating / 20).toFixed(1) : '0.0'; // rating이 100점 만점이라 가정

  return (
    <Card className="overflow-hidden hover:shadow-lg transition-shadow duration-300">
      <CardHeader className="pb-4">
        <div className="flex items-start gap-4">
          {/* 프로필 이미지 */}
          <div className="w-16 h-16 rounded-full overflow-hidden bg-gray-200 flex-shrink-0">
            {profileImage ? (
              <img 
                src={profileImage} 
                alt={name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                <span className="text-white font-bold text-lg">
                  {name.charAt(0)}
                </span>
              </div>
            )}
          </div>

          {/* 기본 정보 */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2">
              <h3 className="font-bold text-lg text-gray-900 truncate">{name}</h3>
              {badges && badges.length > 0 && (
                <Award className="w-4 h-4 text-yellow-500" />
              )}
            </div>

            {/* 카테고리 및 위치 */}
            <div className="flex items-center gap-4 mb-2">
              {category && (
                <Badge variant="secondary" className="text-xs">
                  {category}
                </Badge>
              )}
              {location && (
                <div className="flex items-center gap-1 text-sm text-gray-500">
                  <MapPin className="w-3 h-3" />
                  <span>{location}</span>
                </div>
              )}
            </div>

            {/* 평점 및 통계 */}
            <div className="flex items-center gap-4 text-sm text-gray-600">
              <div className="flex items-center gap-1">
                <Star className="w-4 h-4 text-yellow-500 fill-current" />
                <span className="font-medium">{displayRating}</span>
                {totalRatings && (
                  <span className="text-gray-400">({totalRatings})</span>
                )}
              </div>
              {completedEvents !== undefined && (
                <div className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  <span>{completedEvents}회 완료</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 설명 */}
        {description && (
          <p className="text-sm text-gray-600 mt-3 line-clamp-2">
            {description}
          </p>
        )}
      </CardHeader>

      {/* 포트폴리오/미디어 갤러리 */}
      {((media && media.length > 0) || (portfolios && portfolios.length > 0)) && (
        <CardContent className="py-4">
          <div className="grid grid-cols-3 gap-2">
            {/* 미디어 우선 표시 */}
            {media?.slice(0, 6).map((item) => (
              <div key={item.id} className="aspect-square rounded-lg overflow-hidden bg-gray-100">
                {item.mediaType === 'IMAGE' ? (
                  <img 
                    src={item.mediaUrl} 
                    alt={item.description || '미디어'}
                    className="w-full h-full object-cover hover:scale-105 transition-transform cursor-pointer"
                  />
                ) : (
                  <div className="w-full h-full bg-gray-900 flex items-center justify-center relative">
                    <div className="text-white text-xs font-medium bg-black bg-opacity-70 px-2 py-1 rounded">
                      VIDEO
                    </div>
                  </div>
                )}
              </div>
            ))}
            
            {/* 포트폴리오 표시 (미디어가 부족할 경우) */}
            {portfolios?.slice(0, 6 - (media?.length || 0)).map((portfolio) => (
              <div key={portfolio.id} className="aspect-square rounded-lg overflow-hidden bg-gray-100">
                <img 
                  src={portfolio.imageUrl} 
                  alt={portfolio.title}
                  className="w-full h-full object-cover hover:scale-105 transition-transform cursor-pointer"
                />
              </div>
            ))}
          </div>
        </CardContent>
      )}

      {/* 행사 요청 버튼 */}
      <CardFooter className="pt-4">
        <EventRequestButton
          agencyId={id}
          agencyName={name}
          agencyImage={profileImage}
          onRequestSent={() => {
            // 요청 완료 후 처리 (예: 토스트 알림 등)
            console.log(`행사 요청이 ${name}에게 전송되었습니다.`);
          }}
        />
      </CardFooter>
    </Card>
  );
}