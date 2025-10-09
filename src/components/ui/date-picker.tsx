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
}

/**
 * 단일 날짜 선택 컴포넌트
 *
 * 기능:
 * - 달력 팝오버에서 날짜 선택
 * - "2024년 3월 15일" 형태로 표시
 * - 한국어 로케일 지원
 * - 기본적으로 오늘 날짜 이후만 선택 가능 (minDate로 override 가능)
 */
export default function DatePicker({
  value,
  onChange,
  placeholder = "날짜를 선택하세요",
  disabled = false,
  className,
  minDate,
  maxDate,
}: DatePickerProps) {
  const [isOpen, setIsOpen] = React.useState(false);

  // 문자열 날짜를 Date 객체로 변환 (유효한 날짜인지 확인)
  const dateValue = value && isValidDateString(value) ? new Date(value) : undefined;

  // minDate가 제공되지 않으면 오늘 날짜를 기본값으로 사용
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // minDate도 시간 정보 제거하여 날짜만 비교하도록 설정
  let effectiveMinDate: Date;
  if (minDate !== undefined) {
    effectiveMinDate = new Date(minDate);
    effectiveMinDate.setHours(0, 0, 0, 0);
  } else {
    effectiveMinDate = today;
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
          variant="outline"
          className={cn(
            "justify-start text-left font-normal",
            !value && "text-muted-foreground",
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
        />
      </PopoverContent>
    </Popover>
  );
}