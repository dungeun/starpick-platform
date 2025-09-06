'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  Users, 
  CheckCircle, 
  XCircle,
  Clock,
  TrendingUp,
  BarChart3,
  PieChart,
  AlertTriangle
} from 'lucide-react';

interface MatchingStats {
  totalMatches: number;
  successfulMatches: number;
  matchingRate: number;
  averageResponseTime: string;
  byCategory: Array<{
    category: string;
    count: number;
    successRate: number;
  }>;
  byMonth: Array<{
    month: string;
    matches: number;
    successful: number;
  }>;
}

interface NoShowUser {
  userId: number;
  userName: string;
  userType: string;
  noShowCount: number;
  totalEvents: number;
}

export default function AdminMatchingPage() {
  const [matchingStats, setMatchingStats] = useState<MatchingStats | null>(null);
  const [noShowStats, setNoShowStats] = useState<NoShowUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMatchingData();
  }, []);

  const fetchMatchingData = async () => {
    try {
      // 매칭 통계
      const matchingRes = await fetch('/api/admin/stats?type=matching');
      const matchingData = await matchingRes.json();
      if (matchingData.success) {
        setMatchingStats(matchingData.data);
      }

      // 노쇼 통계
      const noShowRes = await fetch('/api/admin/stats?type=noshow');
      const noShowData = await noShowRes.json();
      if (noShowData.success) {
        setNoShowStats(noShowData.data);
      }
    } catch (error) {
      console.error('Error fetching matching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getCategoryColor = (category: string) => {
    const colors: { [key: string]: string } = {
      'SINGER': 'bg-purple-500',
      'MC': 'bg-blue-500',
      'COMEDIAN': 'bg-yellow-500',
      'ACTOR': 'bg-red-500',
      'MODEL': 'bg-pink-500',
      'DANCER': 'bg-green-500',
      'BAND': 'bg-indigo-500',
      'DJ': 'bg-orange-500',
    };
    return colors[category] || 'bg-gray-500';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">매칭 통계</h1>
        <p className="text-muted-foreground">행사 매칭 현황 및 분석</p>
      </div>

      {/* 주요 지표 */}
      <div className="grid gap-4 md:grid-cols-4 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">전체 매칭</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{matchingStats?.totalMatches || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">총 매칭 시도</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">성공 매칭</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {matchingStats?.successfulMatches || 0}
            </div>
            <p className="text-xs text-muted-foreground mt-1">수락된 매칭</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">매칭률</CardTitle>
            <TrendingUp className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {matchingStats?.matchingRate || 0}%
            </div>
            <Progress 
              value={matchingStats?.matchingRate || 0} 
              className="mt-2 h-2"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">평균 응답시간</CardTitle>
            <Clock className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">
              {matchingStats?.averageResponseTime || '0시간'}
            </div>
            <p className="text-xs text-muted-foreground mt-1">요청 → 응답</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-8 md:grid-cols-2 mb-8">
        {/* 카테고리별 매칭 */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PieChart className="h-5 w-5" />
              카테고리별 매칭 현황
            </CardTitle>
            <CardDescription>아티스트 유형별 매칭 성공률</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {matchingStats?.byCategory.map((cat) => (
                <div key={cat.category} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className={`w-3 h-3 rounded-full ${getCategoryColor(cat.category)}`} />
                      <span className="text-sm font-medium">{cat.category}</span>
                      <Badge variant="outline" className="text-xs">
                        {cat.count}건
                      </Badge>
                    </div>
                    <span className="text-sm font-medium">{cat.successRate}%</span>
                  </div>
                  <Progress value={cat.successRate} className="h-2" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* 월별 매칭 추이 */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              월별 매칭 추이
            </CardTitle>
            <CardDescription>최근 6개월 매칭 현황</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {matchingStats?.byMonth.map((month) => (
                <div key={month.month} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">{month.month}</span>
                    <div className="flex items-center gap-4 text-sm">
                      <span className="text-gray-600">전체: {month.matches}</span>
                      <span className="text-green-600">성공: {month.successful}</span>
                    </div>
                  </div>
                  <div className="flex gap-1 h-2">
                    <div 
                      className="bg-gray-300 rounded-l"
                      style={{ 
                        width: `${((month.matches - month.successful) / month.matches) * 100}%` 
                      }}
                    />
                    <div 
                      className="bg-green-500 rounded-r"
                      style={{ 
                        width: `${(month.successful / month.matches) * 100}%` 
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 노쇼 현황 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-red-600" />
            노쇼 신고 현황
          </CardTitle>
          <CardDescription>노쇼로 신고된 사용자 목록</CardDescription>
        </CardHeader>
        <CardContent>
          {noShowStats.length > 0 ? (
            <div className="space-y-4">
              <div className="grid grid-cols-5 gap-4 text-sm font-medium text-gray-600 pb-2 border-b">
                <span>사용자</span>
                <span>유형</span>
                <span>노쇼 횟수</span>
                <span>전체 행사</span>
                <span>노쇼율</span>
              </div>
              {noShowStats.map((user) => (
                <div key={user.userId} className="grid grid-cols-5 gap-4 text-sm py-2 border-b">
                  <span className="font-medium">{user.userName}</span>
                  <Badge variant={user.userType === 'AGENCY' ? 'default' : 'secondary'}>
                    {user.userType}
                  </Badge>
                  <span className="text-red-600 font-medium">{user.noShowCount}회</span>
                  <span>{user.totalEvents}건</span>
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-red-600">
                      {Math.round((user.noShowCount / user.totalEvents) * 100)}%
                    </span>
                    {user.noShowCount >= 3 && (
                      <Badge variant="destructive" className="text-xs">주의</Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <AlertTriangle className="h-12 w-12 mx-auto mb-2 text-gray-300" />
              <p>노쇼 신고 내역이 없습니다</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}