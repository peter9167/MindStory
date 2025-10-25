'use client';

import React, { useState, useMemo } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, CheckCircle } from 'lucide-react';
import type { MonthlyPlan } from '@/types/monthly-plan';

interface WeekInfo {
  weekNumber: number;
  startDate: Date;
  endDate: Date;
  label: string;
  hasPlans: boolean;
}

interface WeekSelectorProps {
  plans: MonthlyPlan[]; // 기존 계획 데이터
  onWeekSelect: (weekInfo: WeekInfo) => void;
  isEditMode?: boolean;
}

/**
 * 주어진 년월의 모든 주를 계산
 * - 첫 주: 1일부터 그 주의 토요일까지
 * - 나머지: 일요일부터 토요일까지
 */
function getWeeksInMonth(year: number, month: number): WeekInfo[] {
  const weeks: WeekInfo[] = [];
  const firstDay = new Date(year, month - 1, 1);
  const lastDay = new Date(year, month, 0);

  let currentStart = new Date(firstDay);
  let weekNumber = 1;

  while (currentStart <= lastDay) {
    let weekEnd: Date;

    if (weekNumber === 1) {
      // 첫 주: 1일부터 그 주의 토요일까지
      const firstDayOfWeek = firstDay.getDay(); // 0(일) ~ 6(토)
      const daysUntilSaturday = firstDayOfWeek === 0 ? 6 : 6 - firstDayOfWeek;
      weekEnd = new Date(firstDay);
      weekEnd.setDate(firstDay.getDate() + daysUntilSaturday);
    } else {
      // 나머지 주: 일요일부터 토요일까지
      weekEnd = new Date(currentStart);
      weekEnd.setDate(currentStart.getDate() + 6);
    }

    // 월 범위를 벗어나지 않도록 조정
    if (weekEnd > lastDay) {
      weekEnd = new Date(lastDay);
    }

    weeks.push({
      weekNumber,
      startDate: new Date(currentStart),
      endDate: new Date(weekEnd),
      label: formatWeekLabel(currentStart, weekEnd),
      hasPlans: false // 나중에 업데이트
    });

    // 다음 주 시작일 (일요일)
    currentStart = new Date(weekEnd);
    currentStart.setDate(currentStart.getDate() + 1);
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
 * 주간 계획 선택 UI
 */
export default function WeekSelector({
  plans,
  onWeekSelect,
  isEditMode = true
}: WeekSelectorProps) {
  const today = new Date();
  const [selectedYear, setSelectedYear] = useState(today.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(today.getMonth() + 1); // 1-12

  // 주 목록 계산
  const weeks = useMemo(() => {
    const weekList = getWeeksInMonth(selectedYear, selectedMonth);

    // 기존 계획 데이터를 확인하여 hasPlans 업데이트
    weekList.forEach(week => {
      const hasPlans = plans.some(plan => {
        if (plan.planType !== 'weekly') return false;
        if (!plan.weekStartDate || !plan.weekEndDate) return false;

        const planStart = new Date(plan.weekStartDate);
        const planEnd = new Date(plan.weekEndDate);

        return (
          planStart.getTime() === week.startDate.getTime() &&
          planEnd.getTime() === week.endDate.getTime()
        );
      });

      week.hasPlans = hasPlans;
    });

    return weekList;
  }, [selectedYear, selectedMonth, plans]);

  // 이전 월
  const handlePrevMonth = () => {
    if (selectedMonth === 1) {
      setSelectedYear(selectedYear - 1);
      setSelectedMonth(12);
    } else {
      setSelectedMonth(selectedMonth - 1);
    }
  };

  // 다음 월
  const handleNextMonth = () => {
    if (selectedMonth === 12) {
      setSelectedYear(selectedYear + 1);
      setSelectedMonth(1);
    } else {
      setSelectedMonth(selectedMonth + 1);
    }
  };

  return (
    <div className="space-y-4">
      {/* 월 선택 */}
      <div className="flex items-center justify-between mb-4">
        <Button
          variant="outline"
          size="sm"
          onClick={handlePrevMonth}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>

        <h3 className="text-lg font-semibold">
          {selectedYear}년 {selectedMonth}월
        </h3>

        <Button
          variant="outline"
          size="sm"
          onClick={handleNextMonth}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {/* 주 목록 - 리스트 형태 */}
      <div className="space-y-2">
        {weeks.map((week) => {
          const startDay = getDayOfWeekKorean(week.startDate);
          const endDay = getDayOfWeekKorean(week.endDate);

          return (
            <Button
              key={week.weekNumber}
              variant="outline"
              className={`w-full justify-between h-auto py-3 px-4 ${
                week.hasPlans
                  ? 'border-primary-500 bg-primary-50 hover:bg-primary-100'
                  : 'hover:bg-gray-50'
              }`}
              onClick={() => isEditMode && onWeekSelect(week)}
            >
              <div className="flex items-center gap-3">
                <span className="font-semibold text-base">
                  {selectedMonth}월 {week.weekNumber}주
                </span>
                <span className="text-xs text-gray-500">
                  {week.label} ({startDay}~{endDay})
                </span>
              </div>
              {week.hasPlans && (
                <CheckCircle className="h-5 w-5 text-primary-600" />
              )}
            </Button>
          );
        })}
      </div>

      <p className="text-xs text-gray-500 text-center mt-4">
        주를 선택하여 주간 학습 계획을 작성하세요.
      </p>
    </div>
  );
}
