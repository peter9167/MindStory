'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { Badge } from '@/components/ui/badge';
import { BookOpen, ArrowLeft, Save } from 'lucide-react';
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
import { timeManagementSessionsApi, TimeManagementSessionData, batchApi, studySubjectsApi } from '@/lib/api/time-management';
import { StudySubject } from '@/types/time-management';
import { useBatchSave } from '@/hooks/useOptimisticUpdates';
import SaveStatusIndicator from './SaveStatusIndicator';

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
  
  // 배치 저장 훅 사용
  const {
    pendingChanges,
    addChange,
    saveAll,
    isAutoSaving,
    hasPendingChanges
  } = useBatchSave();
  
  // 세션 데이터 상태
  const [sessionData, setSessionData] = useState<TimeManagementSessionData | null>(null);
  const [isSessionLoading, setIsSessionLoading] = useState(true);
  const [lastSaveTime, setLastSaveTime] = useState<Date | null>(null);
  const [manualSaving, setManualSaving] = useState(false);
  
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

  // 새로고침/브라우저 닫기 방지
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasPendingChanges) {
        e.preventDefault();
        e.returnValue = '저장되지 않은 변경사항이 있습니다. 페이지를 떠나시겠습니까?';
        return '저장되지 않은 변경사항이 있습니다. 페이지를 떠나시겠습니까?';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [hasPendingChanges]);

  // 뒤로가기/앞으로가기 방지 - 히스토리 조작 방식
  useEffect(() => {
    if (hasPendingChanges) {
      // 현재 페이지를 히스토리에 추가하여 뒤로가기 시 이 페이지로 돌아오게 함
      const preventBack = () => {
        window.history.pushState(null, '', window.location.pathname);
      };

      const handlePopState = () => {
        // 브라우저 기본 confirm 사용
        const shouldLeave = window.confirm('저장되지 않은 변경사항이 있습니다. 페이지를 떠나시겠습니까?');
        if (shouldLeave) {
          // 사용자가 나가기를 선택한 경우 실제로 뒤로가기
          window.history.go(-2);
        } else {
          // 사용자가 취소한 경우 현재 페이지 유지
          preventBack();
        }
      };

      // 히스토리 조작으로 뒤로가기 감지 준비
      preventBack();
      
      // popstate 이벤트 리스너 등록
      window.addEventListener('popstate', handlePopState);

      return () => {
        window.removeEventListener('popstate', handlePopState);
      };
    }
  }, [hasPendingChanges]);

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

  // 🕐 자동 저장 카운트다운 상태
  const [autoSaveCountdown, setAutoSaveCountdown] = useState<number>(0);

  // 자동 저장 기능 (10초마다) + 카운트다운
  useEffect(() => {
    if (!hasPendingChanges || !sessionData) {
      setAutoSaveCountdown(0);
      return;
    }

    // 카운트다운 시작
    setAutoSaveCountdown(10);
    
    const countdownInterval = setInterval(() => {
      setAutoSaveCountdown(prev => {
        if (prev <= 1) {
          return 10; // 리셋
        }
        return prev - 1;
      });
    }, 1000);

    const autoSaveInterval = setInterval(async () => {
      try {
        console.log('[자동 저장] 시작:', Object.keys(pendingChanges));
        await saveAll(sessionId, batchApi.saveAll);
        setLastSaveTime(new Date());
        setAutoSaveCountdown(0);
        // 자동 저장 성공 시에는 토스트 메시지 표시하지 않음
      } catch (error) {
        console.error('[자동 저장] 실패:', error);
        toast.error('자동 저장에 실패했습니다.', { 
          duration: 3000,
          position: 'bottom-right'
        });
      }
    }, 10000); // 10초마다 자동 저장

    return () => {
      clearInterval(autoSaveInterval);
      clearInterval(countdownInterval);
      setAutoSaveCountdown(0);
    };
  }, [hasPendingChanges, sessionId, saveAll, pendingChanges]);

  // 수동 저장 함수
  const handleManualSave = async () => {
    if (!hasPendingChanges || !sessionData) return;

    setManualSaving(true);
    try {
      console.log('[수동 저장] 시작:', Object.keys(pendingChanges));
      await saveAll(sessionId, batchApi.saveAll);
      setLastSaveTime(new Date());
      toast.success('모든 변경사항이 저장되었습니다!');
    } catch (error) {
      console.error('[수동 저장] 실패:', error);
      toast.error('저장에 실패했습니다.');
    } finally {
      setManualSaving(false);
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
        
        // 현재 DB 데이터 가져오기
        const currentDbData = await studySubjectsApi.getAll(sessionId);
        const currentDbIds = currentDbData.map(item => item.id);
        const newDataIds = studyData.map(item => item.id);

        // 삭제할 항목들 (DB에는 있지만 현재 데이터에는 없음)
        const itemsToDelete = currentDbIds.filter(id => !newDataIds.includes(id));
        for (const id of itemsToDelete) {
          await studySubjectsApi.delete(id);
          console.log(`✅ 삭제 완료: ${id}`);
        }

        // 추가/수정할 항목들
        for (const item of studyData) {
          const isNewItem = item.id.startsWith('temp-');
          
          if (isNewItem) {
            // 새 항목 생성
            const createData = {
              subject: item.subject,
              textbook: item.textbook,
              purpose: item.purpose,
              priority: item.priority,
              weeklyHours: item.weeklyHours,
              periodStartDate: item.periodStartDate,
              periodEndDate: item.periodEndDate,
              rolePerformance: item.rolePerformance,
              sessionId
            };
            await studySubjectsApi.create(createData);
            console.log(`✅ 생성 완료: ${item.subject}`);
          } else if (currentDbIds.includes(item.id)) {
            // 기존 항목 수정
            const updateData = {
              subject: item.subject,
              textbook: item.textbook,
              purpose: item.purpose,
              priority: item.priority,
              weeklyHours: item.weeklyHours,
              periodStartDate: item.periodStartDate,
              periodEndDate: item.periodEndDate,
              rolePerformance: item.rolePerformance
            };
            await studySubjectsApi.update(item.id, updateData);
            console.log(`✅ 수정 완료: ${item.subject}`);
          }
        }
        
        toast.success('학습 현황이 저장되었습니다.');
      } else {
        // 다른 섹션들은 여전히 BatchAPI 사용 (마이그레이션 예정)
        if (!hasPendingChanges) return;
        await saveAll(sessionId, batchApi.saveAll);
        toast.success('변경사항이 저장되었습니다!');
      }
      
      setLastSaveTime(new Date());
    } catch (error) {
      console.error(`[${sectionKey} 저장] 실패:`, error);
      toast.error('저장에 실패했습니다.');
    } finally {
      setSectionSaving(prev => ({ ...prev, [sectionKey]: false }));
    }
  };

  // 나가기 처리 함수
  const handleExit = () => {
    if (hasPendingChanges) {
      const shouldLeave = window.confirm('저장되지 않은 변경사항이 있습니다. 페이지를 떠나시겠습니까?');
      if (shouldLeave) {
        router.push('/time-management');
      }
    } else {
      router.push('/time-management');
    }
  };

  // 섹션별 편집 모드 토글
  const toggleEditMode = (sectionName: keyof typeof editModes) => {
    setEditModes(prev => ({
      ...prev,
      [sectionName]: !prev[sectionName]
    }));
  };

  // 섹션 데이터 변경 핸들러 (배치 저장 방식)
  const handleSectionDataChange = useCallback((sectionName: keyof typeof sectionData, data: any) => {
    console.log(`🔄 [SessionBasedTimeManagement] ${sectionName} 데이터 변경:`, data);
    
    setSectionData(prev => {
      const newData = {
        ...prev,
        [sectionName]: data
      };
      
      // 변경된 데이터를 배치 저장 큐에 추가
      const batchKey = getBatchKeyForSection(sectionName, data);
      if (batchKey) {
        console.log(`💾 [SessionBasedTimeManagement] addChange 호출:`, { batchKey, dataLength: data?.length || 'N/A' });
        addChange(batchKey, data);
      }
      
      return newData;
    });
  }, [addChange]);

  // 섹션별 배치 저장 키 매핑
  const getBatchKeyForSection = (sectionName: keyof typeof sectionData, data: any): string | null => {
    switch (sectionName) {
      case 'timeManagement':
        // 학습 현황 데이터
        return 'studySubjects';
      case 'fixedSchedule':
        // 주간 일정표 데이터
        return 'weeklySchedules';
      case 'monthlyPlanning':
        // 월간 계획 데이터 (이벤트와 주간 계획 분리)
        if (data?.events) {
          addChange('monthlyPlans', data.events);
        }
        if (data?.weeklyPlans) {
          addChange('weeklyPlanRows', data.weeklyPlans);
        }
        return null; // 이미 위에서 처리했으므로 null 반환
      case 'projectPlanning':
        // 프로젝트 계획 데이터 - 별도 저장이므로 직접 pendingChanges에 추가
        addChange('projectPlanning', data);
        return null;
      case 'selfObservation':
        // 자기 관찰은 별도 저장 로직 유지 (추후 배치에 추가 가능)
        return null;
      case 'strategicSubjects':
        // 전략 과목은 별도 저장 로직 유지 (추후 배치에 추가 가능)
        return null;
      case 'learningRoadmap':
        // 학습 로드맵은 별도 저장 로직 유지 (추후 배치에 추가 가능)
        return null;
      default:
        return null;
    }
  };

  // 섹션 완료 핸들러
  const handleSectionComplete = async (sectionName: keyof SessionProgressState) => {
    if (!sessionData) return;

    // 완료 조건 체크 로직
    const currentData = sectionData[sectionName];
    let canComplete = false;
    
    switch (sectionName) {
      case 'timeManagement':
        canComplete = !!(currentData && currentData.length > 0 && currentData.every((item: any) => 
          item.subject?.trim() && item.textbook?.trim() && item.purpose?.trim() && 
          item.periodStartDate && item.periodEndDate
        ));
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
        canComplete = !!(currentData && 
          currentData.scheduleName?.trim() && 
          currentData.startDate?.trim() && 
          currentData.endDate?.trim());
        break;
      case 'selfObservation':
        canComplete = !!(currentData && 
          currentData.observationName?.trim() && 
          currentData.observationDate?.trim() && 
          currentData.observationRows &&
          currentData.observationRows.length > 0 &&
          currentData.observationRows.some((row: any) => 
            row.category?.trim() || row.time?.trim() || row.content?.trim()
          ));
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
    
    if (!canComplete) {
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

          {/* 🎯 글로벌 저장 상태 표시 - 새로운 통합 인디케이터 */}
          <div className="flex items-center justify-center mb-6 space-x-4">
            <SaveStatusIndicator
              isAutoSaving={isAutoSaving || manualSaving}
              hasPendingChanges={hasPendingChanges}
              lastSaveTime={lastSaveTime || undefined}
              pendingChanges={pendingChanges}
              autoSaveCountdown={autoSaveCountdown}
            />

            {/* 🔘 수동 저장 버튼 (변경사항 있을 때만 표시) */}
            {hasPendingChanges && (
              <Button
                onClick={handleManualSave}
                disabled={manualSaving || isAutoSaving}
                size="sm"
                variant="outline"
                className="ml-4"
              >
                {manualSaving ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2" />
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                지금 저장
              </Button>
            )}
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
            onSave={handleManualSave}
            hasPendingChanges={hasPendingChanges && ('studySubjects' in pendingChanges)}
            isSaving={manualSaving}
            completionTip="모든 과목의 필수 정보(과목명, 교재명, 목적, 기간)를 입력하고 우선순위를 설정해주세요."
          >
            <StudyStatusSection
              isEditMode={editModes.timeManagement}
              onDataChange={(data) => handleSectionDataChange('timeManagement', data)}
              sessionId={sessionId}
              initialData={Array.isArray(sectionData.timeManagement) ? 
                sectionData.timeManagement : 
                []}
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
              onManualSave={() => handleSectionSave('projectPlanning')}
              isSaving={sectionSaving.projectPlanning}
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
              onDataChange={(data) => handleSectionDataChange('fixedSchedule', data)}
              sessionId={sessionId}
              onManualSave={() => handleSectionSave('fixedSchedule')}
              hasPendingChanges={hasPendingChanges && ('weeklySchedules' in pendingChanges)}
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
            completionTip="관찰 이름과 날짜를 설정하고, 시간대별 활동 내용을 기록해주세요."
          >
            <SelfObservationSection
              isEditMode={editModes.selfObservation}
              onDataChange={(data) => handleSectionDataChange('selfObservation', data)}
              sessionId={sessionId}
              onManualSave={() => handleSectionSave('selfObservation')}
              hasPendingChanges={hasPendingChanges && ('selfObservation' in pendingChanges)}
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
              hasPendingChanges={hasPendingChanges && ('strategicSubjects' in pendingChanges)}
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
              hasPendingChanges={hasPendingChanges && ('learningRoadmap' in pendingChanges)}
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
              hasPendingChanges={hasPendingChanges && ('monthlyPlans' in pendingChanges || 'weeklyPlanRows' in pendingChanges)}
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

      </div>
    </div>
  );
}