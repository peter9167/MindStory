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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ChevronLeft, ChevronRight, Download, Loader2, Printer, FileDown } from 'lucide-react';
import WeeklyPlanCard from './WeeklyPlanCard';
import WeeklyPlanPrintTable from './WeeklyPlanPrintTable';
import { AutoSaveIndicator } from '@/components/ui/auto-save-indicator';
import { useAutoSave } from '@/hooks/useAutoSave';
import { toast } from 'sonner';
import type { WeeklyPlan } from '@/types/monthly-plan';
import {
  weeklyPlanApi,
  createDefaultWeeklyPlan,
  validateWeeklyPlans,
} from '@/lib/api/weekly-plans';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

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
  const [copySource, setCopySource] = useState<'monthly' | 'roadmap'>('monthly');

  // 프린트 모달 상태
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [isPdfGenerating, setIsPdfGenerating] = useState(false);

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
      return weeklyPlanHandler.data.filter((plan) => {
        const planDate = typeof plan.date === 'string' ? plan.date.split('T')[0] : plan.date;
        return planDate === date;
      });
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

  // 가져오기 버튼 클릭 핸들러
  const handleCopyClick = useCallback((source: 'monthly' | 'roadmap') => {
    setCopySource(source);
    // 기존 데이터가 있으면 확인 다이얼로그 표시
    if (weeklyPlanHandler.data.length > 0) {
      setShowOverwriteConfirm(true);
    } else {
      // 데이터가 없으면 바로 복사
      handleCopyConfirm(source);
    }
  }, [weeklyPlanHandler.data.length]);

  // 가져오기 확정 핸들러
  const handleCopyConfirm = useCallback(async (source?: 'monthly' | 'roadmap') => {
    setShowOverwriteConfirm(false);
    setIsManualCopying(true);

    const actualSource = source || copySource;

    try {
      const result = actualSource === 'monthly'
        ? await weeklyPlanApi.copyFromMonthlyOverwrite(sessionId, weekStartDate, weekEndDate)
        : await weeklyPlanApi.copyFromRoadmap(sessionId, weekStartDate, weekEndDate);

      if (result.success) {
        // 데이터 reload 먼저
        await weeklyPlanHandler.reload();

        // UI 업데이트 완료 후 모달 표시
        setCopiedCount(result.copied);
        setCopySource(actualSource);
        setShowCopyModal(true);

        toast.success(result.message || '데이터를 가져왔습니다.');
      }
    } catch (error: any) {
      toast.error(error.message || '데이터 가져오기에 실패했습니다.');
    } finally {
      setIsManualCopying(false);
    }
  }, [sessionId, weekStartDate, weekEndDate, weeklyPlanHandler, copySource]);

  // 프린트 핸들러 (v2 페이지로 이동)
  const handlePrint = useCallback(() => {
    if (weeklyPlanHandler.data.length === 0) {
      toast.error('프린트할 주간 계획이 없습니다.');
      return;
    }
    // 새 탭에서 v2 print 페이지 열기
    const url = `/test-print-my-v2?sessionId=${sessionId}&weekStartDate=${weekStartDate}`;
    window.open(url, '_blank');
  }, [weeklyPlanHandler.data, sessionId, weekStartDate]);

  // 직접 프린트 핸들러
  const handleDirectPrint = useCallback(() => {
    window.print();
  }, []);

  // PDF 다운로드 핸들러
  const handleDownloadPdf = useCallback(async () => {
    setIsPdfGenerating(true);
    try {
      const element = document.getElementById('weekly-plan-print-area');
      if (!element) {
        throw new Error('프린트 영역을 찾을 수 없습니다.');
      }

      // html2canvas로 캡처
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
      });

      // PDF 생성 (A4 가로)
      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4',
      });

      const imgWidth = 297; // A4 가로 너비 (mm)
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      const imgData = canvas.toDataURL('image/png');
      pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);

      // 파일명 생성
      const start = new Date(weekStartDate);
      const month = start.getMonth() + 1;
      const weekNumber = Math.floor((start.getDate() - 1) / 7) + 1;
      const filename = `주간계획_${month}월${weekNumber}주_${weekStartDate}.pdf`;

      pdf.save(filename);
      toast.success('PDF 다운로드가 완료되었습니다.');
    } catch (error: any) {
      toast.error('PDF 생성에 실패했습니다: ' + error.message);
    } finally {
      setIsPdfGenerating(false);
    }
  }, [weekStartDate]);

  return (
    <>
      <div className="space-y-4">
        {/* 가져오기 버튼들 */}
        {isEditMode && (
          <div className="flex items-center justify-end gap-2">
            <Button
              onClick={() => handleCopyClick('monthly')}
              disabled={isManualCopying}
              size="sm"
              className="flex items-center gap-2"
            >
              {isManualCopying ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span className="hidden sm:inline">가져오는 중...</span>
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" />
                  <span className="hidden sm:inline">월간 계획에서 가져오기</span>
                  <span className="sm:hidden">월간</span>
                </>
              )}
            </Button>
            {false && (
              <Button
                onClick={handlePrint}
                size="sm"
                className="flex items-center gap-2"
              >
                <Printer className="h-4 w-4" />
                <span className="hidden sm:inline">프린트</span>
              </Button>
            )}
          </div>
        )}

        {/* 헤더 */}
        <div className="flex items-center justify-between mb-4">
          <Button variant="outline" size="sm" onClick={onBackToSelector}>
            <ChevronLeft className="h-4 w-4 mr-1" />
            주 목록으로
          </Button>

          <div className="flex items-center gap-4">
            <h2 className="text-lg sm:text-xl font-semibold">{weekTitle}</h2>
            <AutoSaveIndicator isSaving={weeklyPlanHandler.isSaving} />
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={onPrevWeek}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={onNextWeek}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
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
          />
        ))}
      </div>

      {/* 복사 완료 모달 */}
      <AlertDialog open={showCopyModal} onOpenChange={setShowCopyModal}>
        <AlertDialogContent className="bg-[#f0fdf7] border-[#dcfce9]">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-secondary-600">
              {copySource === 'monthly' ? '월간 계획' : '학습 로드맵'}에서 {copiedCount}개 과목을 가져왔습니다
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-1">
              {copySource === 'monthly' ? (
                <>
                  • 해당 주간 범위의 월간 계획을 주간 계획으로 복사했습니다.
                  <br />
                  • 이후 수정은 각자 독립적으로 관리됩니다.
                  <br />
                  • 만족도 점수를 추가로 입력할 수 있습니다.
                </>
              ) : (
                <>
                  • 학습 로드맵의 과목별 학습 데이터를 주간 계획으로 복사했습니다.
                  <br />
                  • 학습 날짜가 해당 주간 범위에 있는 과목만 복사되었습니다.
                  <br />
                  • 이후 수정은 각자 독립적으로 관리됩니다.
                </>
              )}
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
              {copySource === 'monthly' ? '월간 계획' : '학습 로드맵'}에서 가져오시겠습니까?
            </AlertDialogTitle>
            <AlertDialogDescription>
              현재 주간 계획에 {weeklyPlanHandler.data.length}개의 과목이 있습니다.
              <br />
              <br />
              {copySource === 'monthly' ? '월간 계획' : '학습 로드맵'}에서 가져오면:
              <br />
              • 수동으로 추가한 항목은 유지됩니다
              <br />
              • 이전에 가져온 항목은 최신 데이터로 업데이트됩니다
              <br />
              • 새로운 항목이 추가됩니다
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

      {/* 프린트 미리보기 모달 */}
      <Dialog open={showPrintModal} onOpenChange={setShowPrintModal}>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>주간 계획 프린트 미리보기</DialogTitle>
            <DialogDescription>
              프린트하거나 PDF로 다운로드할 수 있습니다.
            </DialogDescription>
          </DialogHeader>

          {/* 프린트용 표 */}
          <div className="border rounded-lg p-4 bg-white">
            <WeeklyPlanPrintTable
              weeklyPlans={weeklyPlanHandler.data}
              weekStartDate={weekStartDate}
              weekEndDate={weekEndDate}
            />
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowPrintModal(false)}>
              닫기
            </Button>
            <Button
              onClick={handleDownloadPdf}
              disabled={isPdfGenerating}
              className="flex items-center gap-2"
            >
              {isPdfGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  생성 중...
                </>
              ) : (
                <>
                  <FileDown className="h-4 w-4" />
                  PDF 다운로드
                </>
              )}
            </Button>
            <Button
              onClick={handleDirectPrint}
              className="bg-secondary-600 hover:bg-secondary-700 flex items-center gap-2"
            >
              <Printer className="h-4 w-4" />
              프린트
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
