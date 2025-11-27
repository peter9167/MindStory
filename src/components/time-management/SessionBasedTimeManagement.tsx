'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import ValidationModal from '@/components/ui/validation-modal';
import { SectionLoading } from '@/components/ui/section-loading';
import { SubjectStudySyncProvider } from '@/contexts/SubjectStudySyncContext';
import { TimeSlotSyncProvider } from '@/contexts/TimeSlotSyncContext';
import {
  TimeManagementSessionData,
  timeManagementSessionsApi
} from '@/lib/api/time-management';
import { fixedScheduleSettingsApi } from '@/lib/api/time-management/fixedScheduleSettings';
import type { FixedScheduleSettings } from '@/types/time-management';
import { ArrowLeft, BookOpen } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useSectionHash } from '@/hooks/useSectionHash';
import SectionWrapper from './SectionWrapper';
import { SectionNavigation } from './SectionNavigation';
import FixedScheduleSection from './sections/FixedScheduleSection';
import LearningRoadmapSection from './sections/LearningRoadmapSection';
import MonthlyPlanningSection from './sections/MonthlyPlanningSection';
import ProjectPlanningSection from './sections/ProjectPlanningSection';
import SelfObservationSection from './sections/SelfObservationSection';
import StrategicSubjectSelectionSection from './sections/StrategicSubjectSelectionSection';
import StudyStatusSection from './sections/StudyStatusSection';
import ChatbotButton from '@/components/chatbot/ChatbotButton';
import { type SectionKey } from '@/lib/chatbot-sections';
import { ActivityReportModal } from './ActivityReportModal';

