'use client';

// React 훅과 UI 컴포넌트 import
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  BookOpen,
  Calendar,
  Plus,
  Target,
  Save
} from 'lucide-react';
import { useCallback, useEffect } from 'react';
import { useBatchDataHandler } from '@/hooks/useBatchDataHandler';
import {
  projectBasicInfoApi,
  projectGoalsApi,
  studyPlansApi,
  otherPlansApi,
  createDefaultProjectBasicInfo,
  createDefaultProjectGoal,
  createDefaultStudyPlan,
  createDefaultOtherPlan,
  validateProjectBasicInfo,
  validateProjectGoals,
  validateStudyPlans,
  validateOtherPlans
} from '@/lib/api/project-planning';
import ProjectBasicInfoForm from '../../project-planning/ProjectBasicInfoForm';
import ProjectGoalTable from '../../project-planning/ProjectGoalTable';
import OtherPlanTable from '../../project-planning/OtherPlanTable';
import StudyPlanTable from '../../project-planning/StudyPlanTable';

interface ProjectPlanningSectionProps {
  isEditMode: boolean;
  sessionId: string;
  onCheckSaveStatus?: {
    current: (() => Promise<{
      hasData: boolean;
      isValid: boolean;
      missingItems: string[];
    }>) | null
  };
}

