'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAutoSave } from '@/hooks/useAutoSave';
import {
  createDefaultOtherPlan,
  createDefaultProjectBasicInfo,
  createDefaultProjectGoal,
  createDefaultStudyPlan,
  otherPlansApi,
  projectBasicInfoApi,
  projectGoalsApi,
  studyPlansApi,
  validateOtherPlans,
  validateProjectBasicInfo,
  validateProjectGoals,
  validateStudyPlans
} from '@/lib/api/project-planning';
import {
  Loader2,
  Plus
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import OtherPlanTable from '../../project-planning/OtherPlanTable';
import ProjectBasicInfoForm from '../../project-planning/ProjectBasicInfoForm';
import ProjectGoalTable from '../../project-planning/ProjectGoalTable';
import StudyPlanTable from '../../project-planning/StudyPlanTable';
import { AutoSaveIndicator } from '@/components/ui/auto-save-indicator';
import { AITutorGuide } from '../AITutorGuide';
import type { TimeManagementSessionData } from '@/lib/api/sessions';

interface ProjectPlanningSectionProps {
  isEditMode: boolean;
  sessionId: string;
  sessionData: TimeManagementSessionData | null;
  isCompleted?: boolean;
  onHandlerReady?: (handler: any) => void;
}

export default function ProjectPlanningSection({
  isEditMode,
  sessionId,
  sessionData,
  isCompleted = false,
  onHandlerReady
}: ProjectPlanningSectionProps) {
  // 4개의 Auto-save 핸들러
  const basicInfoHandler = useAutoSave({
    sessionId,
    defaultItem: createDefaultProjectBasicInfo,
    validate: validateProjectBasicInfo,
    loadData: projectBasicInfoApi.getAll,
    saveData: projectBasicInfoApi.saveAll
  });

  const projectGoalHandler = useAutoSave({
    sessionId,
    defaultItem: createDefaultProjectGoal,
    validate: validateProjectGoals,
    loadData: projectGoalsApi.getAll,
    saveData: projectGoalsApi.saveAll
  });

  const studyPlanHandler = useAutoSave({
    sessionId,
    defaultItem: createDefaultStudyPlan,
    validate: validateStudyPlans,
    loadData: studyPlansApi.getAll,
    saveData: studyPlansApi.saveAll
  });

  const otherPlanHandler = useAutoSave({
    sessionId,
    defaultItem: createDefaultOtherPlan,
    validate: validateOtherPlans,
    loadData: otherPlansApi.getAll,
    saveData: otherPlansApi.saveAll
  });

  // 통합 handler 생성 (검증만 담당)
  const unifiedHandler = useMemo(() => ({
    checkSaveStatus: async () => {
      const basicValidation = await basicInfoHandler.checkSaveStatus();
      const goalValidation = await projectGoalHandler.checkSaveStatus();
      const studyValidation = await studyPlanHandler.checkSaveStatus();
      const otherValidation = await otherPlanHandler.checkSaveStatus();

      const missingItems: string[] = [];
      if (!basicValidation.hasData) missingItems.push('프로젝트 기본 정보를 추가해주세요');
      if (!goalValidation.hasData) missingItems.push('프로젝트 목표를 추가해주세요');
      if (!studyValidation.hasData) missingItems.push('학습 계획을 추가해주세요');

      missingItems.push(...basicValidation.missingItems);
      missingItems.push(...goalValidation.missingItems);
      missingItems.push(...studyValidation.missingItems);
      missingItems.push(...otherValidation.missingItems);

      const hasData = basicValidation.hasData || goalValidation.hasData || studyValidation.hasData || otherValidation.hasData;
      const isValid = basicValidation.isValid && goalValidation.isValid && studyValidation.isValid && otherValidation.isValid;

      return {
        hasData,
        isValid,
        missingItems
      };
    }
  }), [basicInfoHandler, projectGoalHandler, studyPlanHandler, otherPlanHandler]);

  // AI 가이드 초기 펼침 상태 계산
  const hasData = projectGoalHandler.data.length > 0 ||
    studyPlanHandler.data.length > 0 ||
    otherPlanHandler.data.length > 0;
  const alreadyShown = typeof window !== 'undefined' && localStorage.getItem('ai-teacher-shown-projectPlanning');
  const shouldBeExpanded = !hasData && !isCompleted && !alreadyShown;

  // 통합 handler를 상위 컴포넌트에 전달
  useEffect(() => {
    if (onHandlerReady) {
      onHandlerReady(unifiedHandler);
    }
  }, [onHandlerReady, unifiedHandler]);

  // 기본 정보가 없으면 자동 생성
  useEffect(() => {
    if (basicInfoHandler.data.length === 0 && !basicInfoHandler.isLoading) {
      basicInfoHandler.addItem();
    }
  }, [basicInfoHandler.data.length, basicInfoHandler.isLoading]);

  return (
    <div className="space-y-6 sm:space-y-8">
      <AITutorGuide
        title="AI 학습 가이드"
        objectives={[
          "① 구체적이고 실행 가능한 프로젝트 계획을 수립하여 학습 목표 달성을 위한 체계적인 접근이 가능하다.",
          "② 학습과 기타 활동을 통합적으로 계획하여 균형 잡힌 시간 관리와 목표 달성을 실현할 수 있다."
        ]}
        method="프로젝트명, 목표, 전략을 명확히 정의하고, 학습 내용과 기타 계획을 구체적으로 작성하여 실행 가능한 계획을 수립한다."
        requiredFields={[
          "프로젝트명, 이번 계획의 전략, 카테고리, 목표, 과목, 학습 내용, 도달 목표, 활용 자원, 연결된 목표, 예상시간, 계획 내용, 예상 시기"
        ]}
        enhanced={shouldBeExpanded}
        initiallyExpanded={shouldBeExpanded}
      />

      {/* 기본 프로젝트 정보 섹션 */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center space-x-3">
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-3">
                  <h3 className="text-lg font-semibold">프로젝트 기본 정보</h3>
                  <AutoSaveIndicator isSaving={basicInfoHandler.isSaving || projectGoalHandler.isSaving} />
                </div>
                <p className="text-sm text-gray-500 font-normal">프로젝트의 핵심 정보를 설정합니다</p>
              </div>
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 sm:space-y-6">
          {(basicInfoHandler.isLoading || projectGoalHandler.isLoading) ? (
            <div className="flex justify-center items-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <span className="ml-2 text-gray-600">데이터를 불러오는 중...</span>
            </div>
          ) : (
            <div className="space-y-6">
              {/* 프로젝트 기본 정보 */}
              <ProjectBasicInfoForm
                data={basicInfoHandler.data}
                isEditMode={isEditMode}
                onUpdate={basicInfoHandler.updateItem}
              />

              {/* 프로젝트 목표 */}
              <ProjectGoalTable
                data={projectGoalHandler.data}
                isEditMode={isEditMode}
                onUpdate={projectGoalHandler.updateItem}
                onDelete={projectGoalHandler.deleteItem}
                onAdd={() => projectGoalHandler.addItem()}
                onReorder={projectGoalHandler.reorderItems}
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* 학습 계획 섹션 */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-3">
              <CardTitle className="text-base sm:text-lg font-semibold text-gray-800">
                학습 계획
              </CardTitle>
              <AutoSaveIndicator isSaving={studyPlanHandler.isSaving} />
            </div>

            <div className="flex items-center gap-2">
              {isEditMode && (
                <Button
                  onClick={() => studyPlanHandler.addItem()}
                  className="flex items-center space-x-2"
                  size="sm"
                >
                  <Plus className="h-4 w-4" />
                  <span>학습 계획 추가</span>
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="px-0">
          {studyPlanHandler.isLoading ? (
            <div className="flex justify-center items-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <span className="ml-2 text-gray-600">데이터를 불러오는 중...</span>
            </div>
          ) : (
            <StudyPlanTable
              data={studyPlanHandler.data}
              isEditMode={isEditMode}
              onUpdate={studyPlanHandler.updateItem}
              onDelete={studyPlanHandler.deleteItem}
              onReorder={studyPlanHandler.reorderItems}
            />
          )}
        </CardContent>
      </Card>

      {/* 기타 계획 섹션 */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-3">
              <CardTitle className="text-base sm:text-lg font-semibold text-gray-800">
                그 밖의 계획
              </CardTitle>
              <AutoSaveIndicator isSaving={otherPlanHandler.isSaving} />
            </div>

            <div className="flex items-center gap-2">
              {isEditMode && (
                <Button
                  onClick={() => {
                    // 세션 기간이 있으면 자동으로 채우기
                    if (sessionData?.startDate && sessionData?.endDate) {
                      otherPlanHandler.addItem({
                        expectedPeriodStartDate: new Date(sessionData.startDate),
                        expectedPeriodEndDate: new Date(sessionData.endDate)
                      });
                    } else {
                      otherPlanHandler.addItem();
                    }
                  }}
                  className="flex items-center space-x-2"
                  size="sm"
                >
                  <Plus className="h-4 w-4" />
                  <span>기타 계획 추가</span>
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="px-0">
          {otherPlanHandler.isLoading ? (
            <div className="flex justify-center items-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <span className="ml-2 text-gray-600">데이터를 불러오는 중...</span>
            </div>
          ) : (
            <OtherPlanTable
              data={otherPlanHandler.data}
              isEditMode={isEditMode}
              onUpdate={otherPlanHandler.updateItem}
              onDelete={otherPlanHandler.deleteItem}
              sessionData={sessionData}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
