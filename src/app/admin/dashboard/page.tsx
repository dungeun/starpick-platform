'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { 
  Users, 
  Calendar, 
  TrendingUp, 
  Star, 
  DollarSign,
  Award,
  Activity,
  AlertCircle,
  BarChart3,
  Trophy
} from 'lucide-react';

interface DashboardStats {
  totalEvents: number;
  completedEvents: number;
  pendingRequests: number;
  totalAgencies: number;
  totalEntertainers: number;
  totalUsers: number;
  matchingRate: number;
  averageRating: number;
  monthlyGrowth: {
    events: number;
    users: number;
    revenue: number;
  };
}

interface RankingItem {
  id: number;
  name: string;
  type: 'AGENCY' | 'ENTERTAINER';
  profileImage?: string;
  rating: number;
  totalRatings: number;
  completedEvents: number;
  revenue?: number;
  category?: string;
  badges?: string[];
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [agencyRankings, setAgencyRankings] = useState<RankingItem[]>([]);
  const [entertainerRankings, setEntertainerRankings] = useState<RankingItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      // 대시보드 통계
      const statsRes = await fetch('/api/admin/stats?type=dashboard');
      const statsData = await statsRes.json();
      if (statsData.success) {
        setStats(statsData.data);
      }

      // 랭킹 데이터
      const rankingsRes = await fetch('/api/admin/rankings?type=all&limit=5');
      const rankingsData = await rankingsRes.json();
      if (rankingsData.success) {
        setAgencyRankings(rankingsData.data.agencies);
        setEntertainerRankings(rankingsData.data.entertainers);
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const StatCard = ({ title, value, icon: Icon, description, trend }: any) => (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        {description && (
          <p className="text-xs text-muted-foreground mt-1">
            {trend && (
              <span className={trend > 0 ? 'text-green-600' : 'text-red-600'}>
                {trend > 0 ? '↑' : '↓'} {Math.abs(trend)}%
              </span>
            )}{' '}
            {description}
          </p>
        )}
      </CardContent>
    </Card>
  );

  const RankingCard = ({ item, rank }: { item: RankingItem; rank: number }) => (
    <div className="flex items-center space-x-4 py-3">
      <div className="text-lg font-bold text-gray-400 w-8">#{rank}</div>
      <Avatar>
        <AvatarImage src={item.profileImage} />
        <AvatarFallback>{item.name[0]}</AvatarFallback>
      </Avatar>
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium">{item.name}</p>
          {item.badges?.map((badge, idx) => (
            <span key={idx} className="text-xs">{badge}</span>
          ))}
        </div>
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Star className="h-3 w-3" />
            {item.rating / 20} ({item.totalRatings})
          </span>
          <span>{item.completedEvents} 완료</span>
          {item.category && (
            <Badge variant="outline" className="text-xs">
              {item.category}
            </Badge>
          )}
        </div>
      </div>
      <div className="text-right">
        {item.revenue && (
          <p className="text-sm font-medium">
            ₩{(item.revenue / 1000000).toFixed(1)}M
          </p>
        )}
      </div>
    </div>
  );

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
        <h1 className="text-3xl font-bold">관리자 대시보드</h1>
        <p className="text-muted-foreground">플랫폼 통계 및 현황</p>
      </div>

      {/* 주요 통계 카드 */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-8">
        <StatCard
          title="전체 행사"
          value={stats?.totalEvents || 0}
          icon={Calendar}
          description="이번 달"
          trend={stats?.monthlyGrowth.events}
        />
        <StatCard
          title="매칭률"
          value={`${stats?.matchingRate || 0}%`}
          icon={Activity}
          description="성공적 매칭"
        />
        <StatCard
          title="평균 평점"
          value={stats?.averageRating?.toFixed(1) || '0'}
          icon={Star}
          description="5점 만점"
        />
        <StatCard
          title="활성 사용자"
          value={stats?.totalUsers || 0}
          icon={Users}
          description="전체 회원"
          trend={stats?.monthlyGrowth.users}
        />
      </div>

      {/* 상세 통계 및 랭킹 */}
      <div className="grid gap-8 md:grid-cols-2">
        {/* 플랫폼 현황 */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              플랫폼 현황
            </CardTitle>
            <CardDescription>실시간 운영 현황</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm">기획사</span>
              <span className="font-medium">{stats?.totalAgencies || 0}개</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">아티스트</span>
              <span className="font-medium">{stats?.totalEntertainers || 0}명</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">완료된 행사</span>
              <span className="font-medium">{stats?.completedEvents || 0}건</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">대기 중 요청</span>
              <span className="font-medium text-orange-600">
                {stats?.pendingRequests || 0}건
              </span>
            </div>
          </CardContent>
        </Card>

        {/* 성장 지표 */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              월간 성장률
            </CardTitle>
            <CardDescription>전월 대비 성장 지표</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm">행사 증가율</span>
                <span className={`font-medium ${
                  (stats?.monthlyGrowth.events || 0) > 0 ? 'text-green-600' : 'text-red-600'
                }`}>
                  {stats?.monthlyGrowth.events > 0 ? '+' : ''}{stats?.monthlyGrowth.events || 0}%
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-green-600 h-2 rounded-full"
                  style={{ width: `${Math.min(100, Math.abs(stats?.monthlyGrowth.events || 0))}%` }}
                />
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm">사용자 증가율</span>
                <span className={`font-medium ${
                  (stats?.monthlyGrowth.users || 0) > 0 ? 'text-green-600' : 'text-red-600'
                }`}>
                  +{stats?.monthlyGrowth.users || 0}%
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-blue-600 h-2 rounded-full"
                  style={{ width: `${Math.min(100, Math.abs(stats?.monthlyGrowth.users || 0))}%` }}
                />
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm">수익 증가율</span>
                <span className={`font-medium ${
                  (stats?.monthlyGrowth.revenue || 0) > 0 ? 'text-green-600' : 'text-red-600'
                }`}>
                  +{stats?.monthlyGrowth.revenue || 0}%
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-purple-600 h-2 rounded-full"
                  style={{ width: `${Math.min(100, Math.abs(stats?.monthlyGrowth.revenue || 0))}%` }}
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 랭킹 섹션 */}
      <div className="mt-8">
        <Tabs defaultValue="agency" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="agency">기획사 TOP 5</TabsTrigger>
            <TabsTrigger value="entertainer">아티스트 TOP 5</TabsTrigger>
          </TabsList>
          
          <TabsContent value="agency" className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Trophy className="h-5 w-5 text-yellow-600" />
                  기획사 랭킹
                </CardTitle>
                <CardDescription>평점 및 실적 기준 상위 기획사</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {agencyRankings.map((agency, index) => (
                    <RankingCard key={agency.id} item={agency} rank={index + 1} />
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="entertainer" className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Award className="h-5 w-5 text-yellow-600" />
                  아티스트 랭킹
                </CardTitle>
                <CardDescription>평점 및 활동 기준 상위 아티스트</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {entertainerRankings.map((entertainer, index) => (
                    <RankingCard key={entertainer.id} item={entertainer} rank={index + 1} />
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}