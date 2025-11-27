'use client';

import React, { useState, useCallback, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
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
import { ChevronLeft, ChevronRight } from 'lucide-react';
import DailyPlanCard from './DailyPlanCard';
import DailyPlanDetailModal from './DailyPlanDetailModal';
import { AutoSaveIndicator } from '@/components/ui/auto-save-indicator';
import { SectionLoading } from '@/components/ui/section-loading';
import { useAutoSave } from '@/hooks/useAutoSave';
import { toast } from 'sonner';
import type { DailyPlan } from '@/types/monthly-plan';
import {
  dailyPlanApi,
  createDefaultDailyPlan,
  validateDailyPlans,
} from '@/lib/api/daily-plans';

interface DailyPlanViewProps {
  selectedDate: string; // YYYY-MM-DD
  sessionId: string;
  onDateChange: (date: string) => void;
  onNavigateToWeekly?: () => void;
  isEditMode?: boolean;
}

export default function DailyPlanView({
  selectedDate,
  sessionId,
  onDateChange,
  onNavigateToWeekly,
  isEditMode = true,
}: DailyPlanViewProps) {
  const router = useRouter();

  // 수동 복사 상태
  const [showOverwriteConfirm, setShowOverwriteConfirm] = useState(false);
  const [isManualCopying, setIsManualCopying] = useState(false);
  const [showCopyModal, setShowCopyModal] = useState(false);
  const [copiedCount, setCopiedCount] = useState(0);

  // 상세보기 모달 상태
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedPlanForDetail, setSelectedPlanForDetail] = useState<DailyPlan | null>(null);

  // DailyPlan 핸들러
  const dailyPlanHandler = useAutoSave<DailyPlan>({
    sessionId,
    defaultItem: () => createDefaultDailyPlan(selectedDate),
    validate: validateDailyPlans,
    loadData: async (sid) => {
      const data = await dailyPlanApi.getAll(sid, selectedDate);
      return data;
    },
    saveData: async (sid, data) => {
      await dailyPlanApi.saveAll(sid, selectedDate, data);
    },
  });

  // reload 함수를 ref로 저장 (무한 루프 방지)
  const reloadRef = useRef(dailyPlanHandler.reload);
  useEffect(() => {
    reloadRef.current = dailyPlanHandler.reload;
  }, [dailyPlanHandler.reload]);

  // 날짜 포맷 (YYYY년 MM월 DD일 (요일))
  const formatDateWithDay = useCallback((dateStr: string) => {
    const d = new Date(dateStr);
    const year = d.getFullYear();
    const month = d.getMonth() + 1;
    const day = d.getDate();
    const dayNames = ['일', '월', '화', '수', '목', '금', '토'];
    const dayOfWeek = dayNames[d.getDay()];
    return `${year}년 ${month}월 ${day}일 (${dayOfWeek})`;
  }, []);

  // 요일만 가져오기
  const getDayOfWeek = useCallback((dateStr: string): string => {
    const d = new Date(dateStr);
    const dayNames = ['일', '월', '화', '수', '목', '금', '토'];
    return dayNames[d.getDay()] || '월';
  }, []);

  // 이전 날짜
  const handlePrevDay = useCallback(() => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() - 1);
    onDateChange(d.toISOString().split('T')[0]);
  }, [selectedDate, onDateChange]);

  // 다음 날짜
  const handleNextDay = useCallback(() => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + 1);
    onDateChange(d.toISOString().split('T')[0]);
  }, [selectedDate, onDateChange]);

  // 주간에서 가져오기 확정 핸들러
  const handleCopyFromWeeklyConfirm = useCallback(async () => {
    setShowOverwriteConfirm(false);
    setIsManualCopying(true);

    try {
      // 해당 날짜가 속한 주의 일요일(주 시작)과 토요일(주 끝) 계산
      const date = new Date(selectedDate + 'T00:00:00');
      const dayOfWeek = date.getDay(); // 0(일) ~ 6(토)

      // 일요일로 이동
      const weekStart = new Date(date);
      weekStart.setDate(date.getDate() - dayOfWeek);

      // 토요일로 이동
      const weekEnd = new Date(date);
      weekEnd.setDate(date.getDate() + (6 - dayOfWeek));

      const weekStartDate = weekStart.toISOString().split('T')[0];
      const weekEndDate = weekEnd.toISOString().split('T')[0];

      const result = await dailyPlanApi.copyFromWeeklyOverwrite(
        sessionId,
        selectedDate,
        weekStartDate,
        weekEndDate
      );

      if (result.success) {
        // 데이터 reload 먼저
        await dailyPlanHandler.reload();

        // UI 업데이트 완료 후 모달 표시
        setCopiedCount(result.copied);
        setShowCopyModal(true);

        toast.success(result.message || '주간 계획에서 데이터를 가져왔습니다.');
      }
    } catch (error: any) {
      toast.error(error.message || '주간 계획 복사에 실패했습니다.');
    } finally {
      setIsManualCopying(false);
    }
  }, [sessionId, selectedDate, dailyPlanHandler]);

  // 주간에서 가져오기 버튼 클릭 핸들러
  const handleCopyFromWeeklyClick = useCallback(() => {
    // 기존 데이터가 있으면 확인 다이얼로그 표시
    if (dailyPlanHandler.data.length > 0) {
      setShowOverwriteConfirm(true);
    } else {
      // 데이터가 없으면 바로 복사
      handleCopyFromWeeklyConfirm();
    }
  }, [dailyPlanHandler.data.length, handleCopyFromWeeklyConfirm]);

  // selectedDate 변경 시 데이터 reload
  useEffect(() => {
    reloadRef.current();
  }, [selectedDate]);

  // 과목 추가
  const handleAddPlan = useCallback(() => {
    dailyPlanHandler.addItem();
  }, [dailyPlanHandler]);

  // 과목 삭제
  const handleRemovePlan = useCallback(
    (planId: string) => {
      dailyPlanHandler.deleteItem(planId);
    },
    [dailyPlanHandler]
  );

  // 과목 업데이트
  const handleUpdatePlan = useCallback(
    (planId: string, field: string, value: any) => {
      dailyPlanHandler.updateItem(planId, { [field]: value });
    },
    [dailyPlanHandler]
  );

  // 과목 순서 변경
  const handleReorderPlans = useCallback(
    (reorderedPlans: DailyPlan[]) => {
      dailyPlanHandler.reorderItems(reorderedPlans);
    },
    [dailyPlanHandler]
  );

  // 상세보기 모달 열기
  const handleOpenDetail = useCallback((plan: DailyPlan) => {
    setSelectedPlanForDetail(plan);
    setDetailModalOpen(true);
  }, []);

  // 상세보기 모달 닫기
  const handleCloseDetail = useCallback(() => {
    setDetailModalOpen(false);
    setSelectedPlanForDetail(null);
  }, []);

  // AI 문제 페이지로 이동
  const handleOpenQuiz = useCallback((plan: DailyPlan) => {
    // Quiz 페이지에서 돌아올 때 일일 탭으로 복귀하도록 tab=daily 파라미터 포함
    router.push(`/self-observation/daily/quiz?planId=${plan.id}&date=${selectedDate}&sessionId=${sessionId}&returnTab=daily`);
  }, [router, selectedDate, sessionId]);

  // 상세 정보 저장
  const handleSaveDetail = useCallback(
    (updates: { selfStudyStory?: string; coreTalk?: string; reflection?: string }) => {
      if (!selectedPlanForDetail) return;

      // 각 필드를 개별적으로 업데이트
      Object.entries(updates).forEach(([field, value]) => {
        if (value !== undefined) {
          handleUpdatePlan(selectedPlanForDetail.id, field, value);
        }
      });
    },
    [selectedPlanForDetail, handleUpdatePlan]
  );

  return (
    <>
      <div className="space-y-4">
        {/* 헤더 */}
        <div className="flex flex-col gap-2 mb-4">
          {/* 모바일: 날짜를 위에 표시 */}
          <h2 className="text-lg font-semibold text-center sm:hidden">
            {formatDateWithDay(selectedDate)}
          </h2>

          {/* 주간으로 버튼과 날짜 (데스크톱에서만 날짜 표시) */}
          <div className="flex items-center justify-between gap-4">
            {onNavigateToWeekly && (
              <Button variant="outline" size="sm" onClick={onNavigateToWeekly} className="inline-flex w-fit px-2 justify-start bg-white border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400">
                <ChevronLeft className="h-4 w-4 mr-1" />
                주간으로
              </Button>
            )}
            <h2 className="hidden sm:block text-xl font-semibold flex-1 text-center">
              {formatDateWithDay(selectedDate)}
            </h2>
            {/* 빈 공간 (주간으로 버튼과 균형 맞추기) - 데스크톱만 */}
            {onNavigateToWeekly && <div className="hidden sm:block w-[88px]" />}
          </div>

          {/* 이전/다음 날짜 버튼 */}
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" size="sm" onClick={handlePrevDay} className="w-full justify-center bg-white border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400">
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={handleNextDay} className="w-full justify-center bg-white border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400">
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* 일일 계획 카드 */}
        {dailyPlanHandler.isLoading ? (
          <SectionLoading />
        ) : (
          <DailyPlanCard
            date={selectedDate}
            dayOfWeek={getDayOfWeek(selectedDate)}
            dailyPlans={dailyPlanHandler.data}
            onAddPlan={handleAddPlan}
            onRemovePlan={handleRemovePlan}
            onUpdatePlan={handleUpdatePlan}
            onOpenDetail={handleOpenDetail}
            onOpenQuiz={handleOpenQuiz}
            onReorder={handleReorderPlans}
            onCopyFromWeekly={isEditMode ? handleCopyFromWeeklyClick : undefined}
            isManualCopying={isManualCopying}
            isEditMode={isEditMode}
            isSaving={dailyPlanHandler.isSaving}
            lastSaved={dailyPlanHandler.lastSaved}
          />
        )}
      </div>

      {/* 복사 완료 모달 */}
      <AlertDialog open={showCopyModal} onOpenChange={setShowCopyModal}>
        <AlertDialogContent className="bg-[#f0fdf7] border-[#dcfce9]">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-secondary-600">
              주간 계획에서 {copiedCount}개 과목을 가져왔습니다
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-1">
              • 해당 날짜의 주간 계획을 일일 계획으로 복사했습니다.
              <br />
              • 이후 수정은 각자 독립적으로 관리됩니다.
              <br />
              • 진행도, 상세 내용을 추가로 입력할 수 있습니다.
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

      {/* 덮어쓰기 확인 다이얼로그 */}
      <AlertDialog open={showOverwriteConfirm} onOpenChange={setShowOverwriteConfirm}>
        <AlertDialogContent className="bg-[#f0fdf7] border-[#dcfce9]">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-secondary-600">
              기존 일일 계획을 덮어쓰시겠습니까?
            </AlertDialogTitle>
            <AlertDialogDescription>
              현재 일일 계획에 {dailyPlanHandler.data.length}개의 과목이 있습니다.
              <br />
              주간 계획에서 가져오면 기존 데이터가 모두 삭제되고 새 데이터로 교체됩니다.
              <br />
              <br />
              <strong className="text-secondary-600">이 작업은 되돌릴 수 없습니다.</strong>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              className="bg-secondary-600 hover:bg-secondary-700"
              onClick={handleCopyFromWeeklyConfirm}
            >
              확인
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 상세보기 모달 */}
      {selectedPlanForDetail && (
        <DailyPlanDetailModal
          isOpen={detailModalOpen}
          onClose={handleCloseDetail}
          plan={selectedPlanForDetail}
          onSave={handleSaveDetail}
        />
      )}
    </>
  );
}
