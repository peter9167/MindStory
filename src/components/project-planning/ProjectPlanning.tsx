'use client';

// React 훅과 UI 컴포넌트 import
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { AutoSaveIndicator } from '@/components/ui/auto-save-indicator';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  Edit,
  Eye,
  Plus,
  Target,
  Trash2
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useCallback, useEffect } from 'react';
import { toast } from 'sonner';
import { v4 as uuidv4 } from 'uuid';
import {
  projectBasicInfoApi,
  projectGoalsApi,
  studyPlansApi,
  otherPlansApi,
  loadAllProjectPlanningData,
  createDefaultProjectBasicInfo,
  createDefaultProjectGoal,
  createDefaultStudyPlan,
  createDefaultOtherPlan,
  validateProjectBasicInfo,
  validateProjectGoals,
  validateStudyPlans,
  type ProjectBasicInfo,
  type ProjectGoal as ProjectGoalType,
  type StudyPlan as StudyPlanType,
  type OtherPlan as OtherPlanType
} from '@/lib/api/project-planning';
import { useAutoSave } from '@/hooks/useAutoSave';
import OtherPlanTable from './OtherPlanTable';
import StudyPlanTable from './StudyPlanTable';

/**
 * 타입 별칭
 */
type StudyPlan = StudyPlanType;
type ProjectGoal = ProjectGoalType;
type OtherPlan = OtherPlanType;

/**
 * 프로젝트 계획 메인 컴포넌트
 * 
 * 기능:
 * - 개인 학습자의 프로젝트 계획을 체계적으로 수립
 * - 학습 계획과 기타 계획을 분리하여 관리
 * - 각 항목별 확인 체크박스로 계획 완성도 추적
 * - 시간관리에서 이어지는 더 구체적인 계획 수립
 * 
 * 주요 상태:
 * - projectPlan: 프로젝트 계획 데이터
 * - isEditMode: 편집/보기 모드 전환
 * 
 * 특징:
 * - 학습 계획과 기타 계획 섹션으로 구분
 * - 각 섹션별 확인 체크박스
 * - 직관적인 폼 인터페이스
 */
interface ProjectPlanningProps {
  sessionId?: string;
}

