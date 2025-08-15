'use client';

// React 훅과 UI 컴포넌트 import
import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Plus, Save, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
import StudyStatusTable from '../StudyStatusTable';
import { studySubjectsApi, convertStudySubjectToFrontend, convertStudySubjectFromFrontend } from '@/lib/api/time-management';
// import { useAutoSave } from '@/hooks/useAutoSave'; // 배치 저장으로 대체
// import AutoSaveIndicator from '../AutoSaveIndicator'; // 배치 저장으로 대체

/**
 * 학습 현황 데이터 구조
 * @interface StudyStatus
 * @property {string} id - 고유 식별자
 * @property {string} subject - 과목명
 * @property {string} textbook - 교재명
 * @property {string} purpose - 학습 목적
 * @property {string} priority - 우선순위 (높음, 보통, 낮음)
 * @property {number} weeklyHours - 주간 평균 시간 (시간)
 * @property {string} period - 학습 기간
 * @property {string} rolePerformance - 역할 수행 상태
 */
interface StudyStatus {
  id: string;
  subject: string;
  textbook: string;
  purpose: string;
  priority: '높음' | '보통' | '낮음';
  weeklyHours: number;
  period: string;
  rolePerformance: string;
}

interface StudyStatusSectionProps {
  isEditMode: boolean;
  onDataChange: (data: StudyStatus[]) => void;
  sessionId?: string;
  initialData?: StudyStatus[];
  onManualSave?: () => Promise<void>;
  hasPendingChanges?: boolean;
  isAutoSaving?: boolean;
}

/**
 * 시간관리 학습 현황 섹션 컴포넌트
 * 
 * 기능:
 * - 개인 학습자의 공부 현황을 체계적으로 관리
 * - 과목별 학습 계획과 우선순위 설정
 * - 주간 학습 시간 추적 및 관리
 * - 학습 기간과 역할 수행 상태 모니터링
 * 
 * 주요 상태:
 * - studyData: 학습 현황 데이터 배열
 * - isEditMode: 편집/보기 모드 전환
 * 
 * 특징:
 * - 반응형 테이블 인터페이스
 * - 우선순위별 시각적 구분
 * - 직관적인 데이터 입력 및 관리
 */
