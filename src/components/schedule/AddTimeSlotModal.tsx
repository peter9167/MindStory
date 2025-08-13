'use client';

import React, { useState } from 'react';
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
import { Clock, Save, X } from 'lucide-react';

interface AddTimeSlotModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (startTime: string, endTime: string) => void;
}

export default function AddTimeSlotModal({ 
  isOpen, 
  onClose, 
  onSave 
}: AddTimeSlotModalProps) {
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [errors, setErrors] = useState<Record<string, string>>({});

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

    const timeSlot = `${startTime}-${endTime}`;
    onSave(startTime, endTime);
    
    // 초기화
    setStartTime('09:00');
    setEndTime('10:00');
    setErrors({});
    onClose();
  };

  const handleClose = () => {
    setStartTime('09:00');
    setEndTime('10:00');
    setErrors({});
    onClose();
  };

  const handleInputChange = (field: string, value: string) => {
    if (field === 'startTime') {
      setStartTime(value);
    } else {
      setEndTime(value);
    }
    
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            시간 슬롯 추가
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="start-time">시작 시간 *</Label>
            <Input
              id="start-time"
              type="time"
              value={startTime}
              onChange={(e) => handleInputChange('startTime', e.target.value)}
              className={errors.startTime ? 'border-destructive' : ''}
            />
            {errors.startTime && (
              <p className="text-sm text-destructive">{errors.startTime}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="end-time">종료 시간 *</Label>
            <Input
              id="end-time"
              type="time"
              value={endTime}
              onChange={(e) => handleInputChange('endTime', e.target.value)}
              className={errors.endTime ? 'border-destructive' : ''}
            />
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
  );
}