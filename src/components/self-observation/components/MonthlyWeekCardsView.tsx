'use client';

import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import type { MonthlyPlanCalendarEvent } from '@/types/monthly-plan';
import dayjs from '@/utils/dayjs';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface WeekInfo {
  weekNumber: number;
  startDate: Date;
  endDate: Date;
  label: string;
}

interface MonthlyWeekCardsViewProps {
  currentMonth: string; // YYYY-MM 형식
  events: MonthlyPlanCalendarEvent[];
  onWeekSelect: (weekInfo: { startDate: Date; endDate: Date }) => void;
  onEventClick: (monthlyPlanId: string, date: string, eventType?: 'subjects' | 'todo') => void;
  onDateClick?: (date: string) => void; // 날짜 클릭 핸들러 추가
}

/**
 * 주어진 년월의 모든 주를 계산
 * - 1일부터 7일씩 끊어서 계산
 * - 1주차: 1-7일, 2주차: 8-14일, 3주차: 15-21일, ...
 * - 마지막 주는 남은 날짜만 포함
 */
function getWeeksInMonth(year: number, month: number): WeekInfo[] {
  const weeks: WeekInfo[] = [];
  const lastDay = new Date(year, month, 0).getDate(); // 해당 월의 마지막 날짜

  let weekNumber = 1;
  let currentDay = 1;

  while (currentDay <= lastDay) {
    const startDay = currentDay;
    const endDay = Math.min(currentDay + 6, lastDay); // 7일 또는 월말까지

    const startDate = new Date(year, month - 1, startDay);
    const endDate = new Date(year, month - 1, endDay);

    weeks.push({
      weekNumber,
      startDate,
      endDate,
      label: formatWeekLabel(startDate, endDate),
    });

    currentDay = endDay + 1;
    weekNumber++;
  }

  return weeks;
}

/**
 * 주 레이블 포맷: "M/D-M/D"
 */
function formatWeekLabel(startDate: Date, endDate: Date): string {
  const startMonth = startDate.getMonth() + 1;
  const startDay = startDate.getDate();
  const endMonth = endDate.getMonth() + 1;
  const endDay = endDate.getDate();

  if (startMonth === endMonth) {
    return `${startMonth}/${startDay}-${endDay}`;
  } else {
    return `${startMonth}/${startDay}-${endMonth}/${endDay}`;
  }
}

/**
 * 요일 문자열 (일~토)
 */
function getDayOfWeekKorean(date: Date): string {
  const days = ['일', '월', '화', '수', '목', '금', '토'];
  return days[date.getDay()];
}

/**
 * 날짜별로 이벤트 그룹화
 */
function getEventsForDate(events: MonthlyPlanCalendarEvent[], dateStr: string): MonthlyPlanCalendarEvent[] {
  return events.filter(event => event.date === dateStr);
}

/**
 * 모바일 월간 계획 - 주차별 카드 뷰
 */
