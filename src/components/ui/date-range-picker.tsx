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

interface DateRangePickerProps {
  /**
   * 선택된 날짜 범위 (문자열 형식: "2024.03.01 ~ 2024.12.31")
   */
  value?: string;
  /**
   * 날짜 범위 변경 핸들러 (문자열)
   */
  onChange?: (value: string) => void;
  /**
   * 시작 날짜 (Date 객체 또는 YYYY-MM-DD 문자열)
   */
  startDate?: Date | string | null;
  /**
   * 종료 날짜 (Date 객체 또는 YYYY-MM-DD 문자열)
   */
  endDate?: Date | string | null;
  /**
   * 날짜 범위 변경 핸들러 (YYYY-MM-DD 문자열)
   */
  onDateChange?: (startDate: string | null, endDate: string | null) => void;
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
 * 날짜 범위 선택 컴포넌트
 *
 * 기능:
 * - 시작일과 종료일을 각각 달력에서 선택
 * - "2024.03 ~ 2024.12" 형태로 표시
 * - 한국어 로케일 지원
 * - 시작일: 오늘 날짜 이후만 선택 가능
 * - 종료일: 시작일 이후만 선택 가능
 */
export default function DateRangePicker({
  value,
  onChange,
  startDate: propStartDate,
  endDate: propEndDate,
  onDateChange,
  placeholder = "날짜 범위 선택",
  disabled = false,
  className,
  highlightStartDate,
  highlightEndDate,
  fixedScheduleStartDate,
  fixedScheduleEndDate
}: DateRangePickerProps) {
  const [internalStartDate, setInternalStartDate] = React.useState<Date | undefined>();
  const [internalEndDate, setInternalEndDate] = React.useState<Date | undefined>();
  const [isStartOpen, setIsStartOpen] = React.useState(false);
  const [isEndOpen, setIsEndOpen] = React.useState(false);

  // Date 객체 prop이 제공되는 경우 controlled 모드
  const isControlled = propStartDate !== undefined || propEndDate !== undefined;
  const startDate = isControlled
    ? (propStartDate ? new Date(propStartDate) : undefined)
    : internalStartDate;
  const endDate = isControlled
    ? (propEndDate ? new Date(propEndDate) : undefined)
    : internalEndDate;

  // 오늘 날짜 (시간 제외)
  const today = React.useMemo(() => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    return date;
  }, []);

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

  // value prop에서 날짜 범위 파싱 (문자열 모드)
  React.useEffect(() => {
    if (isControlled) return; // Controlled 모드에서는 무시

    if (value && value.includes('~') && value !== '') {
      try {
        const [startStr, endStr] = value.split('~').map(s => s.trim());

        // "2024.03" 또는 "2024.03.01" 형태를 Date 객체로 변환
        const parseDate = (dateStr: string) => {
          if (dateStr.includes('.')) {
            const parts = dateStr.split('.');
            const year = parseInt(parts[0] || '');
            const month = parseInt(parts[1] || '') - 1; // JavaScript는 0부터 시작
            const day = parts[2] ? parseInt(parts[2]) : 1; // 일수가 없으면 1일로 설정
            return new Date(year, month, day);
          }
          return null;
        };

        const parsedStart = parseDate(startStr);
        const parsedEnd = parseDate(endStr);

        if (parsedStart && !isNaN(parsedStart.getTime())) {
          setInternalStartDate(parsedStart);
        }
        if (parsedEnd && !isNaN(parsedEnd.getTime())) {
          setInternalEndDate(parsedEnd);
        }
      } catch (error) {
        console.warn('날짜 파싱 실패:', value);
        setInternalStartDate(undefined);
        setInternalEndDate(undefined);
      }
    } else if (!value || value === '') {
      setInternalStartDate(undefined);
      setInternalEndDate(undefined);
    }
  }, [value, isControlled]);

