'use client';

import React, { useRef, useEffect, useMemo } from 'react';
import { Label } from '@/components/ui/label';
import { TimePickerInput } from '@/components/ui/time-picker-input';
import { cn } from '@/lib/utils';

interface SimpleTimeSelectorProps {
  startTime: number | null;
  endTime: number | null;
  onStartTimeChange: (time: number | null) => void;
  onEndTimeChange: (time: number | null) => void;
  className?: string;
  vertical?: boolean;
  disabled?: boolean;
}

export default function SimpleTimeSelector({
  startTime,
  endTime,
  onStartTimeChange,
  onEndTimeChange,
  className,
  vertical = false,
  disabled = false
}: SimpleTimeSelectorProps) {
  const startMinuteRef = useRef<HTMLInputElement>(null);
  const startHourRef = useRef<HTMLInputElement>(null);
  const endMinuteRef = useRef<HTMLInputElement>(null);
  const endHourRef = useRef<HTMLInputElement>(null);

  // 분(number)을 Date로 변환
  const startDate = useMemo(() => {
    if (startTime === null || startTime === undefined) return undefined;
    const hours = Math.floor(startTime / 60);
    const minutes = startTime % 60;
    const newDate = new Date();
    newDate.setHours(hours, minutes, 0, 0);
    return newDate;
  }, [startTime]);

  const endDate = useMemo(() => {
    if (endTime === null || endTime === undefined) return undefined;
    const hours = Math.floor(endTime / 60);
    const minutes = endTime % 60;
    const newDate = new Date();
    newDate.setHours(hours, minutes, 0, 0);
    return newDate;
  }, [endTime]);

  // Date를 분(number)으로 변환해서 parent에 전달
  const handleStartDateChange = (date: Date | undefined) => {
    if (date) {
      const minutes = date.getHours() * 60 + date.getMinutes();
      onStartTimeChange(minutes);
    } else {
      onStartTimeChange(null);
    }
  };

  const handleEndDateChange = (date: Date | undefined) => {
    if (date) {
      const minutes = date.getHours() * 60 + date.getMinutes();
      onEndTimeChange(minutes);
    } else {
      onEndTimeChange(null);
    }
  };

  return (
    <div className={cn(vertical ? "flex flex-col gap-1" : "flex items-center gap-2", className)}>
      <div className="flex items-center gap-1">
        <TimePickerInput
          picker="hours"
          date={startDate}
          setDate={handleStartDateChange}
          ref={startHourRef}
          onRightFocus={() => startMinuteRef.current?.focus()}
          disabled={disabled}
        />
        <span className="text-gray-600">:</span>
        <TimePickerInput
          picker="minutes"
          date={startDate}
          setDate={handleStartDateChange}
          ref={startMinuteRef}
          onLeftFocus={() => startHourRef.current?.focus()}
          onRightFocus={() => endHourRef.current?.focus()}
          disabled={disabled}
        />
      </div>
      {!vertical && <span className="text-gray-400 text-sm">-</span>}
      <div className="flex items-center gap-1">
        <TimePickerInput
          picker="hours"
          date={endDate}
          setDate={handleEndDateChange}
          disabled={disabled}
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
          disabled={disabled}
        />
      </div>
    </div>
  );
}