'use client';

import * as React from 'react';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import { CalendarIcon } from 'lucide-react';

import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';

/**
 * 문자열이 유효한 날짜 형식인지 확인
 */
function isValidDateString(dateString: string): boolean {
  if (!dateString || dateString.trim() === '') return false;
  
  // YYYY-MM-DD 형식 체크
  const datePattern = /^\d{4}-\d{2}-\d{2}$/;
  if (!datePattern.test(dateString)) return false;
  
  // 실제 유효한 날짜인지 확인
  const date = new Date(dateString);
  return !isNaN(date.getTime()) && dateString === format(date, 'yyyy-MM-dd');
}

interface DatePickerProps {
  /**
   * 선택된 날짜 (YYYY-MM-DD 형식)
   */
  value?: string;
  /**
   * 날짜 변경 핸들러
   */
  onChange?: (value: string) => void;
  /**
   * 플레이스홀더 텍스트
   */
  placeholder?: string;
  /**
   * 비활성화 여부
   */
  disabled?: boolean;
  /**
   * 추가 CSS 클래스
   */
  className?: string;
  /**
   * 최소 선택 가능 날짜
   */
  minDate?: Date;
  /**
   * 최대 선택 가능 날짜
   */
  maxDate?: Date;
  /**
   * 세션 기간 강조 시작일 (노란색 배경)
   */
  highlightStartDate?: Date | null;
  /**
   * 세션 기간 강조 종료일 (노란색 배경)
   */
  highlightEndDate?: Date | null;
  /**
   * 고정시간표 시작일 (우선순위 높음)
   */
  fixedScheduleStartDate?: Date | null;
  /**
   * 고정시간표 종료일 (우선순위 높음)
   */
  fixedScheduleEndDate?: Date | null;
}

/**
 * 단일 날짜 선택 컴포넌트
 *
 * 기능:
 * - 달력 팝오버에서 날짜 선택
 * - "2024년 3월 15일" 형태로 표시
 * - 한국어 로케일 지원
 * - minDate/maxDate로 선택 가능 날짜 제한 가능
 */
export default function DatePicker({
  value,
  onChange,
  placeholder = "날짜를 선택하세요",
  disabled = false,
  className,
  minDate,
  maxDate,
  highlightStartDate,
  highlightEndDate,
  fixedScheduleStartDate,
  fixedScheduleEndDate,
}: DatePickerProps) {
  const [isOpen, setIsOpen] = React.useState(false);

  // 문자열 날짜를 Date 객체로 변환 (유효한 날짜인지 확인)
  const dateValue = value && isValidDateString(value) ? new Date(value) : undefined;

  // 세션 기간 날짜 배열 생성 (노란색 강조용, 우선순위: 고정시간표 > 세션 기간)
  const sessionPeriodDates = React.useMemo(() => {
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

  // minDate가 제공되면 시간 정보 제거하여 날짜만 비교하도록 설정
  let effectiveMinDate: Date | undefined;
  if (minDate !== undefined) {
    effectiveMinDate = new Date(minDate);
    effectiveMinDate.setHours(0, 0, 0, 0);
  }

  const handleDateSelect = (date: Date | undefined) => {
    if (date && onChange) {
      const formattedDate = format(date, 'yyyy-MM-dd');
      onChange(formattedDate);
    }
    setIsOpen(false);
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className={cn(
            "h-9 font-normal text-sm",
            "justify-start text-left min-[1375px]:justify-center min-[1375px]:text-center",
            "border-gray-700",
            "focus-visible:ring-0",
            !value && "text-gray-500",
            className
          )}
          disabled={disabled}
        >
          <CalendarIcon className="mr-2 h-4 w-4" />
          {value && isValidDateString(value) ? (
            format(new Date(value), 'yyyy년 M월 d일', { locale: ko })
          ) : value ? (
            <span className="text-blue-600">{value}</span>
          ) : (
            <span>{placeholder}</span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={dateValue}
          onSelect={handleDateSelect}
          initialFocus
          locale={ko}
          disabled={(date) => {
            if (effectiveMinDate && date < effectiveMinDate) return true;
            if (maxDate) {
              const normalizedMaxDate = new Date(maxDate);
              normalizedMaxDate.setHours(0, 0, 0, 0);
              if (date > normalizedMaxDate) return true;
            }
            return false;
          }}
          modifiers={{
            sessionPeriod: sessionPeriodDates
          }}
          modifiersClassNames={{
            sessionPeriod: 'bg-yellow-200 hover:bg-yellow-200'
          }}
        />
      </PopoverContent>
    </Popover>
  );
}