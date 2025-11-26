'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { SectionLoading } from '@/components/ui/section-loading';
import { useAutoSave } from '@/hooks/useAutoSave';
import {
  createDefaultOtherPlan,
  createDefaultProjectBasicInfo,
  createDefaultProjectGoal,
  createDefaultStudyPlan,
  loadAllProjectPlanningData,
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
  Plus
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import OtherPlanTable from '../../project-planning/OtherPlanTable';
import ProjectBasicInfoForm from '../../project-planning/ProjectBasicInfoForm';
import ProjectGoalTable from '../../project-planning/ProjectGoalTable';
import StudyPlanTable from '../../project-planning/StudyPlanTable';
import { AutoSaveIndicator } from '@/components/ui/auto-save-indicator';
import type { TimeManagementSessionData } from '@/lib/api/sessions';
import type { FixedScheduleSettings } from '@/types/time-management';

interface ProjectPlanningSectionProps {
  isEditMode: boolean;
  sessionId: string;
  sessionData: TimeManagementSessionData | null;
  fixedScheduleData?: FixedScheduleSettings | null;
  isCompleted?: boolean;
  onHandlerReady?: (handler: any) => void;
}

export default function ProjectPlanningSection({
  isEditMode,
  sessionId,
  sessionData,
  fixedScheduleData,
  isCompleted = false,
  onHandlerReady
}: ProjectPlanningSectionProps) {
  // 배치 로드 상태
  const [isBatchLoading, setIsBatchLoading] = useState(true);
  const [projectPlanId, setProjectPlanId] = useState<string | null>(null);
  const isInitialLoadDone = useRef(false);

  // 4개의 Auto-save 핸들러 (skipInitialLoad: true로 개별 로드 방지)
  const basicInfoHandler = useAutoSave({
    sessionId,
    defaultItem: createDefaultProjectBasicInfo,
    validate: validateProjectBasicInfo,
    loadData: projectBasicInfoApi.getAll,
    saveData: projectBasicInfoApi.saveAll,
    skipInitialLoad: true  // 배치 로드 사용
  });

  const projectGoalHandler = useAutoSave({
    sessionId,
    defaultItem: createDefaultProjectGoal,
    validate: validateProjectGoals,
    loadData: projectGoalsApi.getAll,
    saveData: projectGoalsApi.saveAll,
    skipInitialLoad: true  // 배치 로드 사용
  });

  const studyPlanHandler = useAutoSave({
    sessionId,
    defaultItem: createDefaultStudyPlan,
    validate: validateStudyPlans,
    loadData: studyPlansApi.getAll,
    saveData: studyPlansApi.saveAll,
    skipInitialLoad: true  // 배치 로드 사용
  });

  const otherPlanHandler = useAutoSave({
    sessionId,
    defaultItem: createDefaultOtherPlan,
    validate: validateOtherPlans,
    loadData: otherPlansApi.getAll,
    saveData: otherPlansApi.saveAll,
    skipInitialLoad: true  // 배치 로드 사용
  });

  // 배치 로드 함수: 한 번의 API 호출로 모든 데이터 로드
  const loadBatchData = useCallback(async () => {
    if (isInitialLoadDone.current) return;

    try {
      setIsBatchLoading(true);
      console.log('[ProjectPlanningSection] 배치 로드 시작:', sessionId);

      const allData = await loadAllProjectPlanningData(sessionId);
      console.log('[ProjectPlanningSection] 배치 로드 완료:', allData);

      // projectPlanId 저장
      if (allData.projectPlanId) {
        setProjectPlanId(allData.projectPlanId);
      }

      // 각 핸들러에 데이터 주입
      if (allData.basicInfo) {
        basicInfoHandler.setInitialData([allData.basicInfo]);
      } else {
        basicInfoHandler.setInitialData([]);
      }

      projectGoalHandler.setInitialData(allData.projectGoals);
      studyPlanHandler.setInitialData(allData.studyPlans);
      otherPlanHandler.setInitialData(allData.otherPlans);

      isInitialLoadDone.current = true;
    } catch (error) {
      console.error('[ProjectPlanningSection] 배치 로드 실패:', error);
    } finally {
      setIsBatchLoading(false);
    }
  }, [sessionId]);

  // 컴포넌트 마운트 시 배치 로드
  useEffect(() => {
    loadBatchData();
  }, [loadBatchData]);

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

  // 통합 handler를 상위 컴포넌트에 전달
  useEffect(() => {
    if (onHandlerReady) {
      onHandlerReady(unifiedHandler);
    }
  }, [onHandlerReady, unifiedHandler]);

  // 기본 정보가 없으면 자동 생성 (배치 로드 완료 후)
  useEffect(() => {
    if (!isBatchLoading && basicInfoHandler.data.length === 0) {
      basicInfoHandler.addItem();
    }
  }, [isBatchLoading, basicInfoHandler.data.length]);

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* 기본 프로젝트 정보 섹션 */}
      <Card className="gap-1">
        <CardHeader>
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2 flex-wrap">
              <CardTitle className="text-lg md:text-xl font-semibold text-gray-800 m-0 whitespace-nowrap">
                프로젝트 기본 정보
              </CardTitle>
              <AutoSaveIndicator isSaving={basicInfoHandler.isSaving || projectGoalHandler.isSaving} />
            </div>
            <p className="text-sm text-gray-500">프로젝트의 핵심 정보를 설정합니다</p>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 sm:space-y-6">
          {isBatchLoading ? (
            <SectionLoading />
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
      <Card className="gap-1">
        <CardHeader>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap w-full md:w-auto">
              <CardTitle className="text-lg md:text-xl font-semibold text-gray-800 m-0 whitespace-nowrap">
                학습 계획
              </CardTitle>
              <AutoSaveIndicator isSaving={studyPlanHandler.isSaving} />
            </div>

            {isEditMode && (
              <Button
                onClick={() => studyPlanHandler.addItem()}
                className="flex items-center gap-1.5 w-full md:w-auto justify-start md:justify-center"
                size="sm"
              >
                <Plus className="h-4 w-4" />
                <span className="text-sm">학습 계획 추가</span>
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="px-0">
          {isBatchLoading ? (
            <SectionLoading />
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
      <Card className="gap-1">
        <CardHeader>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap w-full md:w-auto">
              <CardTitle className="text-lg md:text-xl font-semibold text-gray-800 m-0 whitespace-nowrap">
                그 밖의 계획
              </CardTitle>
              <AutoSaveIndicator isSaving={otherPlanHandler.isSaving} />
            </div>

            {isEditMode && (
              <Button
                onClick={() => {
                  // 세션 기간이 있으면 자동으로 채우기
                  // 날짜는 YYYY-MM-DD 문자열 형식으로 전달 (Date 객체 금지)
                  if (sessionData?.startDate && sessionData?.endDate) {
                    otherPlanHandler.addItem({
                      expectedPeriodStartDate: sessionData.startDate,
                      expectedPeriodEndDate: sessionData.endDate
                    });
                  } else {
                    otherPlanHandler.addItem();
                  }
                }}
                className="flex items-center gap-1.5 w-full md:w-auto justify-start md:justify-center"
                size="sm"
              >
                <Plus className="h-4 w-4" />
                <span className="text-sm">기타 계획 추가</span>
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="px-0">
          {isBatchLoading ? (
            <SectionLoading />
          ) : (
            <OtherPlanTable
              data={otherPlanHandler.data}
              isEditMode={isEditMode}
              onUpdate={otherPlanHandler.updateItem}
              onDelete={otherPlanHandler.deleteItem}
              sessionData={sessionData}
              fixedScheduleData={fixedScheduleData}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
