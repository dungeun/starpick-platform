'use client';

import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { 
  Send, 
  Clock, 
  Phone, 
  Mail, 
  Calendar,
  MapPin,
  CheckCircle,
  XCircle,
  AlertCircle,
  ArrowLeft
} from 'lucide-react';

interface Message {
  id: number;
  senderId: number;
  senderName: string;
  senderType: 'CLIENT' | 'AGENCY';
  messageType: 'TEXT' | 'SYSTEM' | 'CONTACT_SHARE' | 'EVENT_INFO';
  content: string;
  metadata?: {
    eventTitle?: string;
    eventDate?: string;
    eventLocation?: string;
    budget?: number;
    contactInfo?: {
      phone?: string;
      email?: string;
      kakaoId?: string;
    };
  };
  createdAt: string;
}

interface EventRequest {
  id: number;
  eventTitle: string;
  eventDate: string;
  eventLocation: string;
  eventDescription: string;
  budget?: number;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
  requesterName: string;
  agencyName: string;
  agencyImage?: string;
}

interface VirtualChatRoomProps {
  eventRequestId: number;
  currentUserId: number;
  userType: 'CLIENT' | 'AGENCY';
  onClose?: () => void;
}

export function VirtualChatRoom({ 
  eventRequestId, 
  currentUserId, 
  userType, 
  onClose 
}: VirtualChatRoomProps) {
  const [eventRequest, setEventRequest] = useState<EventRequest | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadChatData();
    // 실제 환경에서는 주기적으로 새 메시지를 폴링하거나 WebSocket 사용
    const interval = setInterval(loadMessages, 5000);
    return () => clearInterval(interval);
  }, [eventRequestId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadChatData = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/chat-requests/${eventRequestId}/chat`);
      const data = await response.json();
      
      if (data.success) {
        setEventRequest(data.data.eventRequest);
        setMessages(data.data.messages || []);
      }
    } catch (error) {
      console.error('채팅 데이터 로드 오류:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadMessages = async () => {
    try {
      const response = await fetch(`/api/chat-requests/${eventRequestId}/messages`);
      const data = await response.json();
      
      if (data.success) {
        setMessages(data.data);
      }
    } catch (error) {
      console.error('메시지 로드 오류:', error);
    }
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || sending) return;

    setSending(true);
    try {
      const response = await fetch(`/api/chat-requests/${eventRequestId}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          content: newMessage.trim(),
          messageType: 'TEXT'
        }),
      });

      if (response.ok) {
        setNewMessage('');
        loadMessages(); // 새 메시지 로드
      }
    } catch (error) {
      console.error('메시지 전송 오류:', error);
    } finally {
      setSending(false);
    }
  };

  const handleAcceptRequest = async () => {
    try {
      const response = await fetch(`/api/chat-requests/${eventRequestId}/respond`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'ACCEPT',
          message: '행사 요청을 수락했습니다. 연락처를 공유드립니다.'
        }),
      });

      if (response.ok) {
        loadChatData(); // 채팅 데이터 새로고침
      }
    } catch (error) {
      console.error('요청 수락 오류:', error);
    }
  };

  const handleRejectRequest = async () => {
    const rejectionMessage = '죄송합니다. 해당 날짜에 이미 다른 일정이 있어 요청을 수락할 수 없습니다. 다음 기회에 함께 할 수 있기를 바랍니다.';
    
    try {
      const response = await fetch(`/api/chat-requests/${eventRequestId}/respond`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'REJECT',
          message: rejectionMessage
        }),
      });

      if (response.ok) {
        loadChatData(); // 채팅 데이터 새로고침
      }
    } catch (error) {
      console.error('요청 거절 오류:', error);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PENDING': return 'bg-yellow-100 text-yellow-800';
      case 'ACCEPTED': return 'bg-green-100 text-green-800';
      case 'REJECTED': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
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

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return '방금 전';
    if (diffMins < 60) return `${diffMins}분 전`;
    if (diffHours < 24) return `${diffHours}시간 전`;
    if (diffDays < 7) return `${diffDays}일 전`;
    
    return date.toLocaleDateString('ko-KR');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!eventRequest) {
    return (
      <div className="text-center py-8">
        <AlertCircle className="h-12 w-12 mx-auto text-gray-400 mb-4" />
        <p className="text-gray-500">채팅을 불러올 수 없습니다.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full max-h-[80vh] bg-white rounded-lg shadow-lg">
      {/* 헤더 */}
      <div className="border-b p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {onClose && (
              <Button variant="ghost" size="sm" onClick={onClose}>
                <ArrowLeft className="h-4 w-4" />
              </Button>
            )}
            <Avatar>
              <AvatarImage src={eventRequest.agencyImage} />
              <AvatarFallback>{eventRequest.agencyName[0]}</AvatarFallback>
            </Avatar>
            <div>
              <h3 className="font-semibold text-gray-900">{eventRequest.agencyName}</h3>
              <p className="text-sm text-gray-500">{eventRequest.eventTitle}</p>
            </div>
          </div>
          <Badge className={getStatusColor(eventRequest.status)}>
            {getStatusText(eventRequest.status)}
          </Badge>
        </div>
      </div>

      {/* 행사 정보 카드 */}
      <div className="p-4 bg-gray-50 border-b">
        <div className="bg-white rounded-lg p-4 space-y-3">
          <h4 className="font-medium text-gray-900">{eventRequest.eventTitle}</h4>
          <div className="flex items-center gap-4 text-sm text-gray-600">
            <div className="flex items-center gap-1">
              <Calendar className="h-4 w-4" />
              <span>{eventRequest.eventDate}</span>
            </div>
            <div className="flex items-center gap-1">
              <MapPin className="h-4 w-4" />
              <span>{eventRequest.eventLocation}</span>
            </div>
            {eventRequest.budget && (
              <div className="flex items-center gap-1">
                <span>💰</span>
                <span>{eventRequest.budget.toLocaleString()}원</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 메시지 영역 */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${
              message.senderId === currentUserId ? 'justify-end' : 'justify-start'
            }`}
          >
            <div
              className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                message.messageType === 'SYSTEM'
                  ? 'bg-gray-100 text-gray-600 text-sm text-center mx-auto'
                  : message.senderId === currentUserId
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-100 text-gray-900'
              }`}
            >
              {message.messageType === 'CONTACT_SHARE' && message.metadata?.contactInfo ? (
                <div className="space-y-2">
                  <p className="font-medium">연락처 정보</p>
                  {message.metadata.contactInfo.phone && (
                    <div className="flex items-center gap-2 text-sm">
                      <Phone className="h-3 w-3" />
                      <span>{message.metadata.contactInfo.phone}</span>
                    </div>
                  )}
                  {message.metadata.contactInfo.email && (
                    <div className="flex items-center gap-2 text-sm">
                      <Mail className="h-3 w-3" />
                      <span>{message.metadata.contactInfo.email}</span>
                    </div>
                  )}
                  {message.metadata.contactInfo.kakaoId && (
                    <div className="flex items-center gap-2 text-sm">
                      <span>💬</span>
                      <span>{message.metadata.contactInfo.kakaoId}</span>
                    </div>
                  )}
                </div>
              ) : (
                <p>{message.content}</p>
              )}
              <p className="text-xs opacity-70 mt-1">
                {formatDateTime(message.createdAt)}
              </p>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* 액션 버튼 (기획사가 아직 응답하지 않은 경우) */}
      {userType === 'AGENCY' && eventRequest.status === 'PENDING' && (
        <div className="border-t p-4">
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={handleRejectRequest}
              className="flex-1 text-red-600 border-red-200 hover:bg-red-50"
            >
              <XCircle className="h-4 w-4 mr-2" />
              거절
            </Button>
            <Button
              onClick={handleAcceptRequest}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
            >
              <CheckCircle className="h-4 w-4 mr-2" />
              수락
            </Button>
          </div>
        </div>
      )}

      {/* 메시지 입력 (수락된 경우에만) */}
      {eventRequest.status === 'ACCEPTED' && (
        <div className="border-t p-4">
          <div className="flex gap-2">
            <Textarea
              placeholder="메시지를 입력하세요..."
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              className="flex-1 resize-none"
              rows={2}
              onKeyPress={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
            />
            <Button
              onClick={sendMessage}
              disabled={!newMessage.trim() || sending}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {sending ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}