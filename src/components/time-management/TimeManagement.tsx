'use client';

// React 훅과 UI 컴포넌트 import
import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Clock, BookOpen, Target, BarChart3, Plus, Edit, Eye, Save, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import StudyStatusTable from './StudyStatusTable';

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

  // View/Edit 모드 상태 관리
  const [isEditMode, setIsEditMode] = useState(false);

  // 라우터 객체
  const router = useRouter();

  // 우선순위별 통계 계산 (실시간 업데이트)
  const priorityStats = {
    high: studyData.filter(item => item.priority === '높음').length,
    medium: studyData.filter(item => item.priority === '보통').length,
    low: studyData.filter(item => item.priority === '낮음').length,
    totalWeeklyHours: studyData.reduce((sum, item) => sum + (item.weeklyHours || 0), 0),
    totalSubjects: studyData.length
  };

  /**
   * 새로운 학습 항목 추가
   */
  const handleAddStudyItem = () => {
    const newItem: StudyStatus = {
      id: Date.now().toString(),
      subject: '',
      textbook: '',
      purpose: '',
      priority: '보통',
      weeklyHours: 0,
      period: '',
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
  const handleDeleteStudyItem = (id: string) => {
    setStudyData(prev => prev.filter(item => item.id !== id));
  };

  /**
   * 모든 학습 현황 데이터 저장
   */
  const handleSaveAllData = () => {
    // 빈 필드 체크
    const emptyItems = studyData.filter(item => 
      !item.subject.trim() || 
      !item.textbook.trim() || 
      !item.purpose.trim() || 
      !item.period.trim()
    );

    if (emptyItems.length > 0) {
      toast.error('모든 필수 항목(과목, 교재명, 목적, 기간)을 입력해주세요.');
      return;
    }

    // 실제로는 여기서 API 호출하여 서버에 저장
    // 현재는 로컬 상태에만 저장되어 있음
    toast.success(`${studyData.length}개의 학습 현황이 저장되었습니다.`);
    
    // Edit 모드 종료
    setIsEditMode(false);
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
          <StudyStatusTable
            data={studyData}
            isEditMode={isEditMode}
            onUpdate={handleUpdateStudyItem}
            onDelete={handleDeleteStudyItem}
          />
        </CardContent>
      </Card>

      {/* 페이지 하단 버튼들 */}
      <div className="flex justify-center mt-8 space-x-4">
        {/* 저장 버튼 - Edit 모드에서만 표시 */}
        {isEditMode && (
          <Button 
            onClick={handleSaveAllData}
            className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 px-8 py-3 text-base font-medium"
          >
            <Save className="h-5 w-5" />
            <span>학습 현황 저장하기</span>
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