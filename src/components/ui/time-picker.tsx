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

  // 필수 props (default 값 없음 - 타입 에러 강제)
  size: 'sm' | 'md' | 'lg';  // 전체 크기 통합 조정
  width: string;              // 너비 (예: 'w-full', 'w-[200px]')
}

// Size별 스타일 매핑
const SIZE_STYLES = {
  sm: {
    buttonText: 'text-xs',
    buttonHeight: 'h-8',
    icon: 'h-3 w-3',
    modalText: 'text-xs',
    placeholderText: 'text-[10px]',
  },
  md: {
    buttonText: 'text-sm',
    buttonHeight: 'h-9',
    icon: 'h-4 w-4',
    modalText: 'text-sm',
    placeholderText: 'text-xs',
  },
  lg: {
    buttonText: 'text-base',
    buttonHeight: 'h-10',
    icon: 'h-5 w-5',
    modalText: 'text-base',
    placeholderText: 'text-sm',
  },
} as const;

export function TimePicker({
  value,
  onChange,
  size,
  width,
  minuteStep = 5,
  placeholder = '시간 선택',
  className,
}: TimePickerProps) {
  // 런타임 기본값 (TypeScript 타입 에러는 유지)
  const actualSize = size || 'md';
  const actualWidth = width || 'w-full';
  const styles = SIZE_STYLES[actualSize];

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
            'justify-center text-center font-normal',
            styles.buttonText,
            styles.buttonHeight,
            actualWidth,
            'border-gray-700',
            'focus-visible:ring-0',
            !value && cn('text-gray-500', styles.placeholderText),
            className
          )}
        >
          <Clock className={styles.icon} />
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
            <div className={cn('px-2 py-1 font-semibold border-b text-center bg-gray-50', styles.modalText)}>시</div>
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
                      'w-full px-2 py-1 rounded-sm text-center transition-colors duration-150',
                      styles.modalText,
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
            <div className={cn('px-2 py-1 font-semibold border-b text-center bg-gray-50', styles.modalText)}>분</div>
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
                      'w-full px-2 py-1 rounded-sm text-center transition-colors duration-150',
                      styles.modalText,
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
