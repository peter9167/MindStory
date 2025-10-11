'use client';

// React 훅과 UI 컴포넌트 import
import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plus, Edit, Eye, Save, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import StudyStatusTable from './StudyStatusTable';
import { studySubjectsApi, convertStudySubjectToFrontend, convertStudySubjectFromFrontend } from '@/lib/api/time-management';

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
  periodStartDate: Date | null;
  periodEndDate: Date | null;
  rolePerformance: string;
}

/**
 * 시간관리 메인 컴포넌트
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
export default function TimeManagement() {
  // 학습 현황 데이터를 관리하는 메인 상태
  const [studyData, setStudyData] = useState<StudyStatus[]>([]);
  
  // 로딩 상태 관리
  const [isLoading, setIsLoading] = useState(true);
  
  // View/Edit 모드 상태 관리
  const [isEditMode, setIsEditMode] = useState(false);

  // 라우터 객체
  const router = useRouter();

  // 컴포넌트 마운트시 데이터 로드
  useEffect(() => {
    loadStudyData();
  }, []);

  /**
   * 학습 현황 데이터 로드
   */
  const loadStudyData = async () => {
    try {
      setIsLoading(true);
      const subjects = await studySubjectsApi.getAll();
	  console.log(`hohohoh ${subjects} hohohohoho`);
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
      periodStartDate: null,
      periodEndDate: null,
      rolePerformance: '계획 중'
    };
    setStudyData(prev => [...prev, newItem]);
    setIsEditMode(true);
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
   * 모든 학습 현황 데이터 저장
   */
  const handleSaveAllData = async () => {
    // 빈 필드 체크
    const emptyItems = studyData.filter(item => 
      !item.subject.trim() || 
      !item.textbook.trim() || 
      !item.purpose.trim() || 
      !item.periodStartDate ||
      !item.periodEndDate
    );

    if (emptyItems.length > 0) {
      toast.error('모든 필수 항목(과목, 교재명, 목적, 기간)을 입력해주세요.');
      return;
    }

    try {
      setIsLoading(true);
      
      // 새로 추가된 항목들 (임시 ID를 가진 것들)을 API로 저장
      const newItems = studyData.filter(item => item.id.startsWith('temp-'));
      const existingItems = studyData.filter(item => !item.id.startsWith('temp-'));
      
      // 새로운 항목들 생성
      for (const item of newItems) {
        const apiData = convertStudySubjectFromFrontend(item);
        await studySubjectsApi.create(apiData);
      }

      // 기존 항목들 업데이트
      for (const item of existingItems) {
        const apiData = convertStudySubjectFromFrontend(item);
        await studySubjectsApi.update(item.id, apiData);
      }

      // 데이터 다시 로드
      await loadStudyData();
      
      toast.success(`${studyData.length}개의 학습 현황이 저장되었습니다.`);
      
      // Edit 모드 종료
      setIsEditMode(false);
    } catch (error) {
      console.error('데이터 저장 실패:', error);
      toast.error('저장에 실패했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * 프로젝트 계획 페이지로 이동
   */
  const handleNextToProjectPlanning = () => {
    if (studyData.length === 0) {
      toast.error('먼저 학습 현황을 하나 이상 추가해주세요.');
      return;
    }
    
    router.push('/project-planning');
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
            개인 학습자의 공부 현황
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
          체계적인 학습 계획과 시간 관리를 통해 효율적인 학습 환경을 구축하세요.
        </p>
      </div>

      {/* 활동 목표 및 방법 안내 카드 */}
      <Card className="mb-8">
        <CardContent className="space-y-4">
          {/* 활동목표 섹션 */}
          <div>
            <h4 className="font-semibold text-gray-800 mb-2">활동목표</h4>
            <div className="bg-green-50 p-4 rounded-lg border border-border">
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
            <div className="bg-blue-50 p-4 rounded-lg border border-border">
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
            <CardTitle className="text-xl font-semibold text-gray-800">
              학습 현황 관리
            </CardTitle>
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
            />
          )}
        </CardContent>
      </Card>

      {/* 페이지 하단 버튼들 */}
      <div className="flex justify-center mt-8 space-x-4">
        {/* 저장 버튼 - Edit 모드에서만 표시 */}
        {isEditMode && (
          <Button 
            onClick={handleSaveAllData}
            disabled={isLoading}
            className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 px-8 py-3 text-base font-medium"
          >
            {isLoading ? (
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white" />
            ) : (
              <Save className="h-5 w-5" />
            )}
            <span>{isLoading ? '저장 중...' : '학습 현황 저장하기'}</span>
          </Button>
        )}
        
        {/* 다음 버튼 - View 모드에서만 표시 */}
        {!isEditMode && (
          <Button 
            onClick={handleNextToProjectPlanning}
            className="flex items-center space-x-2 bg-green-600 hover:bg-green-700 px-8 py-3 text-base font-medium"
          >
            <span>프로젝트 계획으로</span>
            <ArrowRight className="h-5 w-5" />
          </Button>
        )}
      </div>
    </div>
  );
}