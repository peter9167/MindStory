'use client';

import React from 'react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

interface SimpleTimeSelectorProps {
  startTime: string;
  endTime: string;
  onStartTimeChange: (time: string) => void;
  onEndTimeChange: (time: string) => void;
  className?: string;
}

export default function SimpleTimeSelector({
  startTime,
  endTime,
  onStartTimeChange,
  onEndTimeChange,
  className
}: SimpleTimeSelectorProps) {

  const formatTimeInput = (time: string): string => {
    // HH:MM 형식으로 변환
    if (!time) return '';

    // 이미 올바른 형식이면 그대로 반환
    if (/^\d{2}:\d{2}$/.test(time)) return time;

    // 숫자만 입력된 경우 자동으로 포맷팅
    const numbers = time.replace(/\D/g, '');

    if (numbers.length <= 2) {
      return numbers;
    } else if (numbers.length <= 4) {
      return `${numbers.slice(0, 2)}:${numbers.slice(2)}`;
    }

    return time;
  };

  const handleTimeChange = (value: string, onChange: (time: string) => void) => {
    const formatted = formatTimeInput(value);
    onChange(formatted);
  };

  return (
    <div className={cn("flex items-center space-x-2", className)}>
      <Input
        type="text"
        placeholder="09:00"
        value={startTime}
        onChange={(e) => handleTimeChange(e.target.value, onStartTimeChange)}
        className="w-20 text-center text-sm"
        maxLength={5}
      />
      <span className="text-gray-400 text-sm">~</span>
      <Input
        type="text"
        placeholder="10:00"
        value={endTime}
        onChange={(e) => handleTimeChange(e.target.value, onEndTimeChange)}
        className="w-20 text-center text-sm"
        maxLength={5}
      />
    </div>
  );
}