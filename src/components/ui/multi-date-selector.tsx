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

  // 날짜 토글 (추가/제거)
  const handleDateSelect = (date: Date | undefined) => {
    if (!date) return;

    // Calendar는 로컬 timezone Date를 전달하므로 formatDateFromLocal 사용
    const dateStr = formatDateFromLocal(date);

    if (selectedDates.includes(dateStr)) {
      // 이미 선택된 날짜면 제거
      onDatesChange(selectedDates.filter(d => d !== dateStr));
    } else {
      // 선택되지 않은 날짜면 추가
      onDatesChange([...selectedDates, dateStr].sort());
    }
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
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className={cn(
              'w-full justify-start text-left font-normal',
              selectedDates.length === 0 && 'text-muted-foreground'
            )}
          >
            <CalendarIcon className="mr-2 h-4 w-4" />
            {selectedDates.length > 0
              ? `${selectedDates.length}개 날짜 선택됨`
              : placeholder}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            selected={selectedDateObjects[0]}
            onSelect={handleDateSelect}
            modifiers={{
              selected: selectedDateObjects
            }}
            modifiersStyles={{
              selected: {
                backgroundColor: 'var(--color-primary-600)',
                color: 'white'
              }
            }}
          />
          <div className="p-3 border-t">
            <p className="text-xs text-gray-500">
              * 날짜를 클릭하면 추가/제거됩니다
            </p>
          </div>
        </PopoverContent>
      </Popover>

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
