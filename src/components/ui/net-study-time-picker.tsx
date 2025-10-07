"use client";

import * as React from "react";
import { Label } from "@/components/ui/label";
import { TimePickerInput } from "./time-picker-input";

interface NetStudyTimePickerProps {
  durationMinutes: number;
  onChange: (durationMinutes: number) => void;
}

export function NetStudyTimePicker({ durationMinutes, onChange }: NetStudyTimePickerProps) {
  const minuteRef = React.useRef<HTMLInputElement>(null);
  const hourRef = React.useRef<HTMLInputElement>(null);

  // 분 단위를 Date 객체로 변환 (시간/분만 사용)
  const date = React.useMemo(() => {
    const d = new Date();
    d.setHours(Math.floor(durationMinutes / 60));
    d.setMinutes(durationMinutes % 60);
    d.setSeconds(0);
    d.setMilliseconds(0);
    return d;
  }, [durationMinutes]);

  // Date 객체가 변경되면 분 단위로 변환하여 onChange 호출
  const handleDateChange = React.useCallback((newDate: Date | undefined) => {
    if (!newDate) {
      onChange(0);
      return;
    }
    const hours = newDate.getHours();
    const minutes = newDate.getMinutes();
    const totalMinutes = hours * 60 + minutes;
    onChange(totalMinutes);
  }, [onChange]);

  return (
    <div className="inline-flex items-center gap-1">
      <TimePickerInput
        picker="hours"
        date={date}
        setDate={handleDateChange}
        ref={hourRef}
        onRightFocus={() => minuteRef.current?.focus()}
        className="w-12 h-9 text-sm"
      />
      <span className="text-sm">:</span>
      <TimePickerInput
        picker="minutes"
        date={date}
        setDate={handleDateChange}
        ref={minuteRef}
        onLeftFocus={() => hourRef.current?.focus()}
        className="w-12 h-9 text-sm"
      />
    </div>
  );
}
