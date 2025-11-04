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
import { useState } from 'react';

interface MultiDateSelectorProps {
  selectedDates: string[]; // YYYY-MM-DD 형식 배열
  onDatesChange: (dates: string[]) => void;
  placeholder?: string;
  className?: string;
}

export function MultiDateSelector({
  selectedDates,
  onDatesChange,
  placeholder = '날짜 선택',
  className
}: MultiDateSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);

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
          'w-full justify-start text-left font-normal',
          selectedDates.length === 0 && 'text-muted-foreground'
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
        <div className="flex flex-wrap gap-1">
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