export default function ProjectPlanning({ sessionId }: ProjectPlanningProps = {}) {
  // sessionId prop으로 받기 (기본값: 'default')
  const activeSessionId = sessionId || 'default';

  // ProjectPlan ID 상태 (모든 하위 테이블이 공유)
  const [projectPlanId, setProjectPlanId] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);

  // View/Edit 모드 상태 관리
  const [isEditMode, setIsEditMode] = useState(true);

  // 라우터 객체
  const router = useRouter();

  // useAutoSave 훅 4개 (프로젝트 기본 정보, 목표, 학습 계획, 기타 계획)
  // skipInitialLoad: true - 통합 로드 후 setInitialData로 데이터 주입
  const basicInfoHandler = useAutoSave<ProjectBasicInfo>({
    sessionId: activeSessionId,
    parentId: projectPlanId,
    defaultItem: createDefaultProjectBasicInfo,
    validate: validateProjectBasicInfo,
    loadData: (sid) => projectBasicInfoApi.getAll(sid, projectPlanId),
    saveData: (sid, data) => projectBasicInfoApi.saveAll(sid, data, projectPlanId),
    debounceMs: 1000,
    skipInitialLoad: true,
  });

  const goalsHandler = useAutoSave<ProjectGoal>({
    sessionId: activeSessionId,
    parentId: projectPlanId,
    defaultItem: createDefaultProjectGoal,
    validate: validateProjectGoals,
    loadData: (sid) => projectGoalsApi.getAll(sid, projectPlanId),
    saveData: (sid, data) => projectGoalsApi.saveAll(sid, data, projectPlanId),
    debounceMs: 1000,
    skipInitialLoad: true,
  });

  const studyPlansHandler = useAutoSave<StudyPlan>({
    sessionId: activeSessionId,
    parentId: projectPlanId,
    defaultItem: createDefaultStudyPlan,
    validate: validateStudyPlans,
    loadData: (sid) => studyPlansApi.getAll(sid, projectPlanId),
    saveData: (sid, data) => studyPlansApi.saveAll(sid, data, projectPlanId),
    debounceMs: 1000,
    skipInitialLoad: true,
  });

  const otherPlansHandler = useAutoSave<OtherPlan>({
    sessionId: activeSessionId,
    parentId: projectPlanId,
    defaultItem: createDefaultOtherPlan,
    validate: () => ({ hasData: true, isValid: true, missingItems: [] }),
    loadData: (sid) => otherPlansApi.getAll(sid, projectPlanId),
    saveData: (sid, data) => otherPlansApi.saveAll(sid, data, projectPlanId),
    debounceMs: 1000,
    skipInitialLoad: true,
  });

  // 컴포넌트 마운트 시 모든 데이터를 한 번에 로드
  useEffect(() => {
    const loadAllData = async () => {
      console.log('[ProjectPlanning] 통합 데이터 로드 시작:', {
        activeSessionId,
        timestamp: new Date().toISOString()
      });

      try {
        setIsInitializing(true);

        // 한 번의 API 호출로 모든 데이터 로드
        const allData = await loadAllProjectPlanningData(activeSessionId);
        console.log('[ProjectPlanning] 통합 데이터 로드 완료:', allData);

        // projectPlanId 설정
        if (allData.projectPlanId) {
          setProjectPlanId(allData.projectPlanId);
        } else {
          // 없으면 새로 생성
          const newId = uuidv4();
          console.log('[ProjectPlanning] 새 ProjectPlan 생성 요청:', newId);

          const createResponse = await fetch('/api/time-management/project-plans', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
              sessionId: activeSessionId,
              data: {
                id: newId,
                projectName: '',
                strategy: ''
              }
            })
          });

          if (!createResponse.ok) {
            throw new Error('Failed to create project plan');
          }

          // 서버가 반환한 실제 ID 사용 (기존 데이터가 있으면 기존 ID 반환됨)
          const responseData = await createResponse.json();
          const actualId = responseData.data?.id || newId;
          console.log('[ProjectPlanning] 서버 반환 ID:', actualId);

          setProjectPlanId(actualId);

          // 새로 생성된 경우 빈 데이터로 초기화
          basicInfoHandler.setInitialData([{ id: actualId, projectName: '', strategy: '' }]);
          goalsHandler.setInitialData([]);
          studyPlansHandler.setInitialData([]);
          otherPlansHandler.setInitialData([]);
          return;
        }

        // 각 handler에 데이터 주입
        if (allData.basicInfo) {
          basicInfoHandler.setInitialData([allData.basicInfo]);
        } else {
          basicInfoHandler.setInitialData([]);
        }
        goalsHandler.setInitialData(allData.projectGoals);
        studyPlansHandler.setInitialData(allData.studyPlans);
        otherPlansHandler.setInitialData(allData.otherPlans);

      } catch (error) {
        console.error('[ProjectPlanning] 데이터 로드 실패:', error);
        toast.error('프로젝트 계획을 불러오는데 실패했습니다.');
      } finally {
        setIsInitializing(false);
        console.log('[ProjectPlanning] 통합 데이터 로드 완료');
      }
    };

    loadAllData();
  }, [activeSessionId]);

  // 기본 정보 데이터 (배열의 첫 번째 항목)
  const projectPlan = basicInfoHandler.data[0] || createDefaultProjectBasicInfo();

  // 프로젝트 목표 CRUD 핸들러
  const handleAddProjectGoal = useCallback(() => {
    goalsHandler.addItem();
  }, [goalsHandler]);

  const handleUpdateProjectGoal = useCallback((id: string, updateGoal: Partial<ProjectGoal>) => {
    goalsHandler.updateItem(id, updateGoal);
  }, [goalsHandler]);

  const handleDeleteProjectGoal = useCallback((id: string) => {
    if (!confirm('해당 항목을 삭제하시겠습니까?')) return;
    goalsHandler.deleteItem(id);
  }, [goalsHandler]);

  /**
   * 프로젝트 기본 정보 업데이트
   */
  const updateProjectPlan = useCallback((field: keyof ProjectBasicInfo, value: string) => {
    const currentId = basicInfoHandler.data[0]?.id;
    if (currentId) {
      basicInfoHandler.updateItem(currentId, { [field]: value });
    }
  }, [basicInfoHandler]);

  /**
   * 학습 계획 CRUD 핸들러
   */
  const handleAddStudyPlan = useCallback(() => {
    studyPlansHandler.addItem();
  }, [studyPlansHandler]);

  const handleUpdateStudyPlan = useCallback((id: string, updatedPlan: Partial<StudyPlan>) => {
    studyPlansHandler.updateItem(id, updatedPlan);
  }, [studyPlansHandler]);

  const handleDeleteStudyPlan = useCallback((id: string) => {
    studyPlansHandler.deleteItem(id);
  }, [studyPlansHandler]);

  /**
   * 기타 계획 CRUD 핸들러
   */
  const handleAddOtherPlan = useCallback(() => {
    otherPlansHandler.addItem();
  }, [otherPlansHandler]);

  const handleUpdateOtherPlan = useCallback((id: string, updatedPlan: Partial<OtherPlan>) => {
    otherPlansHandler.updateItem(id, updatedPlan);
  }, [otherPlansHandler]);

  const handleDeleteOtherPlan = useCallback((id: string) => {
    otherPlansHandler.deleteItem(id);
  }, [otherPlansHandler]);

  /**
   * 이전 단계(과목별 공부 현황)로 이동
   */
  const handlePrevToTimeManagement = () => {
    router.push('/time-management');
  };

  /**
   * 다음 단계(고정 시간 관리)로 이동 (완료 버튼)
   */
  const handleNextToFixedSchedule = () => {
    // 검증 실행
    const basicValidation = validateProjectBasicInfo(basicInfoHandler.data);
    const goalsValidation = validateProjectGoals(goalsHandler.data);
    const studyPlansValidation = validateStudyPlans(studyPlansHandler.data);

    // 모든 검증 결과 수집
    const allMissingItems = [
      ...basicValidation.missingItems,
      ...goalsValidation.missingItems,
      ...studyPlansValidation.missingItems,
    ];

    // 검증 실패 시 에러 표시
    if (allMissingItems.length > 0) {
      toast.error('필수 항목을 모두 입력해주세요:\n' + allMissingItems.join('\n'));
      return;
    }

    // 검증 성공 시 다음 페이지로 이동
    router.push('/fixed-schedule');
  };

  return (
    <div className="container mx-auto px-4 py-8">
      {/* 페이지 헤더 섹션 */}
      <div className="text-center mb-8">
        <Badge variant="outline" className="mb-4">
          시간관리
        </Badge>
        <div className="flex items-center justify-center mb-4 space-x-4">
          <h1 className="text-3xl font-bold text-gray-900">
            프로젝트 계획
          </h1>
          {/* View/Edit 토글 버튼 */}
          <Button
            onClick={() => setIsEditMode(!isEditMode)}
            variant="outline"
            size="sm"
            className="flex items-center space-x-2"
          >
            {isEditMode ? (
              <>
                <Eye className="h-4 w-4" />
                <span>View</span>
              </>
            ) : (
              <>
                <Edit className="h-4 w-4" />
                <span>Edit</span>
              </>
            )}
          </Button>
        </div>
        <p className="text-gray-600 max-w-2xl mx-auto">
          체계적인 프로젝트 계획을 통해 학습 목표를 구체화하고 실행 가능한 전략을 수립하세요.
        </p>
      </div>

      {/* 활동 목표 및 방법 안내 카드 */}
      <Card className="mb-8">
        <CardContent className="space-y-4">
          {/* 활동목표 섹션 */}
          <div>
            <h4 className="font-semibold text-gray-800 mb-2">활동목표</h4>
            <div className="bg-purple-50 p-4 rounded-lg border border-border">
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
            <div className="bg-pink-50 p-4 rounded-lg border border-border">
              <p className="text-sm text-gray-700">
                프로젝트명, 목표, 전략을 명확히 정의하고, 학습 내용과 기타 계획을 구체적으로 작성하여 실행 가능한 계획을 수립한다.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-8">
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
              <AutoSaveIndicator
                isSaving={basicInfoHandler.isSaving}
                lastSaved={basicInfoHandler.lastSaved}
              />
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* 프로젝트명 */}
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-purple-500 rounded-full" />
                <h4 className="font-medium text-gray-800">프로젝트명</h4>
              </div>
              {isEditMode ? (
                <Input
                  placeholder="예: 수학 실력 향상 프로젝트"
                  value={projectPlan.projectName}
                  onChange={(e) => updateProjectPlan('projectName', e.target.value)}
                />
              ) : (
                <div className="p-3 bg-gray-50 rounded-md border text-sm text-gray-700">
                  {projectPlan.projectName || '입력되지 않았습니다.'}
                </div>
              )}
            </div>

            {/* 프로젝트 목표 - 테이블 형태 */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full" />
                  <h4 className="font-medium text-gray-800">프로젝트 목표</h4>
                  <AutoSaveIndicator
                    isSaving={goalsHandler.isSaving}
                    lastSaved={goalsHandler.lastSaved}
                  />
                </div>
                {/* 편집 모드에서만 목표 추가 버튼 표시 */}
                {isEditMode && (
                  <Button
                    onClick={handleAddProjectGoal}
                    size="sm"
                    variant="outline"
                    className="flex items-center space-x-1"
                  >
                    <Plus className="h-3 w-3" />
                    <span>목표 추가</span>
                  </Button>
                )}
              </div>

              {/* 테이블 컨테이너 */}
              <div className="border rounded-lg overflow-hidden">
                <table className="w-full">
                  {/* 테이블 헤더 */}
                  <thead className="bg-gray-50 border-b">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        카테고리
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        목표
                      </th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                        확인
                      </th>
                      {isEditMode && (
                        <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                          작업
                        </th>
                      )}
                    </tr>
                  </thead>

                  {/* 테이블 바디 */}
                  <tbody className="bg-white divide-y divide-gray-200">
                    {goalsHandler.data.length === 0 ? (
                      // 목표가 없을 때 표시할 메시지
                      <tr>
                        <td colSpan={isEditMode ? 4 : 3} className="px-4 py-8 text-center text-gray-500">
                          {isEditMode ? '목표 추가 버튼을 클릭하여 프로젝트 목표를 추가하세요.' : '등록된 목표가 없습니다.'}
                        </td>
                      </tr>
                    ) : (
                      // 목표 목록 렌더링
                      goalsHandler.data.map((goal) => (
                        <tr key={goal.id} className="hover:bg-gray-50">
                          {/* 카테고리 컬럼 */}
                          <td className="px-4 py-3">
                            {isEditMode ? (
                              <Input
                                value={goal.category}
                                onChange={(e) => handleUpdateProjectGoal(goal.id, { category: e.target.value })}
                                placeholder="학습"
                                className="w-full h-8"
                              />
                            ) : (
                              <span className="text-sm text-gray-900 break-all">{goal.category || '-'}</span>
                            )}
                          </td>

                          {/* 목표 컬럼 */}
                          <td className="px-4 py-3">
                            {isEditMode ? (
                              <Input
                                value={goal.goal}
                                onChange={(e) => handleUpdateProjectGoal(goal.id, { goal: e.target.value })}
                                placeholder="구체적인 목표 입력"
                                className="w-full h-8"
                              />
                            ) : (
                              <span className="text-sm text-gray-900 break-all">{goal.goal || '-'}</span>
                            )}
                          </td>

                          {/* 확인 체크박스 컬럼 */}
                          <td className="px-4 py-3 text-center">
                            <input
                              type="checkbox"
                              checked={goal.confirmed}
                              onChange={(e) => handleUpdateProjectGoal(goal.id, { confirmed: e.target.checked })}
                              disabled={!isEditMode}
                              className="h-4 w-4 text-purple-600 focus:ring-purple-500 border-gray-300 rounded"
                            />
                          </td>

                          {/* 삭제 버튼 컬럼 (편집 모드에서만) */}
                          {isEditMode && (
                            <td className="px-4 py-3 text-center">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDeleteProjectGoal(goal.id)}
                                className="text-secondary-600 hover:text-secondary-700 hover:bg-secondary-50 h-9 w-9 p-0"
                                title="삭제"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </td>
                          )}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* 목표 개수 표시 */}
              {goalsHandler.data.length > 0 && (
                <div className="text-sm text-gray-500 text-right">
                  총 {goalsHandler.data.length}개의 목표
                </div>
              )}
            </div>

            {/* 이번 계획의 전략 */}
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-orange-500 rounded-full" />
                <h4 className="font-medium text-gray-800">이번 계획의 전략</h4>
              </div>
              {isEditMode ? (
                <Textarea
                  placeholder="목표 달성을 위한 구체적인 전략과 접근 방법을 작성하세요..."
                  value={projectPlan.strategy}
                  onChange={(e) => updateProjectPlan('strategy', e.target.value)}
                  className="min-h-[100px] resize-none"
                />
              ) : (
                <div className="min-h-[100px] p-3 bg-gray-50 rounded-md border text-sm text-gray-700 whitespace-pre-wrap">
                  {projectPlan.strategy || '입력되지 않았습니다.'}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* 학습 계획 섹션 */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <CardTitle className="flex items-center space-x-3">
                  <div className="p-2 rounded-lg bg-blue-500 text-white">
                    <BookOpen className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold">학습 계획</h3>
                    <p className="text-sm text-gray-500 font-normal">구체적인 학습 내용과 자원을 계획합니다</p>
                  </div>
                </CardTitle>
                <AutoSaveIndicator
                  isSaving={studyPlansHandler.isSaving}
                  lastSaved={studyPlansHandler.lastSaved}
                />
              </div>
              {/* 학습 계획 추가 버튼 */}
              {isEditMode && (
                <Button
                  onClick={handleAddStudyPlan}
                  className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700"
                  size="sm"
                >
                  <Plus className="h-4 w-4" />
                  <span>학습 계획 추가</span>
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <StudyPlanTable
              data={studyPlansHandler.data}
              projectGoals={goalsHandler.data}
              isEditMode={isEditMode}
              onUpdate={handleUpdateStudyPlan}
              onDelete={handleDeleteStudyPlan}
            />
          </CardContent>
        </Card>

        {/* 기타 계획 섹션 */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <CardTitle className="flex items-center space-x-3">
                  <div className="p-2 rounded-lg bg-pink-500 text-white">
                    <Calendar className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold">그 밖의 계획</h3>
                    <p className="text-sm text-gray-500 font-normal">공부 외의 다른 계획들을 관리합니다</p>
                  </div>
                </CardTitle>
                <AutoSaveIndicator
                  isSaving={otherPlansHandler.isSaving}
                  lastSaved={otherPlansHandler.lastSaved}
                />
              </div>
              {/* 기타 계획 추가 버튼 */}
              {isEditMode && (
                <Button
                  onClick={handleAddOtherPlan}
                  className="flex items-center space-x-2 bg-pink-600 hover:bg-pink-700"
                  size="sm"
                >
                  <Plus className="h-4 w-4" />
                  <span>기타 계획 추가</span>
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <OtherPlanTable
              data={otherPlansHandler.data}
              isEditMode={isEditMode}
              onUpdate={handleUpdateOtherPlan}
              onDelete={handleDeleteOtherPlan}
            />
          </CardContent>
        </Card>
      </div>

      {/* 페이지 하단 버튼들 */}
      <div className="flex justify-between items-center mt-8">
        {/* 이전 버튼 */}
        <Button
          onClick={handlePrevToTimeManagement}
          variant="outline"
          className="flex items-center space-x-2 px-6 py-3 text-base font-medium"
        >
          <ArrowLeft className="h-5 w-5" />
          <span>과목별 공부 현황</span>
        </Button>

        {/* 다음 버튼 (완료 버튼) */}
        <Button
          onClick={handleNextToFixedSchedule}
          className="flex items-center space-x-2 bg-green-600 hover:bg-green-700 px-6 py-3 text-base font-medium"
        >
          <span>고정 시간 관리</span>
          <ArrowRight className="h-5 w-5" />
        </Button>
      </div>
    </div>
  );
}