'use client';

// React 훅과 UI 컴포넌트 import
import { Badge } from '@/components/ui/badge';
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
  Save,
  CheckCircle
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { projectPlansApi } from '@/lib/api/time-management';
import { useAutoSave } from '@/hooks/useAutoSave';
import AutoSaveIndicator from '../AutoSaveIndicator';
import OtherPlanTable from '../../project-planning/OtherPlanTable';
import StudyPlanTable from '../../project-planning/StudyPlanTable';

/**
 * 학습 계획 데이터 구조
 * @interface StudyPlan
 * @property {string} id - 고유 식별자
 * @property {string} subject - 과목
 * @property {string} learningContent - 학습 내용 및 도달 목표
 * @property {string} resources - 활용 자원
 * @property {number} expectedHours - 예상 시간 (시간)
 * @property {boolean} confirmed - 확인 여부
 */
interface StudyPlan {
  id: string;
  subject: string;
  learningContent: string;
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
 * @property {string} expectedPeriod - 예상 시기
 * @property {boolean} confirmed - 확인 여부
 */
interface OtherPlan {
  id: string;
  planContent: string;
  expectedPeriod: string;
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
  projectGoal: string;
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
  hasPendingChanges?: boolean;
  isAutoSaving?: boolean;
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
  hasPendingChanges = false,
  isAutoSaving = false
}: ProjectPlanningSectionProps) {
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

  // 로딩 상태
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // 전체 데이터 결합
  const allData = {
    projectPlan,
    projectGoals,
    studyPlans,
    otherPlans
  };

  // 자동 저장 훅
  const autoSaveStatus = useAutoSave({
    data: allData,
    saveFunction: async (data: ProjectPlanningData) => {
      const saveData = {
        ...data.projectPlan,
        projectGoals: data.projectGoals,
        studyPlans: data.studyPlans,
        otherPlans: data.otherPlans,
        sessionId: sessionId
      };
      await projectPlansApi.save(saveData);
    },
    enabled: isEditMode
  });

  // 컴포넌트 마운트시 데이터 로드
  useEffect(() => {
    loadProjectPlan();
  }, []);

  // 데이터 변경 시 부모에게 알림 (초기 로딩 제외)
  useEffect(() => {
    if (!isLoading) {
      onDataChange(allData);
    }
  }, [projectPlan, projectGoals, studyPlans, otherPlans, isLoading]); // onDataChange 제거하여 의존성 순환 방지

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
          projectGoal: data.projectGoal || '',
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
   * 수동 저장 함수
   */
  const handleManualSave = async () => {
    if (!onManualSave) return;
    
    setIsSaving(true);
    try {
      await onManualSave();
      toast.success('프로젝트 계획이 저장되었습니다!');
    } catch (error) {
      console.error('수동 저장 실패:', error);
      toast.error('저장에 실패했습니다.');
    } finally {
      setIsSaving(false);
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
    setProjectGoals(prev => prev.filter(goal => goal.id !== id));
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
    setStudyPlans(prev => prev.filter(plan => plan.id !== id));
  };

  /**
   * 기타 계획 추가
   */
  const handleAddOtherPlan = () => {
    const newPlan: OtherPlan = {
      id: Date.now().toString(),
      planContent: '',
      expectedPeriod: '',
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
    setOtherPlans(prev => prev.filter(plan => plan.id !== id));
  };

  /**
   * 중학생 2학년 테스트 데이터로 채우기
   */
  const handleFillTestData = () => {
    // 프로젝트 기본 정보
    setProjectPlan({
      id: '1',
      projectName: '중2 2학기 성적 향상 프로젝트',
      projectGoal: '수학, 영어 내신 3등급 → 2등급 달성 및 전 과목 균형 잡힌 학습',
      strategy: '취약 과목 집중 공략과 체계적인 시간 관리를 통해 효율적 학습 실현'
    });

    // 프로젝트 목표
    const testProjectGoals: ProjectGoalItem[] = [
      {
        id: `goal-${Date.now()}-1`,
        category: '학업성취',
        goal: '수학 중간/기말고사 80점 이상 달성',
        confirmed: true
      },
      {
        id: `goal-${Date.now()}-2`,
        category: '학업성취', 
        goal: '영어 듣기/말하기/읽기/쓰기 균형 발전',
        confirmed: true
      },
      {
        id: `goal-${Date.now()}-3`,
        category: '학습습관',
        goal: '매일 2시간 30분 자기주도학습 시간 확보',
        confirmed: true
      },
      {
        id: `goal-${Date.now()}-4`,
        category: '시간관리',
        goal: '학원과 자율학습의 효율적 시간 배분',
        confirmed: false
      }
    ];

    // 학습 계획
    const testStudyPlans: StudyPlan[] = [
      {
        id: `study-${Date.now()}-1`,
        subject: '수학',
        learningContent: '함수와 그래프 완전 정복, 기하 영역 심화 학습',
        resources: '개념원리 교재, 수학의 정석, 온라인 강의, 수학학원',
        expectedHours: 8,
        confirmed: true
      },
      {
        id: `study-${Date.now()}-2`,
        subject: '영어',
        learningContent: '중학 문법 완성, 어휘력 1500단어 확장, 독해력 강화',
        resources: '영문법 완전정복, 워드마스터, 영어학원, 영어 원서',
        expectedHours: 6,
        confirmed: true
      },
      {
        id: `study-${Date.now()}-3`,
        subject: '국어',
        learningContent: '문학 작품 분석 능력 향상, 비문학 독해 스킬 개발',
        resources: '교과서, 독해력 완성, 문학 작품집, 인터넷 자료',
        expectedHours: 5,
        confirmed: true
      },
      {
        id: `study-${Date.now()}-4`,
        subject: '과학',
        learningContent: '물리/화학 기본 개념 정립, 실험 원리 이해',
        resources: '천재 과학 교재, 개념완성, 실험 동영상, 과학관',
        expectedHours: 4,
        confirmed: false
      }
    ];

    // 기타 계획
    const testOtherPlans: OtherPlan[] = [
      {
        id: `other-${Date.now()}-1`,
        planContent: '독서 습관 형성 - 매월 2권 이상 도서 읽기',
        expectedPeriod: '매월 지속',
        confirmed: true
      },
      {
        id: `other-${Date.now()}-2`,
        planContent: '체력 관리 - 주 3회 운동 (축구부 활동)',
        expectedPeriod: '매주 화/목/토',
        confirmed: true
      },
      {
        id: `other-${Date.now()}-3`,
        planContent: '진로 탐색 - 이공계 진로 정보 수집 및 체험',
        expectedPeriod: '방학 중',
        confirmed: false
      },
      {
        id: `other-${Date.now()}-4`,
        planContent: '친구들과의 스터디 그룹 운영',
        expectedPeriod: '매주 일요일',
        confirmed: false
      }
    ];

    setProjectGoals(testProjectGoals);
    setStudyPlans(testStudyPlans);
    setOtherPlans(testOtherPlans);

    toast.success('중학생 2학년 프로젝트 계획 테스트 데이터가 입력되었습니다.');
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
              {/* 저장 상태 표시 */}
              {hasPendingChanges && (
                <div className="flex items-center gap-2 px-2 py-1 bg-yellow-50 border border-yellow-200 rounded text-xs text-yellow-700">
                  <div className="h-2 w-2 bg-yellow-500 rounded-full" />
                  <span>저장 대기 중</span>
                </div>
              )}
              
              {isAutoSaving && (
                <div className="flex items-center gap-2 px-2 py-1 bg-blue-50 border border-blue-200 rounded text-xs text-blue-700">
                  <div className="animate-spin rounded-full h-3 w-3 border border-blue-600 border-t-transparent" />
                  <span>자동 저장 중...</span>
                </div>
              )}
              

              {/* 수동 저장 버튼 - 항상 표시 */}
              {isEditMode && onManualSave && (
                <Button
                  onClick={handleManualSave}
                  disabled={isSaving || isAutoSaving}
                  variant="outline"
                  size="sm"
                  className="flex items-center space-x-2"
                >
                  {isSaving ? (
                    <div className="animate-spin rounded-full h-4 w-4 border border-blue-600 border-t-transparent" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  <span>{isSaving ? '저장 중...' : '저장'}</span>
                </Button>
              )}
              
              {/* 임시 주석 처리 */}
              {/* {isEditMode && (
                <Button
                  onClick={handleFillTestData}
                  variant="outline"
                  size="sm"
                  className="bg-purple-50 hover:bg-purple-100 text-purple-600 border-purple-200"
                >
                  중2 데이터로 채우기
                </Button>
              )} */}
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
            
            <div className="flex items-center space-x-3">
              {/* 저장 상태 표시 */}
              {hasPendingChanges && (
                <div className="flex items-center gap-2 px-2 py-1 bg-yellow-50 border border-yellow-200 rounded text-xs text-yellow-700">
                  <div className="h-2 w-2 bg-yellow-500 rounded-full" />
                  <span>저장 대기 중</span>
                </div>
              )}
              
              {isAutoSaving && (
                <div className="flex items-center gap-2 px-2 py-1 bg-blue-50 border border-blue-200 rounded text-xs text-blue-700">
                  <div className="animate-spin rounded-full h-3 w-3 border border-blue-600 border-t-transparent" />
                  <span>자동 저장 중...</span>
                </div>
              )}
              

              {/* 수동 저장 버튼 - 항상 표시 */}
              {isEditMode && onManualSave && (
                <Button
                  onClick={handleManualSave}
                  disabled={isSaving || isAutoSaving}
                  variant="outline"
                  size="sm"
                  className="flex items-center space-x-2"
                >
                  {isSaving ? (
                    <div className="animate-spin rounded-full h-4 w-4 border border-blue-600 border-t-transparent" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  <span>{isSaving ? '저장 중...' : '저장'}</span>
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
              {/* 저장 상태 표시 */}
              {hasPendingChanges && (
                <div className="flex items-center gap-2 px-2 py-1 bg-yellow-50 border border-yellow-200 rounded text-xs text-yellow-700">
                  <div className="h-2 w-2 bg-yellow-500 rounded-full" />
                  <span>저장 대기 중</span>
                </div>
              )}
              
              {isAutoSaving && (
                <div className="flex items-center gap-2 px-2 py-1 bg-blue-50 border border-blue-200 rounded text-xs text-blue-700">
                  <div className="animate-spin rounded-full h-3 w-3 border border-blue-600 border-t-transparent" />
                  <span>자동 저장 중...</span>
                </div>
              )}
              

              {/* 수동 저장 버튼 - 항상 표시 */}
              {isEditMode && onManualSave && (
                <Button
                  onClick={handleManualSave}
                  disabled={isSaving || isAutoSaving}
                  variant="outline"
                  size="sm"
                  className="flex items-center space-x-2"
                >
                  {isSaving ? (
                    <div className="animate-spin rounded-full h-4 w-4 border border-blue-600 border-t-transparent" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  <span>{isSaving ? '저장 중...' : '저장'}</span>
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