'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { TimePickerInput } from '@/components/ui/time-picker-input';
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
  const [date, setDate] = useState<Date | undefined>(undefined);
  const minuteRef = useRef<HTMLInputElement>(null);
  const hourRef = useRef<HTMLInputElement>(null);

  // 모달이 열릴 때마다 현재 시간으로 초기화
  useEffect(() => {
    if (isOpen) {
      if (currentTime && currentTime.includes(':')) {
        const [hour, minute] = currentTime.split(':');
        const newDate = new Date();
        newDate.setHours(parseInt(hour, 10));
        newDate.setMinutes(parseInt(minute, 10));
        newDate.setSeconds(0);
        newDate.setMilliseconds(0);
        setDate(newDate);
      } else {
        const newDate = new Date();
        newDate.setHours(9);
        newDate.setMinutes(0);
        newDate.setSeconds(0);
        newDate.setMilliseconds(0);
        setDate(newDate);
      }
    }
  }, [isOpen, currentTime]);

  const handleSave = () => {
    if (!date) {
      return;
    }
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    const time = `${hours}:${minutes}`;
    onSave(time);
    onClose();
  };

  const handleCancel = () => {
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
          <div className="flex items-center justify-center gap-2">
            <div className="grid gap-1 text-center">
              <Label htmlFor="hours" className="text-xs">
                시
              </Label>
              <TimePickerInput
                picker="hours"
                date={date}
                setDate={setDate}
                ref={hourRef}
                onRightFocus={() => minuteRef.current?.focus()}
              />
            </div>
            <div className="text-2xl font-bold text-gray-600 pt-5">:</div>
            <div className="grid gap-1 text-center">
              <Label htmlFor="minutes" className="text-xs">
                분
              </Label>
              <TimePickerInput
                picker="minutes"
                date={date}
                setDate={setDate}
                ref={minuteRef}
                onLeftFocus={() => hourRef.current?.focus()}
              />
            </div>
            <div className="flex h-10 items-center pt-5">
              <Clock className="ml-2 h-4 w-4 text-purple-600" />
            </div>
          </div>

          {/* 선택된 시간 표시 */}
          <div className="mt-6 text-center">
            {date ? (
              <div className="inline-flex items-center px-4 py-2 bg-purple-50 rounded-lg">
                <Clock className="h-4 w-4 text-purple-600 mr-2" />
                <span className="text-lg font-medium text-purple-800">
                  {date.getHours().toString().padStart(2, '0')}:{date.getMinutes().toString().padStart(2, '0')}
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
            disabled={!date}
          >
            선택 완료
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}