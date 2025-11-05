'use client';

import React, { useRef, useMemo } from 'react';
import { TimePickerInput } from '@/components/ui/time-picker-input';
import { cn } from '@/lib/utils';
import { parseMinutesToDate, dateToMinutes } from '@/lib/time-utils';

interface StartTimeSelectorProps {
  time: number | null;
  onChange: (time: number | null) => void;
  className?: string;
  disabled?: boolean;
}

/**
 * 시작 시간 선택 컴포넌트
 *
 * HH:MM 형식으로 시작 시간만 선택할 수 있습니다.
 *
 * @example
 * <StartTimeSelector
 *   time={plan.startTime}
 *   onChange={(time) => onUpdatePlan(plan.id, 'startTime', time)}
 * />
 */
export function StartTimeSelector({
  time,
  onChange,
  className,
  disabled = false
}: StartTimeSelectorProps) {
  const hourRef = useRef<HTMLInputElement>(null);
  const minuteRef = useRef<HTMLInputElement>(null);

  // 분(number)을 Date로 변환
  const date = useMemo(() => parseMinutesToDate(time), [time]);

  // Date를 분(number)으로 변환해서 parent에 전달
  const handleDateChange = (newDate: Date | undefined) => {
    onChange(dateToMinutes(newDate));
  };

  return (
    <div className={cn("flex items-center gap-1", className)}>
      <TimePickerInput
        picker="hours"
        date={date}
        setDate={handleDateChange}
        ref={hourRef}
        onRightFocus={() => minuteRef.current?.focus()}
        disabled={disabled}
      />
      <span className="text-gray-600">:</span>
      <TimePickerInput
        picker="minutes"
        date={date}
        setDate={handleDateChange}
        ref={minuteRef}
        onLeftFocus={() => hourRef.current?.focus()}
        disabled={disabled}
      />
    </div>
  );
}
