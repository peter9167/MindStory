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
import { Clock } from 'lucide-react';

interface TimeSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (time: string) => void;
  currentTime?: string;
}

export default function TimeSelectionModal({
  isOpen,
  onClose,
  onSave,
  currentTime = ''
}: TimeSelectionModalProps) {
  const [selectedHour, setSelectedHour] = useState('');
  const [selectedMinute, setSelectedMinute] = useState('');

  // 모달이 열릴 때마다 현재 시간으로 초기화
  useEffect(() => {
    if (isOpen) {
      if (currentTime && currentTime.includes(':')) {
        const [hour, minute] = currentTime.split(':');
        setSelectedHour(hour || '');
        setSelectedMinute(minute || '');
      } else {
        setSelectedHour('');
        setSelectedMinute('');
      }
    }
  }, [isOpen, currentTime]);

  // 시간 옵션 생성 (0-23)
  const hours = Array.from({ length: 24 }, (_, i) => i.toString().padStart(2, '0'));
  
  // 분 옵션 생성 (00-59)
  const minutes = Array.from({ length: 60 }, (_, i) => i.toString().padStart(2, '0'));

  const handleSave = () => {
    // 시간과 분이 모두 선택되었는지 확인
    if (!selectedHour || !selectedMinute) {
      return; // 선택되지 않았으면 저장하지 않음
    }
    const time = `${selectedHour}:${selectedMinute}`;
    onSave(time);
    onClose();
  };

  const handleCancel = () => {
    // 초기값으로 리셋
    if (currentTime) {
      setSelectedHour(currentTime.split(':')[0] || '');
      setSelectedMinute(currentTime.split(':')[1] || '');
    } else {
      setSelectedHour('');
      setSelectedMinute('');
    }
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Clock className="h-5 w-5 text-purple-600" />
            <span>시간 선택</span>
          </DialogTitle>
          <DialogDescription>
            관찰 시간대를 선택해주세요
          </DialogDescription>
        </DialogHeader>
        
        <div className="py-6">
          <div className="flex items-center justify-center space-x-4">
            {/* 시간 선택 */}
            <div className="flex flex-col items-center space-y-2">
              <label className="text-sm font-medium text-gray-700">시</label>
              <Select value={selectedHour} onValueChange={setSelectedHour}>
                <SelectTrigger className="w-[100px]">
                  <SelectValue placeholder="선택" />
                </SelectTrigger>
                <SelectContent className="max-h-[200px]">
                  {hours.map((hour) => (
                    <SelectItem key={hour} value={hour}>
                      {hour}시
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="text-2xl font-bold text-gray-600 pt-6">:</div>

            {/* 분 선택 */}
            <div className="flex flex-col items-center space-y-2">
              <label className="text-sm font-medium text-gray-700">분</label>
              <Select value={selectedMinute} onValueChange={setSelectedMinute}>
                <SelectTrigger className="w-[100px]">
                  <SelectValue placeholder="선택" />
                </SelectTrigger>
                <SelectContent className="max-h-[200px]">
                  {minutes.map((minute) => (
                    <SelectItem key={minute} value={minute}>
                      {minute}분
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* 선택된 시간 표시 */}
          <div className="mt-6 text-center">
            {selectedHour && selectedMinute ? (
              <div className="inline-flex items-center px-4 py-2 bg-purple-50 rounded-lg">
                <Clock className="h-4 w-4 text-purple-600 mr-2" />
                <span className="text-lg font-medium text-purple-800">
                  {selectedHour}:{selectedMinute}
                </span>
              </div>
            ) : (
              <div className="text-gray-400">시간을 선택해주세요</div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleCancel}>
            취소
          </Button>
          <Button 
            onClick={handleSave}
            className="bg-purple-600 hover:bg-purple-700"
            disabled={!selectedHour || !selectedMinute}
          >
            선택 완료
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}