'use client';

import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Badge } from '@/components/ui/badge';
import { BookOpen, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import SectionWrapper from './SectionWrapper';
import StudyStatusSection from './sections/StudyStatusSection';
import ProjectPlanningSection from './sections/ProjectPlanningSection';
import FixedScheduleSection from './sections/FixedScheduleSection';
import SelfObservationSection from './sections/SelfObservationSection';
import StrategicSubjectSelectionSection from './sections/StrategicSubjectSelectionSection';
import LearningRoadmapSection from './sections/LearningRoadmapSection';
import MonthlyPlanningSection from './sections/MonthlyPlanningSection';
import {
  timeManagementSessionsApi,
  TimeManagementSessionData,
  batchApi,
  studySubjectsApi,
  fixedScheduleSettingsApi,
  weeklyTimeTableApi
} from '@/lib/api/time-management';
import { StudySubject } from '@/types/time-management';
import ValidationModal from '@/components/ui/validation-modal';

interface SessionBasedTimeManagementProps {
  sessionId: string;
}

interface SectionStatus {
  isCompleted: boolean;
  isActive: boolean;
  isLocked: boolean;
  data?: any;
}

interface SessionProgressState {
  timeManagement: SectionStatus;
  projectPlanning: SectionStatus;
  fixedSchedule: SectionStatus;
  selfObservation: SectionStatus;
  strategicSubjects: SectionStatus;
  learningRoadmap: SectionStatus;
  monthlyPlanning: SectionStatus;
}

export default function SessionBasedTimeManagement({ sessionId }: SessionBasedTimeManagementProps) {
  const router = useRouter();

  // FixedScheduleSection 체크 함수 ref
  const fixedScheduleCheckRef = useRef<(() => Promise<{
    hasSettings: boolean;
    hasTimeSlots: boolean;
    missingItems: string[];
  }>) | null>(null);

  // StudyStatusSection 체크 함수 ref
  const studyStatusCheckRef = useRef<(() => Promise<{
    hasData: boolean;
    isValid: boolean;
    missingItems: string[];
  }>) | null>(null);

  // SelfObservationSection 체크 함수 ref
  const selfObservationCheckRef = useRef<(() => Promise<{
    isCompleted: boolean;
    missingItems: string[];
  }>) | null>(null);

  // 세션 데이터 상태
  const [sessionData, setSessionData] = useState<TimeManagementSessionData | null>(null);
  const [isSessionLoading, setIsSessionLoading] = useState(true);
  
  // 섹션별 개별 저장 상태
  const [sectionSaving, setSectionSaving] = useState<Record<string, boolean>>({
    timeManagement: false,
    projectPlanning: false,
    fixedSchedule: false,
    selfObservation: false,
    strategicSubjects: false,
    learningRoadmap: false,
    monthlyPlanning: false
  });

  // 검증 모달 상태
  const [validationModal, setValidationModal] = useState<{
    isOpen: boolean;
    title: string;
    items: string[];
  }>({
    isOpen: false,
    title: '',
    items: []
  });
  
  // 섹션 진행 상태
  const [sections, setSections] = useState<SessionProgressState>({
    timeManagement: { isCompleted: false, isActive: true, isLocked: false },
    projectPlanning: { isCompleted: false, isActive: false, isLocked: true },
    fixedSchedule: { isCompleted: false, isActive: false, isLocked: true },
    selfObservation: { isCompleted: false, isActive: false, isLocked: true },
    strategicSubjects: { isCompleted: false, isActive: false, isLocked: true },
    learningRoadmap: { isCompleted: false, isActive: false, isLocked: true },
    monthlyPlanning: { isCompleted: false, isActive: false, isLocked: true }
  });

  // 각 섹션별 편집 모드 상태
  const [editModes, setEditModes] = useState({
    timeManagement: false,
    projectPlanning: false,
    fixedSchedule: false,
    selfObservation: false,
    strategicSubjects: false,
    learningRoadmap: false,
    monthlyPlanning: false
  });

  // 각 섹션별 데이터 상태
  const [sectionData, setSectionData] = useState<{
    timeManagement: any;
    projectPlanning: any;
    fixedSchedule: any;
    selfObservation: any;
    strategicSubjects: any;
    learningRoadmap: any;
    monthlyPlanning: any;
  }>({
    timeManagement: null,
    projectPlanning: null,
    fixedSchedule: null,
    selfObservation: null,
    strategicSubjects: null,
    learningRoadmap: null,
    monthlyPlanning: null
  });

  // 세션 데이터 로드 (배치 방식)
  useEffect(() => {
    loadSessionData();
  }, [sessionId]);



  const loadSessionData = async () => {
    try {
      setIsSessionLoading(true);
      
      // 배치로 세션 정보와 모든 관련 데이터를 한 번에 로드
      const [session, batchData] = await Promise.all([
        timeManagementSessionsApi.get(sessionId),
        batchApi.loadAll(sessionId).catch((error) => {
          console.warn(`[배치 로드] 실패 (세션: ${sessionId}):`, error);
          return {
            session: null,
            studySubjects: [],
            weeklySchedules: [],
            monthlyPlans: [],
            summary: {
              studySubjectsCount: 0,
              weeklySchedulesCount: 0,
              monthlyPlansCount: 0,
              totalItems: 0
            }
          };
        })
      ]);
      
      setSessionData(session);
      
      // 배치 로드된 데이터를 섹션 데이터로 설정 (빈 배열이라도 설정)
      setSectionData(prev => ({
        ...prev,
        timeManagement: batchData.studySubjects || [],
        fixedSchedule: batchData.weeklySchedules[0] || null,
        monthlyPlanning: {
          events: batchData.monthlyPlans || [],
        }
      }));
      
      // 세션 데이터로부터 섹션 상태 복원
      const sectionOrder = ['timeManagement', 'projectPlanning', 'fixedSchedule', 'selfObservation', 'strategicSubjects', 'learningRoadmap', 'monthlyPlanning'];
      const completedSections = {
        timeManagement: session.timeManagementCompleted,
        projectPlanning: session.projectPlanningCompleted,
        fixedSchedule: session.fixedScheduleCompleted,
        selfObservation: session.selfObservationCompleted || false,
        strategicSubjects: session.strategicSubjectsCompleted || false,
        learningRoadmap: session.learningRoadmapCompleted || false,
        monthlyPlanning: session.monthlyPlanningCompleted
      };

      let currentActiveIndex = -1;
      const newSections = { ...sections };

      sectionOrder.forEach((sectionName, index) => {
        const typedSectionName = sectionName as keyof SessionProgressState;
        const isCompleted = completedSections[typedSectionName];
        
        // 현재 활성 섹션의 인덱스를 찾기
        if (!isCompleted && currentActiveIndex === -1) {
          currentActiveIndex = index;
        }
        
        // 섹션 상태 설정
        const isLocked = index > 0 && !completedSections[sectionOrder[index - 1] as keyof SessionProgressState] && index !== currentActiveIndex;
        const isActive = index === currentActiveIndex;
        
        newSections[typedSectionName] = {
          ...newSections[typedSectionName],
          isCompleted,
          isLocked,
          isActive
        };
        
        // 활성 섹션인 경우 자동으로 편집 모드로 설정
        if (isActive && !isCompleted) {
          setEditModes(prev => ({
            ...prev,
            [typedSectionName]: true
          }));
        }
      });

      // 모든 섹션이 완료된 경우 모든 섹션을 접근 가능하게 설정
      if (currentActiveIndex === -1) {
        sectionOrder.forEach((sectionName) => {
          const typedSectionName = sectionName as keyof SessionProgressState;
          newSections[typedSectionName].isLocked = false;
        });
      }

      setSections(newSections);
    } catch (error) {
      console.error('세션 로드 실패:', error);
      toast.error('세션을 불러오는데 실패했습니다.');
      router.push('/time-management');
    } finally {
      setIsSessionLoading(false);
    }
  };


  // 섹션별 개별 저장 함수 (개별 API 마이그레이션 중)
  const handleSectionSave = async (sectionKey: string) => {
    if (!sessionData) return;

    setSectionSaving(prev => ({ ...prev, [sectionKey]: true }));
    try {
      console.log(`[${sectionKey} 저장] 개별 API로 저장 시작`);
      
      // 개별 API로 마이그레이션된 섹션들
      if (sectionKey === 'timeManagement') {
        // 학습 현황 데이터 개별 저장
        const studyData = sectionData.timeManagement as StudySubject[] || [];
        console.log('StudyStatusSection 개별 저장 시작:', studyData.length, '개 항목');

        // 저장 전 데이터 검증
        const validationErrors = validateTimeManagementData(studyData);
        if (validationErrors.length > 0) {
          setValidationModal({
            isOpen: true,
            title: '저장하기 전에 확인해주세요',
            items: validationErrors
          });
          return;
        }
        
        // 현재 DB 데이터 가져오기
        const currentDbData = await studySubjectsApi.getAll(sessionId);
        const currentDbIds = currentDbData.map(item => item.id);
        const newDataIds = studyData.map(item => item.id);

        // batch API로 모든 작업을 한번에 처리
        const operations: any = {
          create: [],
          update: [],
          delete: []
        };

        // 삭제할 항목들 (DB에는 있지만 현재 데이터에는 없음)
        const itemsToDelete = currentDbIds.filter(id => !newDataIds.includes(id));
        operations.delete = itemsToDelete;

        console.log('🔍 StudySubject 배치 작업 분석:', {
          currentDbIds,
          newDataIds,
          itemsToDelete,
          studyDataLength: studyData.length
        });

        // 추가/수정할 항목들 - 고정 시간표 방식으로 개선
        for (const item of studyData) {
          const isNewItem = item.id.startsWith('temp-');

          if (isNewItem) {
            // 새 항목 생성
            operations.create.push({
              subject: item.subject,
              textbook: item.textbook,
              purpose: item.purpose,
              priority: item.priority, // 한국어 값 그대로 사용
              weeklyHours: item.weeklyHours,
              periodStartDate: item.periodStartDate,
              periodEndDate: item.periodEndDate,
              progressStatus: (item as any).progressStatus || '현재까지',
              rolePerformance: item.rolePerformance
            });
          } else {
            // 기존 항목의 경우 원본과 비교해서 변경된 경우에만 업데이트
            const originalItem = currentDbData.find(orig => orig.id === item.id);

            if (originalItem) {
              // 변경된 필드만 식별
              const changedFields: any = {};
              let hasChanges = false;

              if (originalItem.subject !== item.subject) {
                changedFields.subject = item.subject;
                hasChanges = true;
              }
              if (originalItem.textbook !== item.textbook) {
                changedFields.textbook = item.textbook;
                hasChanges = true;
              }
              if (originalItem.purpose !== item.purpose) {
                changedFields.purpose = item.purpose;
                hasChanges = true;
              }
              if (originalItem.priority !== item.priority) {
                changedFields.priority = item.priority;
                hasChanges = true;
              }
              if (originalItem.weeklyHours !== item.weeklyHours) {
                changedFields.weeklyHours = item.weeklyHours;
                hasChanges = true;
              }
              // Date 객체 비교를 위해 timestamp 사용
              const originalStartTime = originalItem.periodStartDate ? new Date(originalItem.periodStartDate).getTime() : null;
              const currentStartTime = item.periodStartDate ? new Date(item.periodStartDate).getTime() : null;
              if (originalStartTime !== currentStartTime) {
                changedFields.periodStartDate = item.periodStartDate;
                hasChanges = true;
              }
              const originalEndTime = originalItem.periodEndDate ? new Date(originalItem.periodEndDate).getTime() : null;
              const currentEndTime = item.periodEndDate ? new Date(item.periodEndDate).getTime() : null;
              if (originalEndTime !== currentEndTime) {
                changedFields.periodEndDate = item.periodEndDate;
                hasChanges = true;
              }
              if ((originalItem as any).progressStatus !== ((item as any).progressStatus || '현재까지')) {
                changedFields.progressStatus = (item as any).progressStatus || '현재까지';
                hasChanges = true;
              }
              if (originalItem.rolePerformance !== item.rolePerformance) {
                changedFields.rolePerformance = item.rolePerformance;
                hasChanges = true;
              }

              // 실제 변경사항이 있는 경우에만 업데이트 배열에 추가
              if (hasChanges) {
                operations.update.push({
                  id: item.id,
                  data: changedFields
                });
                console.log('✏️ StudySubject 변경사항 감지:', {
                  id: item.id,
                  changes: changedFields
                });
              }
            }
          }
        }

        console.log('📊 최종 배치 작업:', {
          create: operations.create.length,
          update: operations.update.length,
          delete: operations.delete.length,
          operations
        });

        // batch API 호출
        if (operations.create.length > 0 || operations.update.length > 0 || operations.delete.length > 0) {
          await studySubjectsApi.batch({
            sessionId,
            operations
          });
          console.log('✅ timeManagement 섹션 저장 완료');
        }
        
        toast.success('학습 현황이 저장되었습니다.');
      } else if (sectionKey === 'projectPlanning') {
        // 프로젝트 계획은 개별 섹션 저장으로 처리됨
        // ProjectPlanningSection에서 직접 각 섹션별로 저장하므로 여기서는 검증만 수행
        const projectPlanningData = sectionData.projectPlanning || {};
        console.log('ProjectPlanningSection 저장 시작:', projectPlanningData);

        // 저장 전 데이터 검증
        const validationErrors = validateProjectPlanningData(projectPlanningData);
        if (validationErrors.length > 0) {
          setValidationModal({
            isOpen: true,
            title: '저장하기 전에 확인해주세요',
            items: validationErrors
          });
          return;
        }

        console.log('✅ projectPlanning 섹션 검증 완료 - 개별 섹션 저장은 각 섹션에서 수행');
        toast.success('프로젝트 계획 검증이 완료되었습니다. 각 섹션별로 저장해주세요.');
      } else if (sectionKey === 'fixedSchedule') {
        // 고정 시간표 데이터 배치 저장 (StudySubject 패턴 완전 복제)
        const fixedScheduleData = sectionData.fixedSchedule || {};
        console.log('FixedSchedule 배치 저장 시작:', fixedScheduleData);

        // 저장 전 데이터 검증
        const validationErrors = validateFixedScheduleData(fixedScheduleData);
        if (validationErrors.length > 0) {
          setValidationModal({
            isOpen: true,
            title: '저장하기 전에 확인해주세요',
            items: validationErrors
          });
          return;
        }

        try {
          // 1. 고정 시간표 설정 배치 저장
          const fixedScheduleSettingsOperations: any = {
            create: [],
            update: [],
            delete: []
          };

          // 기존 설정이 있으면 업데이트, 없으면 생성
          if (fixedScheduleData.scheduleName && fixedScheduleData.startDate && fixedScheduleData.endDate) {
            fixedScheduleSettingsOperations.create.push({
              scheduleName: fixedScheduleData.scheduleName,
              startDate: fixedScheduleData.startDate,
              endDate: fixedScheduleData.endDate,
              sessionId
            });
          }

          await fixedScheduleSettingsApi.batch({
            sessionId,
            operations: fixedScheduleSettingsOperations
          });

          // 2. 주간 시간표 배치 저장
          const weeklyTimeTableOperations: any = {
            create: [],
            update: [],
            delete: []
          };

          if (fixedScheduleData.scheduleRows && Array.isArray(fixedScheduleData.scheduleRows)) {
            weeklyTimeTableOperations.create.push({
              scheduleSettingsId: 'temp-id', // 실제로는 위에서 생성된 ID 사용
              timeSlots: fixedScheduleData.scheduleRows,
              sessionId
            });
          }

          await weeklyTimeTableApi.batchWithRefetch({
            sessionId,
            weeklyScheduleId: 'temp-schedule-id',
            operations: weeklyTimeTableOperations
          });

          console.log('✅ fixedSchedule 섹션 배치 저장 완료');
        } catch (error) {
          console.error('FixedSchedule 배치 저장 실패:', error);
          throw error; // 상위로 전파하여 에러 토스트 표시
        }

        toast.success('고정 시간표가 저장되었습니다.');
      } else if (sectionKey === 'selfObservation') {
        // 자기 관찰 분석은 내부에서 저장을 처리하므로 별도 저장 로직이 필요 없음
        toast.success('자기 관찰 분석은 섹션 내부에서 저장됩니다.');
      } else {
        // 다른 섹션들은 아직 개별 API로 마이그레이션 대기 중
        toast.info('해당 섹션의 저장 기능이 아직 구현되지 않았습니다.');
        return;
      }
      
    } catch (error) {
      console.error(`[${sectionKey} 저장] 실패:`, error);
      toast.error('저장에 실패했습니다.');
    } finally {
      setSectionSaving(prev => ({ ...prev, [sectionKey]: false }));
    }
  };

  // 나가기 처리 함수
  const handleExit = () => {
    router.push('/time-management');
  };

  // 섹션별 편집 모드 토글
  const toggleEditMode = (sectionName: keyof typeof editModes) => {
    setEditModes(prev => ({
      ...prev,
      [sectionName]: !prev[sectionName]
    }));
  };

  // 섹션 데이터 변경 핸들러
  const handleSectionDataChange = useCallback((sectionName: keyof typeof sectionData, data: any) => {
    console.log(`🔄 [SessionBasedTimeManagement] ${sectionName} 데이터 변경:`, data);

    setSectionData(prev => ({
      ...prev,
      [sectionName]: data
    }));
  }, []);

  // 학습 현황 데이터 검증 함수
  const validateTimeManagementData = (studyData: any[]): string[] => {
    if (!studyData || studyData.length === 0) {
      return ['최소 1개 이상의 학습 과목을 추가해주세요.'];
    }

    const missingFields: string[] = [];
    studyData.forEach((item: any, index: number) => {
      const itemMissing: string[] = [];

      if (!item.subject?.trim()) itemMissing.push('과목명');
      if (!item.textbook?.trim()) itemMissing.push('교재명');
      if (!item.purpose?.trim()) itemMissing.push('목적');
      if (!item.priority?.trim()) itemMissing.push('우선순위');
      if (!item.weeklyHours || item.weeklyHours <= 0) itemMissing.push('주간 시간(0시간 이상)');
      if (!item.periodStartDate) itemMissing.push('시작일');
      if (!item.progressStatus) itemMissing.push('진행상태');
      if (item.progressStatus === '종료' && !item.periodEndDate) itemMissing.push('종료일');
      if (!item.rolePerformance?.trim()) itemMissing.push('역할수행도');

      // 날짜 유효성 체크
      if (item.periodStartDate && item.periodEndDate) {
        const startDate = new Date(item.periodStartDate);
        const endDate = new Date(item.periodEndDate);
        if (startDate > endDate) {
          itemMissing.push('시작일이 종료일보다 늦음');
        }
      }

      if (itemMissing.length > 0) {
        missingFields.push(`${index + 1}번째 과목: ${itemMissing.join(', ')}`);
      }
    });

    return missingFields;
  };

  // 고정 시간표 데이터 검증 함수 (StudySubject 패턴 복제)
  const validateFixedScheduleData = (fixedScheduleData: any): string[] => {
    const errors: string[] = [];

    if (!fixedScheduleData.scheduleName?.trim()) {
      errors.push('스케줄 이름을 입력해주세요.');
    }

    if (!fixedScheduleData.startDate?.trim()) {
      errors.push('시작일을 선택해주세요.');
    }

    if (!fixedScheduleData.endDate?.trim()) {
      errors.push('종료일을 선택해주세요.');
    }

    if (fixedScheduleData.startDate && fixedScheduleData.endDate) {
      const startDate = new Date(fixedScheduleData.startDate);
      const endDate = new Date(fixedScheduleData.endDate);
      if (startDate >= endDate) {
        errors.push('종료일은 시작일보다 늦어야 합니다.');
      }
    }

    return errors;
  };

  // 프로젝트 계획 데이터 검증 함수
  const validateProjectPlanningData = (projectPlanningData: any): string[] => {
    const errors: string[] = [];

    // 기본 프로젝트 정보 검증
    if (!projectPlanningData.projectPlan) {
      errors.push('프로젝트 기본 정보가 없습니다.');
      return errors;
    }

    const { projectPlan, projectGoals = [], studyPlans = [], otherPlans = [] } = projectPlanningData;

    // 프로젝트명 검증
    if (!projectPlan.projectName?.trim()) {
      errors.push('프로젝트명을 입력해주세요.');
    }

    // 전략 검증
    if (!projectPlan.strategy?.trim()) {
      errors.push('이번 계획의 전략을 입력해주세요.');
    }

    // 프로젝트 목표 검증
    projectGoals.forEach((goal: any, index: number) => {
      const goalErrors: string[] = [];
      if (!goal.category?.trim()) goalErrors.push('카테고리');
      if (!goal.goal?.trim()) goalErrors.push('목표');

      if (goalErrors.length > 0) {
        errors.push(`프로젝트 목표 ${index + 1}번: ${goalErrors.join(', ')}를 입력해주세요.`);
      }
    });

    // 학습 계획 검증
    if (studyPlans.length === 0) {
      errors.push('최소 1개 이상의 학습 계획을 추가해주세요.');
    } else {
      studyPlans.forEach((plan: any, index: number) => {
        const planErrors: string[] = [];
        if (!plan.subject?.trim()) planErrors.push('과목');
        if (!plan.learningContent?.trim()) planErrors.push('학습 내용');
        if (!plan.targetGoal?.trim()) planErrors.push('도달 목표');
        if (!plan.resources?.trim()) planErrors.push('활용 자원');
        if (!plan.expectedHours || plan.expectedHours <= 0) planErrors.push('예상 시간(0시간 이상)');

        if (planErrors.length > 0) {
          errors.push(`학습 계획 ${index + 1}번: ${planErrors.join(', ')}를 입력해주세요.`);
        }
      });
    }

    // 기타 계획 검증 (선택사항이므로 내용이 있는 경우만 검증)
    otherPlans.forEach((plan: any, index: number) => {
      if (plan.planContent?.trim() || plan.expectedPeriodStartDate || plan.expectedPeriodEndDate) {
        const planErrors: string[] = [];
        if (!plan.planContent?.trim()) planErrors.push('계획 내용');

        // 날짜 유효성 체크
        if (plan.expectedPeriodStartDate && plan.expectedPeriodEndDate) {
          const startDate = new Date(plan.expectedPeriodStartDate);
          const endDate = new Date(plan.expectedPeriodEndDate);
          if (startDate > endDate) {
            planErrors.push('시작일이 종료일보다 늦음');
          }
        }

        if (planErrors.length > 0) {
          errors.push(`기타 계획 ${index + 1}번: ${planErrors.join(', ')}를 확인해주세요.`);
        }
      }
    });

    return errors;
  };

  // 섹션 완료 핸들러
  const handleSectionComplete = async (sectionName: keyof SessionProgressState) => {
    if (!sessionData) return;

    // 완료 조건 체크 로직
    const currentData = sectionData[sectionName];
    let canComplete = false;
    
    switch (sectionName) {
      case 'timeManagement':
        const validationErrors = validateTimeManagementData(currentData);
        if (validationErrors.length > 0) {
          setValidationModal({
            isOpen: true,
            title: '완료하기 전에 확인해주세요',
            items: validationErrors
          });
          return;
        }

        canComplete = true;
        break;
      case 'projectPlanning':
        canComplete = !!(currentData && currentData.projectPlan && 
          currentData.projectPlan.projectName?.trim() && 
          currentData.projectPlan.strategy?.trim() &&
          currentData.studyPlans && 
          currentData.studyPlans.length > 0 &&
          currentData.studyPlans.some((plan: any) => 
            plan.subject?.trim() && plan.learningContent?.trim()
          ));
        break;
      case 'fixedSchedule':
        // DB에서 실제 저장된 데이터를 확인하여 완료 조건 검증
        if (fixedScheduleCheckRef.current) {
          try {
            const saveStatus = await fixedScheduleCheckRef.current();

            if (saveStatus.missingItems.length > 0) {
              toast.error(`완료하기 전에 다음 항목들을 확인해주세요:\n• ${  saveStatus.missingItems.join('\n• ')}`);
              return;
            }

            canComplete = saveStatus.hasSettings && saveStatus.hasTimeSlots;
          } catch (error) {
            console.error('fixedSchedule 완료 조건 검증 실패:', error);
            toast.error('완료 조건을 확인하는 중 오류가 발생했습니다.');
            return;
          }
        } else {
          toast.error('완료 조건을 확인할 수 없습니다. 페이지를 새로고침해주세요.');
          return;
        }
        break;
      case 'selfObservation':
        // DB에서 실제 저장된 데이터를 확인하여 완료 조건 검증
        if (selfObservationCheckRef.current) {
          try {
            const completionStatus = await selfObservationCheckRef.current();

            if (completionStatus.missingItems.length > 0) {
              toast.error(`완료하기 전에 다음 항목들을 확인해주세요:\n• ${  completionStatus.missingItems.join('\n• ')}`);
              return;
            }

            canComplete = completionStatus.isCompleted;
          } catch (error) {
            console.error('selfObservation 완료 조건 검증 실패:', error);
            toast.error('완료 조건을 확인하는 중 오류가 발생했습니다.');
            return;
          }
        } else {
          toast.error('완료 조건을 확인할 수 없습니다. 페이지를 새로고침해주세요.');
          return;
        }
        break;
      case 'strategicSubjects':
        canComplete = !!(currentData && 
          currentData.educationLevel?.trim() && 
          currentData.strategicSubjects &&
          currentData.strategicSubjects.length > 0 &&
          currentData.strategicSubjects.some((subject: any) => 
            subject.subjectName?.trim() && subject.targetScore?.trim()
          ));
        break;
      case 'learningRoadmap':
        canComplete = !!(currentData && 
          currentData.studyPeriods && currentData.studyPeriods.length > 0 &&
          currentData.subjectStudies && currentData.subjectStudies.length > 0 &&
          currentData.studyPlans && currentData.studyPlans.length > 0);
        break;
      case 'monthlyPlanning':
        console.log('월간 계획 완료 조건 체크:', {
          currentData,
          hasData: !!currentData,
          events: currentData?.events,
          eventsLength: currentData?.events?.length || 0,
          hasEventsWithTitle: currentData?.events?.some((event: any) => event.title?.trim())
        });
        
        canComplete = !!(currentData && 
          currentData.events && 
          currentData.events.length > 0 &&
          currentData.events.some((event: any) => event.title?.trim()));
        break;
    }
    
    // timeManagement는 이미 위에서 상세 에러 처리를 했으므로 여기서는 다른 섹션들만 처리
    if (!canComplete && sectionName !== 'timeManagement') {
      toast.error('완료 조건을 충족하지 않았습니다. 필수 항목을 모두 입력해주세요.');
      return;
    }

    try {
      // DB에 완료 상태 업데이트
      const updateData = {
        [`${sectionName}Completed`]: true,
        currentStep: Math.min(sessionData.currentStep + 1, 7)
      };

      console.log('Updating session with data:', updateData);
      const updatedSession = await timeManagementSessionsApi.update(sessionId, updateData);
      setSessionData(updatedSession);

      // 로컬 상태 업데이트
      setSections(prev => {
        const newSections = { ...prev };
        newSections[sectionName] = {
          ...prev[sectionName],
          isCompleted: true,
          data: currentData
        };

        // 다음 섹션 활성화
        const sectionOrder: (keyof SessionProgressState)[] = ['timeManagement', 'projectPlanning', 'fixedSchedule', 'selfObservation', 'strategicSubjects', 'learningRoadmap', 'monthlyPlanning'];
        const currentIndex = sectionOrder.indexOf(sectionName);
        
        if (currentIndex >= 0 && currentIndex < sectionOrder.length - 1) {
          const nextSection = sectionOrder[currentIndex + 1];
          if (nextSection) {
            newSections[nextSection] = {
              ...prev[nextSection],
              isActive: true,
              isLocked: false
            };

            // 다음 섹션을 자동으로 편집 모드로 설정
            setEditModes(prevEdit => ({
              ...prevEdit,
              [nextSection]: true
            }));

            // 다음 섹션으로 스크롤
            setTimeout(() => {
              const element = document.getElementById(`section-${nextSection}`);
              if (element) {
                element.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }
            }, 500);
          }
        }

        return newSections;
      });

      // 편집 모드 종료
      setEditModes(prev => ({
        ...prev,
        [sectionName]: false
      }));
      
      toast.success(`${getSectionTitle(sectionName)} 섹션이 완료되었습니다!`);
      
    } catch (error) {
      console.error('세션 완료 상태 업데이트 실패:', error);
      toast.error('완료 상태 저장에 실패했습니다.');
    }
  };

  // 섹션 제목 가져오기
  const getSectionTitle = (sectionName: keyof SessionProgressState): string => {
    const titles = {
      timeManagement: '학습 현황 관리',
      projectPlanning: '프로젝트 계획',
      fixedSchedule: '고정 시간표',
      selfObservation: '자기 관찰 분석',
      strategicSubjects: '전략과목 선정',
      learningRoadmap: '학습 로드맵',
      monthlyPlanning: '월간 계획'
    };
    return titles[sectionName];
  };

  // 전체 완료 여부 확인
  const isAllCompleted = Object.values(sections).every(section => section.isCompleted);

  if (isSessionLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">세션을 불러오는 중...</p>
        </div>
      </div>
    );
  }

  if (!sessionData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 mb-4">세션을 찾을 수 없습니다.</p>
          <Button onClick={() => router.push('/time-management')}>
            시간관리 대시보드로 돌아가기
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        {/* 페이지 헤더 */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
            <Button
              onClick={handleExit}
              variant="outline"
              size="sm"
              className="mr-4"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              세션 목록
            </Button>
            <Badge variant="outline" className="bg-white">
              <BookOpen className="h-4 w-4 mr-2" />
              시간관리 세션
            </Badge>
          </div>

          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            {sessionData.sessionName}
          </h1>
          {sessionData.description && (
            <p className="text-lg text-gray-600 mb-4">
              {sessionData.description}
            </p>
          )}
          <div className="flex items-center justify-center space-x-4">
            <Badge variant="outline">
              진행 단계: {sessionData.currentStep}/7
            </Badge>
            <Badge variant={sessionData.isCompleted ? "default" : "secondary"}>
              {sessionData.isCompleted ? "완료" : "진행 중"}
            </Badge>
          </div>
        </div>

        {/* 섹션들 */}
        <div className="space-y-12">
          {/* 1. 학습 현황 관리 */}
          <SectionWrapper
            id="timeManagement"
            title="1. 개인 학습자의 공부 현황"
            description="각 과목별 학습 계획을 체계적으로 수립하고 우선순위를 설정하여 효율적인 시간 배분을 실현합니다."
            section={sections.timeManagement}
            isEditMode={editModes.timeManagement}
            onToggleEditMode={() => toggleEditMode('timeManagement')}
            onComplete={() => handleSectionComplete('timeManagement')}
              isSaving={sectionSaving.timeManagement}
            completionTip="모든 과목의 필수 정보(과목명, 교재명, 목적, 기간)를 입력하고 우선순위를 설정해주세요."
          >
            <StudyStatusSection
              isEditMode={editModes.timeManagement}
              sessionId={sessionId}
              onCheckSaveStatus={studyStatusCheckRef}
            />
          </SectionWrapper>

          {/* 2. 프로젝트 계획 */}
          <SectionWrapper
            id="projectPlanning"
            title="2. 프로젝트 계획 수립"
            description="학습 계획과 기타 계획을 분리하여 관리하고, 각 항목별 확인 체크박스로 계획 완성도를 추적합니다."
            section={sections.projectPlanning}
            isEditMode={editModes.projectPlanning}
            onToggleEditMode={() => toggleEditMode('projectPlanning')}
            onComplete={() => handleSectionComplete('projectPlanning')}
            completionTip="프로젝트명과 전략을 입력하고, 최소 1개 이상의 학습 계획(과목, 학습 내용)을 작성해주세요."
          >
            <ProjectPlanningSection
              isEditMode={editModes.projectPlanning}
              onDataChange={(data) => handleSectionDataChange('projectPlanning', data)}
              sessionId={sessionId}
            />
          </SectionWrapper>

          {/* 3. 고정 시간표 관리 */}
          <SectionWrapper
            id="fixedSchedule"
            title="3. 고정 시간표 관리"
            description="주간 고정 스케줄을 체계적으로 관리하고 시간대별 활동을 계획합니다."
            section={sections.fixedSchedule}
            isEditMode={editModes.fixedSchedule}
            onToggleEditMode={() => toggleEditMode('fixedSchedule')}
            onComplete={() => handleSectionComplete('fixedSchedule')}
            completionTip="시작일과 종료일을 설정하고, 주간 시간표에 고정 활동들을 배치해주세요."
          >
            <FixedScheduleSection
              isEditMode={editModes.fixedSchedule}
              sessionId={sessionId}
              onCheckSaveStatus={fixedScheduleCheckRef}
            />
          </SectionWrapper>

          {/* 4. 자기 관찰 분석 */}
          <SectionWrapper
            id="selfObservation"
            title="4. 자기 관찰 분석 활동"
            description="시간대별 활동을 관찰하고 분석하여 학습 패턴을 파악하고 개선점을 도출합니다."
            section={sections.selfObservation}
            isEditMode={editModes.selfObservation}
            onToggleEditMode={() => toggleEditMode('selfObservation')}
            onComplete={() => handleSectionComplete('selfObservation')}
            completionTip="관찰 날짜를 설정하고, 시간대별 활동 내용을 기록해주세요."
          >
            <SelfObservationSection
              isEditMode={editModes.selfObservation}
              sessionId={sessionId}
              onCheckCompletion={selfObservationCheckRef}
            />
          </SectionWrapper>

          {/* 5. 전략과목 선정 */}
          <SectionWrapper
            id="strategicSubjects"
            title="5. 전략과목 선정"
            description="현재 성적을 분석하고 목표 달성을 위한 전략과목을 선정하여 체계적인 학습 계획을 수립합니다."
            section={sections.strategicSubjects}
            isEditMode={editModes.strategicSubjects}
            onToggleEditMode={() => toggleEditMode('strategicSubjects')}
            onComplete={() => handleSectionComplete('strategicSubjects')}
            completionTip="교육 단계를 선택하고 전략과목을 선정하여 목표점수와 활용자료를 설정해주세요."
          >
            <StrategicSubjectSelectionSection
              isEditMode={editModes.strategicSubjects}
              onDataChange={(data) => handleSectionDataChange('strategicSubjects', data)}
              sessionId={sessionId}
              onManualSave={() => handleSectionSave('strategicSubjects')}
                />
          </SectionWrapper>

          {/* 6. 학습 로드맵 */}
          <SectionWrapper
            id="learningRoadmap"
            title="6. 학습 로드맵"
            description="특정 기간 동안의 공부 가능한 시간과 과목별 학습 계획을 수립하여 체계적인 학습 로드맵을 작성합니다."
            section={sections.learningRoadmap}
            isEditMode={editModes.learningRoadmap}
            onToggleEditMode={() => toggleEditMode('learningRoadmap')}
            onComplete={() => handleSectionComplete('learningRoadmap')}
            completionTip="공부 가능 시간을 조사하고, 과목별 학습 계획과 구체적인 공부 내용을 계획해주세요."
          >
            <LearningRoadmapSection
              isEditMode={editModes.learningRoadmap}
              onDataChange={(data) => handleSectionDataChange('learningRoadmap', data)}
              sessionId={sessionId}
              onManualSave={() => handleSectionSave('learningRoadmap')}
                />
          </SectionWrapper>

          {/* 7. 월간 계획 수립 */}
          <SectionWrapper
            id="monthlyPlanning"
            title="7. 월간 계획 수립"
            description="월간 단위의 중장기 계획을 수립하여 체계적인 시간 관리와 목표 달성을 위한 로드맵을 구축합니다."
            section={sections.monthlyPlanning}
            isEditMode={editModes.monthlyPlanning}
            onToggleEditMode={() => toggleEditMode('monthlyPlanning')}
            onComplete={() => handleSectionComplete('monthlyPlanning')}
            completionTip="달력에 중요한 일정과 목표를 등록해주세요."
          >
            <MonthlyPlanningSection
              isEditMode={editModes.monthlyPlanning}
              onDataChange={(data) => handleSectionDataChange('monthlyPlanning', data)}
              sessionId={sessionId}
              sessionData={{
                studySubjects: sectionData.timeManagement?.studySubjects || [],
                strategicSubjects: sectionData.strategicSubjects?.subjects || [],
                learningRoadmap: sectionData.learningRoadmap || {}
              }}
              onManualSave={() => handleSectionSave('monthlyPlanning')}
                />
          </SectionWrapper>
        </div>

        {/* 전체 완료 축하 메시지 */}
        {isAllCompleted && (
          <div className="mt-12 text-center bg-gradient-to-r from-green-50 to-blue-50 p-8 rounded-lg border border-green-200">
            <div className="text-6xl mb-4">🎉</div>
            <h2 className="text-2xl font-bold text-green-800 mb-2">
              모든 시간관리 단계를 완료했습니다!
            </h2>
            <p className="text-green-700 text-lg">
              체계적인 시간관리 시스템이 구축되었습니다. 이제 정기적으로 업데이트하며 관리해보세요.
            </p>
          </div>
        )}

        {/* 검증 모달 */}
        <ValidationModal
          isOpen={validationModal.isOpen}
          onClose={() => setValidationModal(prev => ({ ...prev, isOpen: false }))}
          title={validationModal.title}
          items={validationModal.items}
        />

      </div>
    </div>
  );
}