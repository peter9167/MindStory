'use client';

import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { Clock } from 'lucide-react';
import * as React from 'react';

export interface TimePickerProps {
  value?: number | null; // 총 분 단위
  onChange?: (value: number | null) => void;
  minuteStep?: number;
  placeholder?: string;
  className?: string;
}

export function TimePicker({
  value,
  onChange,
  minuteStep = 5,
  placeholder = '시간 선택',
  className,
}: TimePickerProps) {
  const [open, setOpen] = React.useState(false);

  const hours = value !== null && value !== undefined ? Math.floor(value / 60) : null;
  const minutes = value !== null && value !== undefined ? value % 60 : null;

  const hourOptions = Array.from({ length: 24 }, (_, i) => i);
  const minuteOptions = Array.from({ length: 60 / minuteStep }, (_, i) => i * minuteStep);

  const handleHourSelect = (hour: number) => {
    const newMinutes = minutes ?? 0;
    const totalMinutes = hour * 60 + newMinutes;
    onChange?.(totalMinutes);
  };

  const handleMinuteSelect = (minute: number) => {
    const newHours = hours ?? 0;
    const totalMinutes = newHours * 60 + minute;
    onChange?.(totalMinutes);
    setOpen(false);
  };

  const displayValue =
    hours !== null && minutes !== null
      ? `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`
      : placeholder;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className={cn(
            'justify-center text-center font-normal text-sm h-9',
            'border-gray-700',
            'focus-visible:ring-0',
            !value && 'text-gray-500 text-xs',
            className
          )}
        >
          <Clock className="h-4 w-4" />
          {displayValue}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="p-0 overflow-hidden"
        align="center"
        style={{ width: 'var(--radix-popover-trigger-width)' }}
      >
        <div className="flex w-full max-h-[320px]">
          {/* 시간 선택 */}
          <div className="flex flex-col w-1/2 border-r">
            <div className="px-2 py-1 text-sm font-semibold border-b text-center bg-gray-50">시</div>
            <div
              className="overflow-y-auto max-h-[280px] hide-scrollbar"
              onWheel={(e) => e.stopPropagation()}
            >
              <div className="p-1">
                {hourOptions.map((hour) => (
                  <button
                    key={hour}
                    onClick={() => handleHourSelect(hour)}
                    className={cn(
                      'w-full px-2 py-1 text-sm rounded-sm text-center transition-colors duration-150',
                      'hover:bg-primary-100',
                      hours === hour && 'bg-primary text-primary-foreground hover:bg-primary'
                    )}
                  >
                    {hour.toString().padStart(2, '0')}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 분 선택 */}
          <div className="flex flex-col w-1/2">
            <div className="px-2 py-1 text-sm font-semibold border-b text-center bg-gray-50">분</div>
            <div
              className="overflow-y-auto max-h-[280px] hide-scrollbar"
              onWheel={(e) => e.stopPropagation()}
            >
              <div className="p-1">
                {minuteOptions.map((minute) => (
                  <button
                    key={minute}
                    onClick={() => handleMinuteSelect(minute)}
                    className={cn(
                      'w-full px-2 py-1 text-sm rounded-sm text-center transition-colors duration-150',
                      'hover:bg-primary-100',
                      minutes === minute && 'bg-primary text-primary-foreground hover:bg-primary'
                    )}
                  >
                    {minute.toString().padStart(2, '0')}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
