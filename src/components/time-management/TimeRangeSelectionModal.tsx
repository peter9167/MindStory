'use client';

import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Clock, ArrowRight } from 'lucide-react';

interface TimeRangeSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (timeRange: string) => void;
  currentTimeRange?: string;
  title?: string;
  description?: string;
}

export default function TimeRangeSelectionModal({
  isOpen,
  onClose,
  onSave,
  currentTimeRange = '',
  title = '시간 범위 선택',
  description = '시작 시간과 종료 시간을 선택해주세요'
}: TimeRangeSelectionModalProps) {
  const [startHour, setStartHour] = useState('');
  const [startMinute, setStartMinute] = useState('');
  const [endHour, setEndHour] = useState('');
  const [endMinute, setEndMinute] = useState('');

  // 모달이 열릴 때마다 현재 시간 범위로 초기화
  useEffect(() => {
    if (isOpen) {
      if (currentTimeRange) {
        // "09:00-18:00" 또는 "오전 9시 - 오후 6시" 같은 형식 파싱
        const timeRangePattern = /(\d{1,2}):?(\d{0,2})\s*[-~]\s*(\d{1,2}):?(\d{0,2})/;
        const match = currentTimeRange.match(timeRangePattern);
        
        if (match) {
          setStartHour(match[1].padStart(2, '0'));
          setStartMinute((match[2] || '00').padStart(2, '0'));
          setEndHour(match[3].padStart(2, '0'));
          setEndMinute((match[4] || '00').padStart(2, '0'));
        } else {
          // 파싱 실패 시 초기화
          resetValues();
        }
      } else {
        resetValues();
      }
    }
  }, [isOpen, currentTimeRange]);

  const resetValues = () => {
    setStartHour('');
    setStartMinute('');
    setEndHour('');
    setEndMinute('');
  };

  // 시간 옵션 생성 (0-23)
  const hours = Array.from({ length: 24 }, (_, i) => i.toString().padStart(2, '0'));
  
  // 분 옵션 생성 (00, 15, 30, 45 - 일반적인 시간 단위)
  const minutes = ['00', '15', '30', '45'];

  // 빠른 설정 옵션들
  const quickOptions = [
    { label: '오전 시간 (09:00-12:00)', start: '09:00', end: '12:00' },
    { label: '오후 시간 (13:00-18:00)', start: '13:00', end: '18:00' },
    { label: '저녁 시간 (19:00-22:00)', start: '19:00', end: '22:00' },
    { label: '전체 하루 (08:00-23:00)', start: '08:00', end: '23:00' },
    { label: '학교 시간 (08:00-15:30)', start: '08:00', end: '15:30' },
    { label: '학원 시간 (16:00-22:00)', start: '16:00', end: '22:00' }
  ];

  const handleQuickSelect = (start: string, end: string) => {
    const [startH, startM] = start.split(':');
    const [endH, endM] = end.split(':');
    setStartHour(startH);
    setStartMinute(startM);
    setEndHour(endH);
    setEndMinute(endM);
  };

  const handleSave = () => {
    // 모든 필드가 선택되었는지 확인
    if (!startHour || !startMinute || !endHour || !endMinute) {
      return;
    }

    // 시작 시간이 종료 시간보다 늦은지 확인
    const startTime = parseInt(startHour) * 60 + parseInt(startMinute);
    const endTime = parseInt(endHour) * 60 + parseInt(endMinute);
    
    if (startTime >= endTime) {
      alert('시작 시간은 종료 시간보다 빨라야 합니다.');
      return;
    }

    const timeRange = `${startHour}:${startMinute}-${endHour}:${endMinute}`;
    onSave(timeRange);
    onClose();
  };

  const handleCancel = () => {
    resetValues();
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Clock className="h-5 w-5 text-blue-600" />
            <span>{title}</span>
          </DialogTitle>
          <DialogDescription>
            {description}
          </DialogDescription>
        </DialogHeader>
        
        <div className="py-6 space-y-6">
          {/* 빠른 설정 */}
          <div>
            <h4 className="text-sm font-medium text-gray-700 mb-3">빠른 설정</h4>
            <div className="grid grid-cols-2 gap-2">
              {quickOptions.map((option, index) => (
                <Button
                  key={index}
                  variant="outline"
                  size="sm"
                  onClick={() => handleQuickSelect(option.start, option.end)}
                  className="text-xs h-8 justify-start"
                >
                  {option.label}
                </Button>
              ))}
            </div>
          </div>

          {/* 시간 선택 */}
          <div>
            <h4 className="text-sm font-medium text-gray-700 mb-3">상세 설정</h4>
            <div className="flex items-center justify-center space-x-4">
              {/* 시작 시간 */}
              <div className="flex flex-col items-center space-y-2">
                <label className="text-sm font-medium text-gray-700">시작 시간</label>
                <div className="flex items-center space-x-2">
                  <Select value={startHour} onValueChange={setStartHour}>
                    <SelectTrigger className="w-[80px]">
                      <SelectValue placeholder="시" />
                    </SelectTrigger>
                    <SelectContent className="max-h-[200px]">
                      {hours.map((hour) => (
                        <SelectItem key={hour} value={hour}>
                          {hour}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <span className="text-gray-600">:</span>
                  <Select value={startMinute} onValueChange={setStartMinute}>
                    <SelectTrigger className="w-[80px]">
                      <SelectValue placeholder="분" />
                    </SelectTrigger>
                    <SelectContent>
                      {minutes.map((minute) => (
                        <SelectItem key={minute} value={minute}>
                          {minute}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* 화살표 */}
              <div className="pt-6">
                <ArrowRight className="h-5 w-5 text-gray-400" />
              </div>

              {/* 종료 시간 */}
              <div className="flex flex-col items-center space-y-2">
                <label className="text-sm font-medium text-gray-700">종료 시간</label>
                <div className="flex items-center space-x-2">
                  <Select value={endHour} onValueChange={setEndHour}>
                    <SelectTrigger className="w-[80px]">
                      <SelectValue placeholder="시" />
                    </SelectTrigger>
                    <SelectContent className="max-h-[200px]">
                      {hours.map((hour) => (
                        <SelectItem key={hour} value={hour}>
                          {hour}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <span className="text-gray-600">:</span>
                  <Select value={endMinute} onValueChange={setEndMinute}>
                    <SelectTrigger className="w-[80px]">
                      <SelectValue placeholder="분" />
                    </SelectTrigger>
                    <SelectContent>
                      {minutes.map((minute) => (
                        <SelectItem key={minute} value={minute}>
                          {minute}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          </div>

          {/* 선택된 시간 범위 표시 */}
          <div className="text-center">
            {startHour && startMinute && endHour && endMinute ? (
              <div className="inline-flex items-center px-4 py-3 bg-blue-50 rounded-lg">
                <Clock className="h-5 w-5 text-blue-600 mr-3" />
                <span className="text-lg font-medium text-blue-800">
                  {startHour}:{startMinute} - {endHour}:{endMinute}
                </span>
                <span className="ml-3 text-sm text-blue-600">
                  ({Math.floor((parseInt(endHour) * 60 + parseInt(endMinute) - parseInt(startHour) * 60 - parseInt(startMinute)) / 60)}시간 {(parseInt(endHour) * 60 + parseInt(endMinute) - parseInt(startHour) * 60 - parseInt(startMinute)) % 60}분)
                </span>
              </div>
            ) : (
              <div className="text-gray-400">시간 범위를 선택해주세요</div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleCancel}>
            취소
          </Button>
          <Button 
            onClick={handleSave}
            className="bg-blue-600 hover:bg-blue-700"
            disabled={!startHour || !startMinute || !endHour || !endMinute}
          >
            선택 완료
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}