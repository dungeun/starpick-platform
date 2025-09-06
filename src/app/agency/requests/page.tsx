'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { VirtualChatRoom } from '@/components/chat/virtual-chat-room';
import { 
  Calendar, 
  MapPin, 
  Clock, 
  MessageSquare, 
  CheckCircle, 
  XCircle,
  AlertCircle,
  User,
  Phone,
  Mail
} from 'lucide-react';

interface EventRequest {
  id: number;
  eventTitle: string;
  eventDate: string;
  eventLocation: string;
  eventDescription: string;
  budget?: number;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
  requesterName: string;
  requesterPhone?: string;
  requesterEmail?: string;
  createdAt: string;
  hasUnreadMessages?: boolean;
  lastMessageAt?: string;
}

type RequestStatus = 'all' | 'PENDING' | 'ACCEPTED' | 'REJECTED';

export default function AgencyRequestsPage() {
  const [requests, setRequests] = useState<EventRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<RequestStatus>('all');
  const [selectedRequestId, setSelectedRequestId] = useState<number | null>(null);
  const [showChat, setShowChat] = useState(false);

  useEffect(() => {
    fetchRequests();
    // 실제 환경에서는 주기적으로 새 요청을 폴링
    const interval = setInterval(fetchRequests, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchRequests = async () => {
    try {
      setLoading(true);
      // TODO: 실제 환경에서는 JWT에서 기획사 ID를 가져와야 함
      const agencyId = 2; // 임시 기획사 ID
      
      const response = await fetch(`/api/chat-requests?userId=${agencyId}&type=received`);
      const data = await response.json();
      
      if (data.success) {
        setRequests(data.data || []);
      }
    } catch (error) {
      console.error('요청 목록 조회 오류:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredRequests = requests.filter(request => 
    activeTab === 'all' || request.status === activeTab
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PENDING': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'ACCEPTED': return 'bg-green-100 text-green-800 border-green-200';
      case 'REJECTED': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'PENDING': return '대기중';
      case 'ACCEPTED': return '수락됨';
      case 'REJECTED': return '거절됨';
      default: return status;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'PENDING': return <AlertCircle className="h-4 w-4" />;
      case 'ACCEPTED': return <CheckCircle className="h-4 w-4" />;
      case 'REJECTED': return <XCircle className="h-4 w-4" />;
      default: return <AlertCircle className="h-4 w-4" />;
    }
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleOpenChat = (requestId: number) => {
    setSelectedRequestId(requestId);
    setShowChat(true);
  };

  const handleCloseChat = () => {
    setShowChat(false);
    setSelectedRequestId(null);
    fetchRequests(); // 채팅 종료 시 요청 목록 새로고침
  };

  const getTabCount = (status: RequestStatus) => {
    if (status === 'all') return requests.length;
    return requests.filter(r => r.status === status).length;
  };

  if (showChat && selectedRequestId) {
    return (
      <div className="h-screen bg-gray-50 p-4">
        <VirtualChatRoom
          eventRequestId={selectedRequestId}
          currentUserId={2} // 임시 기획사 사용자 ID
          userType="AGENCY"
          onClose={handleCloseChat}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 헤더 */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">행사 요청 관리</h1>
              <p className="text-gray-600 mt-1">받은 행사 요청을 확인하고 응답하세요</p>
            </div>
            <Button
              onClick={fetchRequests}
              variant="outline"
              disabled={loading}
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin mr-2" />
              ) : (
                <Clock className="h-4 w-4 mr-2" />
              )}
              새로고침
            </Button>
          </div>
        </div>
      </div>

      {/* 메인 콘텐츠 */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as RequestStatus)}>
          <TabsList className="grid w-full grid-cols-4 mb-8">
            <TabsTrigger value="all" className="relative">
              전체
              {getTabCount('all') > 0 && (
                <Badge variant="secondary" className="ml-2 text-xs">
                  {getTabCount('all')}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="PENDING" className="relative">
              대기중
              {getTabCount('PENDING') > 0 && (
                <Badge variant="default" className="ml-2 text-xs bg-yellow-500">
                  {getTabCount('PENDING')}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="ACCEPTED" className="relative">
              수락됨
              {getTabCount('ACCEPTED') > 0 && (
                <Badge variant="default" className="ml-2 text-xs bg-green-500">
                  {getTabCount('ACCEPTED')}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="REJECTED" className="relative">
              거절됨
              {getTabCount('REJECTED') > 0 && (
                <Badge variant="default" className="ml-2 text-xs bg-red-500">
                  {getTabCount('REJECTED')}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>

          <TabsContent value={activeTab}>
            {loading ? (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, index) => (
                  <Card key={index} className="animate-pulse">
                    <CardHeader>
                      <div className="h-5 bg-gray-200 rounded mb-2" />
                      <div className="h-4 bg-gray-200 rounded w-2/3" />
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <div className="h-4 bg-gray-200 rounded" />
                        <div className="h-4 bg-gray-200 rounded w-3/4" />
                        <div className="h-10 bg-gray-200 rounded" />
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : filteredRequests.length > 0 ? (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filteredRequests.map((request) => (
                  <Card key={request.id} className="hover:shadow-lg transition-shadow">
                    <CardHeader className="pb-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <CardTitle className="text-lg mb-2 line-clamp-1">
                            {request.eventTitle}
                          </CardTitle>
                          <div className="flex items-center gap-2 mb-3">
                            <Badge className={getStatusColor(request.status)}>
                              {getStatusIcon(request.status)}
                              <span className="ml-1">{getStatusText(request.status)}</span>
                            </Badge>
                            {request.hasUnreadMessages && (
                              <Badge variant="destructive" className="text-xs">
                                신규 메시지
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2 text-sm text-gray-600">
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-gray-400" />
                          <span>{request.requesterName}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-gray-400" />
                          <span>{request.eventDate}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin className="h-4 w-4 text-gray-400" />
                          <span className="line-clamp-1">{request.eventLocation}</span>
                        </div>
                        {request.budget && (
                          <div className="flex items-center gap-2">
                            <span className="text-gray-400">💰</span>
                            <span>{request.budget.toLocaleString()}원</span>
                          </div>
                        )}
                      </div>
                    </CardHeader>

                    <CardContent className="pt-0">
                      <p className="text-sm text-gray-600 mb-4 line-clamp-2">
                        {request.eventDescription}
                      </p>

                      {/* 연락처 정보 (수락된 경우에만) */}
                      {request.status === 'ACCEPTED' && (
                        <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-4">
                          <h4 className="text-sm font-medium text-green-800 mb-2">연락처 정보</h4>
                          <div className="space-y-1 text-xs text-green-700">
                            {request.requesterPhone && (
                              <div className="flex items-center gap-2">
                                <Phone className="h-3 w-3" />
                                <span>{request.requesterPhone}</span>
                              </div>
                            )}
                            {request.requesterEmail && (
                              <div className="flex items-center gap-2">
                                <Mail className="h-3 w-3" />
                                <span>{request.requesterEmail}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      <div className="flex gap-2">
                        <Button
                          onClick={() => handleOpenChat(request.id)}
                          className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
                          size="sm"
                        >
                          <MessageSquare className="h-4 w-4 mr-2" />
                          채팅 열기
                        </Button>
                      </div>

                      <div className="mt-3 pt-3 border-t text-xs text-gray-400">
                        요청일: {formatDateTime(request.createdAt)}
                        {request.lastMessageAt && (
                          <>
                            <br />
                            마지막 메시지: {formatDateTime(request.lastMessageAt)}
                          </>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <AlertCircle className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  {activeTab === 'all' 
                    ? '받은 행사 요청이 없습니다' 
                    : `${getStatusText(activeTab)} 요청이 없습니다`}
                </h3>
                <p className="text-gray-500">
                  새로운 행사 요청이 오면 이곳에 표시됩니다.
                </p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}