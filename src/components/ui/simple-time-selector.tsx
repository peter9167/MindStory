'use client';

import React, { useRef, useEffect, useMemo } from 'react';
import { Label } from '@/components/ui/label';
import { TimePickerInput } from '@/components/ui/time-picker-input';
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
  const startMinuteRef = useRef<HTMLInputElement>(null);
  const startHourRef = useRef<HTMLInputElement>(null);
  const endMinuteRef = useRef<HTMLInputElement>(null);
  const endHourRef = useRef<HTMLInputElement>(null);

  // prop을 Date로 변환 (useMemo 사용하여 재계산 방지)
  const startDate = useMemo(() => {
    if (startTime && startTime.includes(':')) {
      const [hour, minute] = startTime.split(':');
      const newDate = new Date();
      newDate.setHours(parseInt(hour, 10));
      newDate.setMinutes(parseInt(minute, 10));
      newDate.setSeconds(0);
      newDate.setMilliseconds(0);
      return newDate;
    }
    return undefined;
  }, [startTime]);

  const endDate = useMemo(() => {
    if (endTime && endTime.includes(':')) {
      const [hour, minute] = endTime.split(':');
      const newDate = new Date();
      newDate.setHours(parseInt(hour, 10));
      newDate.setMinutes(parseInt(minute, 10));
      newDate.setSeconds(0);
      newDate.setMilliseconds(0);
      return newDate;
    }
    return undefined;
  }, [endTime]);

  // Date를 HH:MM 형식으로 변환해서 parent에 전달
  const handleStartDateChange = (date: Date | undefined) => {
    if (date) {
      const hours = date.getHours().toString().padStart(2, '0');
      const minutes = date.getMinutes().toString().padStart(2, '0');
      onStartTimeChange(`${hours}:${minutes}`);
    } else {
      onStartTimeChange('');
    }
  };

  const handleEndDateChange = (date: Date | undefined) => {
    if (date) {
      const hours = date.getHours().toString().padStart(2, '0');
      const minutes = date.getMinutes().toString().padStart(2, '0');
      onEndTimeChange(`${hours}:${minutes}`);
    } else {
      onEndTimeChange('');
    }
  };

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div className="flex items-center gap-1">
        <TimePickerInput
          picker="hours"
          date={startDate}
          setDate={handleStartDateChange}
          ref={startHourRef}
          onRightFocus={() => startMinuteRef.current?.focus()}
        />
        <span className="text-gray-600">:</span>
        <TimePickerInput
          picker="minutes"
          date={startDate}
          setDate={handleStartDateChange}
          ref={startMinuteRef}
          onLeftFocus={() => startHourRef.current?.focus()}
          onRightFocus={() => endHourRef.current?.focus()}
        />
      </div>
      <span className="text-gray-400 text-sm">-</span>
      <div className="flex items-center gap-1">
        <TimePickerInput
          picker="hours"
          date={endDate}
          setDate={handleEndDateChange}
          ref={endHourRef}
          onRightFocus={() => endMinuteRef.current?.focus()}
          onLeftFocus={() => startMinuteRef.current?.focus()}
        />
        <span className="text-gray-600">:</span>
        <TimePickerInput
          picker="minutes"
          date={endDate}
          setDate={handleEndDateChange}
          ref={endMinuteRef}
          onLeftFocus={() => endHourRef.current?.focus()}
        />
      </div>
    </div>
  );
}