  // 시작일 변경 처리
  const handleStartDateChange = (newDate: Date | undefined) => {
    setIsStartOpen(false);

    if (isControlled) {
      // Controlled 모드: onDateChange 호출 (YYYY-MM-DD 문자열 전달)
      if (onDateChange) {
        const startStr = newDate ? format(newDate, 'yyyy-MM-dd') : null;
        const endStr = endDate ? format(endDate, 'yyyy-MM-dd') : null;
        onDateChange(startStr, endStr);
      }
    } else {
      // Uncontrolled 모드: 내부 상태 업데이트
      setInternalStartDate(newDate);

      // 시작일과 종료일이 모두 있을 때만 onChange 호출
      if (newDate && endDate && onChange) {
        const startStr = format(newDate, 'yyyy.MM.dd', { locale: ko });
        const endStr = format(endDate, 'yyyy.MM.dd', { locale: ko });
        const result = `${startStr} ~ ${endStr}`;
        onChange(result);
      }
    }
  };

  // 종료일 변경 처리
  const handleEndDateChange = (newDate: Date | undefined) => {
    setIsEndOpen(false);

    if (isControlled) {
      // Controlled 모드: onDateChange 호출 (YYYY-MM-DD 문자열 전달)
      if (onDateChange) {
        const startStr = startDate ? format(startDate, 'yyyy-MM-dd') : null;
        const endStr = newDate ? format(newDate, 'yyyy-MM-dd') : null;
        onDateChange(startStr, endStr);
      }
    } else {
      // Uncontrolled 모드: 내부 상태 업데이트
      setInternalEndDate(newDate);

      // 시작일과 종료일이 모두 있을 때만 onChange 호출
      if (startDate && newDate && onChange) {
        const startStr = format(startDate, 'yyyy.MM.dd', { locale: ko });
        const endStr = format(newDate, 'yyyy.MM.dd', { locale: ko });
        const result = `${startStr} ~ ${endStr}`;
        onChange(result);
      }
    }
  };

  // displayText는 더 이상 사용하지 않음 (각 버튼이 개별 표시)

  return (
    <div className={cn("flex flex-col sm:flex-row sm:items-center gap-1", className)}>
      {/* 시작일 선택 */}
      <div className="flex-1">
        <Popover open={isStartOpen} onOpenChange={setIsStartOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn(
                "w-full font-normal",
                "justify-start text-left min-[1375px]:justify-center min-[1375px]:text-center",
                "border-gray-700",
                "focus-visible:ring-0",
                !startDate && "text-gray-500"
              )}
              disabled={disabled}
            >
              <CalendarIcon className="mr-1 h-4 w-4" />
              {startDate ? format(startDate, 'yy.MM.dd', { locale: ko }) : '시작일'}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={startDate}
              onSelect={handleStartDateChange}
              locale={ko}
              initialFocus
              disabled={(date) => {
                const normalizedDate = new Date(date);
                normalizedDate.setHours(0, 0, 0, 0);
                return normalizedDate < today;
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
      </div>

      <span className="hidden sm:block text-gray-500">~</span>

      {/* 종료일 선택 */}
      <div className="flex-1">
        <Popover open={isEndOpen} onOpenChange={setIsEndOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn(
                "w-full font-normal",
                "justify-start text-left min-[1375px]:justify-center min-[1375px]:text-center",
                "border-gray-700",
                "focus-visible:ring-0",
                !endDate && "text-gray-500"
              )}
              disabled={disabled}
            >
              <CalendarIcon className="mr-1 h-4 w-4" />
              {endDate ? format(endDate, 'yy.MM.dd', { locale: ko }) : '종료일'}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={endDate}
              onSelect={handleEndDateChange}
              locale={ko}
              initialFocus
              disabled={(date) => {
                const normalizedDate = new Date(date);
                normalizedDate.setHours(0, 0, 0, 0);

                if (startDate) {
                  const normalizedStart = new Date(startDate);
                  normalizedStart.setHours(0, 0, 0, 0);
                  return normalizedDate < normalizedStart;
                }
                return normalizedDate < today;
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
      </div>
    </div>
  );
}