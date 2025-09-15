'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Clock, Save, X, Lock, Unlock, BookOpen } from 'lucide-react';
import TimeSelectionModal from '@/components/self-observation/components/TimeSelectionModal';

interface AddTimeSlotModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (startTime: string, endTime: string, timeType: 'fixed' | 'available' | 'study') => void;
}

export default function AddTimeSlotModal({
  isOpen,
  onClose,
  onSave
}: AddTimeSlotModalProps) {
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isStartTimeModalOpen, setIsStartTimeModalOpen] = useState(false);
  const [isEndTimeModalOpen, setIsEndTimeModalOpen] = useState(false);
  const [lastEndTime, setLastEndTime] = useState<string | null>(null);
  const [timeType, setTimeType] = useState<'fixed' | 'available' | 'study'>('study');

  // 모달이 열릴 때 마지막 종료 시간으로 시작 시간 자동 설정
  useEffect(() => {
    if (isOpen && lastEndTime) {
      setStartTime(lastEndTime);
      // 1시간 후를 기본 종료 시간으로 설정
      const [hour, minute] = lastEndTime.split(':').map(Number);
      const nextHour = ((hour || 0) + 1) % 24;
      setEndTime(`${nextHour.toString().padStart(2, '0')}:${(minute || 0).toString().padStart(2, '0')}`);
    }
  }, [isOpen, lastEndTime]);

  const validateTimes = () => {
    const newErrors: Record<string, string> = {};

    if (!startTime) {
      newErrors.startTime = '시작 시간을 입력해주세요.';
    }

    if (!endTime) {
      newErrors.endTime = '종료 시간을 입력해주세요.';
    }

    if (startTime && endTime) {
      const start = new Date(`2000-01-01T${startTime}:00`);
      const end = new Date(`2000-01-01T${endTime}:00`);
      
      if (start >= end) {
        newErrors.endTime = '종료 시간은 시작 시간보다 늦어야 합니다.';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = () => {
    if (!validateTimes()) return;

    onSave(startTime, endTime, timeType);

    // 마지막 종료 시간 저장
    setLastEndTime(endTime);

    // 초기화
    setStartTime('09:00');
    setEndTime('10:00');
    setTimeType('study');
    setErrors({});
    onClose();
  };

  const handleClose = () => {
    setStartTime('09:00');
    setEndTime('10:00');
    setTimeType('study');
    setErrors({});
    onClose();
  };


  const handleStartTimeSelect = (time: string) => {
    setStartTime(time);
    if (errors.startTime) {
      setErrors(prev => ({ ...prev, startTime: '' }));
    }
    setIsStartTimeModalOpen(false);
  };

  const handleEndTimeSelect = (time: string) => {
    setEndTime(time);
    if (errors.endTime) {
      setErrors(prev => ({ ...prev, endTime: '' }));
    }
    setIsEndTimeModalOpen(false);
  };

  return (
    <>
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            시간 슬롯 추가
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* 시간 유형 선택 */}
          <div className="space-y-2">
            <Label>시간 유형 선택</Label>
            <div className="grid grid-cols-3 gap-2">
              <Button
                type="button"
                variant={timeType === 'fixed' ? 'default' : 'outline'}
                onClick={() => setTimeType('fixed')}
                className="flex flex-col items-center justify-center h-16 text-xs"
              >
                <Lock className="h-4 w-4 mb-1" />
                <span>고정시간</span>
              </Button>
              <Button
                type="button"
                variant={timeType === 'available' ? 'default' : 'outline'}
                onClick={() => setTimeType('available')}
                className="flex flex-col items-center justify-center h-16 text-xs"
              >
                <Unlock className="h-4 w-4 mb-1" />
                <span>가용시간</span>
              </Button>
              <Button
                type="button"
                variant={timeType === 'study' ? 'default' : 'outline'}
                onClick={() => setTimeType('study')}
                className="flex flex-col items-center justify-center h-16 text-xs"
              >
                <BookOpen className="h-4 w-4 mb-1" />
                <span>학습시간</span>
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="start-time">시작 시간 *</Label>
            <Button
              variant="outline"
              onClick={() => setIsStartTimeModalOpen(true)}
              className={`w-full justify-start text-left font-normal ${errors.startTime ? 'border-red-500' : ''}`}
            >
              <Clock className="h-4 w-4 mr-2" />
              <span>{startTime || '시간 선택'}</span>
            </Button>
            {errors.startTime && (
              <p className="text-sm text-destructive">{errors.startTime}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="end-time">종료 시간 *</Label>
            <Button
              variant="outline"
              onClick={() => setIsEndTimeModalOpen(true)}
              className={`w-full justify-start text-left font-normal ${errors.endTime ? 'border-red-500' : ''}`}
            >
              <Clock className="h-4 w-4 mr-2" />
              <span>{endTime || '시간 선택'}</span>
            </Button>
            {errors.endTime && (
              <p className="text-sm text-destructive">{errors.endTime}</p>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            <X className="w-4 h-4 mr-2" />
            취소
          </Button>
          <Button onClick={handleSave}>
            <Save className="w-4 h-4 mr-2" />
            추가
          </Button>
        </DialogFooter>

      </DialogContent>
    </Dialog>

    {/* 시작 시간 선택 모달 */}
    <TimeSelectionModal
      isOpen={isStartTimeModalOpen}
      onClose={() => setIsStartTimeModalOpen(false)}
      onTimeSelect={handleStartTimeSelect}
      title="시작 시간 선택"
    />

    {/* 종료 시간 선택 모달 */}
    <TimeSelectionModal
      isOpen={isEndTimeModalOpen}
      onClose={() => setIsEndTimeModalOpen(false)}
      onTimeSelect={handleEndTimeSelect}
      title="종료 시간 선택"
    />
    </>
  );
}