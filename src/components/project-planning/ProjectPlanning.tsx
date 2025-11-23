'use client';

// React 훅과 UI 컴포넌트 import
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  Edit,
  Eye,
  Plus,
  Save,
  Target,
  Trash2
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import { projectPlansApi, type StudyPlan as StudyPlanType, type OtherPlan as OtherPlanType, type ProjectGoal as ProjectGoalType } from '@/lib/api/project-planning';
import OtherPlanTable from './OtherPlanTable';
import StudyPlanTable from './StudyPlanTable';

/**
 * 학습 계획 데이터 구조
 */
interface StudyPlan extends StudyPlanType { }

interface ProjectGoalItem extends ProjectGoalType { }

/**
 * 기타 계획 데이터 구조
 */
interface OtherPlan extends OtherPlanType { }

/**
 * 프로젝트 계획 데이터 구조
 * @interface ProjectPlan
 * @property {string} id - 고유 식별자
 * @property {string} projectName - 프로젝트명
 * @property {string} projectGoal - 프로젝트 목표
 * @property {string} strategy - 이번 계획의 전략
 */
interface ProjectPlan {
  id: string;
  projectName: string;
  projectGoal: string;
  strategy: string;
}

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

  // 프로젝트 기본 정보 상태
  const [projectPlan, setProjectPlan] = useState<ProjectPlan>({
    id: '1',
    projectName: '',
    projectGoal: '',
    strategy: ''
  });

  // 학습 프로젝트 계획 상태
  const [projectGoals, setProjectGoals] = useState<ProjectGoalItem[]>([]);

  // 학습 계획 목록 상태
  const [studyPlans, setStudyPlans] = useState<StudyPlan[]>([]);

  // 기타 계획 목록 상태
  const [otherPlans, setOtherPlans] = useState<OtherPlan[]>([]);

  // View/Edit 모드 상태 관리
  const [isEditMode, setIsEditMode] = useState(true); // 기본적으로 편집 모드로 시작

  // 로딩 상태
  const [isLoading, setIsLoading] = useState(false);

  // 라우터 객체
  const router = useRouter();

  // 컴포넌트 마운트시 데이터 로드
  useEffect(() => {
    if (activeSessionId) {
      loadProjectPlan();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSessionId]);

  /**
   * 프로젝트 계획 데이터 로드
   */
  const loadProjectPlan = async () => {
    try {
      setIsLoading(true);
      const data = await projectPlansApi.get(activeSessionId);

      if (data) {
        setProjectPlan({
          id: data.id || '1',
          projectName: data.projectName || '',
          projectGoal: data.projectGoal || '',
          strategy: data.strategy || ''
        });
        setProjectGoals(data.projectGoals || []);
        setStudyPlans(data.studyPlans || []);
        setOtherPlans(data.otherPlans || []);
      }
    } catch (error) {
      console.error('프로젝트 계획 로드 실패:', error);
      toast.error('프로젝트 계획을 불러오는데 실패했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  // 프로젝트 목표 추가 함수
  // 새로운 빈 행을 테이블에 추가
  const handleAddProjectGoal = useCallback(() => {
    const newGoal: ProjectGoalItem = {
      id: Date.now().toString(),
      category: '',
      goal: '',
      confirmed: false
    };
    setProjectGoals(prev => [...prev, newGoal]);
  }, [])

  const handleUpdateProjectGoal = useCallback((id: string, updateGoal: Partial<ProjectGoalItem>) => {
    setProjectGoals(prev => {
      return prev.map(goal => {
        return goal.id === id ? { ...goal, ...updateGoal } : goal
      })
    })
  }, [])

  const handleDeleteProjectGoal = useCallback((id: string) => {
    if (!confirm('해당 항목을 삭제하시겠습니까?')) return;
    setProjectGoals(prev => prev.filter(goal => goal.id !== id));
  }, [])

  /**
   * 프로젝트 기본 정보 업데이트
   */
  const updateProjectPlan = useCallback((field: keyof ProjectPlan, value: string) => {
    setProjectPlan(prev => ({
      ...prev,
      [field]: value
    }));
  }, []);

  /**
   * 학습 계획 추가
   */
  const handleAddStudyPlan = useCallback(() => {
    const newPlan: StudyPlan = {
      id: Date.now().toString(),
      subject: '',
      learningContent: '',
      targetGoal: '',
      projectGoalId: undefined,
      resources: '',
      expectedHours: null,
      confirmed: false
    };
    setStudyPlans(prev => [...prev, newPlan]);
  }, []);

  /**
   * 학습 계획 수정
   */
  const handleUpdateStudyPlan = useCallback((id: string, updatedPlan: Partial<StudyPlan>) => {
    setStudyPlans(prev =>
      prev.map(plan =>
        plan.id === id ? { ...plan, ...updatedPlan } : plan
      )
    );
  }, []);

  /**
   * 학습 계획 삭제
   */
  const handleDeleteStudyPlan = useCallback((id: string) => {
    setStudyPlans(prev => prev.filter(plan => plan.id !== id));
  }, []);

  /**
   * 기타 계획 추가
   */
  const handleAddOtherPlan = useCallback(() => {
    const newPlan: OtherPlan = {
      id: Date.now().toString(),
      planContent: '',
      expectedPeriodStartDate: null,
      expectedPeriodEndDate: null,
      confirmed: false
    };
    setOtherPlans(prev => [...prev, newPlan]);
  }, []);

  /**
   * 기타 계획 수정
   */
  const handleUpdateOtherPlan = useCallback((id: string, updatedPlan: Partial<OtherPlan>) => {
    setOtherPlans(prev =>
      prev.map(plan =>
        plan.id === id ? { ...plan, ...updatedPlan } : plan
      )
    );
  }, []);

  /**
   * 기타 계획 삭제
   */
  const handleDeleteOtherPlan = useCallback((id: string) => {
    setOtherPlans(prev => prev.filter(plan => plan.id !== id));
  }, []);

  /**
   * 전체 프로젝트 계획 저장
   */
  const handleSaveProject = async () => {
    // 프로젝트 기본 정보 검증
    if (!projectPlan.projectName.trim() || !projectPlan.strategy.trim()) {
      toast.error('프로젝트명과 전략을 입력해주세요.');
      return;
    }

    // 프로젝트 목표 검증 (테이블 형태로 변경됨)
    if (projectGoals.length === 0) {
      toast.error('최소 하나의 프로젝트 목표를 추가해주세요.');
      return;
    }

    // 목표가 비어있지 않은지 검증
    const invalidGoals = projectGoals.filter(g => !g.goal.trim() || !g.category.trim());
    if (invalidGoals.length > 0) {
      toast.error('모든 목표의 카테고리와 내용을 입력해주세요.');
      return;
    }

    // 학습 계획 검증
    if (studyPlans.length === 0) {
      toast.error('최소 하나의 학습 계획을 추가해주세요.');
      return;
    }

    try {
      setIsLoading(true);

      await projectPlansApi.save({
        projectName: projectPlan.projectName,
        projectGoal: projectPlan.projectGoal,
        strategy: projectPlan.strategy,
        projectGoals,
        studyPlans,
        otherPlans,
        sessionId: activeSessionId
      });

      toast.success(`프로젝트 계획이 저장되었습니다. (목표 ${projectGoals.length}개, 학습 계획 ${studyPlans.length}개, 기타 계획 ${otherPlans.length}개)`);

      // Edit 모드 종료
      setIsEditMode(false);
    } catch (error) {
      console.error('프로젝트 계획 저장 실패:', error);
      toast.error('프로젝트 계획 저장에 실패했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * 이전 단계(과목별 공부 현황)로 이동
   */
  const handlePrevToTimeManagement = () => {
    router.push('/time-management');
  };

  /**
   * 다음 단계(고정 시간 관리)로 이동
   */
  const handleNextToFixedSchedule = () => {
    // 프로젝트 기본 정보 검증
    if (!projectPlan.projectName.trim() || !projectPlan.strategy.trim()) {
      toast.error('프로젝트명과 전략을 입력해주세요.');
      return;
    }

    // 프로젝트 목표 검증 (테이블 형태로 변경됨)
    if (projectGoals.length === 0) {
      toast.error('최소 하나의 프로젝트 목표를 추가해주세요.');
      return;
    }

    // 목표가 비어있지 않은지 검증
    const invalidGoals = projectGoals.filter(g => !g.goal.trim() || !g.category.trim());
    if (invalidGoals.length > 0) {
      toast.error('모든 목표의 카테고리와 내용을 입력해주세요.');
      return;
    }

    // 학습 계획 검증
    if (studyPlans.length === 0) {
      toast.error('최소 하나의 학습 계획을 추가해주세요.');
      return;
    }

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
            <CardTitle className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-purple-500 text-white">
                <Target className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-semibold">프로젝트 기본 정보</h3>
                <p className="text-sm text-gray-500 font-normal">프로젝트의 핵심 정보를 설정합니다</p>
              </div>
            </CardTitle>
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
                    {projectGoals.length === 0 ? (
                      // 목표가 없을 때 표시할 메시지
                      <tr>
                        <td colSpan={isEditMode ? 4 : 3} className="px-4 py-8 text-center text-gray-500">
                          {isEditMode ? '목표 추가 버튼을 클릭하여 프로젝트 목표를 추가하세요.' : '등록된 목표가 없습니다.'}
                        </td>
                      </tr>
                    ) : (
                      // 목표 목록 렌더링
                      projectGoals.map((goal) => (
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
                              <span className="text-sm text-gray-900">{goal.category || '-'}</span>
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
                              <span className="text-sm text-gray-900">{goal.goal || '-'}</span>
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
                                onClick={() => handleDeleteProjectGoal(goal.id)}
                                size="sm"
                                className="bg-secondary-600 hover:bg-secondary-700 !p-1.5 min-[1325px]:!p-2"
                              >
                                <Trash2 className="!h-2 min-[1325px]:!h-3 !w-2 min-[1325px]:!w-3" />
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
              {projectGoals.length > 0 && (
                <div className="text-sm text-gray-500 text-right">
                  총 {projectGoals.length}개의 목표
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
              <CardTitle className="flex items-center space-x-3">
                <div className="p-2 rounded-lg bg-blue-500 text-white">
                  <BookOpen className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold">학습 계획</h3>
                  <p className="text-sm text-gray-500 font-normal">구체적인 학습 내용과 자원을 계획합니다</p>
                </div>
              </CardTitle>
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
              data={studyPlans}
              projectGoals={projectGoals}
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
              <CardTitle className="flex items-center space-x-3">
                <div className="p-2 rounded-lg bg-pink-500 text-white">
                  <Calendar className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold">그 밖의 계획</h3>
                  <p className="text-sm text-gray-500 font-normal">공부 외의 다른 계획들을 관리합니다</p>
                </div>
              </CardTitle>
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
              data={otherPlans}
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

        {/* 중앙 저장 버튼 - Edit 모드에서만 표시 */}
        {isEditMode && (
          <Button
            onClick={handleSaveProject}
            disabled={isLoading}
            className="flex items-center space-x-2 bg-purple-600 hover:bg-purple-700 disabled:bg-purple-400 px-8 py-3 text-base font-medium"
          >
            {isLoading ? (
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white" />
            ) : (
              <Save className="h-5 w-5" />
            )}
            <span>{isLoading ? '저장 중...' : '프로젝트 계획 저장하기'}</span>
          </Button>
        )}

        {/* 다음 버튼 - View 모드에서만 표시 */}
        {!isEditMode ? (
          <Button
            onClick={handleNextToFixedSchedule}
            className="flex items-center space-x-2 bg-green-600 hover:bg-green-700 px-6 py-3 text-base font-medium"
          >
            <span>고정 시간 관리</span>
            <ArrowRight className="h-5 w-5" />
          </Button>
        ) : (
          // Edit 모드일 때는 빈 공간으로 유지 (레이아웃 균형을 위해)
          <div className="w-[160px]" />
        )}
      </div>
    </div>
  );
}