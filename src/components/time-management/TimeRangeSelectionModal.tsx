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
  const [startDate, setStartDate] = useState<Date | undefined>(undefined);
  const [endDate, setEndDate] = useState<Date | undefined>(undefined);

  const startMinuteRef = useRef<HTMLInputElement>(null);
  const startHourRef = useRef<HTMLInputElement>(null);
  const endMinuteRef = useRef<HTMLInputElement>(null);
  const endHourRef = useRef<HTMLInputElement>(null);

  // 모달이 열릴 때마다 현재 시간 범위로 초기화
  useEffect(() => {
    if (isOpen) {
      if (currentTimeRange) {
        // "09:00-18:00" 또는 "오전 9시 - 오후 6시" 같은 형식 파싱
        const timeRangePattern = /(\d{1,2}):?(\d{0,2})\s*[-~]\s*(\d{1,2}):?(\d{0,2})/;
        const match = currentTimeRange.match(timeRangePattern);

        if (match) {
          const newStartDate = new Date();
          newStartDate.setHours(parseInt(match[1], 10));
          newStartDate.setMinutes(parseInt(match[2] || '0', 10));
          newStartDate.setSeconds(0);
          newStartDate.setMilliseconds(0);
          setStartDate(newStartDate);

          const newEndDate = new Date();
          newEndDate.setHours(parseInt(match[3], 10));
          newEndDate.setMinutes(parseInt(match[4] || '0', 10));
          newEndDate.setSeconds(0);
          newEndDate.setMilliseconds(0);
          setEndDate(newEndDate);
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
    const newStartDate = new Date();
    newStartDate.setHours(9);
    newStartDate.setMinutes(0);
    newStartDate.setSeconds(0);
    newStartDate.setMilliseconds(0);
    setStartDate(newStartDate);

    const newEndDate = new Date();
    newEndDate.setHours(18);
    newEndDate.setMinutes(0);
    newEndDate.setSeconds(0);
    newEndDate.setMilliseconds(0);
    setEndDate(newEndDate);
  };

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

    const newStartDate = new Date();
    newStartDate.setHours(parseInt(startH, 10));
    newStartDate.setMinutes(parseInt(startM, 10));
    newStartDate.setSeconds(0);
    newStartDate.setMilliseconds(0);
    setStartDate(newStartDate);

    const newEndDate = new Date();
    newEndDate.setHours(parseInt(endH, 10));
    newEndDate.setMinutes(parseInt(endM, 10));
    newEndDate.setSeconds(0);
    newEndDate.setMilliseconds(0);
    setEndDate(newEndDate);
  };

  const handleSave = () => {
    // 모든 필드가 선택되었는지 확인
    if (!startDate || !endDate) {
      return;
    }

    // 시작 시간이 종료 시간보다 늦은지 확인
    const startTime = startDate.getHours() * 60 + startDate.getMinutes();
    const endTime = endDate.getHours() * 60 + endDate.getMinutes();

    if (startTime >= endTime) {
      alert('시작 시간은 종료 시간보다 빨라야 합니다.');
      return;
    }

    const startHour = startDate.getHours().toString().padStart(2, '0');
    const startMinute = startDate.getMinutes().toString().padStart(2, '0');
    const endHour = endDate.getHours().toString().padStart(2, '0');
    const endMinute = endDate.getMinutes().toString().padStart(2, '0');

    const timeRange = `${startHour}:${startMinute}-${endHour}:${endMinute}`;
    onSave(timeRange);
    onClose();
  };

  const handleCancel = () => {
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Clock className="h-5 w-5 text-primary-600" />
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
            <div className="flex items-center justify-center gap-4">
              {/* 시작 시간 */}
              <div className="flex flex-col items-center">
                <label className="text-sm font-medium text-gray-700 mb-2">시작 시간</label>
                <div className="flex items-center gap-2">
                  <div className="grid gap-1 text-center">
                    <Label htmlFor="start-hours" className="text-xs">
                      시
                    </Label>
                    <TimePickerInput
                      picker="hours"
                      date={startDate}
                      setDate={setStartDate}
                      ref={startHourRef}
                      onRightFocus={() => startMinuteRef.current?.focus()}
                    />
                  </div>
                  <div className="text-lg font-bold text-gray-600 pt-5">:</div>
                  <div className="grid gap-1 text-center">
                    <Label htmlFor="start-minutes" className="text-xs">
                      분
                    </Label>
                    <TimePickerInput
                      picker="minutes"
                      date={startDate}
                      setDate={setStartDate}
                      ref={startMinuteRef}
                      onLeftFocus={() => startHourRef.current?.focus()}
                      onRightFocus={() => endHourRef.current?.focus()}
                    />
                  </div>
                </div>
              </div>

              {/* 화살표 */}
              <div className="pt-6">
                <ArrowRight className="h-5 w-5 text-gray-400" />
              </div>

              {/* 종료 시간 */}
              <div className="flex flex-col items-center">
                <label className="text-sm font-medium text-gray-700 mb-2">종료 시간</label>
                <div className="flex items-center gap-2">
                  <div className="grid gap-1 text-center">
                    <Label htmlFor="end-hours" className="text-xs">
                      시
                    </Label>
                    <TimePickerInput
                      picker="hours"
                      date={endDate}
                      setDate={setEndDate}
                      ref={endHourRef}
                      onRightFocus={() => endMinuteRef.current?.focus()}
                      onLeftFocus={() => startMinuteRef.current?.focus()}
                    />
                  </div>
                  <div className="text-lg font-bold text-gray-600 pt-5">:</div>
                  <div className="grid gap-1 text-center">
                    <Label htmlFor="end-minutes" className="text-xs">
                      분
                    </Label>
                    <TimePickerInput
                      picker="minutes"
                      date={endDate}
                      setDate={setEndDate}
                      ref={endMinuteRef}
                      onLeftFocus={() => endHourRef.current?.focus()}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 선택된 시간 범위 표시 */}
          <div className="text-center">
            {startDate && endDate ? (
              <div className="inline-flex items-center px-4 py-3 bg-primary-50 rounded-lg">
                <Clock className="h-5 w-5 text-primary-600 mr-3" />
                <span className="text-lg font-medium text-primary-800">
                  {startDate.getHours().toString().padStart(2, '0')}:{startDate.getMinutes().toString().padStart(2, '0')} - {endDate.getHours().toString().padStart(2, '0')}:{endDate.getMinutes().toString().padStart(2, '0')}
                </span>
                <span className="ml-3 text-sm text-primary-600">
                  ({Math.floor((endDate.getHours() * 60 + endDate.getMinutes() - startDate.getHours() * 60 - startDate.getMinutes()) / 60)}시간 {(endDate.getHours() * 60 + endDate.getMinutes() - startDate.getHours() * 60 - startDate.getMinutes()) % 60}분)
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
            className="bg-primary-600 hover:bg-primary-700 text-white"
            disabled={!startDate || !endDate}
          >
            선택 완료
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}