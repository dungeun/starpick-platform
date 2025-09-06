'use client';

import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Calendar, MapPin, Phone, Send } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface EventRequestButtonProps {
  agencyId: number;
  agencyName: string;
  agencyImage?: string;
  onRequestSent?: () => void;
}

export function EventRequestButton({ agencyId, agencyName, agencyImage, onRequestSent }: EventRequestButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    eventTitle: '',
    eventDate: '',
    eventLocation: '',
    eventDescription: '',
    budget: '',
    message: ''
  });

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSendRequest = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/chat-requests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          agencyId,
          eventTitle: formData.eventTitle,
          eventDate: formData.eventDate,
          eventLocation: formData.eventLocation,
          eventDescription: formData.eventDescription,
          budget: parseInt(formData.budget),
          message: formData.message || `안녕하세요, ${agencyName}님! 행사 관련하여 문의드립니다.`
        }),
      });

      if (response.ok) {
        setIsOpen(false);
        setFormData({
          eventTitle: '',
          eventDate: '',
          eventLocation: '',
          eventDescription: '',
          budget: '',
          message: ''
        });
        
        if (onRequestSent) {
          onRequestSent();
        }
        
        // 성공 토스트 또는 알림 추가 가능
        alert('섭외 요청이 성공적으로 전송되었습니다!');
      } else {
        throw new Error('섭외 요청 전송에 실패했습니다.');
      }
    } catch (error) {
      console.error('섭외 요청 전송 오류:', error);
      alert('섭외 요청 전송 중 오류가 발생했습니다. 다시 시도해주세요.');
    } finally {
      setIsLoading(false);
    }
  };

  const isFormValid = formData.eventTitle && formData.eventDate && formData.eventLocation && formData.eventDescription;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button 
          className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg flex items-center justify-center"
        >
          <Send className="h-4 w-4 mr-2" />
          섭외 요청
        </Button>
      </DialogTrigger>
      
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3 text-lg">
            {agencyImage && (
              <div className="w-12 h-12 rounded-full overflow-hidden bg-gray-200">
                <img 
                  src={agencyImage} 
                  alt={agencyName}
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            <div>
              <span className="block">{agencyName}에게 섭외 요청</span>
              <Badge variant="secondary" className="mt-1 text-xs">
                가상 채팅으로 요청이 전송됩니다
              </Badge>
            </div>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* 행사 기본 정보 */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-gray-700 border-b pb-2">행사 기본 정보</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="eventTitle">행사명 *</Label>
                <Input
                  id="eventTitle"
                  placeholder="예: 회사 송년회, 웨딩 공연 등"
                  value={formData.eventTitle}
                  onChange={(e) => handleInputChange('eventTitle', e.target.value)}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="eventDate">행사 날짜 *</Label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    id="eventDate"
                    type="date"
                    className="pl-10"
                    value={formData.eventDate}
                    onChange={(e) => handleInputChange('eventDate', e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="eventLocation">행사 장소 *</Label>
              <div className="relative">
                <MapPin className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  id="eventLocation"
                  placeholder="상세한 주소를 입력해주세요"
                  className="pl-10"
                  value={formData.eventLocation}
                  onChange={(e) => handleInputChange('eventLocation', e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="budget">예상 예산 (선택사항)</Label>
              <Input
                id="budget"
                type="number"
                placeholder="예산을 원 단위로 입력해주세요"
                value={formData.budget}
                onChange={(e) => handleInputChange('budget', e.target.value)}
              />
            </div>
          </div>

          {/* 행사 상세 설명 */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-gray-700 border-b pb-2">행사 상세 내용</h3>
            
            <div className="space-y-2">
              <Label htmlFor="eventDescription">행사 설명 *</Label>
              <Textarea
                id="eventDescription"
                placeholder="행사의 성격, 규모, 요구사항 등을 자세히 설명해주세요"
                rows={4}
                value={formData.eventDescription}
                onChange={(e) => handleInputChange('eventDescription', e.target.value)}
              />
            </div>
          </div>

          {/* 추가 메시지 */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-gray-700 border-b pb-2">기획사에게 전달할 메시지</h3>
            
            <div className="space-y-2">
              <Label htmlFor="message">메시지 (선택사항)</Label>
              <Textarea
                id="message"
                placeholder="기획사에게 추가로 전달하고 싶은 내용이 있다면 작성해주세요"
                rows={3}
                value={formData.message}
                onChange={(e) => handleInputChange('message', e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="flex gap-3 justify-end pt-4 border-t">
          <Button
            variant="outline"
            onClick={() => setIsOpen(false)}
            disabled={isLoading}
          >
            취소
          </Button>
          <Button
            onClick={handleSendRequest}
            disabled={!isFormValid || isLoading}
            className="bg-blue-600 hover:bg-blue-700 text-white min-w-[100px]"
          >
            {isLoading ? (
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                전송 중...
              </div>
            ) : (
              <>
                <Send className="h-4 w-4 mr-2" />
                요청 전송
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}