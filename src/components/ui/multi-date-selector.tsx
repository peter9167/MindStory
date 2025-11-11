'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import dayjs, { formatDateFromLocal, parseDateStringsLocal } from '@/utils/dayjs';
import { Calendar as CalendarIcon, X } from 'lucide-react';
import { useState, useMemo } from 'react';

interface MultiDateSelectorProps {
  selectedDates: string[]; // YYYY-MM-DD 형식 배열
  onDatesChange: (dates: string[]) => void;
  placeholder?: string;
  className?: string;
  highlightStartDate?: Date | null; // 세션 시작일
  highlightEndDate?: Date | null;   // 세션 종료일
}

export function MultiDateSelector({
  selectedDates,
  onDatesChange,
  placeholder = '날짜 선택',
  className,
  highlightStartDate,
  highlightEndDate
}: MultiDateSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);

  // 세션 기간 날짜 배열 생성 (노란색 강조용)
  const sessionPeriodDates = useMemo(() => {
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
  }, [highlightStartDate, highlightEndDate]);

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
    <div className={cn('flex flex-col gap-2', className)}>
      {/* 날짜 선택 버튼 */}
      <Button
        variant="outline"
        className={cn(
          'w-full justify-center text-center font-normal',
          'border-gray-700',
          'focus-visible:ring-0',
          selectedDates.length === 0 && 'text-gray-500 text-xs'
        )}
        onClick={() => setIsOpen(true)}
      >
        <CalendarIcon className="mr-2 h-4 w-4" />
        {selectedDates.length > 0
          ? `${selectedDates.length}개 날짜 선택됨`
          : placeholder}
      </Button>

      {/* 날짜 선택 Dialog */}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>날짜 선택</DialogTitle>
          </DialogHeader>
          <div className="flex justify-center">
            <Calendar
              mode="multiple"
              selected={selectedDateObjects}
              onSelect={handleDateSelect}
              modifiers={{
                sessionPeriod: sessionPeriodDates
              }}
              modifiersClassNames={{
                sessionPeriod: 'bg-yellow-50 hover:bg-yellow-100'
              }}
            />
          </div>
          <div className="text-center text-xs text-gray-500">
            * 날짜를 클릭하면 추가/제거됩니다
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsOpen(false)}
            >
              닫기
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 선택된 날짜 목록 (Badge) */}
      {selectedDates.length > 0 && (
        <div className="grid grid-cols-2 gap-6">
          {selectedDates.map((dateStr) => (
            <Badge
              key={dateStr}
              variant="outline"
              className="gap-1 bg-primary-50 border-primary-600 text-primary-700"
            >
              <span className="text-xs">
                {dayjs(dateStr).format('M/D(ddd)')}
              </span>
              <button
                type="button"
                onClick={(e) => handleRemoveDate(dateStr, e)}
                className="ml-1 hover:bg-primary-100 rounded-full p-0.5"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}
