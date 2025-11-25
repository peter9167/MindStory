'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import dayjs, { formatDateFromLocal, parseDateStringsLocal } from '@/utils/dayjs';
import { ko } from 'date-fns/locale';
import { Calendar as CalendarIcon, X } from 'lucide-react';
import { useState, useMemo } from 'react';

interface MultiDateSelectorProps {
  selectedDates: string[]; // YYYY-MM-DD 형식 배열
  onDatesChange: (dates: string[]) => void;
  placeholder?: string;
  className?: string;
  highlightStartDate?: Date | null; // 세션 시작일
  highlightEndDate?: Date | null;   // 세션 종료일
  fixedScheduleStartDate?: Date | null; // 고정시간표 시작일 (우선순위 높음)
  fixedScheduleEndDate?: Date | null;   // 고정시간표 종료일 (우선순위 높음)
  columns?: 2 | 3; // Badge 그리드 열 개수
  actionButton?: React.ReactNode; // 날짜 선택 버튼 옆에 배치할 액션 버튼
}

export function MultiDateSelector({
  selectedDates,
  onDatesChange,
  placeholder = '날짜 선택',
  className,
  highlightStartDate,
  highlightEndDate,
  fixedScheduleStartDate,
  fixedScheduleEndDate,
  columns = 2,
  actionButton
}: MultiDateSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);

  // 세션 기간 날짜 배열 생성 (노란색 강조용, 우선순위: 고정시간표 > 세션 기간)
  const sessionPeriodDates = useMemo(() => {
    // 1. 고정시간표 기간이 있으면 우선 사용
    if (fixedScheduleStartDate && fixedScheduleEndDate) {
      const dates: Date[] = [];
      const start = new Date(fixedScheduleStartDate);
      const end = new Date(fixedScheduleEndDate);
      start.setHours(0, 0, 0, 0);
      end.setHours(0, 0, 0, 0);

      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        dates.push(new Date(d));
      }

      return dates;
    }

    // 2. 고정시간표가 없으면 세션 기간 사용
    if (!highlightStartDate || !highlightEndDate) return [];

    const dates: Date[] = [];
    const start = new Date(highlightStartDate);
    const end = new Date(highlightEndDate);
    start.setHours(0, 0, 0, 0);
    end.setHours(0, 0, 0, 0);

    // 시작일부터 종료일까지 모든 날짜 생성
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      dates.push(new Date(d));
    }

    return dates;
  }, [highlightStartDate, highlightEndDate, fixedScheduleStartDate, fixedScheduleEndDate]);

  // 날짜 선택 핸들러
  const handleDateSelect = (dates: Date[] | undefined) => {
    if (!dates) {
      onDatesChange([]);
      return;
    }

    // Calendar는 로컬 timezone Date를 전달하므로 formatDateFromLocal 사용
    const dateStrings = dates.map(date => formatDateFromLocal(date)).sort();
    onDatesChange(dateStrings);
  };

  // 특정 날짜 제거
  const handleRemoveDate = (dateStr: string, e: React.MouseEvent) => {
    e.stopPropagation();
    onDatesChange(selectedDates.filter(d => d !== dateStr));
  };

  // 선택된 날짜들을 Date 객체 배열로 변환 (Calendar는 로컬 timezone 사용)
  const selectedDateObjects = parseDateStringsLocal(selectedDates);

  return (
    <div className="flex flex-col gap-1 sm:gap-1.5">
      {/* 날짜 선택 버튼 + 액션 버튼 */}
      <div className="flex gap-2 items-center">
        <div className="flex-1 min-w-0">
          <Popover open={isOpen} onOpenChange={setIsOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  '!h-9 !min-h-9 !max-h-9 w-full font-normal',
                  'justify-center text-center',
                  'border-gray-700',
                  'focus-visible:ring-0',
                  selectedDates.length === 0 && 'text-gray-500',
                  className
                )}
              >
                <CalendarIcon className="mr-1 h-3 w-3 sm:h-3.5 sm:w-3.5" />
                {selectedDates.length > 0
                  ? `${selectedDates.length}개 날짜`
                  : placeholder}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="multiple"
                selected={selectedDateObjects}
                onSelect={handleDateSelect}
                locale={ko}
                initialFocus
                modifiers={{
                  sessionPeriod: sessionPeriodDates
                }}
                modifiersClassNames={{
                  sessionPeriod: 'bg-yellow-200 hover:bg-yellow-200'
                }}
              />
            </PopoverContent>
          </Popover>
        </div>
        {actionButton}
      </div>

      {/* 선택된 날짜 목록 (Badge) */}
      {selectedDates.length > 0 && (
        <div className={`grid ${columns === 3 ? 'grid-cols-3' : 'grid-cols-2'} gap-x-1 gap-y-0.5 sm:gap-x-1.5 sm:gap-y-1`}>
          {selectedDates.map((dateStr) => (
            <Badge
              key={dateStr}
              variant="outline"
              className="w-full gap-0 bg-primary-50 border-primary-600 text-primary-700 px-1 sm:px-1.5 py-0 sm:py-0.5 flex items-center justify-between"
            >
              <span className="text-[10px] sm:text-xs">
                {dayjs(dateStr).format('M/D')}
              </span>
              <button
                type="button"
                onClick={(e) => handleRemoveDate(dateStr, e)}
                className="hover:bg-primary-100 rounded-full p-0"
              >
                <X className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}
