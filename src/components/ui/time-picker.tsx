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

// 모바일 감지 hook
function useIsMobile() {
  const [isMobile, setIsMobile] = React.useState(false);

  React.useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 1374px)');
    setIsMobile(mediaQuery.matches);

    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);

  return isMobile;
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

  const isMobile = useIsMobile();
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
            'font-normal',
            isMobile ? 'justify-start text-left text-sm h-9 gap-2' : cn('justify-center text-center', styles.buttonText, styles.buttonHeight),
            actualWidth,
            'border-gray-700',
            'focus-visible:ring-0',
            !value && cn('text-gray-500', isMobile ? 'text-sm' : styles.placeholderText),
            className
          )}
        >
          <Clock className={isMobile ? 'h-4 w-4' : styles.icon} />
          <span className={isMobile ? 'flex-1 text-left' : ''}>{displayValue}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="p-0 overflow-hidden"
        align="start"
        side="bottom"
        style={{ width: 'var(--radix-popover-trigger-width)' }}
      >
        <div className={cn('flex w-full', isMobile ? 'max-h-[360px]' : 'max-h-[320px]')}>
          {/* 시간 선택 */}
          <div className="flex flex-col w-1/2 border-r">
            <div className={cn('px-2 py-1 font-semibold border-b text-center bg-gray-50', isMobile ? 'text-sm' : styles.modalText)}>시</div>
            <div
              className={cn('overflow-y-auto hide-scrollbar', isMobile ? 'max-h-[320px]' : 'max-h-[280px]')}
              onWheel={(e) => e.stopPropagation()}
            >
              <div className="p-1">
                {hourOptions.map((hour) => (
                  <button
                    key={hour}
                    type="button"
                    onClick={() => handleHourSelect(hour)}
                    className={cn(
                      'w-full rounded-sm text-center transition-colors duration-150',
                      isMobile ? 'px-3 py-3 text-base' : cn('px-2 py-1', styles.modalText),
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
            <div className={cn('px-2 py-1 font-semibold border-b text-center bg-gray-50', isMobile ? 'text-sm' : styles.modalText)}>분</div>
            <div
              className={cn('overflow-y-auto hide-scrollbar', isMobile ? 'max-h-[320px]' : 'max-h-[280px]')}
              onWheel={(e) => e.stopPropagation()}
            >
              <div className="p-1">
                {minuteOptions.map((minute) => (
                  <button
                    key={minute}
                    type="button"
                    onClick={() => handleMinuteSelect(minute)}
                    className={cn(
                      'w-full rounded-sm text-center transition-colors duration-150',
                      isMobile ? 'px-3 py-3 text-base' : cn('px-2 py-1', styles.modalText),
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
