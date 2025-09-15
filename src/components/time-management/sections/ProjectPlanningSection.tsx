'use client';

// React 훅과 UI 컴포넌트 import
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  BookOpen,
  Calendar,
  Plus,
  Target,
  Trash2,
  Save
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { projectPlansApi } from '@/lib/api/time-management';
import OtherPlanTable from '../../project-planning/OtherPlanTable';
import StudyPlanTable from '../../project-planning/StudyPlanTable';

/**
 * 학습 계획 데이터 구조
 * @interface StudyPlan
 * @property {string} id - 고유 식별자
 * @property {string} subject - 과목
 * @property {string} learningContent - 학습 내용
 * @property {string} targetGoal - 도달 목표
 * @property {string} resources - 활용 자원
 * @property {number} expectedHours - 예상 시간 (시간)
 * @property {boolean} confirmed - 확인 여부
 */
interface StudyPlan {
  id: string;
  subject: string;
  learningContent: string;
  targetGoal: string;
  resources: string;
  expectedHours: number;
  confirmed: boolean;
}

interface ProjectGoalItem {
  id: string;
  category: string;
  goal: string;
  confirmed: boolean;
}

/**
 * 기타 계획 데이터 구조
 * @interface OtherPlan
 * @property {string} id - 고유 식별자
 * @property {string} planContent - 계획 내용
 * @property {Date | null} expectedPeriodStartDate - 예상 시작일
 * @property {Date | null} expectedPeriodEndDate - 예상 종료일
 * @property {boolean} confirmed - 확인 여부
 */
interface OtherPlan {
  id: string;
  planContent: string;
  expectedPeriodStartDate: Date | null;
  expectedPeriodEndDate: Date | null;
  confirmed: boolean;
}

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
  strategy: string;
}

interface ProjectPlanningData {
  projectPlan: ProjectPlan;
  projectGoals: ProjectGoalItem[];
  studyPlans: StudyPlan[];
  otherPlans: OtherPlan[];
}

interface ProjectPlanningSectionProps {
  isEditMode: boolean;
  onDataChange: (data: ProjectPlanningData) => void;
  sessionId: string;
  onManualSave?: () => Promise<void>;
  isSaving?: boolean;
}

