'use client';

import React, { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Calendar, Save, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { v4 as uuidv4 } from 'uuid';
import { useAutoSave } from '@/hooks/useAutoSave';
import {
  monthlyPlansApi,
  createDefaultMonthlyPlan,
  createDefaultSubjectContent,
  validateMonthlyPlans
} from '@/lib/api/monthly-plans';
import MonthlyCalendar from './components/MonthlyCalendar';
import MonthlyPlanModal from './components/MonthlyPlanModal';
import DailyStudyDetailModal from './components/DailyStudyDetailModal';
import WeekSelector from './components/WeekSelector';
import WeeklyPlanView from './components/WeeklyPlanView';
import DailyPlanView from './components/DailyPlanView';
import { AutoSaveIndicator } from '@/components/ui/auto-save-indicator';
import type { MonthlyPlan, MonthlyPlanCalendarEvent, PlanType } from '@/types/monthly-plan';
import type { SubjectStudy } from '@/lib/api/learning-roadmap';
import { useSubjectStudySync } from '@/contexts/SubjectStudySyncContext';

interface MonthlyPlanningProps {
  onDataChange?: (data: any) => void;
  sessionData?: any;
  sessionId?: string;
  onManualSave?: () => Promise<void>;
  hasPendingChanges?: boolean;
  isAutoSaving?: boolean;
  onHandlerReady?: (handler: any) => void;
}

export default function MonthlyPlanning({
  onDataChange,
  sessionData,
  sessionId,
  onManualSave,
  hasPendingChanges = false,
  isAutoSaving = false,
  onHandlerReady
}: MonthlyPlanningProps = {}) {
  const isEditMode = true;

  // SubjectStudy 동기화 Context
  const {
    subscribeToSubjectStudyEvents,
  } = useSubjectStudySync();

  // useAutoSave 훅 사용
  const plansHandler = useAutoSave<MonthlyPlan>({
    sessionId: sessionId || '',
    defaultItem: () => createDefaultMonthlyPlan() as MonthlyPlan,
    validate: validateMonthlyPlans,
    loadData: monthlyPlansApi.getAll,
    saveData: monthlyPlansApi.saveAll
  });

  // SubjectStudy 데이터 (학습 로드맵의 과목별 학습)
  const [subjectStudies, setSubjectStudies] = useState<SubjectStudy[]>([]);

  // 이미 처리한 subjectStudy ID 추적 (무한 루프 방지)
  const processedSubjectStudyIdsRef = useRef<Set<string>>(new Set());

  // 탭 상태
  const [selectedTab, setSelectedTab] = useState<'monthly' | 'weekly' | 'daily'>('monthly');

  // 모달 상태
  const [isMonthlyModalOpen, setIsMonthlyModalOpen] = useState(false);
  const [isDailyModalOpen, setIsDailyModalOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedPlan, setSelectedPlan] = useState<MonthlyPlan | undefined>(undefined);

  // 주간 뷰 상태
  const [isWeeklyViewOpen, setIsWeeklyViewOpen] = useState(false);
  const [selectedWeekStart, setSelectedWeekStart] = useState('');
  const [selectedWeekEnd, setSelectedWeekEnd] = useState('');

  // 일일 뷰 상태 (초기값: 오늘 날짜)
  const [selectedDailyDate, setSelectedDailyDate] = useState(
    new Date().toISOString().split('T')[0]
  );

  // 학습 로드맵 복사 상태
  const [isCopyingFromRoadmap, setIsCopyingFromRoadmap] = useState(false);
  const [showCopyModal, setShowCopyModal] = useState(false);
  const [copiedCount, setCopiedCount] = useState(0);

  // SubjectStudy 데이터 로드
  useEffect(() => {
    loadSubjectStudies();
  }, [sessionId]);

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

  // 학습 로드맵에서 월간 계획으로 자동 복사 (세션당 최초 1회)
  useEffect(() => {
    const copyFromRoadmap = async () => {
      if (!sessionId || plansHandler.isLoading) return;

      const storageKey = `roadmapCopied_${sessionId}`;

      // 이미 복사했으면 스킵
      if (sessionStorage.getItem(storageKey)) {
        return;
      }

      setIsCopyingFromRoadmap(true);

      try {
        const copied = await monthlyPlansApi.copyFromRoadmap(sessionId);

        if (copied > 0) {
          // 복사 완료 모달 표시
          setCopiedCount(copied);
          setShowCopyModal(true);

          // 데이터 reload
          await plansHandler.reload();
        }

        // 복사 완료 플래그 저장
        sessionStorage.setItem(storageKey, 'true');
      } catch (error) {
        console.error('학습 로드맵 복사 실패:', error);
        toast.error('학습 로드맵 복사에 실패했습니다.');
      } finally {
        setIsCopyingFromRoadmap(false);
      }
    };

    copyFromRoadmap();
  }, [sessionId, plansHandler.isLoading]);

  // 학습 로드맵의 과목 중 월간 계획에 없는 것 자동 추가
  useEffect(() => {
    if (plansHandler.isLoading || subjectStudies.length === 0) return;

    let hasChanges = false;

    // 학습 로드맵의 각 과목을 확인
    subjectStudies.forEach((subjectStudy) => {
      // studyDate 배열이 없거나 비어있으면 스킵
      if (!subjectStudy.studyDate || subjectStudy.studyDate.length === 0) return;

      // 이미 처리한 과목이면 스킵 (무한 루프 방지)
      if (processedSubjectStudyIdsRef.current.has(subjectStudy.id)) return;

      // 모든 날짜에 대해 처리
      subjectStudy.studyDate.forEach((dateStr) => {
        // 해당 날짜에 이미 월간 계획에 추가되어 있는지 확인
        const alreadyAddedInDate = plansHandler.data.some((plan) => {
          const planDate = typeof plan.date === 'string' ? plan.date.split('T')[0] : plan.date;
          return planDate === dateStr &&
                 plan.subjectContents?.some(sc => sc.sourceSubjectStudyId === subjectStudy.id);
        });

        if (alreadyAddedInDate) return; // 이미 있으면 스킵

        // 해당 날짜의 계획 찾기
        const existingPlan = plansHandler.data.find((p) => {
          const planDate = typeof p.date === 'string' ? p.date.split('T')[0] : p.date;
          return planDate === dateStr;
        });

        if (existingPlan) {
          // 기존 계획이 있으면 SubjectContent 추가
          const newSubjectContent = createDefaultSubjectContent(existingPlan.id);
          const updatedContents = [
            ...(existingPlan.subjectContents || []),
            {
              ...newSubjectContent,
              subject: subjectStudy.subject,
              textbook: subjectStudy.textbook || '',
              learningContent: subjectStudy.learningContent || '',
              startTime: subjectStudy.startTime || null,
              endTime: subjectStudy.endTime || null,
              sourceSubjectStudyId: subjectStudy.id,
            }
          ];

          console.log('[MonthlyPlanning] 누락된 과목 자동 추가 (기존 계획):', {
            date: dateStr,
            subject: subjectStudy.subject
          });

          plansHandler.updateItem(existingPlan.id, {
            subjectContents: updatedContents
          });

          hasChanges = true;
        } else {
          // 새 계획 생성
          const newPlan = createDefaultMonthlyPlan(dateStr);
          const planId = newPlan.id || uuidv4();
          newPlan.id = planId;

          const newSubjectContent = createDefaultSubjectContent(planId);
          newPlan.subjectContents = [{
            ...newSubjectContent,
            subject: subjectStudy.subject,
            textbook: subjectStudy.textbook || '',
            learningContent: subjectStudy.learningContent || '',
            startTime: subjectStudy.startTime || null,
            endTime: subjectStudy.endTime || null,
            sourceSubjectStudyId: subjectStudy.id,
          }];

          console.log('[MonthlyPlanning] 누락된 과목 자동 추가 (새 계획):', {
            date: dateStr,
            subject: subjectStudy.subject
          });

          plansHandler.addItem(newPlan as MonthlyPlan);

          hasChanges = true;
        }
      });

      // 처리 완료로 표시
      processedSubjectStudyIdsRef.current.add(subjectStudy.id);
    });

    if (hasChanges) {
      console.log('[MonthlyPlanning] 학습 로드맵에서 누락된 과목 자동 추가 완료');
    }
  }, [plansHandler.isLoading, subjectStudies]);

  /**
   * SubjectStudy 목록 로드 (학습 로드맵의 과목별 학습)
   */
  const loadSubjectStudies = async () => {
    try {
      if (!sessionId) {
        setSubjectStudies([]);
        return;
      }

      const response = await fetch(
        `/api/time-management/learning-roadmap/daily-subject-studies?sessionId=${sessionId}`,
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
        }
      );

      if (!response.ok) {
        throw new Error('과목별 학습 로드 실패');
      }

      const data = await response.json();
      if (data.success && data.data) {
        setSubjectStudies(data.data);
      } else {
        setSubjectStudies([]);
      }
    } catch (error) {
      setSubjectStudies([]);
    }
  };

  // 특정 날짜의 과목명 목록 추출 (학습 로드맵의 studyDate 기준)
  const getAvailableSubjectsForDate = useCallback((dateStr: string) => {
    const uniqueSubjects = Array.from(new Set(
      subjectStudies
        .filter(study => study.studyDate === dateStr)
        .map(study => study.subject)
        .filter(subject => subject.trim() !== '')
    ));
    return uniqueSubjects;
  }, [subjectStudies]);

  // 통합 handler를 상위 컴포넌트에 전달
  useEffect(() => {
    if (onHandlerReady) {
      onHandlerReady(plansHandler);
    }
  }, [onHandlerReady, plansHandler]);

  // SubjectStudy 이벤트 리스너 (학습 로드맵 → 월간 계획 수립 실시간 연동)
  useEffect(() => {
    const unsubscribe = subscribeToSubjectStudyEvents((event) => {
      switch (event.type) {
        case 'ADD': {
          const subjectStudy = event.subjectStudy;

          console.log('[MonthlyPlanning] SubjectStudy ADD 이벤트:', {
            subject: subjectStudy.subject,
            studyDate: subjectStudy.studyDate
          });

          // studyDate 배열이 비어있으면 스킵
          if (!subjectStudy.studyDate || subjectStudy.studyDate.length === 0) {
            return;
          }

          // 모든 날짜에 대해 처리
          subjectStudy.studyDate.forEach((dateStr) => {
            // 해당 날짜에 이미 계획이 있는지 확인
            const existingPlan = plansHandler.data.find((p) => {
              const planDate = typeof p.date === 'string' ? p.date.split('T')[0] : p.date;
              return planDate === dateStr;
            });

            if (existingPlan) {
              // 기존 계획이 있으면 SubjectContent 추가
              const newSubjectContent = createDefaultSubjectContent(existingPlan.id);
              const updatedContents = [
                ...(existingPlan.subjectContents || []),
                {
                  ...newSubjectContent,
                  subject: subjectStudy.subject,
                  textbook: subjectStudy.textbook || '',
                  learningContent: subjectStudy.learningContent || '',
                  startTime: subjectStudy.startTime || null,
                  endTime: subjectStudy.endTime || null,
                  sourceSubjectStudyId: subjectStudy.id,
                }
              ];

              plansHandler.updateItem(existingPlan.id, {
                subjectContents: updatedContents
              });
            } else {
              // 새 계획 생성 (클라이언트 UUID)
              const newPlan = createDefaultMonthlyPlan(dateStr);
              const planId = newPlan.id || uuidv4();
              newPlan.id = planId;

              const newSubjectContent = createDefaultSubjectContent(planId);
              newPlan.subjectContents = [{
                ...newSubjectContent,
                subject: subjectStudy.subject,
                textbook: subjectStudy.textbook || '',
                learningContent: subjectStudy.learningContent || '',
                startTime: subjectStudy.startTime || null,
                endTime: subjectStudy.endTime || null,
                sourceSubjectStudyId: subjectStudy.id,
              }];

              plansHandler.addItem(newPlan as MonthlyPlan);
            }
          });

          toast.success(`${subjectStudy.studyDate.length}일에 ${subjectStudy.subject} 과목이 추가되었습니다.`);
          break;
        }

        case 'UPDATE': {
          const { id, subjectStudy } = event;

          console.log('[MonthlyPlanning] SubjectStudy UPDATE 이벤트:', {
            id,
            updates: subjectStudy,
            startTime: subjectStudy.startTime,
            endTime: subjectStudy.endTime
          });

          // sourceSubjectStudyId가 일치하는 SubjectContent 찾아서 업데이트
          plansHandler.data.forEach((plan) => {
            const subjectContentIndex = plan.subjectContents?.findIndex(
              sc => sc.sourceSubjectStudyId === id
            );

            if (subjectContentIndex !== undefined && subjectContentIndex >= 0 && plan.subjectContents) {
              const updatedContents = [...plan.subjectContents];
              const currentContent = updatedContents[subjectContentIndex];

              // 업데이트된 필드만 병합
              updatedContents[subjectContentIndex] = {
                ...currentContent,
                ...(subjectStudy.subject !== undefined && { subject: subjectStudy.subject }),
                ...(subjectStudy.textbook !== undefined && { textbook: subjectStudy.textbook }),
                ...(subjectStudy.learningContent !== undefined && { learningContent: subjectStudy.learningContent }),
                ...(subjectStudy.startTime !== undefined && { startTime: subjectStudy.startTime }),
                ...(subjectStudy.endTime !== undefined && { endTime: subjectStudy.endTime }),
              };

              console.log('[MonthlyPlanning] SubjectContent 업데이트:', {
                planId: plan.id,
                index: subjectContentIndex,
                updated: updatedContents[subjectContentIndex]
              });

              plansHandler.updateItem(plan.id, {
                subjectContents: updatedContents
              });
            }
          });

          // studyDate가 새로 추가된 경우 처리 (날짜 선택 시 월간 추가)
          if (subjectStudy.studyDate) {
            // 이미 월간 계획에 추가되어 있는지 확인
            const alreadyAdded = plansHandler.data.some((plan) =>
              plan.subjectContents?.some(sc => sc.sourceSubjectStudyId === id)
            );

            // 아직 추가되지 않았으면 ADD처럼 처리 (날짜를 나중에 선택한 경우)
            if (!alreadyAdded) {
              const dateStr = subjectStudy.studyDate;

              const existingPlan = plansHandler.data.find((p) => {
                const planDate = typeof p.date === 'string' ? p.date.split('T')[0] : p.date;
                return planDate === dateStr;
              });

              if (existingPlan) {
                const newSubjectContent = createDefaultSubjectContent(existingPlan.id);
                const updatedContents = [
                  ...(existingPlan.subjectContents || []),
                  {
                    ...newSubjectContent,
                    subject: subjectStudy.subject || '',
                    textbook: subjectStudy.textbook || '',
                    learningContent: subjectStudy.learningContent || '',
                    startTime: subjectStudy.startTime || null,
                    endTime: subjectStudy.endTime || null,
                    sourceSubjectStudyId: id,
                  }
                ];

                console.log('[MonthlyPlanning] UPDATE로 SubjectContent 추가:', updatedContents[updatedContents.length - 1]);

                plansHandler.updateItem(existingPlan.id, {
                  subjectContents: updatedContents
                });

                toast.success(`월간 계획에 ${subjectStudy.subject || '과목'} 과목이 추가되었습니다.`);
              } else {
                const newPlan = createDefaultMonthlyPlan(dateStr);
                const planId = newPlan.id || uuidv4();
                newPlan.id = planId;

                const newSubjectContent = createDefaultSubjectContent(planId);
                newPlan.subjectContents = [{
                  ...newSubjectContent,
                  subject: subjectStudy.subject || '',
                  textbook: subjectStudy.textbook || '',
                  learningContent: subjectStudy.learningContent || '',
                  startTime: subjectStudy.startTime || null,
                  endTime: subjectStudy.endTime || null,
                  sourceSubjectStudyId: id,
                }];

                console.log('[MonthlyPlanning] UPDATE로 새 계획 생성:', newPlan.subjectContents[0]);

                plansHandler.addItem(newPlan as MonthlyPlan);
                toast.success(`${dateStr} 월간 계획이 생성되었습니다.`);
              }
            }
          }
          break;
        }

        case 'DELETE':
          // 월간 계획은 학습 로드맵과 독립적으로 동작
          break;
      }
    });

    return () => unsubscribe();
  }, [subscribeToSubjectStudyEvents, plansHandler]);



  /**
   * MonthlyPlan 배열을 FullCalendar 이벤트로 변환
   */
  const convertToCalendarEvents = useCallback(
    (plans: MonthlyPlan[]): MonthlyPlanCalendarEvent[] => {
      return plans.map((plan) => {
        const subjectCount = plan.subjectContents?.length || 0;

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

        // 과목명 요약 생성
        const subjectNames = plan.subjectContents?.map(sc => sc.subject) || [];
        const title = subjectNames.length > 0
          ? (subjectNames.length <= 2
              ? subjectNames.join(', ')
              : `${subjectNames[0]} 외 ${subjectNames.length - 1}개`)
          : '학습 계획';

        // date를 string으로 확실히 변환
        let dateStr: string;
        if (typeof plan.date === 'string') {
          dateStr = plan.date.split('T')[0] || plan.date;
        } else if (plan.date && typeof plan.date === 'object' && 'toISOString' in plan.date) {
          dateStr = (plan.date as Date).toISOString().split('T')[0] || '';
        } else {
          dateStr = new Date().toISOString().split('T')[0] || '';
        }

        return {
          id: plan.id,
          title,
          date: dateStr,
          backgroundColor: 'var(--color-primary-500)',
          borderColor: 'var(--color-primary-600)',
          extendedProps: {
            monthlyPlanId: plan.id,
            subjectCount,
            averageAttitudeScore: averageScore,
          },
        };
      });
    },
    []
  );

  /**
   * 주 선택 핸들러 - 주간 뷰로 전환
   */
  const handleWeekSelect = (weekInfo: any) => {
    if (!isEditMode) return;

    const weekStartDate = weekInfo.startDate.toISOString().split('T')[0];
    const weekEndDate = weekInfo.endDate.toISOString().split('T')[0];

    setSelectedWeekStart(weekStartDate);
    setSelectedWeekEnd(weekEndDate);
    setIsWeeklyViewOpen(true);
  };

  /**
   * 이전 주로 이동
   */
  const handlePrevWeek = () => {
    const start = new Date(selectedWeekStart);
    const end = new Date(selectedWeekEnd);

    // 이전 주의 마지막 날 (토요일)
    const prevWeekEnd = new Date(start);
    prevWeekEnd.setDate(prevWeekEnd.getDate() - 1);

    // 이전 주의 첫 날 계산
    let prevWeekStart: Date;
    const month = prevWeekEnd.getMonth() + 1;
    const firstDay = new Date(prevWeekEnd.getFullYear(), prevWeekEnd.getMonth(), 1);
    const firstDayOfWeek = firstDay.getDay();
    const daysUntilSaturday = firstDayOfWeek === 0 ? 6 : 6 - firstDayOfWeek;
    const firstWeekEnd = 1 + daysUntilSaturday;

    if (prevWeekEnd.getDate() <= firstWeekEnd) {
      // 첫 주
      prevWeekStart = new Date(firstDay);
    } else {
      // 일요일부터 시작
      prevWeekStart = new Date(prevWeekEnd);
      prevWeekStart.setDate(prevWeekStart.getDate() - 6);
    }

    setSelectedWeekStart(prevWeekStart.toISOString().split('T')[0]);
    setSelectedWeekEnd(prevWeekEnd.toISOString().split('T')[0]);
  };

  /**
   * 다음 주로 이동
   */
  const handleNextWeek = () => {
    const end = new Date(selectedWeekEnd);

    // 다음 주의 첫 날 (일요일)
    const nextWeekStart = new Date(end);
    nextWeekStart.setDate(nextWeekStart.getDate() + 1);

    // 다음 주의 마지막 날 (토요일)
    const nextWeekEnd = new Date(nextWeekStart);
    nextWeekEnd.setDate(nextWeekEnd.getDate() + 6);

    // 월 범위 체크
    const lastDayOfMonth = new Date(nextWeekStart.getFullYear(), nextWeekStart.getMonth() + 1, 0);
    if (nextWeekEnd > lastDayOfMonth) {
      nextWeekEnd.setTime(lastDayOfMonth.getTime());
    }

    setSelectedWeekStart(nextWeekStart.toISOString().split('T')[0]);
    setSelectedWeekEnd(nextWeekEnd.toISOString().split('T')[0]);
  };

  /**
   * 일일 뷰 - 날짜 변경 핸들러
   */
  const handleDailyDateChange = (date: string) => {
    setSelectedDailyDate(date);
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
      setIsMonthlyModalOpen(true);
    } else if (selectedTab === 'daily') {
      setIsDailyModalOpen(true);
    }
  };

  /**
   * 이벤트 클릭 핸들러 - 기존 계획 수정
   */
  const handleEventClick = (monthlyPlanId: string, date: string) => {
    const plan = plansHandler.data.find((p) => p.id === monthlyPlanId);

    setSelectedDate(date);
    setSelectedPlan(plan);

    // 현재 선택된 탭에 따라 모달 열기
    if (selectedTab === 'monthly') {
      setIsMonthlyModalOpen(true);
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
            startTime: sc.startTime,
            endTime: sc.endTime,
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

  if (plansHandler.isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="w-5 h-5" />
            월간 계획 수립
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-600" />
            <span className="ml-2 text-gray-600">데이터를 불러오는 중...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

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
          <Tabs value={selectedTab} onValueChange={(value) => setSelectedTab(value as PlanType)}>
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="monthly">월간</TabsTrigger>
              <TabsTrigger value="weekly">주간</TabsTrigger>
              <TabsTrigger value="daily">일일</TabsTrigger>
            </TabsList>

            <TabsContent value="monthly" className="space-y-4 mt-4">
              <p className="text-xs sm:text-sm text-gray-600">
                달력에서 날짜를 클릭하여 월간 과목 계획을 작성하세요.
              </p>
              <MonthlyCalendar
                events={convertToCalendarEvents(getFilteredData())}
                onDateClick={handleDateClick}
                onEventClick={handleEventClick}
                onCopyEvent={handleCopyEvent}
                isEditMode={isEditMode}
              />
            </TabsContent>

            <TabsContent value="weekly" className="space-y-4 mt-4">
              {!isWeeklyViewOpen ? (
                <>
                  <p className="text-xs sm:text-sm text-gray-600">
                    주를 선택하여 주간 학습 계획을 작성하세요.
                  </p>
                  <WeekSelector
                    plans={plansHandler.data}
                    onWeekSelect={handleWeekSelect}
                    isEditMode={isEditMode}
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
                  onBackToSelector={() => setIsWeeklyViewOpen(false)}
                  isEditMode={isEditMode}
                />
              )}
            </TabsContent>

            <TabsContent value="daily" className="space-y-4 mt-4">
              <DailyPlanView
                selectedDate={selectedDailyDate}
                sessionId={sessionId || ''}
                onDateChange={handleDailyDateChange}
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
        selectedDate={selectedDate}
        existingPlan={selectedPlan}
        availableSubjects={getAvailableSubjectsForDate(selectedDate)}
      />

      {/* 일일 학습 상세 모달 */}
      <DailyStudyDetailModal
        isOpen={isDailyModalOpen}
        onClose={() => setIsDailyModalOpen(false)}
        onSave={handleSave}
        onDelete={selectedPlan ? handleDelete : undefined}
        selectedDate={selectedDate}
        existingPlan={selectedPlan}
        subjectStudies={subjectStudies}
      />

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