export default function StudyStatusSection({ 
  isEditMode, 
  onDataChange,
  sessionId,
  initialData,
  onManualSave,
  hasPendingChanges = false,
  isAutoSaving = false
}: StudyStatusSectionProps) {
  // 학습 현황 데이터를 관리하는 메인 상태
  const [studyData, setStudyData] = useState<StudyStatus[]>(initialData || []);
  
  // 로딩 상태 관리
  const [isLoading, setIsLoading] = useState(initialData === undefined);
  const [isSaving, setIsSaving] = useState(false);

  // initialData가 변경되면 상태 업데이트
  useEffect(() => {
    if (initialData !== undefined) {
      setStudyData(initialData);
      setIsLoading(false);
    }
  }, [initialData]);

  // 컴포넌트 마운트시 데이터 로드 (initialData가 undefined인 경우만)
  useEffect(() => {
    if (initialData === undefined) {
      loadStudyData();
    }
  }, [initialData]);

  // 배치 저장 방식 사용 - 기존 자동 저장 비활성화
  // const autoSaveStatus = useAutoSave({ ... }); // 주석 처리

  // 데이터 변경 시 부모에게 알림 (초기 로딩 제외)
  useEffect(() => {
    if (!isLoading && studyData.length >= 0) {
      onDataChange(studyData);
    }
  }, [studyData, isLoading]); // onDataChange 제거하여 의존성 순환 방지

  /**
   * 학습 현황 데이터 로드 (배치 로드가 실패했을 때만 사용)
   */
  const loadStudyData = async () => {
    try {
      setIsLoading(true);
      const subjects = await studySubjectsApi.getAll(sessionId);
      const frontendData = subjects.map(convertStudySubjectToFrontend);
      setStudyData(frontendData);
    } catch (error) {
      console.error('학습 현황 로드 실패:', error);
      toast.error('학습 현황을 불러오는데 실패했습니다.');
    } finally {
      setIsLoading(false);
    }
  };


  /**
   * 새로운 학습 항목 추가
   */
  const handleAddStudyItem = () => {
    const newItem: StudyStatus = {
      id: `temp-${Date.now()}`, // 임시 ID
      subject: '',
      textbook: '',
      purpose: '',
      priority: '보통',
      weeklyHours: 0,
      period: '',
      rolePerformance: '계획 중'
    };
    setStudyData(prev => [...prev, newItem]);
  };

  /**
   * 학습 항목 수정
   */
  const handleUpdateStudyItem = (id: string, updatedItem: Partial<StudyStatus>) => {
    setStudyData(prev => 
      prev.map(item => 
        item.id === id ? { ...item, ...updatedItem } : item
      )
    );
  };

  /**
   * 학습 항목 삭제
   */
  const handleDeleteStudyItem = async (id: string) => {
    try {
      // 임시 ID인 경우 (아직 저장되지 않은 항목)
      if (id.startsWith('temp-')) {
        setStudyData(prev => prev.filter(item => item.id !== id));
        return;
      }

      // 실제 삭제 API 호출
      await studySubjectsApi.delete(id);
      setStudyData(prev => prev.filter(item => item.id !== id));
      toast.success('학습 현황이 삭제되었습니다.');
    } catch (error) {
      console.error('학습 항목 삭제 실패:', error);
      toast.error('삭제에 실패했습니다.');
    }
  };

  /**
   * 중학생 2학년 테스트 데이터로 채우기
   */
  const handleFillTestData = () => {
    const testData: StudyStatus[] = [
      {
        id: `temp-${Date.now()}-1`,
        subject: '수학',
        textbook: '개념원리 중학수학 2-2',
        purpose: '함수와 기하 개념 완전 이해',
        priority: '높음',
        weeklyHours: 8,
        period: '2학기 전체 (2024.09-2025.02)',
        rolePerformance: '진행 중'
      },
      {
        id: `temp-${Date.now()}-2`,
        subject: '영어',
        textbook: '중학 영문법 완전정복, 동아 교과서',
        purpose: '문법 기초 완성 및 어휘 확장',
        priority: '높음',
        weeklyHours: 6,
        period: '연간 (2024.03-2025.02)',
        rolePerformance: '진행 중'
      },
      {
        id: `temp-${Date.now()}-3`,
        subject: '국어',
        textbook: '비상 교과서, 독해력 완성',
        purpose: '문학 작품 분석력 및 비문학 독해력 향상',
        priority: '보통',
        weeklyHours: 5,
        period: '연간 (2024.03-2025.02)',
        rolePerformance: '진행 중'
      },
      {
        id: `temp-${Date.now()}-4`,
        subject: '과학',
        textbook: '천재 과학 2, 개념완성',
        purpose: '물리/화학 기초 개념 정립',
        priority: '보통',
        weeklyHours: 4,
        period: '2학기 (2024.09-2025.02)',
        rolePerformance: '진행 중'
      },
      {
        id: `temp-${Date.now()}-5`,
        subject: '사회',
        textbook: '미래엔 사회 2, 자습서',
        purpose: '한국사 및 지리 기본 개념 학습',
        priority: '낮음',
        weeklyHours: 3,
        period: '연간 (2024.03-2025.02)',
        rolePerformance: '진행 중'
      }
    ];

    setStudyData(testData);
    toast.success('중학생 2학년 테스트 데이터가 입력되었습니다.');
  };

  /**
   * 수동 저장 함수
   */
  const handleManualSave = async () => {
    if (!onManualSave) return;
    
    setIsSaving(true);
    try {
      await onManualSave();
      toast.success('학습 현황이 저장되었습니다!');
    } catch (error) {
      console.error('수동 저장 실패:', error);
      toast.error('저장에 실패했습니다.');
    } finally {
      setIsSaving(false);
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
            <div className="bg-green-50 p-4 rounded-lg">
              <p className="text-sm text-gray-700 leading-relaxed">
                ① 각 과목별 학습 계획을 체계적으로 수립하고 우선순위를 설정하여 효율적인 시간 배분을 실현할 수 있다.
              </p>
              <p className="text-sm text-gray-700 leading-relaxed mt-2">
                ② 주간 학습 시간을 모니터링하고 학습 목적에 맞는 역할 수행 상태를 지속적으로 점검할 수 있다.
              </p>
            </div>
          </div>
          
          {/* 활동방법 섹션 */}
          <div>
            <h4 className="font-semibold text-gray-800 mb-2">활동방법</h4>
            <div className="bg-blue-50 p-4 rounded-lg">
              <p className="text-sm text-gray-700">
                각 과목의 교재, 학습 목적, 우선순위, 주간 학습 시간, 기간, 역할 수행 상태를 입력하고 정기적으로 업데이트하여 학습 진행 상황을 관리한다.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 학습 현황 테이블 */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <CardTitle className="text-xl font-semibold text-gray-800">
                학습 현황 관리
              </CardTitle>
              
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
              
            </div>
            
            <div className="flex items-center space-x-2">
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
              
              {/* 과목 추가 버튼 */}
              {isEditMode && (
                <Button
                  onClick={handleAddStudyItem}
                  className="flex items-center space-x-2 bg-green-600 hover:bg-green-700"
                  size="sm"
                >
                  <Plus className="h-4 w-4" />
                  <span>과목 추가</span>
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center items-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
              <span className="ml-2 text-gray-600">데이터를 불러오는 중...</span>
            </div>
          ) : (
            <StudyStatusTable
              data={studyData}
              isEditMode={isEditMode}
              onUpdate={handleUpdateStudyItem}
              onDelete={handleDeleteStudyItem}
              onFillTestData={isEditMode ? handleFillTestData : undefined}
            />
          )}
        </CardContent>
      </Card>

    </div>
  );
}