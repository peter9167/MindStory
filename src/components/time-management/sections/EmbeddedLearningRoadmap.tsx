'use client';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { SubjectTypeBadge } from '@/components/ui/subject-type-badge';
import { Card, CardContent } from '@/components/ui/card';
import { SectionLoading } from '@/components/ui/section-loading';
import { TimePicker } from '@/components/ui/time-picker';
import { Input } from '@/components/ui/input';
import { DebouncedInput } from '@/components/ui/debounced-input';
import { Label } from '@/components/ui/label';
import { MultiDateSelector } from '@/components/ui/multi-date-selector';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SubjectSelect } from '@/components/ui/subject-select';
import { TextbookSelect } from '@/components/ui/textbook-select';
import { PublisherSelect } from '@/components/ui/publisher-select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import DateRangePicker from '@/components/ui/date-range-picker';
import DatePicker from '@/components/ui/date-picker';
import { timeManagementSessionsApi, type TimeManagementSessionData } from '@/lib/api/sessions';
import { useSubjectStudySync } from '@/contexts/SubjectStudySyncContext';
import { getHighlightDates } from '@/lib/utils/highlight-dates';
import type { FixedScheduleSettings } from '@/types/time-management';
import { useAutoSave } from '@/hooks/useAutoSave';
import { AutoSaveIndicator } from '@/components/ui/auto-save-indicator';
import {
  createDefaultRoadmapOtherPlan,
  createDefaultSubjectStudy,
  createDefaultStudyGoal,
  learningRoadmapApi,
  loadAllLearningRoadmapData,
  roadmapOtherPlanApi,
  studyGoalApi,
  subjectStudyApi,
  validateRoadmapOtherPlans,
  validateSubjectStudies,
  validateStudyGoals,
  type RoadmapOtherPlan,
  type StudyGoal,
  type SubjectStudy
} from '@/lib/api/learning-roadmap';
import { strategicSubjectPlanApi } from '@/lib/api/strategic-subject-plans';
import { studyPlansApi, otherPlansApi, type StudyPlan } from '@/lib/api/project-planning';
import { formatMinutesToDuration, parseMinutesToDate } from '@/lib/time-utils';
import { getMiraenTextbooksBySubject } from '@/lib/data/miraen-textbooks';
import {
  Download,
  Plus,
  Trash2
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

// 과목별 학습 테이블 컬럼 너비
const SUBJECT_STUDIES_COLUMN_WIDTHS = {
  subject: 'w-[70px]',
  textbook: 'w-[150px]',
  publisher: 'w-[100px]',
  learningContent: 'w-[170px]',
  studyChapters: 'w-[75px]',
  studyPages: 'w-[65px]',
  allocatedDuration: 'w-[85px]',
  dailyGoal: 'w-[85px]',
  studyDate: 'w-[100px]',
  actions: 'w-[40px]',
};

const LEARNING_CONTENT_DELIMITER = ' > ';
const LEARNING_CONTENT_DIRECT_INPUT = '__LEARNING_CONTENT_DIRECT_INPUT__';

interface ParsedLearningContent {
  unit?: string;
  lesson?: string;
}

const buildLearningContentValue = (unit?: string, lesson?: string) => {
  if (unit && lesson) return `${unit}${LEARNING_CONTENT_DELIMITER}${lesson}`;
  if (unit) return unit;
  return '';
};

const parseLearningContentValue = (
  value: string | null | undefined,
  units: { name: string; lessons: string[] }[]
): ParsedLearningContent => {
  if (!value) return {};

  const [rawUnit, rawLesson] = value.split(LEARNING_CONTENT_DELIMITER).map(part => part.trim());
  const matchedUnit = units.find(unit => unit.name === rawUnit);
  if (!matchedUnit) {
    return {};
  }

  const matchedLesson = rawLesson && matchedUnit.lessons.includes(rawLesson) ? rawLesson : undefined;

  return {
    unit: matchedUnit.name,
    lesson: matchedLesson
  };
};

// 그 밖의 계획 테이블 컬럼 너비
const OTHER_PLANS_COLUMN_WIDTHS = {
  planContent: 'w-[120px]',
  expectedPeriod: 'w-[160px]',
  focusItems: 'w-[140px]',
  achievementStrategy: 'w-[120px]',
  thingsToGiveUp: 'w-[140px]',
  actions: 'w-[55px]',
};

interface StrategicSubjectInfo {
  subjectName: string;
  strategicTypes: Array<{
    type: string;       // 전략과목 구분 (전략과목1, 전략과목2 등)
    rankOrder: number;  // 순위 (1순위, 2순위 등)
  }>;
  isFromStudyPlan: boolean;
}

interface EmbeddedLearningRoadmapProps {
  isEditMode: boolean;
  onDataChange: (data: any) => void;
  sessionId: string;
  sessionData: TimeManagementSessionData | null;
  fixedScheduleData: FixedScheduleSettings | null;
  onManualSave?: () => Promise<void>;
  hasPendingChanges?: boolean;
  isAutoSaving?: boolean;
  onHandlerReady?: (handler: any) => void;
}

interface ParsedLearningContent {
  unit?: string;
  lesson?: string;
}

export default function EmbeddedLearningRoadmap({
  isEditMode,
  onDataChange,
  sessionId,
  sessionData,
  fixedScheduleData,
  onManualSave,
  hasPendingChanges = false,
  isAutoSaving = false,
  onHandlerReady
}: EmbeddedLearningRoadmapProps) {
  // SubjectStudy 동기화 Context
  const {
    emitSubjectStudyEvent,
    emitRoadmapOtherPlanEvent,
    subscribeToStrategicSubjectEvents
  } = useSubjectStudySync();

  // 전략과목 목록 상태
  const [strategicSubjects, setStrategicSubjects] = useState<StrategicSubjectInfo[]>([]);

  // AI 생성 상태
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);


  // 3개의 Auto-save 핸들러 (skipInitialLoad: true로 통합 로드 사용)
  const studyGoalsHandler = useAutoSave<StudyGoal>({
    sessionId,
    defaultItem: createDefaultStudyGoal,
    validate: validateStudyGoals,
    loadData: studyGoalApi.getAll,
    saveData: studyGoalApi.saveAll,
    skipInitialLoad: true
  });

  const subjectStudiesHandler = useAutoSave<SubjectStudy>({
    sessionId,
    defaultItem: createDefaultSubjectStudy,
    validate: validateSubjectStudies,
    loadData: subjectStudyApi.getAll,
    saveData: subjectStudyApi.saveAll,
    skipInitialLoad: true
  });

  const studyPlansHandler = useAutoSave<RoadmapOtherPlan>({
    sessionId,
    defaultItem: createDefaultRoadmapOtherPlan,
    validate: validateRoadmapOtherPlans,
    loadData: roadmapOtherPlanApi.getAll,
    saveData: roadmapOtherPlanApi.saveAll,
    skipInitialLoad: true
  });

  const [customLearningContentRows, setCustomLearningContentRows] = useState<Record<string, boolean>>({});
  const [directInputLockedRows, setDirectInputLockedRows] = useState<Record<string, boolean>>({});

  // subjectStudiesHandler를 ref로 관리 (이벤트 발행 시 사용)
  const subjectStudiesHandlerRef = React.useRef(subjectStudiesHandler);
  React.useEffect(() => {
    subjectStudiesHandlerRef.current = subjectStudiesHandler;
  }, [subjectStudiesHandler]);

  // 자동 생성 제거: "학습 계획에서 불러오기" 버튼으로만 동기화

  /**
   * SubjectStudy 추가 with 이벤트 발행
   */
  const handleAddSubjectStudy = useCallback((item?: Partial<SubjectStudy>) => {
    // 데이터에 추가하고 생성된 아이템 가져오기
    const addedItem = subjectStudiesHandler.addItem(item);

    // 이벤트 발행 (월간 계획 수립에 전달)
    // addedItem이 실제 생성된 객체 (UUID 포함)
    if (addedItem) {
      emitSubjectStudyEvent({
        type: 'ADD',
        subjectStudy: addedItem as SubjectStudy
      });
    }
  }, [subjectStudiesHandler, emitSubjectStudyEvent]);

  /**
   * SubjectStudy 업데이트 (순방향 연동 제거)
   */
  const handleUpdateSubjectStudy = useCallback((id: string, updates: Partial<SubjectStudy>) => {
    subjectStudiesHandler.updateItem(id, updates);
    // 순방향 연동 제거: 수정은 독립적으로 동작
  }, [subjectStudiesHandler]);

  /**
   * SubjectStudy 삭제 (순방향 연동 제거)
   */
  const handleDeleteSubjectStudy = useCallback((id: string) => {
    if (!confirm('해당 과목을 삭제하시겠습니까?')) {
      return;
    }
    subjectStudiesHandler.deleteItem(id);
    // 순방향 연동 제거: 삭제는 독립적으로 동작
  }, [subjectStudiesHandler]);

  /**
   * RoadmapOtherPlan 추가 with 이벤트 발행
   */
  const handleAddRoadmapOtherPlan = useCallback((item?: Partial<RoadmapOtherPlan>) => {
    // 데이터에 추가
    studyPlansHandler.addItem(item);

    // 이벤트 발행을 위해 새로 추가된 아이템 생성
    const defaultItem = createDefaultRoadmapOtherPlan();
    const newItem = item ? { ...defaultItem, ...item } : defaultItem;

    emitRoadmapOtherPlanEvent({
      type: 'ADD',
      otherPlan: newItem as RoadmapOtherPlan
    });
  }, [studyPlansHandler, emitRoadmapOtherPlanEvent]);

  /**
   * RoadmapOtherPlan 업데이트 (순방향 연동 제거)
   */
  const handleUpdateRoadmapOtherPlan = useCallback((id: string, updates: Partial<RoadmapOtherPlan>) => {
    studyPlansHandler.updateItem(id, updates);
    // 순방향 연동 제거: 수정은 독립적으로 동작
  }, [studyPlansHandler]);

  /**
   * RoadmapOtherPlan 삭제 (순방향 연동 제거)
   */
  const handleDeleteRoadmapOtherPlan = useCallback((id: string) => {
    if (!confirm('해당 계획을 삭제하시겠습니까?')) {
      return;
    }
    studyPlansHandler.deleteItem(id);
    // 순방향 연동 제거: 삭제는 독립적으로 동작
  }, [studyPlansHandler]);


  // 통합 handler 생성 (3개의 sub-handler 통합)
  const unifiedHandler = useMemo(() => ({
    checkSaveStatus: async () => {
      const goalsValidation = await studyGoalsHandler.checkSaveStatus();
      const subjectValidation = await subjectStudiesHandler.checkSaveStatus();
      const plansValidation = await studyPlansHandler.checkSaveStatus();

      const missingItems: string[] = [];

      // 과목별 학습 내용은 필수
      if (!subjectValidation.hasData) missingItems.push('과목별 학습 내용을 추가해주세요');
      // 학습 목표와 기타 학습 계획은 선택사항

      missingItems.push(...goalsValidation.missingItems);
      missingItems.push(...subjectValidation.missingItems);
      missingItems.push(...plansValidation.missingItems);

      const hasData = goalsValidation.hasData || subjectValidation.hasData || plansValidation.hasData;
      const isValid = goalsValidation.isValid && subjectValidation.isValid && plansValidation.isValid;

      return {
        hasData,
        isValid,
        missingItems
      };
    },
    hasUnsavedChanges:
      studyGoalsHandler.hasUnsavedChanges ||
      subjectStudiesHandler.hasUnsavedChanges ||
      studyPlansHandler.hasUnsavedChanges,
    saveAll: async () => {
      try {
        // 3개의 자동 저장 핸들러가 이미 저장 중이므로 별도 저장 불필요
        // 완료 버튼은 검증만 수행
        return { success: true };
      } catch (error) {
        console.error('저장 실패:', error);
        return {
          success: false,
          serverErrors: ['일부 데이터 저장에 실패했습니다.']
        };
      }
    }
  }), [studyGoalsHandler, subjectStudiesHandler, studyPlansHandler]);

  // 통합 handler를 상위 컴포넌트에 전달
  useEffect(() => {
    if (onHandlerReady) {
      onHandlerReady(unifiedHandler);
    }
  }, [onHandlerReady, unifiedHandler]);

  // 통합 로드: 3개 데이터를 한 번에 가져와서 각 핸들러에 주입
  const [isInitialLoadDone, setIsInitialLoadDone] = useState(false);
  useEffect(() => {
    const loadAllData = async () => {
      try {
        const allData = await loadAllLearningRoadmapData(sessionId);

        // 각 핸들러에 초기 데이터 주입
        studyGoalsHandler.setInitialData(allData.studyGoals);
        subjectStudiesHandler.setInitialData(allData.subjectStudies);
        studyPlansHandler.setInitialData(allData.studyPlans);
      } catch (error) {
        console.error('[EmbeddedLearningRoadmap] 통합 로드 실패:', error);
      } finally {
        setIsInitialLoadDone(true);
      }
    };

    loadAllData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId]);

  // 세션 정보 자동 가져오기 (통합 로드 완료 후)
  useEffect(() => {
    if (!isInitialLoadDone) return;
    if (studyGoalsHandler.data.length === 0 && !studyGoalsHandler.isLoading) {
      // 세션 정보가 있으면 자동으로 채우기
      if (sessionData?.sessionName || sessionData?.startDate || sessionData?.endDate) {
        studyGoalsHandler.addItem({
          sessionName: sessionData.sessionName || '',
          sessionGoal: sessionData.description || '',
          sessionStartDate: sessionData.startDate || '',
          sessionEndDate: sessionData.endDate || ''
        });
      } else {
        // 세션 정보가 없으면 빈 데이터 추가
        studyGoalsHandler.addItem();
      }
    }
  }, [isInitialLoadDone, studyGoalsHandler.data.length, studyGoalsHandler.isLoading, studyGoalsHandler.addItem, sessionData?.sessionName, sessionData?.startDate, sessionData?.endDate, sessionData?.description]);

  // 역방향 연동 제거: 월간 계획 수정이 학습 로드맵에 영향을 주지 않음

  // 전략과목 목록 로드
  useEffect(() => {
    const loadStrategicSubjects = async () => {
      try {
        const plans = await strategicSubjectPlanApi.getAll(sessionId);

        // 과목명별로 그룹화
        const subjectMap = new Map<string, StrategicSubjectInfo>();

        plans.forEach(plan => {
          if (!plan.subjectName || !plan.subjectName.trim()) return;

          const existing = subjectMap.get(plan.subjectName);

          if (existing) {
            // 같은 과목이면 strategicTypes 배열에 추가 (순위까지 비교)
            const isDuplicate = existing.strategicTypes.some(
              item => item.type === plan.strategicSubject && item.rankOrder === plan.rankOrder
            );

            if (!isDuplicate) {
              existing.strategicTypes.push({
                type: plan.strategicSubject,
                rankOrder: plan.rankOrder
              });
            }
            // isFromStudyPlan이 하나라도 true면 true
            if (plan.isFromStudyPlan) {
              existing.isFromStudyPlan = true;
            }
          } else {
            // 새 과목이면 생성
            subjectMap.set(plan.subjectName, {
              subjectName: plan.subjectName,
              strategicTypes: [{
                type: plan.strategicSubject,
                rankOrder: plan.rankOrder
              }],
              isFromStudyPlan: plan.isFromStudyPlan ?? false
            });
          }
        });

        setStrategicSubjects(Array.from(subjectMap.values()));
      } catch (error) {
        console.error('전략과목 목록 로드 실패:', error);
      }
    };

    loadStrategicSubjects();
  }, [sessionId]);

  // 전략과목 실시간 업데이트 (이벤트 구독)
  useEffect(() => {
    const unsubscribe = subscribeToStrategicSubjectEvents((event) => {
      if (event.type === 'ADD' || event.type === 'UPDATE') {
        setStrategicSubjects(prev => {
          const existingIndex = prev.findIndex(s => s.subjectName === event.data.subjectName);

          if (existingIndex >= 0) {
            // 같은 과목이 있으면 업데이트
            const updated = [...prev];
            const existing = updated[existingIndex];

            // strategicType + rankOrder 조합이 배열에 없으면 추가
            const isDuplicate = existing.strategicTypes.some(
              item => item.type === event.data.strategicType && item.rankOrder === event.data.rankOrder
            );

            if (!isDuplicate) {
              existing.strategicTypes.push({
                type: event.data.strategicType,
                rankOrder: event.data.rankOrder
              });
            }

            // isFromStudyPlan 업데이트
            if (event.data.isFromStudyPlan) {
              existing.isFromStudyPlan = true;
            }

            return updated;
          } else {
            // 새 과목이면 추가
            return [...prev, {
              subjectName: event.data.subjectName,
              strategicTypes: [{
                type: event.data.strategicType,
                rankOrder: event.data.rankOrder
              }],
              isFromStudyPlan: event.data.isFromStudyPlan
            }];
          }
        });
      } else if (event.type === 'DELETE') {
        // 삭제된 항목의 ID를 기준으로 처리
        // 실제 구현: 전체 데이터를 다시 로드하거나 ID 기반 삭제
        // 지금은 간단히 필터링 (추후 최적화 가능)
        setStrategicSubjects(prev => {
          // 삭제된 ID에 해당하는 과목명과 strategicType을 제거
          // 같은 과목의 다른 구분이 있으면 유지
          return prev; // TODO: 더 정교한 삭제 로직 (나중에 추가 가능)
        });
      }
    });

    return unsubscribe;
  }, [subscribeToStrategicSubjectEvents]);

  // Study Goals 업데이트
  const handleStudyGoalsUpdate = useCallback((field: keyof StudyGoal, value: string) => {
    // 기존 데이터가 없으면 새로 추가
    if (studyGoalsHandler.data.length === 0) {
      studyGoalsHandler.addItem();
    }

    // 첫 번째 항목 업데이트 (단일 객체이므로)
    const goalId = studyGoalsHandler.data[0]?.id;
    if (goalId) {
      studyGoalsHandler.updateItem(goalId, { [field]: value });
    }
  }, [studyGoalsHandler]);

  /**
   * 과목명으로 전략과목 구분 배열 조회
   */
  const getStrategicTypesForSubject = useCallback((subjectName: string): Array<{ type: string; rankOrder: number }> => {
    if (!subjectName) return [];
    const info = strategicSubjects.find(s => s.subjectName === subjectName);
    return info?.strategicTypes || [];
  }, [strategicSubjects]);

  /**
   * 전략과목 뱃지 렌더링
   */
  const renderStrategicTypeBadges = useCallback((strategicTypes: Array<{ type: string; rankOrder: number }>) => {
    if (strategicTypes.length === 0) return null;

    // 순위 순으로 정렬
    const sortedTypes = [...strategicTypes].sort((a, b) => a.rankOrder - b.rankOrder);

    return (
      <div className="flex flex-wrap gap-1 justify-center mt-1">
        {sortedTypes.map((item, index) => (
          <SubjectTypeBadge
            key={`${item.type}-${item.rankOrder}-${index}`}
            strategicType={item.type}
            rankOrder={item.rankOrder}
          />
        ))}
      </div>
    );
  }, []);

  /**
   * 세션 정보 가져오기
   */
  const handleImportSessionInfo = useCallback(async () => {
    try {
      const sessionData = await timeManagementSessionsApi.get(sessionId);

      if (!sessionData) {
        toast.error('세션 정보를 불러올 수 없습니다.');
        return;
      }

      // 기존 데이터가 없으면 새로 추가
      if (studyGoalsHandler.data.length === 0) {
        studyGoalsHandler.addItem();
      }

      // 세션 정보를 StudyGoal에 업데이트
      const goalId = studyGoalsHandler.data[0]?.id;
      if (goalId) {
        studyGoalsHandler.updateItem(goalId, {
          sessionName: sessionData.sessionName || '',
          sessionGoal: sessionData.description || '',
          sessionStartDate: sessionData.startDate || '',
          sessionEndDate: sessionData.endDate || ''
        });
        toast.success('세션 정보를 가져왔습니다.');
      }
    } catch (error) {
      console.error('세션 정보 가져오기 실패:', error);
      toast.error('세션 정보를 가져오는데 실패했습니다.');
    }
  }, [sessionId, studyGoalsHandler]);

  /**
   * 데이터 초기화
   */
  const handleReset = useCallback(async () => {
    if (!window.confirm('모든 학습 로드맵 데이터를 삭제하시겠습니까?')) {
      return;
    }

    try {
      // DB에서 삭제
      await learningRoadmapApi.delete(sessionId);

      toast.success('학습 로드맵 데이터가 초기화되었습니다.');

      // 데이터 다시 로드
      await Promise.all([
        studyGoalsHandler.reload(),
        subjectStudiesHandler.reload(),
        studyPlansHandler.reload()
      ]);
    } catch (error) {
      console.error('데이터 초기화 실패:', error);
      toast.error('초기화에 실패했습니다.');
    }
  }, [sessionId, studyGoalsHandler, subjectStudiesHandler, studyPlansHandler]);

  /**
   * AI를 사용한 학습 로드맵 자동 생성
   */
  const handleAIGenerate = useCallback(async () => {
    if (!isEditMode) return;

    setIsGeneratingAI(true);

    try {
      const response = await fetch('/api/ai/generate-learning-roadmap', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('AI 생성 요청 실패');
      }

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.message || 'AI 생성 실패');
      }

      // AI 생성 결과를 현재 데이터 구조에 맞게 변환
      const aiData = result.data;

      // Study Goals 업데이트
      if (aiData.studyGoals) {
        if (studyGoalsHandler.data.length === 0) {
          studyGoalsHandler.addItem();
        }
        const goalId = studyGoalsHandler.data[0]?.id;
        if (goalId) {
          studyGoalsHandler.updateItem(goalId, {
            targetRank: aiData.studyGoals.targetRank || '',
            totalSubjectScore: aiData.studyGoals.totalSubjectScore || '',
            strategicSubjectScore: aiData.studyGoals.strategicSubjectScore || ''
          });
        }
      }

      toast.success('AI가 학습 로드맵을 생성했습니다! 필요에 따라 수정해주세요.');

    } catch (error) {
      console.error('AI 학습 로드맵 생성 실패:', error);
      toast.error('AI 생성에 실패했습니다. 다시 시도해주세요.');
    } finally {
      setIsGeneratingAI(false);
    }
  }, [isEditMode, sessionId, studyGoalsHandler]);

  /**
   * 학습 계획에서 불러오기 (명시적 동기화)
   * ID가 같으면 업데이트, 없으면 생성 (같은 ID 사용)
   */
  const handleImportFromStudyPlans = useCallback(async () => {
    if (!isEditMode) return;

    try {
      // 학습 계획 데이터 불러오기
      const studyPlans = await studyPlansApi.getAll(sessionId);

      if (studyPlans.length === 0) {
        toast.info('불러올 학습 계획이 없습니다.');
        return;
      }

      let addedCount = 0;
      let updatedCount = 0;

      studyPlans.forEach((plan) => {
        // ID로 기존 항목 찾기 (같은 UUID를 사용하므로)
        const existingItem = subjectStudiesHandler.data.find(
          (existing) => existing.id === plan.id
        );

        if (existingItem) {
          // ID가 같으면 업데이트 (과목과 학습 내용만 가져옴)
          subjectStudiesHandler.updateItem(existingItem.id, {
            subject: plan.subject || '',
            learningContent: plan.learningContent || ''
            // 나머지 필드는 기존 값 유지
          });
          updatedCount++;
        } else {
          // ID가 없으면 새로 생성 (과목과 학습 내용만 가져옴)
          const newSubjectStudy: Partial<SubjectStudy> = {
            id: plan.id, // 같은 UUID 사용
            subject: plan.subject || '',
            learningContent: plan.learningContent || '',
            // 나머지 필드는 기본값 (사용자가 직접 입력)
            textbook: '',
            publisher: '',
            studyChapters: '',
            studyPages: '',
            allocatedDuration: null,
            dailyGoal: null,
            studyDate: []
          };
          subjectStudiesHandler.addItem(newSubjectStudy);
          addedCount++;
        }
      });

      // 결과 메시지
      const messages = [];
      if (addedCount > 0) messages.push(`${addedCount}개 항목 추가`);
      if (updatedCount > 0) messages.push(`${updatedCount}개 항목 업데이트`);

      if (messages.length > 0) {
        toast.success(`학습 계획에서 불러왔습니다: ${messages.join(', ')}`);
      } else {
        toast.info('변경된 내용이 없습니다.');
      }
    } catch (error) {
      console.error('학습 계획 불러오기 실패:', error);
      toast.error('학습 계획을 불러오는데 실패했습니다.');
    }
  }, [isEditMode, sessionId, subjectStudiesHandler]);

  /**
   * 그 밖의 계획에서 불러오기 (명시적 동기화)
   * ID가 같으면 업데이트, 없으면 생성 (같은 ID 사용)
   */
  const handleImportFromOtherPlans = useCallback(async () => {
    if (!isEditMode) return;

    try {
      // 프로젝트 계획의 "그 밖의 계획" 불러오기
      const otherPlans = await otherPlansApi.getAll(sessionId);

      if (otherPlans.length === 0) {
        toast.info('불러올 그 밖의 계획이 없습니다.');
        return;
      }

      let addedCount = 0;
      let updatedCount = 0;

      otherPlans.forEach((plan) => {
        // ID로 기존 항목 찾기 (같은 UUID를 사용하므로)
        const existingItem = studyPlansHandler.data.find(
          (existing) => existing.id === plan.id
        );

        if (existingItem) {
          // ID가 같으면 업데이트 (필드가 같으므로 그대로 복사)
          studyPlansHandler.updateItem(existingItem.id, {
            planContent: plan.planContent || '',
            expectedPeriodStartDate: plan.expectedPeriodStartDate,
            expectedPeriodEndDate: plan.expectedPeriodEndDate
            // focusItems 등 나머지 필드는 유지
          });
          updatedCount++;
        } else {
          // ID가 없으면 새로 생성 (같은 ID 사용, 필드가 같으므로 그대로 복사)
          const newRoadmapOtherPlan: Partial<RoadmapOtherPlan> = {
            id: plan.id, // 같은 UUID 사용
            planContent: plan.planContent || '',
            expectedPeriodStartDate: plan.expectedPeriodStartDate,
            expectedPeriodEndDate: plan.expectedPeriodEndDate,
            focusItems: '',
            achievementStrategy: '',
            thingsToGiveUp: '',
            studyDate: []
          };
          studyPlansHandler.addItem(newRoadmapOtherPlan);
          addedCount++;
        }
      });

      // 결과 메시지
      const messages = [];
      if (addedCount > 0) messages.push(`${addedCount}개 항목 추가`);
      if (updatedCount > 0) messages.push(`${updatedCount}개 항목 업데이트`);

      if (messages.length > 0) {
        toast.success(`그 밖의 계획에서 불러왔습니다: ${messages.join(', ')}`);
      } else {
        toast.info('변경된 내용이 없습니다.');
      }
    } catch (error) {
      console.error('그 밖의 계획 불러오기 실패:', error);
      toast.error('그 밖의 계획을 불러오는데 실패했습니다.');
    }
  }, [isEditMode, sessionId, studyPlansHandler]);

  // 통합 로딩: 초기 데이터 로드 중이면 섹션 전체 로딩 표시
  if (!isInitialLoadDone) {
    return <SectionLoading />;
  }

  return (
    <div className="space-y-6">
      {/* 학습 목표 */}
      <Card className="gap-1">
        <CardContent>
          <>
              {/* Header */}
              <div className="flex flex-col gap-1 mb-4">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-lg md:text-xl font-semibold text-gray-800 m-0 whitespace-nowrap">학습 목표</h3>
                  <AutoSaveIndicator isSaving={studyGoalsHandler.isSaving} />
                </div>
                <p className="text-sm text-gray-500">세션 정보와 학습 목표를 설정해주세요 (선택사항)</p>
              </div>

          <div className="grid grid-cols-1 min-[1375px]:grid-cols-2 gap-4 min-[1375px]:gap-8">
            {/* 왼쪽 블록: 기본 정보 */}
            <div className="space-y-4">
              {/* 이름 */}
              <div className="flex flex-col min-[1375px]:flex-row min-[1375px]:items-center space-y-1 min-[1375px]:space-y-0 min-[1375px]:space-x-2">
                <label className="min-[1375px]:w-40 text-xs min-[1375px]:text-sm font-semibold min-[1375px]:font-medium text-gray-600 min-[1375px]:text-gray-700">이름</label>
                {isEditMode ? (
                  <DebouncedInput
                    value={studyGoalsHandler.data[0]?.sessionName || ''}
                    onChange={(value) => handleStudyGoalsUpdate('sessionName', value)}
                    placeholder="이름"
                    className="flex-1 h-9 text-sm"
                    maxLength={200}
                  />
                ) : (
                  <div className="flex-1 text-sm text-gray-900">
                    {studyGoalsHandler.data[0]?.sessionName || '-'}
                  </div>
                )}
              </div>

              {/* 목표 */}
              <div className="flex flex-col min-[1375px]:flex-row min-[1375px]:items-center space-y-1 min-[1375px]:space-y-0 min-[1375px]:space-x-2">
                <label className="min-[1375px]:w-40 text-xs min-[1375px]:text-sm font-semibold min-[1375px]:font-medium text-gray-600 min-[1375px]:text-gray-700">목표</label>
                {isEditMode ? (
                  <DebouncedInput
                    value={studyGoalsHandler.data[0]?.sessionGoal || ''}
                    onChange={(value) => handleStudyGoalsUpdate('sessionGoal', value)}
                    placeholder="목표 입력 (선택사항)"
                    className="flex-1 h-9 text-sm"
                  />
                ) : (
                  <div className="flex-1 text-sm text-gray-900">
                    {studyGoalsHandler.data[0]?.sessionGoal || '-'}
                  </div>
                )}
              </div>

              {/* 해당 기간 */}
              <div className="flex flex-col min-[1375px]:flex-row min-[1375px]:items-center space-y-1 min-[1375px]:space-y-0 min-[1375px]:space-x-2">
                <label className="min-[1375px]:w-40 text-xs min-[1375px]:text-sm font-semibold min-[1375px]:font-medium text-gray-600 min-[1375px]:text-gray-700">해당 기간</label>
                {isEditMode ? (
                  <div className="flex-1 flex flex-col sm:flex-row gap-1 sm:gap-2">
                    <DatePicker
                      value={studyGoalsHandler.data[0]?.sessionStartDate || ''}
                      onChange={(value) => handleStudyGoalsUpdate('sessionStartDate', value)}
                      placeholder="시작일"
                      className="flex-1 h-9"
                      {...getHighlightDates(sessionData, fixedScheduleData)}
                    />
                    <span className="hidden sm:block self-center text-gray-500">~</span>
                    <DatePicker
                      value={studyGoalsHandler.data[0]?.sessionEndDate || ''}
                      onChange={(value) => handleStudyGoalsUpdate('sessionEndDate', value)}
                      placeholder="종료일"
                      className="flex-1 h-9"
                      minDate={studyGoalsHandler.data[0]?.sessionStartDate ? new Date(studyGoalsHandler.data[0].sessionStartDate) : undefined}
                      {...getHighlightDates(sessionData, fixedScheduleData)}
                    />
                  </div>
                ) : (
                  <div className="flex-1 text-sm text-gray-900">
                    {studyGoalsHandler.data[0]?.sessionStartDate && studyGoalsHandler.data[0]?.sessionEndDate
                      ? `${studyGoalsHandler.data[0].sessionStartDate} ~ ${studyGoalsHandler.data[0].sessionEndDate}`
                      : studyGoalsHandler.data[0]?.sessionStartDate || studyGoalsHandler.data[0]?.sessionEndDate || '-'}
                  </div>
                )}
              </div>
            </div>

            {/* 오른쪽 블록: 목표 점수 */}
            <div className="space-y-4">
              {/* 목표 등수(등급) */}
              <div className="flex flex-col min-[1375px]:flex-row min-[1375px]:items-center space-y-1 min-[1375px]:space-y-0 min-[1375px]:space-x-2">
                <label className="min-[1375px]:w-40 text-xs min-[1375px]:text-sm font-semibold min-[1375px]:font-medium text-gray-600 min-[1375px]:text-gray-700">목표 등수(등급)</label>
                {isEditMode ? (
                  <DebouncedInput
                    value={studyGoalsHandler.data[0]?.targetRank || ''}
                    onChange={(value) => handleStudyGoalsUpdate('targetRank', value)}
                    placeholder="예: 10등"
                    className="flex-1 h-9 text-sm"
                  />
                ) : (
                  <div className="flex-1 text-sm text-gray-900">
                    {studyGoalsHandler.data[0]?.targetRank || '-'}
                  </div>
                )}
              </div>

              {/* 전체 과목 평균 목표 점수 */}
              <div className="flex flex-col min-[1375px]:flex-row min-[1375px]:items-center space-y-1 min-[1375px]:space-y-0 min-[1375px]:space-x-2">
                <label className="min-[1375px]:w-40 text-xs min-[1375px]:text-sm font-semibold min-[1375px]:font-medium text-gray-600 min-[1375px]:text-gray-700">전체 과목 평균 목표 점수</label>
                {isEditMode ? (
                  <DebouncedInput
                    value={studyGoalsHandler.data[0]?.totalSubjectScore || ''}
                    onChange={(value) => handleStudyGoalsUpdate('totalSubjectScore', value)}
                    placeholder="예: 80점"
                    className="flex-1 h-9 text-sm"
                  />
                ) : (
                  <div className="flex-1 text-sm text-gray-900">
                    {studyGoalsHandler.data[0]?.totalSubjectScore || '-'}
                  </div>
                )}
              </div>

              {/* 전략 과목 평균 목표 점수 */}
              <div className="flex flex-col min-[1375px]:flex-row min-[1375px]:items-center space-y-1 min-[1375px]:space-y-0 min-[1375px]:space-x-2">
                <label className="min-[1375px]:w-40 text-xs min-[1375px]:text-sm font-semibold min-[1375px]:font-medium text-gray-600 min-[1375px]:text-gray-700">전략 과목 평균 목표 점수</label>
                {isEditMode ? (
                  <DebouncedInput
                    value={studyGoalsHandler.data[0]?.strategicSubjectScore || ''}
                    onChange={(value) => handleStudyGoalsUpdate('strategicSubjectScore', value)}
                    placeholder="예: 80점"
                    className="flex-1 h-9 text-sm"
                  />
                ) : (
                  <div className="flex-1 text-sm text-gray-900">
                    {studyGoalsHandler.data[0]?.strategicSubjectScore || '-'}
                  </div>
                )}
              </div>
            </div>
          </div>
            </>
        </CardContent>
      </Card>

      {/* 과목별 학습 */}
      <Card className="gap-1">
        <CardContent>
          <>
              {/* Header */}
              <div className="flex flex-col gap-1 mb-4">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-lg md:text-xl font-semibold text-gray-800 m-0 whitespace-nowrap">과목별 학습</h3>
                  <AutoSaveIndicator isSaving={subjectStudiesHandler.isSaving} />
                </div>
                <p className="text-sm text-gray-500">과목별 학습 내용과 목표를 설정해주세요</p>
              </div>

          <div className="flex items-center justify-between mb-4">
            <div></div>
            {isEditMode && (
              <div className="hidden min-[1375px]:flex items-center space-x-2">
                <Button
                  onClick={handleImportFromStudyPlans}
                  variant="outline"
                  size="sm"
                  className="flex items-center gap-1.5 bg-white border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400"
                >
                  <Download className="h-4 w-4" />
                  <span>학습 계획에서 불러오기</span>
                </Button>
                <Button
                  onClick={() => handleAddSubjectStudy()}
                  size="sm"
                  className="flex items-center gap-1.5"
                >
                  <Plus className="h-4 w-4" />
                  <span>과목 추가</span>
                </Button>
              </div>
            )}
          </div>
          {/* 모바일 전용 버튼 */}
          {isEditMode && (
            <div className="flex min-[1375px]:hidden flex-col gap-2 mb-4">
              <Button
                onClick={handleImportFromStudyPlans}
                variant="outline"
                size="sm"
                className="flex items-center gap-1.5 bg-white border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400 w-full"
              >
                <Download className="h-4 w-4" />
                <span>학습 계획에서 불러오기</span>
              </Button>
              <Button
                onClick={() => handleAddSubjectStudy()}
                size="sm"
                className="flex items-center gap-1.5 w-full"
              >
                <Plus className="h-4 w-4" />
                <span>과목 추가</span>
              </Button>
            </div>
          )}

          {/* 데스크톱 테이블 뷰 */}
          <div className="hidden min-[1375px]:block overflow-x-auto border border-gray-300 rounded-md">
            <Table className="table-fixed">
              <TableHeader className="[&_tr]:border-0">
                <TableRow className="bg-[#3d7a5e]">
                  <TableHead className={`text-center font-semibold text-white py-3.5 border-r border-gray-300 ${SUBJECT_STUDIES_COLUMN_WIDTHS.subject}`}>과목</TableHead>
                  <TableHead className={`text-center font-semibold text-white py-3.5 border-r border-gray-300 ${SUBJECT_STUDIES_COLUMN_WIDTHS.textbook}`}>교재명</TableHead>
                  <TableHead className={`text-center font-semibold text-white py-3.5 border-r border-gray-300 ${SUBJECT_STUDIES_COLUMN_WIDTHS.publisher}`}>출판사</TableHead>
                  <TableHead className={`text-center font-semibold text-white py-3.5 border-r border-gray-300 ${SUBJECT_STUDIES_COLUMN_WIDTHS.learningContent}`}>학습내용</TableHead>
                  <TableHead className={`text-center font-semibold text-white py-3.5 px-1 border-r border-gray-300 ${SUBJECT_STUDIES_COLUMN_WIDTHS.studyChapters}`}>학습 단원 개수</TableHead>
                  <TableHead className={`text-center font-semibold text-white py-3.5 border-r border-gray-300 ${SUBJECT_STUDIES_COLUMN_WIDTHS.studyPages}`}>학습 쪽 수</TableHead>
                  <TableHead className={`text-center font-semibold text-white py-3.5 border-r border-gray-300 ${SUBJECT_STUDIES_COLUMN_WIDTHS.allocatedDuration}`}>할당 시간</TableHead>
                  <TableHead className={`text-center font-semibold text-white py-3.5 border-r border-gray-300 ${SUBJECT_STUDIES_COLUMN_WIDTHS.dailyGoal}`}>하루목표</TableHead>
                  <TableHead className={`text-center font-semibold text-white py-3.5 ${isEditMode ? 'border-r border-gray-300' : ''} ${SUBJECT_STUDIES_COLUMN_WIDTHS.studyDate}`}>학습 날짜</TableHead>
                  {isEditMode && (
                    <TableHead className={`text-center font-semibold text-white py-3.5 ${SUBJECT_STUDIES_COLUMN_WIDTHS.actions}`}>작업</TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {subjectStudiesHandler.data.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={isEditMode ? 10 : 9} className="px-4 py-8 text-center text-gray-500">
                      등록된 과목이 없습니다.
                      {isEditMode && <p className="text-sm mt-2">과목 추가 버튼을 클릭하여 과목을 추가하세요.</p>}
                    </TableCell>
                  </TableRow>
                ) : (
                  subjectStudiesHandler.data
                    .sort((a, b) => {
                      // 날짜가 없는 경우 맨 뒤로
                      if (!a.studyDate && !b.studyDate) return 0;
                      if (!a.studyDate) return 1;
                      if (!b.studyDate) return -1;

                      // 날짜 비교 (낮은 날짜부터 높은 순서로)
                      return new Date(a.studyDate).getTime() - new Date(b.studyDate).getTime();
                    })
                    .map((row) => {
                    const miraenTextbooks = getMiraenTextbooksBySubject(row.subject);
                    const textbookOptions = miraenTextbooks.map(book => book.name);
                    const publisherOptions = Array.from(
                      new Set(miraenTextbooks.map(book => book.publisher))
                    );
                    const selectedBook = miraenTextbooks.find(book => book.name === row.textbook);
                    const availableUnits = selectedBook?.units ?? [];
                    const unitOptions = availableUnits.map(unit => unit.name);
                    const parsedLearningContent = parseLearningContentValue(row.learningContent, availableUnits);
                    const hasPresetUnits = unitOptions.length > 0;
                    const storedCustomFlag = customLearningContentRows[row.id];
                    const defaultCustomMode = !hasPresetUnits ? true : !parsedLearningContent.unit;
                    const isCustomInput = storedCustomFlag !== undefined ? storedCustomFlag : defaultCustomMode;
                    const selectValue = !isCustomInput ? parsedLearningContent.unit : undefined;
                    const selectedUnitForLessons = !isCustomInput ? parsedLearningContent.unit : undefined;
                    const lessonOptions = selectedUnitForLessons
                      ? availableUnits.find(unit => unit.name === selectedUnitForLessons)?.lessons ?? []
                      : [];
                    const selectedLesson = !isCustomInput ? parsedLearningContent.lesson : undefined;
                    const learningContentValue = row.learningContent || '';

                    return (
                      <TableRow key={row.id} className="hover:bg-primary-50/30 border-b border-gray-300 last:border-b-0 h-[60px]">
                      {/* 과목 */}
                      <TableCell className={`text-center ${SUBJECT_STUDIES_COLUMN_WIDTHS.subject}`}>
                        {isEditMode ? (
                          <div className="space-y-1.5 flex flex-col items-center">
                            <SubjectSelect
                              value={row.subject}
                              onChange={(value) => handleUpdateSubjectStudy(row.id, { subject: value })}
                              placeholder="과목"
                              className="h-9 w-full"
                            />
                            {/* 전략과목 뱃지 */}
                            {renderStrategicTypeBadges(getStrategicTypesForSubject(row.subject))}
                          </div>
                        ) : (
                          <div className="text-center text-sm font-medium">
                            {row.subject || '-'}
                            {/* 전략과목 뱃지 */}
                            {renderStrategicTypeBadges(getStrategicTypesForSubject(row.subject))}
                          </div>
                        )}
                      </TableCell>

                      {/* 교재명 */}
                      <TableCell className={`text-center ${SUBJECT_STUDIES_COLUMN_WIDTHS.textbook}`}>
                        {isEditMode ? (
                      <TextbookSelect
                        value={row.textbook}
                        onChange={(value) => {
                          const updates: Partial<SubjectStudy> = { textbook: value };
                          const matchedBook = miraenTextbooks.find(book => book.name === value);
                          if (matchedBook) {
                            updates.publisher = matchedBook.publisher;
                            updates.learningContent = '';
                            setCustomLearningContentRows(prev => ({ ...prev, [row.id]: false }));
                          } else {
                            setCustomLearningContentRows(prev => ({ ...prev, [row.id]: true }));
                          }
                          handleUpdateSubjectStudy(row.id, updates);
                        }}
                            placeholder={textbookOptions.length > 0 ? '교재 선택' : '교재명 입력'}
                            className="h-9 w-full"
                            options={textbookOptions}
                            disabled={!row.subject}
                            isDirectInputLocked={directInputLockedRows[row.id] || false}
                            onDirectInputSelected={() => setDirectInputLockedRows(prev => ({ ...prev, [row.id]: true }))}
                          />
                        ) : (
                          <div className="text-sm text-center truncate px-2" title={row.textbook || '-'}>
                            {row.textbook || '-'}
                          </div>
                        )}
                      </TableCell>

                      {/* 출판사 */}
                      <TableCell className={`text-center ${SUBJECT_STUDIES_COLUMN_WIDTHS.publisher}`}>
                        {isEditMode ? (
                          <PublisherSelect
                            value={row.publisher}
                            onChange={(value) => handleUpdateSubjectStudy(row.id, { publisher: value })}
                            placeholder={publisherOptions.length > 0 ? '출판사 선택' : '출판사 입력'}
                            className="h-9 w-full"
                            options={publisherOptions}
                            disabled={!row.textbook}
                          />
                        ) : (
                          <div className="text-sm text-center truncate px-2" title={row.publisher || '-'}>
                            {row.publisher || '-'}
                          </div>
                        )}
                      </TableCell>

                      {/* 학습내용 */}
                      <TableCell className={`text-center ${SUBJECT_STUDIES_COLUMN_WIDTHS.learningContent}`}>
                        {isEditMode ? (
                          hasPresetUnits && !isCustomInput ? (
                            <div className="space-y-1.5">
                              <Select
                                value={selectValue}
                                onValueChange={(unitName) => {
                                  if (unitName === LEARNING_CONTENT_DIRECT_INPUT) {
                                    setCustomLearningContentRows(prev => ({ ...prev, [row.id]: true }));
                                    handleUpdateSubjectStudy(row.id, { learningContent: '' });
                                    return;
                                  }
                                  setCustomLearningContentRows(prev => ({ ...prev, [row.id]: false }));
                                  handleUpdateSubjectStudy(row.id, { learningContent: unitName });
                                }}
                                disabled={!row.textbook}
                              >
                                <SelectTrigger className="h-9 w-full text-sm justify-center [&>span]:truncate [&>span]:block">
                                  <SelectValue placeholder="대단원 선택" />
                                </SelectTrigger>
                                <SelectContent>
                                  {unitOptions.map(unit => (
                                    <SelectItem key={unit} value={unit}>
                                      {unit}
                                    </SelectItem>
                                  ))}
                                  <SelectItem value={LEARNING_CONTENT_DIRECT_INPUT}>
                                    직접 입력
                                  </SelectItem>
                                </SelectContent>
                              </Select>

                              {selectedUnitForLessons && lessonOptions.length > 0 && (
                                <Select
                                  value={selectedLesson || undefined}
                                  onValueChange={(lessonName) => {
                                    const newValue = buildLearningContentValue(selectedUnitForLessons, lessonName);
                                    handleUpdateSubjectStudy(row.id, { learningContent: newValue });
                                  }}
                                  disabled={!row.textbook}
                                >
                                  <SelectTrigger className="h-9 w-full text-sm justify-center [&>span]:truncate [&>span]:block">
                                    <SelectValue placeholder="중단원 선택" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {lessonOptions.map(lesson => (
                                      <SelectItem key={lesson} value={lesson}>
                                        {lesson}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              )}
                            </div>
                          ) : (
                            <DebouncedInput
                              value={learningContentValue}
                              onChange={(value) => handleUpdateSubjectStudy(row.id, { learningContent: value })}
                              placeholder="학습내용을 입력하세요"
                              className="h-9 text-center w-full"
                              disabled={!row.textbook}
                            />
                          )
                        ) : (
                          <div className="text-sm text-center truncate px-2" title={row.learningContent || '-'}>
                            {row.learningContent || '-'}
                          </div>
                        )}
                      </TableCell>

                      {/* 학습 단원 개수 */}
                      <TableCell className={`text-center ${SUBJECT_STUDIES_COLUMN_WIDTHS.studyChapters}`}>
                        {isEditMode ? (
                          <DebouncedInput
                            value={row.studyChapters}
                            onChange={(value) => handleUpdateSubjectStudy(row.id, { studyChapters: value })}
                            placeholder="예: 3"
                            className="text-center h-9 w-full"
                          />
                        ) : (
                          <div className="text-center text-sm">
                            {row.studyChapters || '-'}
                          </div>
                        )}
                      </TableCell>

                      {/* 학습 쪽 수 */}
                      <TableCell className={`text-center ${SUBJECT_STUDIES_COLUMN_WIDTHS.studyPages}`}>
                        {isEditMode ? (
                          <DebouncedInput
                            value={row.studyPages}
                            onChange={(value) => handleUpdateSubjectStudy(row.id, { studyPages: value })}
                            placeholder="30"
                            className="text-center h-9 w-full"
                          />
                        ) : (
                          <div className="text-center text-sm">
                            {row.studyPages || '-'}
                          </div>
                        )}
                      </TableCell>

                      {/* 할당 시간 */}
                      <TableCell className={`text-center ${SUBJECT_STUDIES_COLUMN_WIDTHS.allocatedDuration}`}>
                        {isEditMode ? (
                          <div className="flex justify-center">
                            <TimePicker
                              value={row.allocatedDuration}
                              onChange={(value) => handleUpdateSubjectStudy(row.id, { allocatedDuration: value })}
                              minuteStep={5}
                              placeholder="시간 선택"
                            />
                          </div>
                        ) : (
                          <div className="text-center text-sm">
                            {row.allocatedDuration !== null ? formatMinutesToDuration(row.allocatedDuration) : '-'}
                          </div>
                        )}
                      </TableCell>

                      {/* 하루목표 */}
                      <TableCell className={`text-center ${SUBJECT_STUDIES_COLUMN_WIDTHS.dailyGoal}`}>
                        {isEditMode ? (
                          <div className="flex justify-center">
                            <TimePicker
                              value={row.dailyGoal}
                              onChange={(value) => handleUpdateSubjectStudy(row.id, { dailyGoal: value })}
                              minuteStep={5}
                              placeholder="시간 선택"
                            />
                          </div>
                        ) : (
                          <div className="text-center text-sm">
                            {row.dailyGoal !== null ? formatMinutesToDuration(row.dailyGoal) : '-'}
                          </div>
                        )}
                      </TableCell>

                      {/* 학습 날짜 */}
                      <TableCell className={`text-center ${SUBJECT_STUDIES_COLUMN_WIDTHS.studyDate}`}>
                        {isEditMode ? (
                          <MultiDateSelector
                            selectedDates={Array.isArray(row.studyDate) ? row.studyDate : []}
                            onDatesChange={(dates) => handleUpdateSubjectStudy(row.id, { studyDate: dates })}
                            placeholder="날짜 선택"
                            {...getHighlightDates(sessionData, fixedScheduleData)}
                          />
                        ) : (
                          <div className="text-sm text-center">
                            {Array.isArray(row.studyDate) && row.studyDate.length > 0
                              ? (
                                <div className="flex flex-wrap gap-1 justify-center">
                                  {row.studyDate.map((date, idx) => {
                                    const [, month, day] = date.split('-');
                                    return (
                                      <span key={idx} className="inline-block">
                                        {`${month}/${day}`}
                                        {idx < row.studyDate.length - 1 ? ',' : ''}
                                      </span>
                                    );
                                  })}
                                </div>
                              )
                              : '-'}
                          </div>
                        )}
                      </TableCell>

                      {/* 삭제 버튼 */}
                      {isEditMode && (
                        <TableCell className={`text-center ${SUBJECT_STUDIES_COLUMN_WIDTHS.actions}`}>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteSubjectStudy(row.id)}
                            className="text-secondary-600 hover:text-secondary-700 hover:bg-secondary-50 h-9 w-9 p-0"
                            title="삭제"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      )}
                    </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>

          {/* 모바일 카드 뷰 */}
          <div className="block min-[1375px]:hidden max-h-[400px] overflow-y-auto space-y-3 sm:space-y-4">
            {subjectStudiesHandler.data.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                {isEditMode ? '과목 추가 버튼을 클릭하여 과목을 추가하세요.' : '등록된 과목이 없습니다.'}
              </div>
            ) : (
              subjectStudiesHandler.data
                .sort((a, b) => {
                  if (!a.studyDate && !b.studyDate) return 0;
                  if (!a.studyDate) return 1;
                  if (!b.studyDate) return -1;
                  return new Date(a.studyDate).getTime() - new Date(b.studyDate).getTime();
                })
                .map((row) => {
                  const miraenTextbooks = getMiraenTextbooksBySubject(row.subject);
                  const textbookOptions = miraenTextbooks.map(book => book.name);
                  const publisherOptions = Array.from(
                    new Set(miraenTextbooks.map(book => book.publisher))
                  );
                  const selectedBook = miraenTextbooks.find(book => book.name === row.textbook);
                  const availableUnits = selectedBook?.units ?? [];
                  const unitOptions = availableUnits.map(unit => unit.name);
                  const parsedLearningContent = parseLearningContentValue(row.learningContent, availableUnits);
                  const hasPresetUnits = unitOptions.length > 0;
                  const storedCustomFlag = customLearningContentRows[row.id];
                  const defaultCustomMode = !hasPresetUnits ? true : !parsedLearningContent.unit;
                  const isCustomInput = storedCustomFlag !== undefined ? storedCustomFlag : defaultCustomMode;
                  const selectValue = !isCustomInput ? parsedLearningContent.unit : undefined;
                  const selectedUnitForLessons = !isCustomInput ? parsedLearningContent.unit : undefined;
                  const lessonOptions = selectedUnitForLessons
                    ? availableUnits.find(unit => unit.name === selectedUnitForLessons)?.lessons ?? []
                    : [];
                  const selectedLesson = !isCustomInput ? parsedLearningContent.lesson : undefined;
                  const learningContentValue = row.learningContent || '';

                  return (
                  <div key={row.id} className="rounded-lg p-3 sm:p-4 space-y-2 sm:space-y-3 bg-white shadow-sm border border-gray-200">
                    {/* 과목 */}
                    <div>
                      <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">과목</Label>
                      {isEditMode ? (
                        <div className="space-y-1.5">
                          <SubjectSelect
                            value={row.subject}
                            onChange={(value) => handleUpdateSubjectStudy(row.id, { subject: value })}
                            placeholder="과목"
                            className="h-9 text-sm text-left w-full justify-start"
                          />
                          {/* 전략과목 뱃지 */}
                          {renderStrategicTypeBadges(getStrategicTypesForSubject(row.subject))}
                        </div>
                      ) : (
                        <div>
                          <div className="text-sm text-gray-900 font-medium">
                            {row.subject || '-'}
                          </div>
                          {/* 전략과목 뱃지 */}
                          {renderStrategicTypeBadges(getStrategicTypesForSubject(row.subject))}
                        </div>
                      )}
                    </div>

                    {/* 교재명 */}
                    <div>
                      <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">교재명</Label>
                      {isEditMode ? (
                    <TextbookSelect
                      value={row.textbook}
                      onChange={(value) => {
                        const updates: Partial<SubjectStudy> = { textbook: value };
                        const matchedBook = miraenTextbooks.find(book => book.name === value);
                        if (matchedBook) {
                          updates.publisher = matchedBook.publisher;
                          updates.learningContent = '';
                          setCustomLearningContentRows(prev => ({ ...prev, [row.id]: false }));
                        } else {
                          setCustomLearningContentRows(prev => ({ ...prev, [row.id]: true }));
                        }
                        handleUpdateSubjectStudy(row.id, updates);
                      }}
                          placeholder={textbookOptions.length > 0 ? '교재 선택' : '교재명 입력'}
                          className="h-9 text-sm text-left"
                          options={textbookOptions}
                          disabled={!row.subject}
                          isDirectInputLocked={directInputLockedRows[row.id] || false}
                          onDirectInputSelected={() => setDirectInputLockedRows(prev => ({ ...prev, [row.id]: true }))}
                        />
                      ) : (
                        <div className="text-sm text-gray-900 font-medium truncate" title={row.textbook || '-'}>{row.textbook || '-'}</div>
                      )}
                    </div>

                    {/* 출판사 */}
                    <div>
                      <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">출판사</Label>
                      {isEditMode ? (
                        <PublisherSelect
                          value={row.publisher}
                          onChange={(value) => handleUpdateSubjectStudy(row.id, { publisher: value })}
                          placeholder={publisherOptions.length > 0 ? '출판사 선택' : '출판사 입력'}
                          className="h-9 text-sm text-left"
                          options={publisherOptions}
                          disabled={!row.textbook}
                        />
                      ) : (
                        <div className="text-sm text-gray-900 font-medium truncate" title={row.publisher || '-'}>{row.publisher || '-'}</div>
                      )}
                    </div>

                    {/* 학습내용 */}
                    <div>
                      <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">학습내용</Label>
                      {isEditMode ? (
                        hasPresetUnits && !isCustomInput ? (
                          <div className="space-y-2">
                            <Select
                              value={selectValue}
                              onValueChange={(unitName) => {
                                if (unitName === LEARNING_CONTENT_DIRECT_INPUT) {
                                  setCustomLearningContentRows(prev => ({ ...prev, [row.id]: true }));
                                  handleUpdateSubjectStudy(row.id, { learningContent: '' });
                                  return;
                                }
                                setCustomLearningContentRows(prev => ({ ...prev, [row.id]: false }));
                                handleUpdateSubjectStudy(row.id, { learningContent: unitName });
                              }}
                              disabled={!row.textbook}
                            >
                              <SelectTrigger className="h-9 w-full text-sm justify-start [&>span]:truncate [&>span]:block">
                                <SelectValue placeholder="대단원 선택" />
                              </SelectTrigger>
                              <SelectContent>
                                {unitOptions.map(unit => (
                                  <SelectItem key={unit} value={unit}>
                                    {unit}
                                  </SelectItem>
                                ))}
                                <SelectItem value={LEARNING_CONTENT_DIRECT_INPUT}>
                                  직접 입력
                                </SelectItem>
                              </SelectContent>
                            </Select>

                            {selectedUnitForLessons && lessonOptions.length > 0 && (
                              <Select
                                value={selectedLesson || undefined}
                                onValueChange={(lessonName) => {
                                  const newValue = buildLearningContentValue(selectedUnitForLessons, lessonName);
                                  handleUpdateSubjectStudy(row.id, { learningContent: newValue });
                                }}
                                disabled={!row.textbook}
                              >
                                <SelectTrigger className="h-9 w-full text-sm justify-start [&>span]:truncate [&>span]:block">
                                  <SelectValue placeholder="중단원 선택" />
                                </SelectTrigger>
                                <SelectContent>
                                  {lessonOptions.map(lesson => (
                                    <SelectItem key={lesson} value={lesson}>
                                      {lesson}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            )}
                          </div>
                        ) : (
                          <DebouncedInput
                            value={learningContentValue}
                            onChange={(value) => handleUpdateSubjectStudy(row.id, { learningContent: value })}
                            placeholder="학습내용"
                            className="text-sm text-left"
                            disabled={!row.textbook}
                          />
                        )
                      ) : (
                        <div className="text-sm text-gray-900 font-medium truncate" title={row.learningContent || '-'}>{row.learningContent || '-'}</div>
                      )}
                    </div>

                    {/* 학습 단원 개수 */}
                    <div>
                      <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">학습 단원 개수</Label>
                      {isEditMode ? (
                        <Input
                          value={row.studyChapters}
                          onChange={(e) => handleUpdateSubjectStudy(row.id, { studyChapters: e.target.value })}
                          placeholder="예: 3"
                          className="h-9 text-sm text-left placeholder:text-gray-500 focus-visible:ring-0"
                        />
                      ) : (
                        <div className="text-sm text-gray-900 font-medium">{row.studyChapters || '-'}</div>
                      )}
                    </div>

                    {/* 학습 쪽 수 */}
                    <div>
                      <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">학습 쪽 수</Label>
                      {isEditMode ? (
                        <Input
                          value={row.studyPages}
                          onChange={(e) => handleUpdateSubjectStudy(row.id, { studyPages: e.target.value })}
                          placeholder="예: 50"
                          className="h-9 text-sm text-left placeholder:text-gray-500 focus-visible:ring-0"
                        />
                      ) : (
                        <div className="text-sm text-gray-900 font-medium">{row.studyPages || '-'}</div>
                      )}
                    </div>

                    {/* 할당 시간 */}
                    <div>
                      <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">할당 시간</Label>
                      {isEditMode ? (
                        <TimePicker
                          value={row.allocatedDuration}
                          onChange={(value) => handleUpdateSubjectStudy(row.id, { allocatedDuration: value })}
                          minuteStep={5}
                          placeholder="시간 선택"
                          className="w-full"
                        />
                      ) : (
                        <div className="text-sm text-gray-900 font-medium">
                          {row.allocatedDuration !== null ? formatMinutesToDuration(row.allocatedDuration) : '-'}
                        </div>
                      )}
                    </div>

                    {/* 하루목표 */}
                    <div>
                      <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">하루목표</Label>
                      {isEditMode ? (
                        <TimePicker
                          value={row.dailyGoal}
                          onChange={(value) => handleUpdateSubjectStudy(row.id, { dailyGoal: value })}
                          minuteStep={5}
                          placeholder="시간 선택"
                          className="w-full"
                        />
                      ) : (
                        <div className="text-sm text-gray-900 font-medium">
                          {row.dailyGoal !== null ? formatMinutesToDuration(row.dailyGoal) : '-'}
                        </div>
                      )}
                    </div>

                    {/* 학습 날짜 */}
                    <div>
                      <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">학습 날짜</Label>
                      {isEditMode ? (
                        <MultiDateSelector
                          selectedDates={Array.isArray(row.studyDate) ? row.studyDate : []}
                          onDatesChange={(dates) => handleUpdateSubjectStudy(row.id, { studyDate: dates })}
                          placeholder="날짜 선택"
                          {...getHighlightDates(sessionData, fixedScheduleData)}
                        />
                      ) : (
                        <div className="text-sm text-gray-900 font-medium">
                          {Array.isArray(row.studyDate) && row.studyDate.length > 0
                            ? (
                              <div className="flex flex-wrap gap-1">
                                {row.studyDate.map((date, idx) => {
                                  const [, month, day] = date.split('-');
                                  return (
                                    <span key={idx} className="inline-block">
                                      {`${month}/${day}`}
                                      {idx < row.studyDate.length - 1 ? ',' : ''}
                                    </span>
                                  );
                                })}
                              </div>
                            )
                            : '-'}
                        </div>
                      )}
                    </div>

                    {/* 삭제 버튼 (편집 모드에서만 표시) */}
                    {isEditMode && (
                      <div className="pt-1.5 sm:pt-2 border-t border-gray-200">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteSubjectStudy(row.id)}
                          className="w-full text-secondary-600 border-secondary-300 hover:bg-secondary-50 hover:border-secondary-400"
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          삭제
                        </Button>
                      </div>
                    )}
                  </div>
                );
                })
            )}
          </div>
            </>
        </CardContent>
      </Card>

      {/* 그 밖의 공부 외의 계획과 메타인지 */}
      <Card className="gap-1">
        <CardContent>
          <>
              {/* Header */}
              <div className="flex flex-col gap-1 mb-4">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-lg md:text-xl font-semibold text-gray-800 m-0">그 밖의 공부 외의 계획과 메타인지</h3>
                  <AutoSaveIndicator isSaving={studyPlansHandler.isSaving} />
                </div>
                <p className="text-sm text-gray-500">학습 외 계획과 메타인지 전략을 수립해주세요 (선택사항)</p>
              </div>

          <div className="flex items-center justify-between mb-4">
            <div />
            {isEditMode && (
              <div className="hidden min-[1375px]:flex items-center space-x-2">
                <Button
                  onClick={handleImportFromOtherPlans}
                  variant="outline"
                  size="sm"
                  className="flex items-center gap-1.5 bg-white border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400"
                >
                  <Download className="h-4 w-4" />
                  <span>그 밖의 계획에서 불러오기</span>
                </Button>
                <Button
                  onClick={() => handleAddRoadmapOtherPlan()}
                  size="sm"
                  className="flex items-center gap-1.5"
                >
                  <Plus className="h-4 w-4" />
                  <span>계획 추가</span>
                </Button>
              </div>
            )}
          </div>
          {/* 모바일 전용 버튼 */}
          {isEditMode && (
            <div className="flex min-[1375px]:hidden flex-col gap-2 mb-4">
              <Button
                onClick={handleImportFromOtherPlans}
                variant="outline"
                size="sm"
                className="flex items-center gap-1.5 bg-white border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400 w-full"
              >
                <Download className="h-4 w-4" />
                <span>그 밖의 계획에서 불러오기</span>
              </Button>
              <Button
                onClick={() => handleAddRoadmapOtherPlan()}
                size="sm"
                className="flex items-center gap-1.5 w-full"
              >
                <Plus className="h-4 w-4" />
                <span>계획 추가</span>
              </Button>
            </div>
          )}

          {/* 데스크톱 테이블 뷰 */}
          <div className="hidden min-[1375px]:block overflow-x-auto border border-gray-300 rounded-md">
            <Table className="table-fixed">
              <TableHeader className="[&_tr]:border-0">
                <TableRow className="bg-[#3d7a5e]">
                  <TableHead className={`text-center font-semibold text-white py-3.5 border-r border-gray-300 ${OTHER_PLANS_COLUMN_WIDTHS.planContent}`}>계획</TableHead>
                  <TableHead className={`text-center font-semibold text-white py-3.5 border-r border-gray-300 ${OTHER_PLANS_COLUMN_WIDTHS.expectedPeriod}`}>예상시기</TableHead>
                  <TableHead className={`text-center font-semibold text-white py-3.5 border-r border-gray-300 ${OTHER_PLANS_COLUMN_WIDTHS.focusItems}`}>중점 사항</TableHead>
                  <TableHead className={`text-center font-semibold text-white py-3.5 border-r border-gray-300 ${OTHER_PLANS_COLUMN_WIDTHS.achievementStrategy}`}>달성 전략</TableHead>
                  <TableHead className={`text-center font-semibold text-white py-3.5 ${isEditMode ? 'border-r border-gray-300' : ''} ${OTHER_PLANS_COLUMN_WIDTHS.thingsToGiveUp}`}>내가 버려야 할 것들</TableHead>
                  {isEditMode && (
                    <TableHead className={`text-center font-semibold text-white py-3.5 ${OTHER_PLANS_COLUMN_WIDTHS.actions}`}>작업</TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {studyPlansHandler.data.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={isEditMode ? 6 : 5} className="px-4 py-8 text-center text-gray-500">
                      등록된 계획이 없습니다.
                      {isEditMode && <p className="text-sm mt-2">계획 추가 버튼을 클릭하여 계획을 추가하세요.</p>}
                    </TableCell>
                  </TableRow>
                ) : (
                  studyPlansHandler.data
                    .sort((a, b) => {
                      // 날짜가 없는 경우 맨 뒤로
                      if (!a.studyDate && !b.studyDate) return 0;
                      if (!a.studyDate) return 1;
                      if (!b.studyDate) return -1;

                      // 날짜 비교 (낮은 날짜부터 높은 순서로)
                      return new Date(a.studyDate).getTime() - new Date(b.studyDate).getTime();
                    })
                    .map((row) => (
                      <TableRow key={row.id} className="hover:bg-primary-50/30 border-b border-gray-300 last:border-b-0 h-[60px]">
                      {/* 계획 */}
                      <TableCell className={`text-center ${OTHER_PLANS_COLUMN_WIDTHS.planContent}`}>
                        {isEditMode ? (
                          <DebouncedInput
                            value={row.planContent}
                            onChange={(value) => handleUpdateRoadmapOtherPlan(row.id, { planContent: value })}
                            placeholder="계획"
                            className="h-9 text-center w-full"
                          />
                        ) : (
                          <div className="text-sm text-center">
                            {row.planContent || '-'}
                          </div>
                        )}
                      </TableCell>

                      {/* 예상시기 */}
                      <TableCell className={`text-center ${OTHER_PLANS_COLUMN_WIDTHS.expectedPeriod}`}>
                        {isEditMode ? (
                          <DateRangePicker
                            startDate={row.expectedPeriodStartDate}
                            endDate={row.expectedPeriodEndDate}
                            onDateChange={(start, end) => handleUpdateRoadmapOtherPlan(row.id, {
                              expectedPeriodStartDate: start,
                              expectedPeriodEndDate: end
                            })}
                            {...getHighlightDates(sessionData, fixedScheduleData)}
                          />
                        ) : (
                          <div className="text-center text-sm">
                            {row.expectedPeriodStartDate && row.expectedPeriodEndDate
                              ? `${row.expectedPeriodStartDate.split('T')[0]?.substring(2).replace(/-/g, '.') || '-'} ~ ${row.expectedPeriodEndDate.split('T')[0]?.substring(2).replace(/-/g, '.') || '-'}`
                              : '-'}
                          </div>
                        )}
                      </TableCell>

                      {/* 중점 사항 */}
                      <TableCell className={`text-center ${OTHER_PLANS_COLUMN_WIDTHS.focusItems}`}>
                        {isEditMode ? (
                          <DebouncedInput
                            value={row.focusItems}
                            onChange={(value) => handleUpdateRoadmapOtherPlan(row.id, { focusItems: value })}
                            placeholder="중점 사항"
                            className="h-9 text-center w-full"
                          />
                        ) : (
                          <div className="text-sm text-center">
                            {row.focusItems || '-'}
                          </div>
                        )}
                      </TableCell>

                      {/* 달성 전략 */}
                      <TableCell className={`text-center ${OTHER_PLANS_COLUMN_WIDTHS.achievementStrategy}`}>
                        {isEditMode ? (
                          <DebouncedInput
                            value={row.achievementStrategy}
                            onChange={(value) => handleUpdateRoadmapOtherPlan(row.id, { achievementStrategy: value })}
                            placeholder="달성 전략"
                            className="h-9 text-center w-full"
                          />
                        ) : (
                          <div className="text-sm text-center">
                            {row.achievementStrategy || '-'}
                          </div>
                        )}
                      </TableCell>

                      {/* 내가 버려야 할 것들 */}
                      <TableCell className={`text-center ${OTHER_PLANS_COLUMN_WIDTHS.thingsToGiveUp}`}>
                        {isEditMode ? (
                          <DebouncedInput
                            value={row.thingsToGiveUp}
                            onChange={(value) => handleUpdateRoadmapOtherPlan(row.id, { thingsToGiveUp: value })}
                            placeholder="버려야 할 것들"
                            className="h-9 text-center w-full"
                          />
                        ) : (
                          <div className="text-sm text-center">
                            {row.thingsToGiveUp || '-'}
                          </div>
                        )}
                      </TableCell>

                      {/* 삭제 버튼 */}
                      {isEditMode && (
                        <TableCell className={`text-center ${OTHER_PLANS_COLUMN_WIDTHS.actions}`}>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteRoadmapOtherPlan(row.id)}
                            className="text-secondary-600 hover:text-secondary-700 hover:bg-secondary-50 h-9 w-9 p-0"
                            title="삭제"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      )}
                    </TableRow>
                    ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* 모바일 카드 뷰 */}
          <div className="block min-[1375px]:hidden max-h-[400px] overflow-y-auto space-y-3 sm:space-y-4">
            {studyPlansHandler.data.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                {isEditMode ? '계획 추가 버튼을 클릭하여 계획을 추가하세요.' : '등록된 계획이 없습니다.'}
              </div>
            ) : (
              studyPlansHandler.data
                .sort((a, b) => {
                  if (!a.studyDate && !b.studyDate) return 0;
                  if (!a.studyDate) return 1;
                  if (!b.studyDate) return -1;
                  return new Date(a.studyDate).getTime() - new Date(b.studyDate).getTime();
                })
                .map((row) => (
                  <div key={row.id} className="rounded-lg p-3 sm:p-4 space-y-2 sm:space-y-3 bg-white shadow-sm border border-gray-200">
                    {/* 계획 */}
                    <div>
                      <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">계획</Label>
                      {isEditMode ? (
                        <Input
                          value={row.planContent}
                          onChange={(e) => handleUpdateRoadmapOtherPlan(row.id, { planContent: e.target.value })}
                          placeholder="계획"
                          className="h-9 text-sm text-left placeholder:text-gray-500 focus-visible:ring-0"
                        />
                      ) : (
                        <div className="text-sm text-gray-900 font-medium">{row.planContent || '-'}</div>
                      )}
                    </div>

                    {/* 예상시기 */}
                    <div>
                      <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">예상시기</Label>
                      {isEditMode ? (
                        <DateRangePicker
                          startDate={row.expectedPeriodStartDate}
                          endDate={row.expectedPeriodEndDate}
                          onDateChange={(start, end) => handleUpdateRoadmapOtherPlan(row.id, {
                            expectedPeriodStartDate: start,
                            expectedPeriodEndDate: end
                          })}
                          {...getHighlightDates(sessionData, fixedScheduleData)}
                        />
                      ) : (
                        <div className="text-sm text-gray-900 font-medium">
                          {row.expectedPeriodStartDate && row.expectedPeriodEndDate
                            ? `${row.expectedPeriodStartDate.split('T')[0]?.substring(2).replace(/-/g, '.') || '-'} ~ ${row.expectedPeriodEndDate.split('T')[0]?.substring(2).replace(/-/g, '.') || '-'}`
                            : '-'}
                        </div>
                      )}
                    </div>

                    {/* 중점 사항 */}
                    <div>
                      <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">중점 사항</Label>
                      {isEditMode ? (
                        <Input
                          value={row.focusItems}
                          onChange={(e) => handleUpdateRoadmapOtherPlan(row.id, { focusItems: e.target.value })}
                          placeholder="중점 사항"
                          className="h-9 text-sm text-left placeholder:text-gray-500 focus-visible:ring-0"
                        />
                      ) : (
                        <div className="text-sm text-gray-900 font-medium">{row.focusItems || '-'}</div>
                      )}
                    </div>

                    {/* 달성 전략 */}
                    <div>
                      <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">달성 전략</Label>
                      {isEditMode ? (
                        <Input
                          value={row.achievementStrategy}
                          onChange={(e) => handleUpdateRoadmapOtherPlan(row.id, { achievementStrategy: e.target.value })}
                          placeholder="달성 전략"
                          className="h-9 text-sm text-left placeholder:text-gray-500 focus-visible:ring-0"
                        />
                      ) : (
                        <div className="text-sm text-gray-900 font-medium">{row.achievementStrategy || '-'}</div>
                      )}
                    </div>

                    {/* 내가 버려야 할 것들 */}
                    <div>
                      <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">내가 버려야 할 것들</Label>
                      {isEditMode ? (
                        <Input
                          value={row.thingsToGiveUp}
                          onChange={(e) => handleUpdateRoadmapOtherPlan(row.id, { thingsToGiveUp: e.target.value })}
                          placeholder="버려야 할 것들"
                          className="h-9 text-sm text-left placeholder:text-gray-500 focus-visible:ring-0"
                        />
                      ) : (
                        <div className="text-sm text-gray-900 font-medium">{row.thingsToGiveUp || '-'}</div>
                      )}
                    </div>

                    {/* 삭제 버튼 (편집 모드에서만 표시) */}
                    {isEditMode && (
                      <div className="pt-1.5 sm:pt-2 border-t border-gray-200">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteRoadmapOtherPlan(row.id)}
                          className="w-full text-secondary-600 border-secondary-300 hover:bg-secondary-50 hover:border-secondary-400"
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          삭제
                        </Button>
                      </div>
                    )}
                  </div>
                ))
            )}
          </div>
            </>
        </CardContent>
      </Card>
    </div>
  );
}