interface SessionBasedTimeManagementProps {
  sessionId: string;
  hideBackButton?: boolean;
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

// 섹션 순서 정의 (컴포넌트 외부에서 상수로 정의하여 매 렌더링마다 새로 생성되지 않도록 함)
const SECTION_ORDER: (keyof SessionProgressState)[] = [
  'timeManagement',
  'projectPlanning',
  'fixedSchedule',
  'selfObservation',
  'strategicSubjects',
  'learningRoadmap',
  'monthlyPlanning'
];

export default function SessionBasedTimeManagement({ sessionId, hideBackButton = false }: SessionBasedTimeManagementProps) {
  const router = useRouter();

  // 섹션 순서 (상수 참조)
  const sectionOrder = SECTION_ORDER;

  // Hash로 섹션 열기 함수 (URL 직접 접근 또는 뒤로가기/앞으로가기 시)
  const openSectionByHash = useCallback((targetSection: keyof SessionProgressState) => {
    setExpandedSection(targetSection);
    setEditModes({
      timeManagement: false,
      projectPlanning: false,
      fixedSchedule: false,
      selfObservation: false,
      strategicSubjects: false,
      learningRoadmap: false,
      monthlyPlanning: false,
      [targetSection]: true
    });
    setTimeout(() => {
      document.getElementById(`section-${targetSection}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  }, []);

  // Hash 기반 URL 동기화
  const { currentHash, setHash } = useSectionHash({
    validSections: sectionOrder,
    onHashChange: (section) => {
      // 뒤로가기/앞으로가기 시 해당 섹션 열기
      if (section) {
        openSectionByHash(section as keyof SessionProgressState);
      } else {
        setExpandedSection(null);
        setEditModes({
          timeManagement: false,
          projectPlanning: false,
          fixedSchedule: false,
          selfObservation: false,
          strategicSubjects: false,
          learningRoadmap: false,
          monthlyPlanning: false
        });
      }
    }
  });

  // 각 섹션의 배치 핸들러 ref (저장 및 검증을 위해)
  const sectionHandlersRef = useRef<{
    timeManagement?: any;
    projectPlanning?: any;
    fixedSchedule?: any;
    selfObservation?: any;
    strategicSubjects?: any;
    learningRoadmap?: any;
    monthlyPlanning?: any;
  }>({});

  // 세션 데이터 상태
  const [sessionData, setSessionData] = useState<TimeManagementSessionData | null>(null);
  const [isSessionLoading, setIsSessionLoading] = useState(true);

  // 고정 시간표 데이터 상태 (달력 강조용)
  const [fixedScheduleData, setFixedScheduleData] = useState<FixedScheduleSettings | null>(null);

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

  // 활동보고서 모달 상태
  const [activityReportModalOpen, setActivityReportModalOpen] = useState(false);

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

  // 열려있는 섹션 (하나만 열림)
  const [expandedSection, setExpandedSection] = useState<keyof SessionProgressState | null>(null);

  // 각 섹션별 완료 처리 중 상태
  const [sectionSaving, setSectionSaving] = useState<{
    [key in keyof SessionProgressState]?: boolean;
  }>({});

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

  // 고정 시간표 데이터 로드 함수 (별도 분리)
  const loadFixedScheduleData = useCallback(async () => {
    try {
      const fixedSchedules = await fixedScheduleSettingsApi.getAll(sessionId);
      if (fixedSchedules && fixedSchedules.length > 0) {
        setFixedScheduleData(fixedSchedules[0]); // 첫 번째 고정 시간표 사용
      } else {
        setFixedScheduleData(null);
      }
    } catch (error) {
      console.error('고정 시간표 데이터 로드 실패:', error);
      setFixedScheduleData(null);
    }
  }, [sessionId]);

  // 세션 데이터 로드 (배치 방식)
  useEffect(() => {
    loadSessionData();
  }, [sessionId]);

  // 섹션 전환 시 고정 시간표 데이터 reload (최신 날짜 반영)
  useEffect(() => {
    if (expandedSection) {
      loadFixedScheduleData();
    }
  }, [expandedSection, loadFixedScheduleData]);

  // 초기 hash 처리 여부 추적
  const initialHashProcessedRef = useRef(false);

  // 초기 로드 후 URL hash가 있으면 해당 섹션으로 이동 (1회만 실행)
  useEffect(() => {
    if (!isSessionLoading && sessionData && currentHash && !initialHashProcessedRef.current) {
      const hashSection = currentHash as keyof SessionProgressState;
      if (sectionOrder.includes(hashSection)) {
        initialHashProcessedRef.current = true;
        openSectionByHash(hashSection);
      }
    }
  }, [isSessionLoading, sessionData, currentHash, sectionOrder, openSectionByHash]);

  const loadSessionData = async () => {
    try {
      setIsSessionLoading(true);

      // 세션 정보만 로드 (배치 API 제거)
      const session = await timeManagementSessionsApi.get(sessionId);
      setSessionData(session);

      // 고정 시간표 데이터 로드 (달력 강조용)
      await loadFixedScheduleData();

      // 세션 데이터로부터 섹션 상태 복원
      const completedSections = {
        timeManagement: session.timeManagementCompleted,
        projectPlanning: session.projectPlanningCompleted,
        fixedSchedule: session.fixedScheduleCompleted,
        selfObservation: session.selfObservationCompleted || false,
        strategicSubjects: session.strategicSubjectsCompleted || false,
        learningRoadmap: session.learningRoadmapCompleted || false,
        monthlyPlanning: session.monthlyPlanningCompleted
      };

      // 비활성화된 섹션 목록
      const disabledSections = (session.disabledSections as string[]) || [];

      let currentActiveIndex = -1;
      const newSections = { ...sections };

      sectionOrder.forEach((sectionName, index) => {
        const typedSectionName = sectionName as keyof SessionProgressState;
        const isCompleted = completedSections[typedSectionName];
        const isDisabled = disabledSections.includes(sectionName);

        // 비활성화된 섹션은 건너뛰기
        if (isDisabled) {
          newSections[typedSectionName] = {
            ...newSections[typedSectionName],
            isCompleted: false,
            isLocked: true,
            isActive: false
          };
          return;
        }

        // 현재 활성 섹션의 인덱스를 찾기 (비활성화된 섹션 제외)
        if (!isCompleted && currentActiveIndex === -1) {
          currentActiveIndex = index;
        }

        // 이전 섹션 찾기 (비활성화된 섹션 건너뛰기)
        let prevSectionIndex = index - 1;
        while (prevSectionIndex >= 0 && disabledSections.includes(sectionOrder[prevSectionIndex])) {
          prevSectionIndex--;
        }

        // 섹션 상태 설정
        const isLocked = prevSectionIndex >= 0
          && !completedSections[sectionOrder[prevSectionIndex] as keyof SessionProgressState]
          && index !== currentActiveIndex;
        const isActive = index === currentActiveIndex;

        newSections[typedSectionName] = {
          ...newSections[typedSectionName],
          isCompleted,
          isLocked,
          isActive
        };

        // 활성 섹션인 경우 자동으로 편집 모드로 설정 (hash가 없을 때만)
        if (isActive && !isCompleted && !window.location.hash) {
          setEditModes(prev => ({
            ...prev,
            [typedSectionName]: true
          }));
          // 진행 중인 섹션을 열린 상태로 설정
          setExpandedSection(typedSectionName);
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

      // 진행 중인 섹션으로 스크롤 (약간의 딜레이 후, hash가 없을 때만)
      if (currentActiveIndex !== -1 && !window.location.hash) {
        const activeSectionName = sectionOrder[currentActiveIndex];
        setTimeout(() => {
          const element = document.getElementById(`section-${activeSectionName}`);
          if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 300);
      }
    } catch (error) {
      toast.error('세션을 불러오는데 실패했습니다.');
      router.push('/time-management');
    } finally {
      setIsSessionLoading(false);
    }
  };

  // 나가기 처리 함수
  const handleExit = () => {
    router.push('/time-management');
  };

  // 섹션별 편집 모드 토글 - 하나의 섹션만 열리도록 수정
  const toggleEditMode = (sectionName: keyof typeof editModes) => {
    // 현재 열려있는 섹션인지 확인
    const isCurrentlyExpanded = expandedSection === sectionName;

    // 열려있는 섹션을 다시 클릭하면 닫기, 아니면 해당 섹션 열기
    if (isCurrentlyExpanded) {
      setExpandedSection(null);
      setEditModes(prev => ({
        ...prev,
        [sectionName]: false
      }));
      setHash(null); // URL hash 제거
    } else {
      setExpandedSection(sectionName);
      // 모든 섹션 닫고 클릭한 섹션만 편집 모드로 열기
      setEditModes({
        timeManagement: false,
        projectPlanning: false,
        fixedSchedule: false,
        selfObservation: false,
        strategicSubjects: false,
        learningRoadmap: false,
        monthlyPlanning: false,
        [sectionName]: true
      });
      setHash(sectionName); // URL hash 설정
    }
  };

  // 편집 모드만 토글 (섹션은 열린 상태 유지) - 보기/편집 버튼 전용
  const toggleSectionEditMode = (sectionName: keyof typeof editModes) => {
    setEditModes(prev => ({
      ...prev,
      [sectionName]: !prev[sectionName]
    }));
  };

  // 섹션 네비게이션 핸들러
  const handleSectionNavigate = (targetSectionId: keyof SessionProgressState) => {
    // 대상 섹션이 잠겨있으면 무시
    if (sections[targetSectionId].isLocked) {
      return;
    }

    // 대상 섹션 열기
    setExpandedSection(targetSectionId);

    // 모든 섹션 닫고 대상 섹션만 열기
    setEditModes({
      timeManagement: false,
      projectPlanning: false,
      fixedSchedule: false,
      selfObservation: false,
      strategicSubjects: false,
      learningRoadmap: false,
      monthlyPlanning: false,
      [targetSectionId]: true
    });

    // URL hash 설정
    setHash(targetSectionId);

    // 약간의 딜레이 후 스크롤 (애니메이션 효과)
    setTimeout(() => {
      const element = document.getElementById(`section-${targetSectionId}`);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 100);
  };

  // 섹션 데이터 변경 핸들러
  const handleSectionDataChange = useCallback((sectionName: keyof typeof sectionData, data: any) => {
    setSectionData(prev => ({
      ...prev,
      [sectionName]: data
    }));
  }, []);




  // 섹션 완료 핸들러
  const handleSectionComplete = async (sectionName: keyof SessionProgressState) => {
    if (!sessionData) return;

    // 완료 처리 시작
    setSectionSaving(prev => ({ ...prev, [sectionName]: true }));

    try {
      // 1. 해당 섹션의 핸들러 가져오기
      const handler = sectionHandlersRef.current[sectionName];

      if (handler) {
        // 임시로 검증 로직 비활성화
        /*
        // 2. 클라이언트 검증 실행
        const validationResult = await handler.checkSaveStatus();

        if (!validationResult.isValid) {
          // 검증 실패 모달 표시
          setValidationModal({
            isOpen: true,
            title: `${getSectionTitle(sectionName)} 완료 불가`,
            items: validationResult.missingItems
          });
          setSectionSaving(prev => ({ ...prev, [sectionName]: false }));
          return;
        }
        */

        // 3. Auto-save 방식의 경우: 이미 자동 저장되어 있으므로 추가 저장 불필요
        // (기존 배치 방식 섹션은 여전히 hasUnsavedChanges와 saveAll 사용 가능)
        if (handler.hasUnsavedChanges !== undefined) {
          // 기존 배치 방식 핸들러인 경우
          const hasUnsavedChanges = handler.hasUnsavedChanges;

          if (hasUnsavedChanges) {
            const saveResult = await handler.saveAll();

            // 서버 저장 실패 시 에러 표시
            if (!saveResult.success && saveResult.serverErrors) {
              setValidationModal({
                isOpen: true,
                title: `${getSectionTitle(sectionName)} 저장 실패`,
                items: saveResult.serverErrors
              });
              setSectionSaving(prev => ({ ...prev, [sectionName]: false }));
              return;
            }
          }
        }
        // Auto-save 방식 핸들러는 hasUnsavedChanges가 없으므로 여기서 아무것도 안 함
      }

      // 4. 완료 처리
      // 현재 섹션 완료 처리 후 모든 섹션이 완료되는지 확인
      const newSections = { ...sections };
      newSections[sectionName] = {
        ...sections[sectionName],
        isCompleted: true
      };
      const willBeAllCompleted = Object.values(newSections).every(section => section.isCompleted);

      // 비활성화된 섹션 목록
      const disabledSections = (sessionData.disabledSections as string[]) || [];

      // 다음 활성 섹션 찾기 (비활성화된 섹션 건너뛰기)
      const sectionOrder: (keyof SessionProgressState)[] = ['timeManagement', 'projectPlanning', 'fixedSchedule', 'selfObservation', 'strategicSubjects', 'learningRoadmap', 'monthlyPlanning'];
      const currentIndex = sectionOrder.indexOf(sectionName);
      let nextStep = sessionData.currentStep + 1;

      // 비활성화된 섹션 건너뛰기
      while (nextStep <= 7 && currentIndex + (nextStep - sessionData.currentStep) < sectionOrder.length) {
        const targetSection = sectionOrder[currentIndex + (nextStep - sessionData.currentStep)];
        if (!disabledSections.includes(targetSection)) {
          break;
        }
        nextStep++;
      }

      // DB에 완료 상태 업데이트
      const updateData: Record<string, boolean | number> = {
        [`${sectionName}Completed`]: true,
        currentStep: Math.min(nextStep, 7)
      };

      // 모든 활성 섹션이 완료되면 세션 완료 플래그도 업데이트
      if (willBeAllCompleted) {
        updateData.isCompleted = true;
      }

      const updatedSession = await timeManagementSessionsApi.update(sessionId, updateData);
      setSessionData(updatedSession);

      // 로컬 상태 업데이트
      setSections(prev => {
        const newSections = { ...prev };
        newSections[sectionName] = {
          ...prev[sectionName],
          isCompleted: true
        };

        // 다음 활성 섹션 찾기 (비활성화된 섹션 건너뛰기)
        if (currentIndex >= 0 && currentIndex < sectionOrder.length - 1) {
          let nextIndex = currentIndex + 1;

          // 비활성화된 섹션 건너뛰기
          while (nextIndex < sectionOrder.length && disabledSections.includes(sectionOrder[nextIndex])) {
            nextIndex++;
          }

          if (nextIndex < sectionOrder.length) {
            const nextSection = sectionOrder[nextIndex];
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

            // 다음 섹션을 열린 상태로 설정 (accordion)
            setExpandedSection(nextSection);

            // URL hash 설정
            setHash(nextSection);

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
      toast.error('완료 상태 저장에 실패했습니다.');
    } finally {
      // 완료 처리 종료
      setSectionSaving(prev => ({ ...prev, [sectionName]: false }));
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
        <SectionLoading />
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
    <TimeSlotSyncProvider>
      <SubjectStudySyncProvider>
        <div className="min-h-screen bg-gray-50">
          <div className="container mx-auto px-4 py-8 pb-16">
            {/* 페이지 헤더 */}
            <div className="mb-8">
              {/* 뒤로가기 버튼 (hideBackButton이 true이면 숨김) */}
              {!hideBackButton && (
                <div className="mb-6">
                  <Button
                    onClick={handleExit}
                    variant="outline"
                    size="sm"
                  >
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    세션 목록
                  </Button>
                </div>
              )}

              {/* 세션 정보 - 중앙 정렬 */}
              <div className="text-center">
                <div className="inline-flex items-center text-sm text-gray-500 mb-2">
                  <BookOpen className="h-4 w-4 mr-1.5" />
                  시간관리
                </div>

                <h1 className="text-4xl font-bold text-gray-900 mb-2">
                  {sessionData.sessionName}
                </h1>

                {sessionData.description && (
                  <p className="text-lg text-gray-600 mb-6">
                    {sessionData.description}
                  </p>
                )}

              </div>
            </div>

            {/* 섹션 네비게이션 */}
            {sessionData && (() => {
              // 현재 열린 섹션 찾기 (editMode가 true인 섹션)
              const openSection = sectionOrder.find(id => editModes[id]) || sectionOrder[0];
              return (
                <SectionNavigation
                  currentSectionId={openSection}
                  sections={sections}
                  sectionOrder={sectionOrder}
                  onNavigate={handleSectionNavigate}
                  disabledSections={sessionData.disabledSections || []}
                />
              );
            })()}

            {/* 섹션들 */}
            <div className="space-y-12">
              {/* 1. 학습 현황 관리 */}
              <SectionWrapper
                id="timeManagement"
                title="1. 개인 학습자의 공부 현황"
                description="각 과목별 학습 계획을 체계적으로 수립하고 우선순위를 설정하여 효율적인 시간 배분을 실현합니다."
                section={sections.timeManagement}
                isDisabled={sessionData?.disabledSections?.includes('timeManagement') || false}
                isEditMode={editModes.timeManagement}
                isExpanded={expandedSection === 'timeManagement'}
                onToggleSection={() => toggleEditMode('timeManagement')}
                onToggleEditMode={() => toggleSectionEditMode('timeManagement')}
                onComplete={() => handleSectionComplete('timeManagement')}
                isSaving={sectionSaving.timeManagement || false}
                completionTip="모든 과목의 필수 정보(과목, 교재명(출판사), 목적, 기간)를 입력하고 우선순위를 설정해주세요."
              >
                <StudyStatusSection
                  isEditMode={editModes.timeManagement}
                  sessionId={sessionId}
                  isCompleted={sections.timeManagement.isCompleted}
                  onHandlerReady={(handler) => {
                    sectionHandlersRef.current.timeManagement = handler;
                  }}
                />
              </SectionWrapper>

              {/* 2. 프로젝트 계획 */}
              <SectionWrapper
                id="projectPlanning"
                title="2. 프로젝트 계획 수립"
                description="학습 계획과 기타 계획을 분리하여 관리하고, 각 항목별 확인 체크박스로 계획 완성도를 추적합니다."
                section={sections.projectPlanning}
                isDisabled={sessionData?.disabledSections?.includes('projectPlanning') || false}
                isEditMode={editModes.projectPlanning}
                isExpanded={expandedSection === 'projectPlanning'}
                onToggleSection={() => toggleEditMode('projectPlanning')}
                onToggleEditMode={() => toggleSectionEditMode('projectPlanning')}
                onComplete={() => handleSectionComplete('projectPlanning')}
                isSaving={sectionSaving.projectPlanning || false}
                completionTip="프로젝트명과 전략을 입력하고, 최소 1개 이상의 학습 계획(과목, 학습 내용)을 작성해주세요."
              >
                <ProjectPlanningSection
                  isEditMode={editModes.projectPlanning}
                  sessionId={sessionId}
                  sessionData={sessionData}
                  fixedScheduleData={fixedScheduleData}
                  isCompleted={sections.projectPlanning.isCompleted}
                  onHandlerReady={(handler) => {
                    sectionHandlersRef.current.projectPlanning = handler;
                  }}
                />
              </SectionWrapper>

              {/* 3. 고정 시간표 관리 */}
              <SectionWrapper
                id="fixedSchedule"
                title="3. 고정 시간표 관리"
                description="주간 고정 스케줄을 체계적으로 관리하고 시간대별 활동을 계획합니다."
                section={sections.fixedSchedule}
                isDisabled={sessionData?.disabledSections?.includes('fixedSchedule') || false}
                isEditMode={editModes.fixedSchedule}
                isExpanded={expandedSection === 'fixedSchedule'}
                onToggleSection={() => toggleEditMode('fixedSchedule')}
                onToggleEditMode={() => toggleSectionEditMode('fixedSchedule')}
                onComplete={() => handleSectionComplete('fixedSchedule')}
                isSaving={sectionSaving.fixedSchedule || false}
                completionTip="시작일과 종료일을 설정하고, 주간 시간표에 고정 활동들을 배치해주세요."
              >
                <FixedScheduleSection
                  isEditMode={editModes.fixedSchedule}
                  sessionId={sessionId}
                  sessionData={sessionData}
                  isCompleted={sections.fixedSchedule.isCompleted}
                  onHandlerReady={(handler) => {
                    sectionHandlersRef.current.fixedSchedule = handler;
                  }}
                />
              </SectionWrapper>

              {/* 4. 자기 관찰 분석 */}
              <SectionWrapper
                id="selfObservation"
                title="4. 자기 관찰 분석 활동"
                description="시간대별 활동을 관찰하고 분석하여 학습 패턴을 파악하고 개선점을 도출합니다."
                section={sections.selfObservation}
                isDisabled={sessionData?.disabledSections?.includes('selfObservation') || false}
                isEditMode={editModes.selfObservation}
                isExpanded={expandedSection === 'selfObservation'}
                onToggleSection={() => toggleEditMode('selfObservation')}
                onToggleEditMode={() => toggleSectionEditMode('selfObservation')}
                onComplete={() => handleSectionComplete('selfObservation')}
                isSaving={sectionSaving.selfObservation || false}
                completionTip="관찰 날짜를 설정하고, 시간대별 활동 내용을 기록해주세요."
              >
                <SelfObservationSection
                  isEditMode={editModes.selfObservation}
                  sessionId={sessionId}
                  sessionData={sessionData}
                  fixedScheduleData={fixedScheduleData}
                  isCompleted={sections.selfObservation.isCompleted}
                  onHandlerReady={(handler) => {
                    sectionHandlersRef.current.selfObservation = handler;
                  }}
                />
              </SectionWrapper>

              {/* 5. 전략과목 선정 */}
              <SectionWrapper
                id="strategicSubjects"
                title="5. 전략과목 선정"
                description="현재 성적을 분석하고 목표 달성을 위한 전략과목을 선정하여 체계적인 학습 계획을 수립합니다."
                section={sections.strategicSubjects}
                isDisabled={sessionData?.disabledSections?.includes('strategicSubjects') || false}
                isEditMode={editModes.strategicSubjects}
                isExpanded={expandedSection === 'strategicSubjects'}
                onToggleSection={() => toggleEditMode('strategicSubjects')}
                onToggleEditMode={() => toggleSectionEditMode('strategicSubjects')}
                onComplete={() => handleSectionComplete('strategicSubjects')}
                isSaving={sectionSaving.strategicSubjects || false}
                completionTip="교육 단계를 선택하고 전략과목을 선정하여 목표점수와 활용자료를 설정해주세요."
              >
                <StrategicSubjectSelectionSection
                  isEditMode={editModes.strategicSubjects}
                  sessionId={sessionId}
                  isCompleted={sections.strategicSubjects.isCompleted}
                  onHandlerReady={(handler) => {
                    sectionHandlersRef.current.strategicSubjects = handler;
                  }}
                />
              </SectionWrapper>

              {/* 6. 학습 로드맵 */}
              <SectionWrapper
                id="learningRoadmap"
                title="6. 학습 로드맵"
                description="특정 기간 동안의 공부 가능한 시간과 과목별 학습 계획을 수립하여 체계적인 학습 로드맵을 작성합니다."
                section={sections.learningRoadmap}
                isDisabled={sessionData?.disabledSections?.includes('learningRoadmap') || false}
                isEditMode={editModes.learningRoadmap}
                isExpanded={expandedSection === 'learningRoadmap'}
                onToggleSection={() => toggleEditMode('learningRoadmap')}
                onToggleEditMode={() => toggleSectionEditMode('learningRoadmap')}
                onComplete={() => handleSectionComplete('learningRoadmap')}
                isSaving={sectionSaving.learningRoadmap || false}
                completionTip="공부 가능 시간을 조사하고, 과목별 학습 계획과 구체적인 공부 내용을 계획해주세요."
              >
                <LearningRoadmapSection
                  isEditMode={editModes.learningRoadmap}
                  onDataChange={(data) => handleSectionDataChange('learningRoadmap', data)}
                  sessionId={sessionId}
                  sessionData={sessionData}
                  fixedScheduleData={fixedScheduleData}
                  isCompleted={sections.learningRoadmap.isCompleted}
                  onHandlerReady={(handler) => {
                    sectionHandlersRef.current.learningRoadmap = handler;
                  }}
                />
              </SectionWrapper>

              {/* 7. 월간 계획 수립 */}
              <SectionWrapper
                id="monthlyPlanning"
                title="7. 월간 계획 수립"
                description="월간 단위의 중장기 계획을 수립하여 체계적인 시간 관리와 목표 달성을 위한 로드맵을 구축합니다."
                section={sections.monthlyPlanning}
                isDisabled={sessionData?.disabledSections?.includes('monthlyPlanning') || false}
                isEditMode={editModes.monthlyPlanning}
                isExpanded={expandedSection === 'monthlyPlanning'}
                onToggleSection={() => toggleEditMode('monthlyPlanning')}
                onToggleEditMode={() => toggleSectionEditMode('monthlyPlanning')}
                onComplete={() => handleSectionComplete('monthlyPlanning')}
                isSaving={sectionSaving.monthlyPlanning || false}
                completionTip="달력에 중요한 일정과 목표를 등록해주세요."
              >
                <MonthlyPlanningSection
                  isEditMode={editModes.monthlyPlanning}
                  onDataChange={(data) => handleSectionDataChange('monthlyPlanning', data)}
                  sessionId={sessionId}
                  isCompleted={sections.monthlyPlanning.isCompleted}
                  sessionData={{
                    studySubjects: sectionData.timeManagement?.studySubjects || [],
                    strategicSubjects: sectionData.strategicSubjects?.subjects || [],
                    learningRoadmap: sectionData.learningRoadmap || {},
                    startDate: sessionData?.startDate,
                    endDate: sessionData?.endDate
                  }}
                  fixedScheduleData={fixedScheduleData}
                  onHandlerReady={(handler) => {
                    sectionHandlersRef.current.monthlyPlanning = handler;
                  }}
                />
              </SectionWrapper>
            </div>

            {/* 활동보고서 작성 */}
            {isAllCompleted && (
              <div className="mt-12 text-center bg-gradient-to-r from-green-50 to-blue-50 p-8 rounded-lg border border-green-200">
                <h3 className="text-lg font-semibold text-gray-800 mb-2">
                  프로그램 활동보고서 작성
                </h3>
                <p className="text-sm text-gray-600 mb-4">
                  시간관리 프로그램을 마치며 활동보고서를 작성하고 다운로드하세요.
                </p>
                <Button
                  onClick={() => setActivityReportModalOpen(true)}
                  size="lg"
                >
                  활동보고서 작성
                </Button>
              </div>
            )}

            {/* 검증 모달 */}
            <ValidationModal
              isOpen={validationModal.isOpen}
              onClose={() => setValidationModal(prev => ({ ...prev, isOpen: false }))}
              title={validationModal.title}
              items={validationModal.items}
            />

            {/* 활동보고서 모달 */}
            <ActivityReportModal
              isOpen={activityReportModalOpen}
              onClose={() => setActivityReportModalOpen(false)}
              sessionName={sessionData.sessionName}
            />

          </div>

          {/* AI Teacher 챗봇 */}
          <ChatbotButton currentSection={expandedSection as SectionKey | null} />
        </div>
      </SubjectStudySyncProvider>
    </TimeSlotSyncProvider>
  );
}