export default function MonthlyWeekCardsView({
  currentMonth,
  events,
  onWeekSelect,
  onEventClick,
  onDateClick,
}: MonthlyWeekCardsViewProps) {
  // currentMonth에서 년/월 추출
  const [year, month] = currentMonth.split('-').map(Number);

  // 펼쳐진 주 번호 관리
  const [expandedWeek, setExpandedWeek] = useState<number | null>(null);

  // 주차 목록 계산
  const weeks = useMemo(() => {
    return getWeeksInMonth(year, month);
  }, [year, month]);

  // 주차별로 이벤트가 있는지 확인
  const getWeekEvents = (week: WeekInfo) => {
    const weekEvents: { date: string; dayOfWeek: string; events: MonthlyPlanCalendarEvent[] }[] = [];

    // 주의 모든 날짜를 순회
    let currentDate = dayjs(week.startDate);
    const endDate = dayjs(week.endDate);

    while (currentDate.isBefore(endDate) || currentDate.isSame(endDate, 'day')) {
      const dateStr = currentDate.format('YYYY-MM-DD');
      const dayEvents = getEventsForDate(events, dateStr);

      if (dayEvents.length > 0) {
        weekEvents.push({
          date: dateStr,
          dayOfWeek: getDayOfWeekKorean(currentDate.toDate()),
          events: dayEvents,
        });
      }

      currentDate = currentDate.add(1, 'day');
    }

    return weekEvents;
  };

  return (
    <div className="space-y-3">
      {weeks.map((week) => {
        const weekEvents = getWeekEvents(week);
        const hasEvents = weekEvents.length > 0;
        const startDay = getDayOfWeekKorean(week.startDate);
        const endDay = getDayOfWeekKorean(week.endDate);
        const isExpanded = expandedWeek === week.weekNumber;

        // 해당 주의 모든 날짜 계산
        const weekDates: { date: string; dayOfWeek: string }[] = [];
        let currentDate = dayjs(week.startDate);
        const endDate = dayjs(week.endDate);

        while (currentDate.isBefore(endDate) || currentDate.isSame(endDate, 'day')) {
          weekDates.push({
            date: currentDate.format('YYYY-MM-DD'),
            dayOfWeek: getDayOfWeekKorean(currentDate.toDate()),
          });
          currentDate = currentDate.add(1, 'day');
        }

        return (
          <Card
            key={week.weekNumber}
            className={`transition-all ${
              hasEvents
                ? 'border-primary-500 bg-primary-50/30'
                : ''
            }`}
          >
            <CardHeader
              className="px-3 cursor-pointer hover:bg-gray-50"
              onClick={() => setExpandedWeek(isExpanded ? null : week.weekNumber)}
            >
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base sm:text-lg font-bold text-gray-800">
                    {month}월 {week.weekNumber}주
                  </CardTitle>
                  <div className="text-xs sm:text-sm font-normal text-gray-500">
                    {week.label} ({startDay}~{endDay})
                  </div>
                </div>
                {isExpanded ? (
                  <ChevronUp className="h-5 w-5 text-gray-500" />
                ) : (
                  <ChevronDown className="h-5 w-5 text-gray-500" />
                )}
              </div>
            </CardHeader>

            {isExpanded && (
              <CardContent className="pt-0 pb-0 px-3">
                {/* 날짜 버튼들 */}
                <div className="grid grid-cols-2 gap-1.5">
                  {weekDates.map(({ date, dayOfWeek }) => {
                    const dateEvents = getEventsForDate(events, date);
                    const hasDateEvents = dateEvents.length > 0;
                    const displayDate = dayjs(date).format('M/D');

                    return (
                      <Button
                        key={date}
                        variant={hasDateEvents ? "default" : "outline"}
                        size="sm"
                        className={`w-full justify-center text-xs h-auto py-1 ${
                          hasDateEvents
                            ? 'bg-primary-600 hover:bg-primary-700'
                            : 'hover:bg-gray-50'
                        }`}
                        onClick={() => onDateClick?.(date)}
                      >
                        <div className="flex flex-col items-center w-full leading-tight">
                          <span className="font-semibold leading-tight">{displayDate} ({dayOfWeek})</span>
                          {hasDateEvents && (
                            <span className="text-[10px] opacity-90 leading-tight">
                              {dateEvents.length}개 항목
                            </span>
                          )}
                        </div>
                      </Button>
                    );
                  })}
                </div>

                {/* 기존 이벤트 표시 (있는 경우) */}
                {hasEvents && (
                  <div className="mt-3 pt-3 border-t max-h-[300px] overflow-y-auto space-y-2">
                    {weekEvents.map(({ date, dayOfWeek, events: dayEvents }) => {
                      const displayDate = dayjs(date).format('M/D');

                      return (
                        <div key={date} className="space-y-1">
                          <div className="text-xs font-semibold text-gray-600">
                            {displayDate} ({dayOfWeek})
                          </div>
                          <div className="space-y-1">
                            {dayEvents.map((event) => {
                              const isSubject = event.extendedProps?.eventType === 'subjects';
                              const isTodo = event.extendedProps?.eventType === 'todo';

                              return (
                                <div
                                  key={event.id}
                                  className="px-2 py-1.5 rounded text-xs font-medium cursor-pointer transition-colors"
                                  style={{
                                    backgroundColor: event.backgroundColor || '#16a34a',
                                    color: 'white',
                                  }}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onEventClick(
                                      event.extendedProps?.monthlyPlanId || '',
                                      date,
                                      event.extendedProps?.eventType
                                    );
                                  }}
                                >
                                  <div className="flex items-center gap-1">
                                    {isSubject && <span>📚</span>}
                                    {isTodo && <span>📋</span>}
                                    <span className="truncate">{event.title}</span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            )}
          </Card>
        );
      })}
    </div>
  );
}