export default function ProjectPlanningSection({
  isEditMode,
  sessionId,
  onCheckSaveStatus
}: ProjectPlanningSectionProps) {
  // 범용 배치 핸들러들
  const basicInfoHandler = useBatchDataHandler({
    apiEndpoint: '/api/time-management/project-basic-info/batch',
    sessionId,
    defaultItem: createDefaultProjectBasicInfo,
    modelName: 'ProjectBasicInfo',
    validate: validateProjectBasicInfo,
    loadData: projectBasicInfoApi.getAll
  });

  const projectGoalHandler = useBatchDataHandler({
    apiEndpoint: '/api/time-management/project-goals/batch',
    sessionId,
    defaultItem: createDefaultProjectGoal,
    modelName: 'ProjectGoal',
    validate: validateProjectGoals,
    loadData: projectGoalsApi.getAll
  });

  const studyPlanHandler = useBatchDataHandler({
    apiEndpoint: '/api/time-management/study-plans/batch',
    sessionId,
    defaultItem: createDefaultStudyPlan,
    modelName: 'StudyPlan',
    validate: validateStudyPlans,
    loadData: studyPlansApi.getAll
  });

  const otherPlanHandler = useBatchDataHandler({
    apiEndpoint: '/api/time-management/other-plans/batch',
    sessionId,
    defaultItem: createDefaultOtherPlan,
    modelName: 'OtherPlan',
    validate: validateOtherPlans,
    loadData: otherPlansApi.getAll
  });

  // StudyStatusSection처럼 자동 생성하지 않음 - 사용자가 직접 추가


  // 저장 상태 체크 함수
  const checkSaveStatus = useCallback(async () => {
    const basicValidation = await basicInfoHandler.checkSaveStatus();
    const goalValidation = await projectGoalHandler.checkSaveStatus();
    const studyValidation = await studyPlanHandler.checkSaveStatus();
    const otherValidation = await otherPlanHandler.checkSaveStatus();

    const missingItems: string[] = [];
    if (!basicValidation.hasData) missingItems.push('프로젝트 기본 정보');
    if (!goalValidation.hasData) missingItems.push('프로젝트 목표');
    if (!studyValidation.hasData) missingItems.push('학습 계획');
    // 기타 계획은 선택사항이므로 체크하지 않음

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
  }, [basicInfoHandler, projectGoalHandler, studyPlanHandler, otherPlanHandler]);

  // 체크 함수를 상위 컴포넌트에 전달
  useEffect(() => {
    if (onCheckSaveStatus) {
      onCheckSaveStatus.current = checkSaveStatus;
    }
  }, [checkSaveStatus, onCheckSaveStatus]);


  return (
    <div className="space-y-6">
      {/* 활동 목표 및 방법 안내 카드 */}
      <Card>
        <CardContent className="pt-6 space-y-4">
          {/* 활동목표 섹션 */}
          <div>
            <h4 className="font-semibold text-gray-800 mb-2">활동목표</h4>
            <div className="bg-purple-50 p-4 rounded-lg">
              <p className="text-sm text-gray-700 leading-relaxed">
                ① 구체적이고 실행 가능한 프로젝트 계획을 수립하여 학습 목표 달성을 위한 체계적인 접근이 가능하다.
              </p>
              <p className="text-sm text-gray-700 leading-relaxed mt-2">
                ② 학습과 기타 활동을 통합적으로 계획하여 균형 잡힌 시간 관리와 목표 달성을 실현할 수 있다.
              </p>
            </div>
          </div>
          {/* 활동방법 섹션 */}
          <div>
            <h4 className="font-semibold text-gray-800 mb-2">활동방법</h4>
            <div className="bg-pink-50 p-4 rounded-lg">
              <p className="text-sm text-gray-700">
                프로젝트명, 목표, 전략을 명확히 정의하고, 학습 내용과 기타 계획을 구체적으로 작성하여 실행 가능한 계획을 수립한다.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 기본 프로젝트 정보 섹션 */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-purple-500 text-white">
                <Target className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-semibold">프로젝트 기본 정보</h3>
                <p className="text-sm text-gray-500 font-normal">프로젝트의 핵심 정보를 설정합니다</p>
              </div>
            </CardTitle>
            <div className="flex items-center space-x-3">
              {/* 기본 정보 추가 버튼 */}
              {isEditMode && basicInfoHandler.data.length === 0 && (
                <Button
                  onClick={basicInfoHandler.addItem}
                  disabled={basicInfoHandler.isSaving}
                  className="flex items-center space-x-2 bg-purple-600 hover:bg-purple-700"
                  size="sm"
                >
                  <Plus className="h-4 w-4" />
                  <span>기본 정보 추가</span>
                </Button>
              )}

              {/* 저장 버튼 (기본 정보 + 목표 함께 저장) */}
              {isEditMode && basicInfoHandler.data.length > 0 && (
                <Button
                  onClick={async () => {
                    try {
                      // 기본 정보와 목표를 함께 저장
                      await Promise.all([
                        basicInfoHandler.saveAll(),
                        projectGoalHandler.saveAll()
                      ]);
                    } catch (error) {
                      console.error('저장 실패:', error);
                    }
                  }}
                  disabled={basicInfoHandler.isSaving || projectGoalHandler.isSaving}
                  variant="outline"
                  size="sm"
                  className="flex items-center space-x-2"
                >
                  {(basicInfoHandler.isSaving || projectGoalHandler.isSaving) ? (
                    <div className="animate-spin rounded-full h-4 w-4 border border-blue-600 border-t-transparent" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  <span>{(basicInfoHandler.isSaving || projectGoalHandler.isSaving) ? '저장 중...' : '저장'}</span>
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* 프로젝트 기본 정보 */}
          {basicInfoHandler.data.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              {isEditMode ? '기본 정보 추가 버튼을 클릭하여 프로젝트 정보를 추가하세요.' : '등록된 프로젝트 정보가 없습니다.'}
            </div>
          ) : (
            <ProjectBasicInfoForm
              data={basicInfoHandler.data}
              isEditMode={isEditMode}
              onUpdate={basicInfoHandler.updateItem}
            />
          )}

          {/* 프로젝트 목표 - 기본 정보와 독립적으로 표시 */}
          <ProjectGoalTable
            data={projectGoalHandler.data}
            isEditMode={isEditMode}
            onUpdate={projectGoalHandler.updateItem}
            onDelete={projectGoalHandler.deleteItem}
            onAdd={projectGoalHandler.addItem}
          />
        </CardContent>
      </Card>

      {/* 학습 계획 섹션 */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-blue-500 text-white">
                <BookOpen className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-semibold">학습 계획</h3>
                <p className="text-sm text-gray-500 font-normal">구체적인 학습 내용과 자원을 계획합니다</p>
              </div>
            </CardTitle>
            
            <div className="flex items-center space-x-3">
              {/* 저장 버튼 */}
              {isEditMode && (
                <Button
                  onClick={studyPlanHandler.saveAll}
                  disabled={studyPlanHandler.isSaving}
                  variant="outline"
                  size="sm"
                  className="flex items-center space-x-2"
                >
                  {studyPlanHandler.isSaving ? (
                    <div className="animate-spin rounded-full h-4 w-4 border border-blue-600 border-t-transparent" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  <span>{studyPlanHandler.isSaving ? '저장 중...' : '저장'}</span>
                </Button>
              )}

              {/* 학습 계획 추가 버튼 */}
              {isEditMode && (
                <Button
                  onClick={studyPlanHandler.addItem}
                  className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700"
                  size="sm"
                >
                  <Plus className="h-4 w-4" />
                  <span>학습 계획 추가</span>
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <StudyPlanTable
            data={studyPlanHandler.data}
            projectGoals={projectGoalHandler.data}
            isEditMode={isEditMode}
            onUpdate={studyPlanHandler.updateItem}
            onDelete={studyPlanHandler.deleteItem}
          />
        </CardContent>
      </Card>

      {/* 기타 계획 섹션 */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-pink-500 text-white">
                <Calendar className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-semibold">그밖에 계획</h3>
                <p className="text-sm text-gray-500 font-normal">공부 외의 다른 계획들을 관리합니다</p>
              </div>
            </CardTitle>
            
            <div className="flex items-center space-x-3">
              {/* 저장 버튼 */}
              {isEditMode && (
                <Button
                  onClick={otherPlanHandler.saveAll}
                  disabled={otherPlanHandler.isSaving}
                  variant="outline"
                  size="sm"
                  className="flex items-center space-x-2"
                >
                  {otherPlanHandler.isSaving ? (
                    <div className="animate-spin rounded-full h-4 w-4 border border-blue-600 border-t-transparent" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  <span>{otherPlanHandler.isSaving ? '저장 중...' : '저장'}</span>
                </Button>
              )}

              {/* 기타 계획 추가 버튼 */}
              {isEditMode && (
                <Button
                  onClick={otherPlanHandler.addItem}
                  className="flex items-center space-x-2 bg-pink-600 hover:bg-pink-700"
                  size="sm"
                >
                  <Plus className="h-4 w-4" />
                  <span>기타 계획 추가</span>
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <OtherPlanTable
            data={otherPlanHandler.data}
            isEditMode={isEditMode}
            onUpdate={otherPlanHandler.updateItem}
            onDelete={otherPlanHandler.deleteItem}
          />
        </CardContent>
      </Card>
    </div>
  );
}