'use client';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { AutoSaveIndicator } from '@/components/ui/auto-save-indicator';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { SectionLoading } from '@/components/ui/section-loading';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAutoSave } from '@/hooks/useAutoSave';
import type { DailySubjectStudy } from '@/lib/api/learning-roadmap';
import { dailySubjectStudyApi } from '@/lib/api/learning-roadmap';
import {
  createDefaultMonthlyPlan,
  createDefaultSubjectContent,
  monthlyPlansApi,
  validateMonthlyPlans
} from '@/lib/api/monthly-plans';
import type { MonthlyPlan, MonthlyPlanCalendarEvent, PlanType } from '@/types/monthly-plan';
import { Calendar, Download, Loader2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import { v4 as uuidv4 } from 'uuid';
import dayjs, { formatDateString, formatDateFromLocal } from '@/utils/dayjs';
import type { FixedScheduleSettings } from '@/types/time-management';
import { getHighlightDates } from '@/lib/utils/highlight-dates';
import DailyPlanView from './components/DailyPlanView';
import DailyStudyDetailModal from './components/DailyStudyDetailModal';
import MonthlyCalendar from './components/MonthlyCalendar';
import MonthlyPlanModal from './components/MonthlyPlanModal';
import MonthlyWeekCardsView from './components/MonthlyWeekCardsView';
import TodoPlanModal from './components/TodoPlanModal';
import WeekSelector from './components/WeekSelector';
import WeeklyPlanView from './components/WeeklyPlanView';

interface MonthlyPlanningProps {
  onDataChange?: (data: any) => void;
  sessionData?: any;
  sessionId?: string;
  fixedScheduleData?: FixedScheduleSettings | null;
  onManualSave?: () => Promise<void>;
  hasPendingChanges?: boolean;
  isAutoSaving?: boolean;
  onHandlerReady?: (handler: any) => void;
}

export default function MonthlyPlanning({
  onDataChange,
  sessionData,
  sessionId,
  fixedScheduleData,
  onManualSave,
  hasPendingChanges = false,
  isAutoSaving = false,
  onHandlerReady
}: MonthlyPlanningProps = {}) {
  const isEditMode = true;
  const router = useRouter();
  const searchParams = useSearchParams();

  // URL 파라미터에서 초기 탭과 날짜 읽기
  const urlTab = searchParams.get('tab') as 'monthly' | 'weekly' | 'daily' | null;
  const urlDate = searchParams.get('date');
  const urlWeekStart = searchParams.get('weekStart');
  const urlWeekEnd = searchParams.get('weekEnd');

  // useAutoSave 훅 사용
  const plansHandler = useAutoSave<MonthlyPlan>({
    sessionId: sessionId || '',
    defaultItem: () => createDefaultMonthlyPlan() as MonthlyPlan,
    validate: validateMonthlyPlans,
    loadData: monthlyPlansApi.getAll,
    saveData: monthlyPlansApi.saveAll
  });

  // 학습 로드맵 데이터 (과목/교재/출판사)
  const [subjectStudies, setSubjectStudies] = useState<DailySubjectStudy[]>([]);

  // 탭 상태 (URL 파라미터 우선)
  const [selectedTab, setSelectedTab] = useState<'monthly' | 'weekly' | 'daily'>(
    urlTab || 'monthly'
  );

  // 모달 상태
  const [isMonthlyModalOpen, setIsMonthlyModalOpen] = useState(false);
  const [isTodoModalOpen, setIsTodoModalOpen] = useState(false);
  const [isDailyModalOpen, setIsDailyModalOpen] = useState(false);
  const [isSelectModalTypeOpen, setIsSelectModalTypeOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedPlan, setSelectedPlan] = useState<MonthlyPlan | undefined>(undefined);

  // 주간 뷰 상태 (URL 파라미터 우선)
  const [isWeeklyViewOpen, setIsWeeklyViewOpen] = useState(
    urlTab === 'weekly' && urlWeekStart && urlWeekEnd
  );
  const [selectedWeekStart, setSelectedWeekStart] = useState(urlWeekStart || '');
  const [selectedWeekEnd, setSelectedWeekEnd] = useState(urlWeekEnd || '');

  // 일일 뷰 상태 (URL 파라미터 우선, 없으면 오늘 날짜)
  const [selectedDailyDate, setSelectedDailyDate] = useState(
    urlDate || dayjs().format('YYYY-MM-DD')
  );

  // 학습 로드맵 복사 상태
  const [isCopyingFromRoadmap, setIsCopyingFromRoadmap] = useState(false);
  const [showCopyModal, setShowCopyModal] = useState(false);
  const [copiedCount, setCopiedCount] = useState(0);

  // 현재 보고 있는 월 (YYYY-MM 형식) - 초기값: 오늘 날짜의 월
  const [currentMonth, setCurrentMonth] = useState<string>(() => {
    return dayjs().format('YYYY-MM');
  });

  // 데이터 변경 시 부모에게 알림
  useEffect(() => {
    if (onDataChange && !plansHandler.isLoading) {
      onDataChange({
        selectedMonth: '',
        events: plansHandler.data,
        dailyPlans: [],
      });
    }
  }, [plansHandler.data, onDataChange, plansHandler.isLoading]);

  // URL 파라미터 변경 감지 및 상태 업데이트
  useEffect(() => {
    const urlTab = searchParams.get('tab') as 'monthly' | 'weekly' | 'daily' | null;
    const urlDate = searchParams.get('date');

    if (urlTab && urlTab !== selectedTab) {
      setSelectedTab(urlTab);
    }

    if (urlDate && urlDate !== selectedDailyDate) {
      setSelectedDailyDate(urlDate);
    }
  }, [searchParams, selectedTab, selectedDailyDate]);

  // 학습 로드맵 데이터 로드
  useEffect(() => {
    if (sessionId) {
      dailySubjectStudyApi.getAll(sessionId).then(setSubjectStudies);
    }
  }, [sessionId]);

  // 자동 가져오기 제거 - 수동 버튼 클릭 방식으로 변경
  // useEffect(() => {
  //   const copyFromRoadmap = async () => {
  //     if (!sessionId || plansHandler.isLoading) return;

  //     const storageKey = `roadmapCopied_${sessionId}`;

  //     // 이미 복사했으면 스킵
  //     if (sessionStorage.getItem(storageKey)) {
  //       return;
  //     }

  //     setIsCopyingFromRoadmap(true);

  //     try {
  //       const copied = await monthlyPlansApi.copyFromRoadmap(sessionId);

  //       if (copied > 0) {
  //         // 복사 완료 모달 표시
  //         setCopiedCount(copied);
  //         setShowCopyModal(true);

  //         // 데이터 reload
  //         await plansHandler.reload();
  //       }

  //       // 복사 완료 플래그 저장
  //       sessionStorage.setItem(storageKey, 'true');
  //     } catch (error) {
  //       console.error('학습 로드맵 복사 실패:', error);
  //       toast.error('학습 로드맵 복사에 실패했습니다.');
  //     } finally {
  //       setIsCopyingFromRoadmap(false);
  //     }
  //   };

  //   copyFromRoadmap();
  // }, [sessionId, plansHandler.isLoading]);

  /**
   * 달력 뷰 변경 시 현재 월 추적
   */
  const handleViewChange = useCallback((start: Date) => {
    setCurrentMonth(dayjs(start).format('YYYY-MM'));
  }, []);

  /**
   * 탭 변경 핸들러 (URL 파라미터 업데이트 포함)
   */
  const handleTabChange = useCallback((newTab: 'monthly' | 'weekly' | 'daily') => {
    setSelectedTab(newTab);

    // URL 업데이트 (히스토리에 추가하지 않고 현재 URL만 변경)
    const params = new URLSearchParams(window.location.search);
    params.set('tab', newTab);

    // 일일 탭인 경우 현재 선택된 날짜도 URL에 포함
    if (newTab === 'daily') {
      params.set('date', selectedDailyDate);
    } else {
      params.delete('date');
    }

    router.replace(`?${params.toString()}`, { scroll: false });
  }, [router, selectedDailyDate]);

  /**
   * 학습 로드맵에서 가져오기 버튼 핸들러 (수동 트리거)
   */
  const handleCopyFromRoadmap = useCallback(async () => {
    if (!sessionId || !currentMonth) {
      toast.error('현재 월 정보를 확인할 수 없습니다.');
      return;
    }

    setIsCopyingFromRoadmap(true);

    try {
      const result = await monthlyPlansApi.copyFromRoadmap(sessionId, currentMonth);

      if (result.copied > 0) {
        setCopiedCount(result.copied);
        setShowCopyModal(true);
        await plansHandler.reload();
        toast.success(result.message);
      } else {
        toast.info(result.message || '가져올 새로운 과목이 없습니다.');
      }
    } catch (error) {
      toast.error('학습 로드맵 복사에 실패했습니다.');
    } finally {
      setIsCopyingFromRoadmap(false);
    }
  }, [sessionId, currentMonth, plansHandler]);

  /**
   * 할일 가져오기 핸들러 (그 밖의 공부 외의 계획)
   */
  const handleCopyTodos = useCallback(async () => {
    if (!sessionId || !currentMonth) {
      toast.error('현재 월 정보를 확인할 수 없습니다.');
      return;
    }

    setIsCopyingFromRoadmap(true);

    try {
      const result = await monthlyPlansApi.copyTodosFromRoadmap(sessionId, currentMonth);

      if (result.copied > 0) {
        await plansHandler.reload();
        toast.success(result.message);
      } else {
        toast.info(result.message || '가져올 새로운 할일이 없습니다.');
      }
    } catch (error) {
      toast.error('할일 복사에 실패했습니다.');
    } finally {
      setIsCopyingFromRoadmap(false);
    }
  }, [sessionId, currentMonth, plansHandler]);

  // 통합 handler를 상위 컴포넌트에 전달
  useEffect(() => {
    if (onHandlerReady) {
      onHandlerReady(plansHandler);
    }
  }, [onHandlerReady, plansHandler]);



  /**
   * MonthlyPlan 배열을 FullCalendar 이벤트로 변환
   * 과목과 할일을 별도의 바로 표시
   */
  const convertToCalendarEvents = useCallback(
    (plans: MonthlyPlan[]): MonthlyPlanCalendarEvent[] => {
      const events: MonthlyPlanCalendarEvent[] = [];

      // SubjectContent를 날짜별로 그룹화
      const contentsByDate = new Map<string, {
        subjects: SubjectContent[];
        todos: SubjectContent[];
        monthlyPlanId: string;
        averageScore?: number;
      }>();

      plans.forEach((plan) => {
        // 학습태도 평균 점수 계산
        const scores = [
          plan.postureScore,
          plan.previewScore,
          plan.classScore,
          plan.reviewScore,
          plan.noteScore,
          plan.mediaScore,
        ].filter((score): score is number => score !== null && score !== undefined);

        const averageScore =
          scores.length > 0
            ? scores.reduce((sum, score) => sum + score, 0) / scores.length
            : undefined;

        plan.subjectContents?.forEach((sc) => {
          // sc.date를 우선 사용, 없으면 plan.date 폴백
          const scDate = sc.date || plan.date;
          const dateStr = typeof scDate === 'string'
            ? scDate.split('T')[0]
            : dayjs(scDate).format('YYYY-MM-DD');

          if (!contentsByDate.has(dateStr)) {
            contentsByDate.set(dateStr, {
              subjects: [],
              todos: [],
              monthlyPlanId: plan.id,
              averageScore
            });
          }

          const group = contentsByDate.get(dateStr)!;

          // 과목 vs 할일 구분
          const isSubject = sc.displayColor !== 'orange' && sc.subject?.trim();
          const isTodo = sc.displayColor === 'orange' ||
            ((!sc.subject || sc.subject.trim() === '') && sc.planContent?.trim());

          if (isSubject) {
            group.subjects.push(sc);
          } else if (isTodo) {
            group.todos.push(sc);
          }
        });
      });

      // 날짜별로 이벤트 생성
      contentsByDate.forEach((group, dateStr) => {
        // 1. 과목 그룹 이벤트 생성
        if (group.subjects.length > 0) {
          const subjectNames = group.subjects.map(sc => sc.subject);
          const subjectTitle = subjectNames.length <= 2
            ? subjectNames.join(', ')
            : `${subjectNames[0]} 외 ${subjectNames.length - 1}개`;

          events.push({
            id: `${group.monthlyPlanId}-subjects-${dateStr}`,
            title: subjectTitle,
            date: dateStr,
            backgroundColor: 'var(--color-primary-500)',
            borderColor: 'var(--color-primary-600)',
            extendedProps: {
              monthlyPlanId: group.monthlyPlanId,
              subjectCount: group.subjects.length,
              averageAttitudeScore: group.averageScore,
              eventType: 'subjects',
              targetDate: dateStr,
              order: 1
            },
          });
        }

        // 2. 할일 그룹 이벤트 생성
        if (group.todos.length > 0) {
          const todoContents = group.todos.map(t => t.planContent || '할일');

          let todoTitle: string;
          if (todoContents.length === 1) {
            todoTitle = todoContents[0];
          } else if (todoContents.length === 2) {
            todoTitle = todoContents.join(', ');
          } else {
            todoTitle = `${todoContents[0]} 외 ${todoContents.length - 1}개`;
          }

          events.push({
            id: `${group.monthlyPlanId}-todos-${dateStr}`,
            title: todoTitle,
            date: dateStr,
            backgroundColor: '#FF9800',
            borderColor: '#F57C00',
            extendedProps: {
              monthlyPlanId: group.monthlyPlanId,
              todoCount: group.todos.length,
              eventType: 'todo',
              targetDate: dateStr,
              order: 2
            },
          });
        }
      });

      return events;
    },
    []
  );

  /**
   * 주 선택 핸들러 - 주간 뷰로 전환
   */
  const handleWeekSelect = (weekInfo: any) => {
    if (!isEditMode) return;

    // WeekSelector는 로컬 timezone Date를 전달하므로 formatDateFromLocal 사용
    const weekStartDate = formatDateFromLocal(weekInfo.startDate);
    const weekEndDate = formatDateFromLocal(weekInfo.endDate);

    setSelectedWeekStart(weekStartDate);
    setSelectedWeekEnd(weekEndDate);
    setIsWeeklyViewOpen(true);

    // URL 업데이트 (새로고침 시 상태 유지)
    const params = new URLSearchParams(window.location.search);
    params.set('tab', 'weekly');
    params.set('weekStart', weekStartDate);
    params.set('weekEnd', weekEndDate);
    router.replace(`?${params.toString()}`, { scroll: false });
  };

  /**
   * 이전 주로 이동 (같은 달 내에서만)
   */
  const handlePrevWeek = () => {
    const start = dayjs(selectedWeekStart);
    const currentMonth = start.month();
    const currentYear = start.year();

    // 이전 주의 마지막 날
    const prevWeekEnd = start.subtract(1, 'day');

    // 달이 바뀌면 주간 선택 화면으로 돌아가기
    if (prevWeekEnd.month() !== currentMonth || prevWeekEnd.year() !== currentYear) {
      setIsWeeklyViewOpen(false);

      // URL에서 주간 파라미터 제거
      const params = new URLSearchParams(window.location.search);
      params.delete('weekStart');
      params.delete('weekEnd');
      router.replace(`?${params.toString()}`, { scroll: false });
      return;
    }

    // 이전 주의 시작일 계산 (월의 1일 기준 7일 단위)
    const prevWeekEndDay = prevWeekEnd.date();
    const weekNumber = Math.floor((prevWeekEndDay - 1) / 7);
    const prevWeekStartDay = weekNumber * 7 + 1;

    const prevWeekStart = prevWeekEnd.date(prevWeekStartDay);

    const newWeekStart = prevWeekStart.format('YYYY-MM-DD');
    const newWeekEnd = prevWeekEnd.format('YYYY-MM-DD');

    setSelectedWeekStart(newWeekStart);
    setSelectedWeekEnd(newWeekEnd);

    // URL 업데이트
    const params = new URLSearchParams(window.location.search);
    params.set('weekStart', newWeekStart);
    params.set('weekEnd', newWeekEnd);
    router.replace(`?${params.toString()}`, { scroll: false });
  };

  /**
   * 다음 주로 이동 (같은 달 내에서만)
   */
  const handleNextWeek = () => {
    const end = dayjs(selectedWeekEnd);
    const currentMonth = end.month();
    const currentYear = end.year();
    const daysInMonth = end.daysInMonth();

    // 다음 주의 첫 날
    const nextWeekStart = end.add(1, 'day');

    // 달이 바뀌거나 월말을 넘으면 주간 선택 화면으로 돌아가기
    if (nextWeekStart.month() !== currentMonth || nextWeekStart.year() !== currentYear) {
      setIsWeeklyViewOpen(false);

      // URL에서 주간 파라미터 제거
      const params = new URLSearchParams(window.location.search);
      params.delete('weekStart');
      params.delete('weekEnd');
      router.replace(`?${params.toString()}`, { scroll: false });
      return;
    }

    // 다음 주의 마지막 날 (7일 또는 월말까지)
    const nextWeekStartDay = nextWeekStart.date();
    const weekNumber = Math.floor((nextWeekStartDay - 1) / 7);
    const nextWeekEndDay = Math.min(weekNumber * 7 + 7, daysInMonth);

    const nextWeekEnd = nextWeekStart.date(nextWeekEndDay);

    const newWeekStart = nextWeekStart.format('YYYY-MM-DD');
    const newWeekEnd = nextWeekEnd.format('YYYY-MM-DD');

    setSelectedWeekStart(newWeekStart);
    setSelectedWeekEnd(newWeekEnd);

    // URL 업데이트
    const params = new URLSearchParams(window.location.search);
    params.set('weekStart', newWeekStart);
    params.set('weekEnd', newWeekEnd);
    router.replace(`?${params.toString()}`, { scroll: false });
  };

  /**
   * 일일 뷰 - 날짜 변경 핸들러
   */
  const handleDailyDateChange = (date: string) => {
    setSelectedDailyDate(date);

    // URL 업데이트 (북마크/공유/새로고침 지원)
    const params = new URLSearchParams(window.location.search);
    params.set('tab', 'daily');
    params.set('date', date);
    router.replace(`?${params.toString()}`, { scroll: false });
  };

  /**
   * 주간 계획에서 특정 날짜의 일일 계획으로 이동
   */
  const handleNavigateToDailyFromWeekly = (date: string) => {
    setSelectedDailyDate(date);
    setSelectedTab('daily');

    // URL 업데이트 (북마크/공유 가능하도록)
    const params = new URLSearchParams(window.location.search);
    params.set('tab', 'daily');
    params.set('date', date);
    router.replace(`?${params.toString()}`, { scroll: false });
  };

  /**
   * 일일 계획에서 해당 날짜가 속한 주간 계획으로 이동
   */
  const handleNavigateToWeeklyFromDaily = () => {
    const currentDate = dayjs(selectedDailyDate);
    const day = currentDate.date(); // 1-31
    const daysInMonth = currentDate.daysInMonth();

    // 월의 1일부터 7일 단위로 주차 계산
    // 1-7일 → 1주차, 8-14일 → 2주차, ...
    const weekNumber = Math.floor((day - 1) / 7);
    const weekStartDay = weekNumber * 7 + 1;
    const weekEndDay = Math.min(weekStartDay + 6, daysInMonth);

    // 주간 시작일과 종료일 생성 (같은 월 내에서만)
    const weekStart = currentDate.date(weekStartDay);
    const weekEnd = currentDate.date(weekEndDay);

    const newWeekStart = weekStart.format('YYYY-MM-DD');
    const newWeekEnd = weekEnd.format('YYYY-MM-DD');

    setSelectedWeekStart(newWeekStart);
    setSelectedWeekEnd(newWeekEnd);
    setIsWeeklyViewOpen(true);
    setSelectedTab('weekly');

    // URL 업데이트
    const params = new URLSearchParams(window.location.search);
    params.set('tab', 'weekly');
    params.set('weekStart', newWeekStart);
    params.set('weekEnd', newWeekEnd);
    params.delete('date');
    router.replace(`?${params.toString()}`, { scroll: false });
  };

  /**
   * 주간 뷰에서 주간 선택 화면으로 돌아가기
   */
  const handleBackToSelector = () => {
    setIsWeeklyViewOpen(false);

    // URL에서 주간 파라미터 제거
    const params = new URLSearchParams(window.location.search);
    params.delete('weekStart');
    params.delete('weekEnd');
    router.replace(`?${params.toString()}`, { scroll: false });
  };

  /**
   * 날짜 클릭 핸들러 - 탭에 따라 다른 모달 열기
   */
  const handleDateClick = (date: string) => {
    if (!isEditMode) return;

    // 해당 날짜의 계획 찾기
    const existingPlan = plansHandler.data.find((plan) => {
      const planDate =
        typeof plan.date === 'string' ? plan.date.split('T')[0] : plan.date;
      return planDate === date;
    });

    setSelectedDate(date);
    setSelectedPlan(existingPlan);

    // 탭에 따라 다른 모달 열기
    if (selectedTab === 'monthly') {
      // 월간 탭에서는 모달 선택 다이얼로그 열기
      setIsSelectModalTypeOpen(true);
    } else if (selectedTab === 'daily') {
      setIsDailyModalOpen(true);
    }
  };

  /**
   * 이벤트 클릭 핸들러 - 기존 계획 수정
   */
  const handleEventClick = (monthlyPlanId: string, date: string, eventType?: 'subjects' | 'todo') => {
    const plan = plansHandler.data.find((p) => p.id === monthlyPlanId);

    setSelectedDate(date);
    setSelectedPlan(plan);

    // 현재 선택된 탭에 따라 모달 열기
    if (selectedTab === 'monthly') {
      // eventType에 따라 다른 모달 열기
      if (eventType === 'todo') {
        setIsTodoModalOpen(true);
      } else if (eventType === 'subjects') {
        setIsMonthlyModalOpen(true);
      } else {
        // eventType이 없으면 선택 다이얼로그 열기 (하위 호환성)
        setIsSelectModalTypeOpen(true);
      }
    } else if (selectedTab === 'daily') {
      setIsDailyModalOpen(true);
    }
  };

  /**
   * 모달에서 저장 버튼 클릭 시 (Auto-save)
   */
  const handleSave = async (planData: Partial<MonthlyPlan>) => {
    try {
      if (selectedPlan) {
        // 기존 계획 수정 (Auto-save)
        plansHandler.updateItem(selectedPlan.id, planData);
      } else {
        // 새 계획 생성 (클라이언트 UUID, Auto-save)
        const newPlan = createDefaultMonthlyPlan(selectedDate);
        plansHandler.addItem({ ...newPlan, ...planData });
      }

      // Auto-save이므로 모달을 닫지 않음
      // setIsModalOpen(false);
      // toast.success('저장되었습니다.');
    } catch (error) {
      toast.error('저장에 실패했습니다.');
    }
  };

  /**
   * 다른 날짜로 과목 복사
   */
  const handleCopyToDate = async (targetDate: string, subjects: any[]) => {
    try {
      // 대상 날짜의 기존 계획 찾기
      const existingPlan = plansHandler.data.find((p: MonthlyPlan) => p.date === targetDate);

      // 복사할 과목 데이터 생성 (새 UUID 사용)
      const copiedSubjects = subjects.map((subject) => ({
        ...subject,
        id: uuidv4(), // 새 UUID 생성
        date: targetDate,
      }));

      if (existingPlan) {
        // 기존 계획이 있으면 과목 추가 (기존 과목 유지)
        const existingSubjects = existingPlan.subjectContents || [];
        plansHandler.updateItem(existingPlan.id, {
          subjectContents: [...existingSubjects, ...copiedSubjects],
        });
      } else {
        // 새 계획 생성
        const newPlan = createDefaultMonthlyPlan(targetDate);
        plansHandler.addItem({
          ...newPlan,
          subjectContents: copiedSubjects,
        });
      }

      // Auto-save 처리됨
    } catch (error) {
      toast.error('복사에 실패했습니다.');
    }
  };

  /**
   * 월간 계획 삭제
   */
  const deleteMonthlyPlan = async (id: string) => {
    if (window.confirm('이 계획을 삭제하시겠습니까?')) {
      plansHandler.deleteItem(id);
      setIsDailyModalOpen(false);
      toast.success('일일 학습 계획이 삭제되었습니다.');
    }
  };

  /**
   * 수동 저장 버튼 클릭 (상위 컴포넌트와 연동)
   */
  const handleManualSave = async () => {
    if (onManualSave) {
      await onManualSave();
    }
  };

  /**
   * 삭제 핸들러
   */
  const handleDelete = async () => {
    if (!selectedPlan) return;
    await deleteMonthlyPlan(selectedPlan.id);
  };

  /**
   * 이벤트 복사 핸들러 - resize로 다른 날에 복사
   */
  const handleCopyEvent = async (monthlyPlanId: string, targetDates: string[]) => {
    try {
      // 원본 계획 찾기
      const originalPlan = plansHandler.data.find((p) => p.id === monthlyPlanId);
      if (!originalPlan) {
        toast.error('원본 계획을 찾을 수 없습니다.');
        return;
      }

      let copiedCount = 0;

      // 각 날짜에 복사
      targetDates.forEach((dateStr) => {
        // 해당 날짜에 이미 계획이 있는지 확인
        const existingPlan = plansHandler.data.find((p) => {
          const planDate = typeof p.date === 'string' ? p.date.split('T')[0] : p.date;
          return planDate === dateStr;
        });

        if (existingPlan) {
          // 이미 계획이 있으면 스킵
          return;
        }

        // 새 계획 생성 (원본 계획 내용 복사, 클라이언트 UUID)
        const newPlan = createDefaultMonthlyPlan(dateStr);
        const planId = newPlan.id || '';
        newPlan.id = planId;
        newPlan.postureScore = originalPlan.postureScore;
        newPlan.previewScore = originalPlan.previewScore;
        newPlan.classScore = originalPlan.classScore;
        newPlan.reviewScore = originalPlan.reviewScore;
        newPlan.noteScore = originalPlan.noteScore;
        newPlan.mediaScore = originalPlan.mediaScore;
        newPlan.subjectContents = originalPlan.subjectContents?.map((sc) => {
          const subjectContent = createDefaultSubjectContent(planId);
          return {
            ...subjectContent,
            subject: sc.subject,
            textbook: sc.textbook,
            learningContent: sc.learningContent,
            allocatedDuration: sc.allocatedDuration,
            // 복사 시에는 sourceSubjectStudyId를 undefined로 설정 (독립적인 복사본)
            sourceSubjectStudyId: undefined,
          };
        }) || [];

        plansHandler.addItem(newPlan as MonthlyPlan);
        copiedCount++;
      });

      if (copiedCount > 0) {
        toast.success(`${copiedCount}일에 계획이 복사되었습니다.`);
      }
    } catch (error) {
      toast.error('계획 복사에 실패했습니다.');
    }
  };

  /**
   * 이벤트 이동 핸들러 - 드래그로 날짜 변경 (개별 이동)
   */
  const handleMoveEvent = async (
    monthlyPlanId: string,
    newDate: string,
    eventType?: 'subjects' | 'todo',
    currentDate?: string
  ) => {
    try {
      const plan = plansHandler.data.find((p) => p.id === monthlyPlanId);
      if (!plan) {
        toast.error('계획을 찾을 수 없습니다.');
        return;
      }

      // 해당 날짜의 해당 타입 SubjectContent들만 이동
      const updatedSubjectContents = plan.subjectContents?.map((sc) => {
        const scDate = sc.date || plan.date;
        const scDateStr = typeof scDate === 'string'
          ? scDate.split('T')[0]
          : dayjs(scDate).format('YYYY-MM-DD');

        // 현재 날짜의 이벤트만 이동
        if (currentDate && scDateStr !== currentDate) {
          return sc; // 다른 날짜는 그대로 유지
        }

        const isSubject = sc.displayColor !== 'orange' && sc.subject?.trim();
        const isTodo = sc.displayColor === 'orange' ||
          ((!sc.subject || sc.subject.trim() === '') && sc.planContent?.trim());

        // 해당 타입이면 날짜 변경
        if ((eventType === 'subjects' && isSubject) || (eventType === 'todo' && isTodo)) {
          return { ...sc, date: newDate };
        }
        return sc;
      });

      plansHandler.updateItem(monthlyPlanId, {
        subjectContents: updatedSubjectContents
      });

      toast.success('날짜가 변경되었습니다.');
    } catch (error) {
      toast.error('날짜 변경에 실패했습니다.');
    }
  };

  // 월간 계획은 모두 같은 데이터를 사용 (planType 필드 제거됨)
  const getFilteredData = () => {
    return plansHandler.data;
  };

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
              <Calendar className="w-5 h-5" />
              월간 계획 수립
            </CardTitle>
            <AutoSaveIndicator isSaving={plansHandler.isSaving} />
          </div>
        </CardHeader>
        <CardContent>
          <Tabs value={selectedTab} onValueChange={(value) => handleTabChange(value as 'monthly' | 'weekly' | 'daily')}>
            <TabsList className="grid w-full grid-cols-3 h-auto p-0 bg-transparent gap-2">
              <TabsTrigger
                value="monthly"
                className="bg-white border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400 data-[state=active]:bg-white data-[state=active]:border-primary-600 data-[state=active]:text-gray-900 data-[state=active]:font-semibold h-9"
              >
                📅 월간
              </TabsTrigger>
              <TabsTrigger
                value="weekly"
                className="bg-white border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400 data-[state=active]:bg-white data-[state=active]:border-primary-600 data-[state=active]:text-gray-900 data-[state=active]:font-semibold h-9"
              >
                📆 주간
              </TabsTrigger>
              <TabsTrigger
                value="daily"
                className="bg-white border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400 data-[state=active]:bg-white data-[state=active]:border-primary-600 data-[state=active]:text-gray-900 data-[state=active]:font-semibold h-9"
              >
                📝 일일
              </TabsTrigger>
            </TabsList>

            <TabsContent value="monthly" className="space-y-4 mt-4">
              {plansHandler.isLoading ? (
                <SectionLoading />
              ) : (
                <>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs sm:text-sm text-gray-600">
                      달력에서 날짜를 클릭하여 월간 과목 계획을 작성하세요.
                    </p>
                    <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
                      <Button
                        onClick={handleCopyFromRoadmap}
                        disabled={isCopyingFromRoadmap || !currentMonth}
                        variant="outline"
                        size="sm"
                        className="flex items-center justify-center gap-1.5 bg-white border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400"
                      >
                        <Download className="h-4 w-4" />
                        <span className="hidden sm:inline">학습 로드맵의 과목별 학습</span>
                        <span className="sm:hidden">과목</span>
                      </Button>
                      <Button
                        onClick={handleCopyTodos}
                        disabled={isCopyingFromRoadmap || !currentMonth}
                        variant="outline"
                        size="sm"
                        className="flex items-center justify-center gap-1.5 bg-white border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400"
                      >
                        <Download className="h-4 w-4" />
                        <span className="hidden sm:inline">학습 로드맵의 그 밖의 공부 외의 계획</span>
                        <span className="sm:hidden">할일</span>
                      </Button>
                    </div>
                  </div>

                  {/* 데스크톱: FullCalendar */}
                  <div className="hidden md:block">
                    <MonthlyCalendar
                      events={convertToCalendarEvents(getFilteredData())}
                      onDateClick={handleDateClick}
                      onEventClick={handleEventClick}
                      onCopyEvent={handleCopyEvent}
                      onMoveEvent={handleMoveEvent}
                      onViewChange={handleViewChange}
                      isEditMode={isEditMode}
                      sessionStartDate={sessionData?.startDate}
                      sessionEndDate={sessionData?.endDate}
                      fixedScheduleStartDate={fixedScheduleData?.startDate ?? null}
                      fixedScheduleEndDate={fixedScheduleData?.endDate ?? null}
                    />
                  </div>

                  {/* 모바일: 주차 카드 뷰 */}
                  <div className="md:hidden">
                    <MonthlyWeekCardsView
                      currentMonth={currentMonth}
                      events={convertToCalendarEvents(getFilteredData())}
                      onWeekSelect={handleWeekSelect}
                      onEventClick={handleEventClick}
                      onDateClick={handleDateClick}
                    />
                  </div>
                </>
              )}
            </TabsContent>

            <TabsContent value="weekly" className="space-y-4 mt-4">
              {!isWeeklyViewOpen ? (
                <>
                  <WeekSelector
                    plans={plansHandler.data}
                    onWeekSelect={handleWeekSelect}
                    isEditMode={isEditMode}
                    {...getHighlightDates(sessionData, fixedScheduleData)}
                  />
                </>
              ) : (
                <WeeklyPlanView
                  weekStartDate={selectedWeekStart}
                  weekEndDate={selectedWeekEnd}
                  sessionId={sessionId || ''}
                  plansHandler={plansHandler}
                  onPrevWeek={handlePrevWeek}
                  onNextWeek={handleNextWeek}
                  onBackToSelector={handleBackToSelector}
                  onNavigateToDaily={handleNavigateToDailyFromWeekly}
                  isEditMode={isEditMode}
                />
              )}
            </TabsContent>

            <TabsContent value="daily" className="space-y-4 mt-4">
              <DailyPlanView
                selectedDate={selectedDailyDate}
                sessionId={sessionId || ''}
                onDateChange={handleDailyDateChange}
                onNavigateToWeekly={handleNavigateToWeeklyFromDaily}
                isEditMode={isEditMode}
              />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* 월간 계획 모달 */}
      <MonthlyPlanModal
        isOpen={isMonthlyModalOpen}
        onClose={() => setIsMonthlyModalOpen(false)}
        onSave={handleSave}
        onDelete={deleteMonthlyPlan}
        onCopyToDate={handleCopyToDate}
        selectedDate={selectedDate}
        existingPlan={selectedPlan}
        availableSubjectStudies={subjectStudies}
        sessionData={sessionData}
        fixedScheduleData={fixedScheduleData}
      />

      {/* 할일 추가 모달 */}
      <TodoPlanModal
        isOpen={isTodoModalOpen}
        onClose={() => setIsTodoModalOpen(false)}
        onSave={handleSave}
        onDelete={deleteMonthlyPlan}
        onCopyToDate={handleCopyToDate}
        selectedDate={selectedDate}
        existingPlan={selectedPlan}
        sessionData={sessionData}
        fixedScheduleData={fixedScheduleData}
      />

      {/* 일일 학습 상세 모달 */}
      <DailyStudyDetailModal
        isOpen={isDailyModalOpen}
        onClose={() => setIsDailyModalOpen(false)}
        onSave={handleSave}
        onDelete={selectedPlan ? handleDelete : undefined}
        selectedDate={selectedDate}
        existingPlan={selectedPlan}
        subjectStudies={[]}
      />

      {/* 모달 선택 다이얼로그 */}
      <AlertDialog open={isSelectModalTypeOpen} onOpenChange={setIsSelectModalTypeOpen}>
        <AlertDialogContent className="bg-[#f0fdf7] border-[#dcfce9] w-[calc(100vw-4rem)] max-w-xs rounded-xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-secondary-600">
              추가할 항목을 선택하세요
            </AlertDialogTitle>
            <AlertDialogDescription>
              과목별 학습 계획 또는 할일 중 선택하여 추가할 수 있습니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex flex-col gap-2 py-4">
            <Button
              onClick={() => {
                setIsSelectModalTypeOpen(false);
                setIsMonthlyModalOpen(true);
              }}
              className="w-full"
            >
              📚 과목별 학습 추가
            </Button>
            <Button
              onClick={() => {
                setIsSelectModalTypeOpen(false);
                setIsTodoModalOpen(true);
              }}
              className="w-full bg-orange-600 hover:bg-orange-700"
            >
              📋 할일 추가
            </Button>
          </div>
          <AlertDialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsSelectModalTypeOpen(false)}
            >
              취소
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 학습 로드맵 복사 중 로딩 오버레이 */}
      {isCopyingFromRoadmap && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 flex flex-col items-center gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
            <p className="text-sm font-medium">학습 로드맵에서 데이터를 가져오는 중...</p>
          </div>
        </div>
      )}

      {/* 복사 완료 모달 */}
      <AlertDialog open={showCopyModal} onOpenChange={setShowCopyModal}>
        <AlertDialogContent className="bg-[#f0fdf7] border-[#dcfce9]">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-secondary-600">
              학습 로드맵에서 {copiedCount}개 과목을 가져왔습니다
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-1">
              • 학습날짜에 맞게 월간 계획에 자동 배치되었습니다.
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
    </>
  );
}