/**
 * 프로젝트 계획 섹션 컴포넌트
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
export default function ProjectPlanningSection({ 
  isEditMode, 
  onDataChange,
  sessionId,
  onManualSave,
  isSaving = false
}: ProjectPlanningSectionProps) {
  // 프로젝트 기본 정보 상태
  const [projectPlan, setProjectPlan] = useState<ProjectPlan>({
    id: '1',
    projectName: '',
    strategy: ''
  });

  // 학습 프로젝트 계획 상태
  const [projectGoals, setProjectGoals] = useState<ProjectGoalItem[]>([]);

  // 학습 계획 목록 상태
  const [studyPlans, setStudyPlans] = useState<StudyPlan[]>([]);

  // 기타 계획 목록 상태
  const [otherPlans, setOtherPlans] = useState<OtherPlan[]>([]);

  // 로딩 상태
  const [isLoading, setIsLoading] = useState(false);

  // 섹션별 저장 상태
  const [sectionSaving, setSectionSaving] = useState({
    basicInfo: false,
    studyPlans: false,
    otherPlans: false
  });
  

  // 전체 데이터 결합
  const allData = {
    projectPlan,
    projectGoals,
    studyPlans,
    otherPlans
  };


  // 컴포넌트 마운트시 데이터 로드
  useEffect(() => {
    loadProjectPlan();
  }, []);

  // 데이터 변경 시 부모에게 알림 (초기 로딩 제외)
  useEffect(() => {
    onDataChange(allData);
  }, [projectPlan, projectGoals, studyPlans, otherPlans]); // onDataChange 제거하여 의존성 순환 방지

  /**
   * 프로젝트 계획 데이터 로드
   */
  const loadProjectPlan = async () => {
    try {
      setIsLoading(true);
      console.log('[ProjectPlanningSection] 데이터 로드 시작 - sessionId:', sessionId);
      const data = await projectPlansApi.get(sessionId);
      console.log('[ProjectPlanningSection] API 응답 데이터:', data);
      
      if (data) {
        setProjectPlan({
          id: data.id || '1',
          projectName: data.projectName || '',
          strategy: data.strategy || ''
        });
        setProjectGoals(data.projectGoals || []);
        setStudyPlans(data.studyPlans || []);
        setOtherPlans(data.otherPlans || []);
        console.log('[ProjectPlanningSection] 상태 업데이트 완료:', {
          projectName: data.projectName,
          projectGoals: data.projectGoals?.length || 0,
          studyPlans: data.studyPlans?.length || 0,
          otherPlans: data.otherPlans?.length || 0
        });
      } else {
        console.log('[ProjectPlanningSection] 빈 데이터 - 새 세션이거나 데이터가 없음');
      }
    } catch (error) {
      console.error('프로젝트 계획 로드 실패:', error);
      toast.error('프로젝트 계획을 불러오는데 실패했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * 섹션별 저장 함수
   */
  const handleSectionSave = async (section: 'basicInfo' | 'studyPlans' | 'otherPlans') => {
    setSectionSaving(prev => ({ ...prev, [section]: true }));

    try {
      let sectionData: any = {};
      let sectionName = '';

      switch (section) {
        case 'basicInfo':
          sectionData = {
            projectPlan,
            projectGoals
          };
          sectionName = '프로젝트 기본 정보';

          // 기본 정보 검증
          if (!projectPlan.projectName?.trim()) {
            toast.error('프로젝트명을 입력해주세요.');
            return;
          }
          if (!projectPlan.strategy?.trim()) {
            toast.error('이번 계획의 전략을 입력해주세요.');
            return;
          }

          // 프로젝트 목표 검증
          if (projectGoals.length === 0) {
            toast.error('최소 1개 이상의 프로젝트 목표를 추가해주세요.');
            return;
          }

          // 프로젝트 목표 내용 검증
          const invalidGoals: string[] = [];
          projectGoals.forEach((goal, index) => {
            const goalErrors: string[] = [];
            if (!goal.category?.trim()) goalErrors.push('카테고리');
            if (!goal.goal?.trim()) goalErrors.push('목표 내용');

            if (goalErrors.length > 0) {
              invalidGoals.push(`${index + 1}번째 목표: ${goalErrors.join(', ')}`);
            }
          });

          if (invalidGoals.length > 0) {
            toast.error(`다음 목표 항목을 확인해주세요: ${invalidGoals.join(', ')}`);
            return;
          }
          break;

        case 'studyPlans':
          sectionData = { studyPlans };
          sectionName = '학습 계획';

          // 학습 계획 검증
          if (studyPlans.length === 0) {
            toast.error('최소 1개 이상의 학습 계획을 추가해주세요.');
            return;
          }

          const studyPlanErrors: string[] = [];
          studyPlans.forEach((plan, index) => {
            const planErrors: string[] = [];
            if (!plan.subject?.trim()) planErrors.push('과목');
            if (!plan.learningContent?.trim()) planErrors.push('학습 내용');
            if (!plan.targetGoal?.trim()) planErrors.push('도달 목표');
            if (!plan.resources?.trim()) planErrors.push('활용 자원');
            if (!plan.expectedHours || plan.expectedHours <= 0) planErrors.push('예상 시간(0시간 이상)');

            if (planErrors.length > 0) {
              studyPlanErrors.push(`${index + 1}번째 계획: ${planErrors.join(', ')}`);
            }
          });

          if (studyPlanErrors.length > 0) {
            toast.error(`다음 항목을 확인해주세요: ${studyPlanErrors.join(', ')}`);
            return;
          }
          break;

        case 'otherPlans':
          sectionData = { otherPlans };
          sectionName = '기타 계획';

          // 기타 계획 검증 (선택사항이므로 내용이 있는 경우만 검증)
          const otherPlanErrors: string[] = [];
          otherPlans.forEach((plan, index) => {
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
                otherPlanErrors.push(`${index + 1}번째 계획: ${planErrors.join(', ')}`);
              }
            }
          });

          if (otherPlanErrors.length > 0) {
            toast.error(`다음 항목을 확인해주세요: ${otherPlanErrors.join(', ')}`);
            return;
          }
          break;
      }

      // 개별 섹션 저장 API 호출
      const response = await fetch('/api/time-management/project-planning', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          sessionId,
          section,
          data: sectionData
        }),
      });

      if (!response.ok) {
        const errorResult = await response.json();
        console.error(`${sectionName} 저장 API 에러:`, response.status, errorResult);

        // 특정 검증 에러에 대한 사용자 친화적인 메시지
        if (errorResult.error === 'PROJECT_GOALS_REQUIRED') {
          throw new Error('프로젝트 목표가 필요합니다. 최소 1개 이상의 목표를 추가해주세요.');
        } else if (errorResult.error === 'INVALID_PROJECT_GOALS') {
          const errorDetails = errorResult.details || [];
          const errorMessages = errorDetails.map((detail: any) =>
            `${detail.index + 1}번째 목표: ${detail.missingFields.join(', ')}`
          );
          throw new Error(`다음 목표 항목을 확인해주세요: ${errorMessages.join(', ')}`);
        } else {
          throw new Error(errorResult.message || `${sectionName} 저장에 실패했습니다. (${response.status})`);
        }
      }

      const result = await response.json();
      if (!result.success) {
        throw new Error(result.message || `${sectionName} 저장에 실패했습니다.`);
      }

      console.log(`✅ ${sectionName} 섹션 저장 완료`);
      toast.success(`${sectionName}이 저장되었습니다.`);

    } catch (error) {
      console.error(`섹션 저장 실패 (${section}):`, error);
      toast.error('저장에 실패했습니다.');
    } finally {
      setSectionSaving(prev => ({ ...prev, [section]: false }));
    }
  };

  /**
   * 전체 저장 함수 (기존 호환성을 위해 유지)
   */
  const handleSave = async () => {
    if (!onManualSave) return;

    try {
      await onManualSave();
    } catch (error) {
      console.error('저장 실패:', error);
    }
  };

  // 프로젝트 목표 추가 함수
  // 새로운 빈 행을 테이블에 추가
  const handleAddProjectGoal = () => {
    const newGoal: ProjectGoalItem = {
      id: Date.now().toString(),
      category: '',
      goal: '',
      confirmed: false
    };
    setProjectGoals(prev => [...prev, newGoal]);
  }

  const handleUpdateProjectGoal = (id: string, updateGoal: Partial<ProjectGoalItem>) => {
    setProjectGoals(prev => {
      return prev.map(goal => {
        return goal.id === id ? {...goal, ...updateGoal} : goal
      })
    })
  }

  const handleDeleteProjectGoal = (id: string) => {
    if (window.confirm('이 프로젝트 목표를 삭제하시겠습니까?')) {
      setProjectGoals(prev => prev.filter(goal => goal.id !== id));
      toast.success('프로젝트 목표가 삭제되었습니다.');
    }
  }

  /**
   * 프로젝트 기본 정보 업데이트
   */
  const updateProjectPlan = (field: keyof ProjectPlan, value: string) => {
    setProjectPlan(prev => ({
      ...prev,
      [field]: value
    }));
  };

  /**
   * 학습 계획 추가
   */
  const handleAddStudyPlan = () => {
    const newPlan: StudyPlan = {
      id: Date.now().toString(),
      subject: '',
      learningContent: '',
      targetGoal: '',
      resources: '',
      expectedHours: 0,
      confirmed: false
    };
    setStudyPlans(prev => [...prev, newPlan]);
  };

  /**
   * 학습 계획 수정
   */
  const handleUpdateStudyPlan = (id: string, updatedPlan: Partial<StudyPlan>) => {
    setStudyPlans(prev =>
      prev.map(plan =>
        plan.id === id ? { ...plan, ...updatedPlan } : plan
      )
    );
  };

  /**
   * 학습 계획 삭제
   */
  const handleDeleteStudyPlan = (id: string) => {
    if (window.confirm('이 학습 계획을 삭제하시겠습니까?')) {
      setStudyPlans(prev => prev.filter(plan => plan.id !== id));
      toast.success('학습 계획이 삭제되었습니다.');
    }
  };

  /**
   * 기타 계획 추가
   */
  const handleAddOtherPlan = () => {
    const newPlan: OtherPlan = {
      id: Date.now().toString(),
      planContent: '',
      expectedPeriodStartDate: null,
      expectedPeriodEndDate: null,
      confirmed: false
    };
    setOtherPlans(prev => [...prev, newPlan]);
  };

  /**
   * 기타 계획 수정
   */
  const handleUpdateOtherPlan = (id: string, updatedPlan: Partial<OtherPlan>) => {
    setOtherPlans(prev =>
      prev.map(plan =>
        plan.id === id ? { ...plan, ...updatedPlan } : plan
      )
    );
  };

  /**
   * 기타 계획 삭제
   */
  const handleDeleteOtherPlan = (id: string) => {
    if (window.confirm('이 기타 계획을 삭제하시겠습니까?')) {
      setOtherPlans(prev => prev.filter(plan => plan.id !== id));
      toast.success('기타 계획이 삭제되었습니다.');
    }
  };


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
              {/* 저장 버튼 */}
              {isEditMode && (
                <Button
                  onClick={() => handleSectionSave('basicInfo')}
                  disabled={sectionSaving.basicInfo}
                  variant="outline"
                  size="sm"
                  className="flex items-center space-x-2"
                >
                  {sectionSaving.basicInfo ? (
                    <div className="animate-spin rounded-full h-4 w-4 border border-blue-600 border-t-transparent" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  <span>{sectionSaving.basicInfo ? '저장 중...' : '저장'}</span>
                </Button>
              )}
            </div>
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
                value={projectPlan.projectName || ''}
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
                              value={goal.category || ''}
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
                              value={goal.goal || ''}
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
                              variant="ghost"
                              className="text-red-600 hover:text-red-700 hover:bg-red-50"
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
                value={projectPlan.strategy || ''}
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
            
            <div className="flex items-center space-x-3">
              {/* 저장 버튼 */}
              {isEditMode && (
                <Button
                  onClick={() => handleSectionSave('studyPlans')}
                  disabled={sectionSaving.studyPlans}
                  variant="outline"
                  size="sm"
                  className="flex items-center space-x-2"
                >
                  {sectionSaving.studyPlans ? (
                    <div className="animate-spin rounded-full h-4 w-4 border border-blue-600 border-t-transparent" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  <span>{sectionSaving.studyPlans ? '저장 중...' : '저장'}</span>
                </Button>
              )}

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
          </div>
        </CardHeader>
        <CardContent>
          <StudyPlanTable
            data={studyPlans}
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
                <h3 className="text-lg font-semibold">그밖에 계획</h3>
                <p className="text-sm text-gray-500 font-normal">공부 외의 다른 계획들을 관리합니다</p>
              </div>
            </CardTitle>
            
            <div className="flex items-center space-x-3">
              {/* 저장 버튼 */}
              {isEditMode && (
                <Button
                  onClick={() => handleSectionSave('otherPlans')}
                  disabled={sectionSaving.otherPlans}
                  variant="outline"
                  size="sm"
                  className="flex items-center space-x-2"
                >
                  {sectionSaving.otherPlans ? (
                    <div className="animate-spin rounded-full h-4 w-4 border border-blue-600 border-t-transparent" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  <span>{sectionSaving.otherPlans ? '저장 중...' : '저장'}</span>
                </Button>
              )}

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
  );
}