'use client';

import React, { useMemo, useCallback, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { ChevronLeft, ChevronRight, Download, Loader2, Printer } from 'lucide-react';
import WeeklyPlanCard from './WeeklyPlanCard';
import { AutoSaveIndicator } from '@/components/ui/auto-save-indicator';
import { SectionLoading } from '@/components/ui/section-loading';
import { useAutoSave } from '@/hooks/useAutoSave';
import { toast } from 'sonner';
import type { WeeklyPlan } from '@/types/monthly-plan';
import {
  weeklyPlanApi,
  createDefaultWeeklyPlan,
} from '@/lib/api/weekly-plans';
import { validateWeeklyPlans } from '@/lib/validations/weekly-plan';

interface WeeklyPlanViewProps {
  weekStartDate: string; // YYYY-MM-DD
  weekEndDate: string; // YYYY-MM-DD
  sessionId: string;
  plansHandler: any; // 사용 안 함 (호환성 유지용)
  onPrevWeek: () => void;
  onNextWeek: () => void;
  onBackToSelector: () => void;
  onNavigateToDaily?: (date: string) => void;
  isEditMode?: boolean;
}

export default function WeeklyPlanView({
  weekStartDate,
  weekEndDate,
  sessionId,
  plansHandler,
  onPrevWeek,
  onNextWeek,
  onBackToSelector,
  onNavigateToDaily,
  isEditMode = true,
}: WeeklyPlanViewProps) {
  // 수동 복사 상태
  const [showOverwriteConfirm, setShowOverwriteConfirm] = useState(false);
  const [isManualCopying, setIsManualCopying] = useState(false);
  const [showCopyModal, setShowCopyModal] = useState(false);
  const [copiedCount, setCopiedCount] = useState(0);


  // WeeklyPlan 핸들러
  const weeklyPlanHandler = useAutoSave<WeeklyPlan>({
    sessionId,
    defaultItem: () => createDefaultWeeklyPlan(weekStartDate, weekEndDate, weekStartDate),
    validate: validateWeeklyPlans,
    loadData: async (sid) => {
      const data = await weeklyPlanApi.getAll(sid, weekStartDate, weekEndDate);
      return data;
    },
    saveData: async (sid, data) => {
      await weeklyPlanApi.saveAll(sid, weekStartDate, weekEndDate, data);
    },
  });

  // 주간 제목 생성
  const weekTitle = useMemo(() => {
    const start = new Date(weekStartDate);
    const end = new Date(weekEndDate);
    const month = start.getMonth() + 1;
    const startDay = start.getDate();
    const endDay = end.getDate();

    // 주차 계산: 1일부터 7일씩 끊어서 계산
    // 1-7일 → 1주차, 8-14일 → 2주차, ...
    const weekNumber = Math.floor((startDay - 1) / 7) + 1;

    return `${month}월 ${weekNumber}주 (${month}/${startDay}-${endDay})`;
  }, [weekStartDate, weekEndDate]);

  // 주의 모든 날짜 생성
  const datesInWeek = useMemo(() => {
    const dates: { date: string; dayOfWeek: string }[] = [];
    const start = new Date(weekStartDate);
    const end = new Date(weekEndDate);
    const dayNames = ['일', '월', '화', '수', '목', '금', '토'];

    let current = new Date(start);
    while (current <= end) {
      dates.push({
        date: current.toISOString().split('T')[0],
        dayOfWeek: dayNames[current.getDay()],
      });
      current.setDate(current.getDate() + 1);
    }

    return dates;
  }, [weekStartDate, weekEndDate]);

  // 특정 날짜의 WeeklyPlan 목록 가져오기
  const getPlansForDate = useCallback(
    (date: string): WeeklyPlan[] => {
      // date 필드로 필터링 (YYYY-MM-DD 형식)
      return weeklyPlanHandler.data
        .filter((plan) => {
          const planDate = typeof plan.date === 'string' ? plan.date.split('T')[0] : plan.date;
          return planDate === date;
        })
        .sort((a, b) => (a.executionOrder ?? 0) - (b.executionOrder ?? 0));
    },
    [weeklyPlanHandler.data]
  );

  // 과목 추가 (특정 날짜에)
  const handleAddSubject = useCallback(
    (date: string) => {
      weeklyPlanHandler.addItem({
        weekStartDate,
        weekEndDate,
        date, // 선택된 날짜
      });
    },
    [weeklyPlanHandler, weekStartDate, weekEndDate]
  );

  // 과목 삭제
  const handleRemoveSubject = useCallback(
    (date: string, planId: string) => {
      weeklyPlanHandler.deleteItem(planId);
    },
    [weeklyPlanHandler]
  );

  // 과목 업데이트
  const handleUpdatePlan = useCallback(
    (date: string, planId: string, field: string, value: any) => {
      weeklyPlanHandler.updateItem(planId, { [field]: value });
    },
    [weeklyPlanHandler]
  );

  // 과목 순서 변경
  const handleReorderPlans = useCallback(
    (date: string, reorderedPlans: WeeklyPlan[]) => {
      weeklyPlanHandler.reorderItems(reorderedPlans);
    },
    [weeklyPlanHandler]
  );

  // 가져오기 확정 핸들러
  const handleCopyConfirm = useCallback(async () => {
    setShowOverwriteConfirm(false);
    setIsManualCopying(true);

    try {
      const result = await weeklyPlanApi.copyFromMonthlyOverwrite(sessionId, weekStartDate, weekEndDate);

      if (result.success) {
        // 데이터 reload 먼저
        await weeklyPlanHandler.reload();

        // UI 업데이트 완료 후 모달 표시
        setCopiedCount(result.copied);
        setShowCopyModal(true);

        toast.success(result.message || '데이터를 가져왔습니다.');
      }
    } catch (error: any) {
      toast.error(error.message || '데이터 가져오기에 실패했습니다.');
    } finally {
      setIsManualCopying(false);
    }
  }, [sessionId, weekStartDate, weekEndDate, weeklyPlanHandler]);

  // 가져오기 버튼 클릭 핸들러
  const handleCopyClick = useCallback(() => {
    // 기존 데이터가 있으면 확인 다이얼로그 표시
    if (weeklyPlanHandler.data.length > 0) {
      setShowOverwriteConfirm(true);
    } else {
      // 데이터가 없으면 바로 복사
      handleCopyConfirm();
    }
  }, [weeklyPlanHandler.data.length, handleCopyConfirm]);

  // 보고서 버튼 클릭 핸들러
  const handleReport = useCallback(() => {
    if (weeklyPlanHandler.data.length === 0) {
      toast.error('출력할 주간 계획이 없습니다.');
      return;
    }
    const url = `/print/weekly-section?sessionId=${sessionId}&weekStartDate=${weekStartDate}&weekEndDate=${weekEndDate}&mode=report&autoPrint=true`;
    window.open(url, '_blank');
  }, [weeklyPlanHandler.data, sessionId, weekStartDate, weekEndDate]);

  // 활동지 버튼 클릭 핸들러
  const handleWorksheet = useCallback(() => {
    const url = `/print/weekly-section?sessionId=${sessionId}&weekStartDate=${weekStartDate}&weekEndDate=${weekEndDate}&mode=worksheet&autoPrint=true`;
    window.open(url, '_blank');
  }, [sessionId, weekStartDate, weekEndDate]);

  // 로딩 중일 때
  if (weeklyPlanHandler.isLoading) {
    return <SectionLoading />;
  }

  return (
    <>
      <div className="space-y-4">
        {/* 모바일: 세로 배치 */}
        <div className="md:hidden space-y-2">
          {/* 월간/보고서/활동지 버튼 */}
          {isEditMode && (
            <div className="grid grid-cols-3 gap-2">
              <Button
                onClick={handleCopyClick}
                disabled={isManualCopying}
                size="sm"
                variant="outline"
                className="flex items-center justify-center gap-1 w-full bg-white border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400"
              >
                {isManualCopying ? (
                  <>
                    <Loader2 className="h-3 w-3 animate-spin" />
                    <span className="text-xs">중...</span>
                  </>
                ) : (
                  <>
                    <Download className="h-3 w-3" />
                    <span className="text-xs">월간</span>
                  </>
                )}
              </Button>
              <Button
                onClick={handleReport}
                size="sm"
                className="flex items-center justify-center gap-1 w-full bg-primary-600 hover:bg-primary-700"
              >
                <Printer className="h-3 w-3" />
                <span className="text-xs">보고서</span>
              </Button>
              <Button
                onClick={handleWorksheet}
                size="sm"
                className="flex items-center justify-center gap-1 w-full bg-secondary-600 hover:bg-secondary-700"
              >
                <Printer className="h-3 w-3" />
                <span className="text-xs">활동지</span>
              </Button>
            </div>
          )}

          {/* 주 목록으로 */}
          <Button variant="outline" size="sm" onClick={onBackToSelector} className="w-full bg-white border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400">
            <ChevronLeft className="h-4 w-4 mr-1" />
            주 목록으로
          </Button>

          {/* 제목 */}
          <div className="text-center">
            <h2 className="text-base sm:text-lg font-semibold">{weekTitle}</h2>
          </div>
        </div>

        {/* 데스크톱: 가로 배치 (주 목록 | 제목 | 월간/프린트) */}
        <div className="hidden md:flex items-center justify-between">
          {/* 왼쪽: 주 목록으로 */}
          <Button variant="outline" size="sm" onClick={onBackToSelector} className="bg-white border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400">
            <ChevronLeft className="h-4 w-4 mr-1" />
            주 목록으로
          </Button>

          {/* 가운데: 제목 */}
          <h2 className="text-lg md:text-xl font-semibold">{weekTitle}</h2>

          {/* 오른쪽: 월간/보고서/활동지 */}
          {isEditMode && (
            <div className="flex items-center gap-2">
              <Button
                onClick={handleCopyClick}
                disabled={isManualCopying}
                size="sm"
                variant="outline"
                className="flex items-center gap-1.5 bg-white border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400"
              >
                {isManualCopying ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>가져오는 중...</span>
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4" />
                    <span>월간</span>
                  </>
                )}
              </Button>
              <Button
                onClick={handleReport}
                size="sm"
                className="flex items-center gap-2 bg-primary-600 hover:bg-primary-700"
              >
                <Printer className="h-4 w-4" />
                <span>보고서</span>
              </Button>
              <Button
                onClick={handleWorksheet}
                size="sm"
                className="flex items-center gap-2 bg-secondary-600 hover:bg-secondary-700"
              >
                <Printer className="h-4 w-4" />
                <span>활동지</span>
              </Button>
            </div>
          )}
        </div>

        {/* 날짜별 카드 목록 */}
        {datesInWeek.map(({ date, dayOfWeek }) => (
          <WeeklyPlanCard
            key={date}
            date={date}
            dayOfWeek={dayOfWeek}
            weeklyPlans={getPlansForDate(date)}
            onAddSubject={() => handleAddSubject(date)}
            onRemoveSubject={(planId) => handleRemoveSubject(date, planId)}
            onUpdatePlan={(planId, field, value) => handleUpdatePlan(date, planId, field, value)}
            onReorder={(plans) => handleReorderPlans(date, plans)}
            onNavigateToDaily={onNavigateToDaily}
            isEditMode={isEditMode}
            isSaving={weeklyPlanHandler.isSaving}
            lastSaved={weeklyPlanHandler.lastSaved}
          />
        ))}
      </div>

      {/* 복사 완료 모달 */}
      <AlertDialog open={showCopyModal} onOpenChange={setShowCopyModal}>
        <AlertDialogContent className="bg-[#f0fdf7] border-[#dcfce9]">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-secondary-600">
              월간 계획에서 {copiedCount}개 과목을 가져왔습니다
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-1">
              • 월간 달력에 등록된 날짜별 과목을 복사했습니다.
              <br />
              • 각 과목의 학습 로드맵 데이터(교재명, 출판사, 학습내용, 단원, 쪽 수)를 함께 복사했습니다.
              <br />
              • 월간 계획에서 수정한 내용(단원/쪽)이 반영되었습니다.
              <br />
              • 이후 수정은 각자 독립적으로 관리됩니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction
              className="bg-secondary-600 hover:bg-secondary-700"
              onClick={() => setShowCopyModal(false)}
            >
              확인
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 가져오기 확인 다이얼로그 */}
      <AlertDialog open={showOverwriteConfirm} onOpenChange={setShowOverwriteConfirm}>
        <AlertDialogContent className="bg-[#f0fdf7] border-[#dcfce9]">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-secondary-600">
              월간 계획에서 가져오시겠습니까?
            </AlertDialogTitle>
            <AlertDialogDescription>
              현재 주간 계획에 {weeklyPlanHandler.data.length}개의 과목이 있습니다.
              <br />
              <br />
              <strong>월간 계획에서 가져오기:</strong>
              <br />
              • 월간 달력에 등록된 날짜별 과목을 가져옵니다
              <br />
              • 각 과목의 학습 로드맵 데이터(교재명, 출판사, 학습내용, 단원, 쪽 수)를 함께 가져옵니다
              <br />
              • 월간 계획에서 수정한 내용(단원/쪽)이 반영됩니다
              <br />
              • 수동으로 추가한 항목은 유지됩니다
              <br />
              • 이전에 월간 계획에서 가져온 항목은 최신 데이터로 업데이트됩니다
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              className="bg-secondary-600 hover:bg-secondary-700"
              onClick={() => handleCopyConfirm()}
            >
              확인
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

    </>
  );
}
