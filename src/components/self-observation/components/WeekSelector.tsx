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
  isHighlighted?: boolean; // 하이라이트 기간에 포함되는지 여부
}

interface WeekSelectorProps {
  plans: MonthlyPlan[]; // 기존 계획 데이터
  onWeekSelect: (weekInfo: WeekInfo) => void;
  isEditMode?: boolean;
  highlightStartDate?: Date | null; // 하이라이트 시작일
  highlightEndDate?: Date | null;   // 하이라이트 종료일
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
      hasPlans: false // 나중에 업데이트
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
 * 주간 계획 선택 UI
 */
export default function WeekSelector({
  plans,
  onWeekSelect,
  isEditMode = true,
  highlightStartDate,
  highlightEndDate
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

      // 하이라이트 기간에 포함되는지 확인 (주의 일부라도 겹치면 하이라이트)
      if (highlightStartDate && highlightEndDate) {
        const hlStart = new Date(highlightStartDate);
        const hlEnd = new Date(highlightEndDate);
        hlStart.setHours(0, 0, 0, 0);
        hlEnd.setHours(23, 59, 59, 999);

        const weekStart = new Date(week.startDate);
        const weekEnd = new Date(week.endDate);
        weekStart.setHours(0, 0, 0, 0);
        weekEnd.setHours(23, 59, 59, 999);

        // 주와 하이라이트 기간이 겹치는지 확인
        week.isHighlighted = weekStart <= hlEnd && weekEnd >= hlStart;
      } else {
        week.isHighlighted = false;
      }
    });

    return weekList;
  }, [selectedYear, selectedMonth, plans, highlightStartDate, highlightEndDate]);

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
      <p className="text-xs text-gray-500 text-center">
        주를 선택하여 주간 학습 계획을 작성하세요.
      </p>

      {/* 월 선택 */}
      <div className="flex flex-col gap-2 mb-4">
        <h3 className="text-lg font-semibold text-center">
          {selectedYear}년 {selectedMonth}월
        </h3>

        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handlePrevMonth}
            className="w-full justify-center bg-white border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleNextMonth}
            className="w-full justify-center bg-white border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* 주 목록 - 리스트 형태 */}
      <div className="space-y-2">
        {weeks.map((week) => {
          const startDay = getDayOfWeekKorean(week.startDate);
          const endDay = getDayOfWeekKorean(week.endDate);

          // 스타일 결정: hasPlans > isHighlighted > 기본
          let buttonClass = 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400';
          if (week.hasPlans) {
            buttonClass = 'border-primary-500 bg-primary-50 hover:bg-primary-100';
          } else if (week.isHighlighted) {
            buttonClass = 'border-yellow-400 bg-yellow-100 hover:bg-yellow-200';
          }

          return (
            <Button
              key={week.weekNumber}
              variant="outline"
              className={`w-full justify-between h-auto py-3 px-4 ${buttonClass}`}
              onClick={() => isEditMode && onWeekSelect(week)}
            >
              <div className="flex items-center gap-2">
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
    </div>
  );
}
