'use client';

import React, { useState, useCallback } from 'react';
import { Badge } from '@/components/ui/badge';
import { BookOpen } from 'lucide-react';
import { toast } from 'sonner';
import ProgressNavigation from './ProgressNavigation';
import SectionWrapper from './SectionWrapper';
import StudyStatusSection from './sections/StudyStatusSection';
import ProjectPlanningSection from './sections/ProjectPlanningSection';
import FixedScheduleSection from './sections/FixedScheduleSection';
import MonthlyPlanningSection from './sections/MonthlyPlanningSection';
import { useSectionProgress } from '@/hooks/useSectionProgress';

/**
 * 통합 시간관리 메인 컴포넌트
 * 
 * 기능:
 * - 4개 섹션을 수직 스크롤로 통합 관리
 * - 단계별 진행 상태 관리 및 자동 언락
 * - 자동 저장 기능 및 Edit/View 모드 지원
 * - 섹션별 완료 상태 추적
 */
export default function UnifiedTimeManagement() {
  const { 
    sections, 
    currentStep, 
    completeSection, 
    scrollToSection,
    isAllCompleted 
  } = useSectionProgress();

  // 각 섹션별 편집 모드 상태
  const [editModes, setEditModes] = useState({
    timeManagement: false,
    projectPlanning: false,
    fixedSchedule: false,
    monthlyPlanning: false
  });

  // 각 섹션별 데이터 상태
  const [sectionData, setSectionData] = useState({
    timeManagement: null,
    projectPlanning: null,
    fixedSchedule: null,
    monthlyPlanning: null
  });

  // 섹션별 편집 모드 토글
  const toggleEditMode = (sectionName: keyof typeof editModes) => {
    setEditModes(prev => ({
      ...prev,
      [sectionName]: !prev[sectionName]
    }));
  };

  // 섹션 데이터 변경 핸들러 (메모이제이션으로 무한 루프 방지)
  const handleSectionDataChange = useCallback((sectionName: keyof typeof sectionData, data: any) => {
    setSectionData(prev => {
      // 이전 데이터와 같으면 업데이트하지 않음
      if (JSON.stringify(prev[sectionName]) === JSON.stringify(data)) {
        return prev;
      }
      return {
        ...prev,
        [sectionName]: data
      };
    });
  }, []);

  // 섹션 클릭 핸들러 (네비게이션에서)
  const handleSectionClick = (sectionName: keyof typeof sections) => {
    scrollToSection(sectionName);
  };

  // 섹션 완료 핸들러
  const handleSectionComplete = (sectionName: keyof typeof sections) => {
    // 현재 섹션의 데이터 가져오기
    const currentData = sectionData[sectionName];
    
    // 섹션별 완료 조건 체크
    let canComplete = false;
    
    switch (sectionName) {
      case 'timeManagement':
        // 최소 1개 이상의 학습 현황이 있고, 모든 필수 필드가 입력된 경우
        canComplete = currentData && currentData.length > 0 && currentData.every((item: any) => 
          item.subject?.trim() && item.textbook?.trim() && item.purpose?.trim() && item.periodStartDate && item.periodEndDate
        );
        break;
      case 'projectPlanning':
        // 프로젝트명, 전략이 입력되고 최소 1개 이상의 학습 계획이 있는 경우
        canComplete = currentData && currentData.projectPlan && 
          currentData.projectPlan.projectName?.trim() && 
          currentData.projectPlan.strategy?.trim() &&
          currentData.studyPlans && 
          currentData.studyPlans.length > 0 &&
          currentData.studyPlans.some((plan: any) => 
            plan.subject?.trim() && plan.learningContent?.trim()
          );
        break;
      case 'fixedSchedule':
        // 스케줄명, 시작일, 종료일이 모두 설정된 경우
        canComplete = currentData && 
          currentData.scheduleName?.trim() && 
          currentData.startDate?.trim() && 
          currentData.endDate?.trim();
        break;
      case 'monthlyPlanning':
        // 계획명, 선택한 월이 설정되고 최소 1개 이상의 이벤트가 있는 경우
        canComplete = currentData && 
          currentData.planName?.trim() && 
          currentData.selectedMonth?.trim() && 
          currentData.events && 
          currentData.events.length > 0;
        break;
      default:
        canComplete = true;
    }
    
    if (!canComplete) {
      toast.error('완료 조건을 충족하지 않았습니다. 필수 항목을 모두 입력해주세요.');
      return;
    }
    
    completeSection(sectionName, currentData);
    
    // 완료 시 편집 모드 종료
    setEditModes(prev => ({
      ...prev,
      [sectionName]: false
    }));
    
    toast.success(`${getSectionTitle(sectionName)} 섹션이 완료되었습니다!`);
  };
  
  // 섹션 제목 가져오기 헬퍼 함수
  const getSectionTitle = (sectionName: keyof typeof sections): string => {
    const titles = {
      timeManagement: '학습 현황 관리',
      projectPlanning: '프로젝트 계획',
      fixedSchedule: '고정 시간표',
      monthlyPlanning: '월간 계획'
    };
    return titles[sectionName];
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        {/* 페이지 헤더 */}
        <div className="text-center mb-8">
          <Badge variant="outline" className="mb-4 bg-white">
            <BookOpen className="h-4 w-4 mr-2" />
            시간관리 통합 플랫폼
          </Badge>
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            개인 학습자의 체계적 시간관리
          </h1>
          <p className="text-lg text-gray-600 max-w-3xl mx-auto leading-relaxed">
            학습 현황부터 월간 계획까지, 단계별로 체계적인 시간관리 시스템을 구축하세요. 
            각 단계를 순서대로 완료하며 효율적인 학습 환경을 만들어보세요.
          </p>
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
            completionTip="모든 과목의 필수 정보(과목명, 교재명, 목적, 기간)를 입력하고 우선순위를 설정해주세요."
          >
            <StudyStatusSection
              isEditMode={editModes.timeManagement}
              onDataChange={(data) => handleSectionDataChange('timeManagement', data)}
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
            />
          </SectionWrapper>

          {/* 4. 월간 계획 수립 */}
          <SectionWrapper
            id="monthlyPlanning"
            title="4. 월간 계획 수립"
            description="월간 단위의 중장기 계획을 수립하여 체계적인 시간 관리와 목표 달성을 위한 로드맵을 구축합니다."
            section={sections.monthlyPlanning}
            isEditMode={editModes.monthlyPlanning}
            onToggleEditMode={() => toggleEditMode('monthlyPlanning')}
            onComplete={() => handleSectionComplete('monthlyPlanning')}
            completionTip="월간 계획명을 설정하고 달력에 중요한 일정과 목표를 등록해주세요."
          >
            <MonthlyPlanningSection
              isEditMode={editModes.monthlyPlanning}
              onDataChange={(data) => handleSectionDataChange('monthlyPlanning', data)}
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