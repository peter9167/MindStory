'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import DatePicker from '@/components/ui/date-picker';
import { 
  Search,
  Save,
  BarChart3,
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  Edit,
  Eye
} from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import SelfObservationTable from './SelfObservationTable';

// 자기 관찰 분석 데이터 타입 정의
export interface ObservationRow {
  id: string;
  category: string;
  time: string;
  interruption: string;
  content: string;
  method: string;
}

// 기본 카테고리 정의
export const DEFAULT_CATEGORIES = [
  { id: 'basic', label: '기본', activities: ['수면', '식사', '준비', '이동', '학교'] },
  { id: 'study', label: '학습', activities: ['학원', '과외', '마인드스토리', '숙제', '공부'] },
  { id: 'leisure', label: '여가활동', activities: ['휴식', '인적교류', '취미', 'TV', '스마트폰', '종교', '게임', '운동'] },
  { id: 'other', label: '기타', activities: [] }
];

export default function SelfObservationManager() {
  const router = useRouter();

  // 기본 정보 상태
  const [observationName, setObservationName] = useState('나의 자기 관찰 분석');
  const [observationDate, setObservationDate] = useState('');
  
  // 관찰 데이터 상태
  const [observationData, setObservationData] = useState<ObservationRow[]>([]);
  
  // View/Edit 모드 상태 관리
  const [isEditMode, setIsEditMode] = useState(true);

  // 컴포넌트 마운트 시 빈 배열로 시작
  useEffect(() => {
    // 초기에는 빈 배열로 시작
    if (observationData.length === 0 && !localStorage.getItem('self-observation-data')) {
      setObservationData([]);
    }
  }, [observationData.length]);

  // 로컬 스토리지에서 데이터 로드
  useEffect(() => {
    const savedData = localStorage.getItem('self-observation-data');
    if (savedData) {
      try {
        const parsedData = JSON.parse(savedData);
        setObservationData(parsedData.observationData || []);
        setObservationName(parsedData.observationName || '나의 자기 관찰 분석');
        setObservationDate(parsedData.observationDate || '');
      } catch (error) {
        console.error('저장된 관찰 데이터를 불러오는데 실패했습니다:', error);
      }
    }
  }, []);

  /**
   * 관찰 데이터 행 업데이트
   */
  const handleUpdateRow = useCallback((id: string, updatedRow: Partial<ObservationRow>) => {
    setObservationData(prev => 
      prev.map(row => 
        row.id === id ? { ...row, ...updatedRow } : row
      )
    );
  }, []);

  /**
   * 관찰 데이터 행 삭제
   */
  const handleDeleteRow = useCallback((id: string) => {
    setObservationData(prev => prev.filter(row => row.id !== id));
  }, []);

  /**
   * 새로운 시간대 추가
   */
  const handleAddTimeSlot = useCallback(() => {
    const newRow: ObservationRow = {
      id: `time-${Date.now()}`,
      category: '',
      time: '',
      interruption: '',
      content: '',
      method: ''
    };
    
    setObservationData(prev => [...prev, newRow]);
  }, []);

  /**
   * 전체 관찰 데이터 저장
   */
  const handleSaveObservation = useCallback(() => {
    if (!observationName.trim()) {
      toast.error('관찰 분석 이름을 입력해주세요.');
      return;
    }

    if (!observationDate) {
      toast.error('관찰 날짜를 입력해주세요.');
      return;
    }

    const dataToSave = {
      observationName,
      observationDate,
      observationData,
      updatedAt: new Date().toISOString()
    };

    localStorage.setItem('self-observation-data', JSON.stringify(dataToSave));
    
    toast.success(`자기 관찰 분석이 저장되었습니다. (${observationData.length}개 시간대)`);
    setIsEditMode(false);
  }, [observationName, observationDate, observationData]);

  /**
   * 관찰 데이터 초기화
   */
  const handleReset = useCallback(() => {
    setObservationData([]);
    setObservationName('나의 자기 관찰 분석');
    setObservationDate('');
    
    localStorage.removeItem('self-observation-data');
    
    toast.success('관찰 데이터가 초기화되었습니다.');
  }, []);

  /**
   * 이전 단계로 이동 (고정 시간 관리)
   */
  const handlePrevToFixedSchedule = useCallback(() => {
    router.push('/fixed-schedule');
  }, [router]);

  /**
   * 다음 단계로 이동 (전략과목 선정 페이지로)
   */
  const handleNextStep = useCallback(() => {
    // 전략과목 선정 페이지로 이동
    router.push('/strategic-subject-selection');
  }, [router]);

  // 통계 계산
  const getStats = useCallback(() => {
    const totalRows = observationData.length;
    const filledRows = observationData.filter(row => 
      row.content.trim() !== ''
    ).length;
    
    // 카테고리별 통계
    const categoryStats = DEFAULT_CATEGORIES.reduce((acc, category) => {
      const count = observationData.filter(row => 
        category.activities.includes(row.content.trim())
      ).length;
      acc[category.label] = count;
      return acc;
    }, {} as Record<string, number>);

    return { 
      totalRows, 
      filledRows,
      categoryStats
    };
  }, [observationData]);

  const stats = getStats();

  return (
    <div className="container mx-auto px-4 py-8">
      {/* 페이지 헤더 섹션 */}
      <div className="text-center mb-8">
        <Badge variant="outline" className="mb-4">
          자기 관찰 분석
        </Badge>
        <div className="flex items-center justify-center mb-4 space-x-4">
          <h1 className="text-3xl font-bold text-gray-900">
            자기 관찰 분석 활동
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
          자신의 시간별 모습을 살펴 활동 내용을 영역별로 구분할 수 있다.
        </p>
      </div>

      {/* 활동 목표 및 방법 안내 카드 */}
      <Card className="mb-8">
        <CardContent className="space-y-4">
          {/* 활동목표 섹션 */}
          <div>
            <h4 className="font-semibold text-gray-800 mb-2">활동목표</h4>
            <div className="bg-purple-50 p-4 rounded-lg">
              <p className="text-sm text-gray-700 leading-relaxed">
                ① 자신의 시간별 모습을 살펴 활동 내용을 영역별로 구분할 수 있다.
              </p>
              <p className="text-sm text-gray-700 leading-relaxed mt-2">
                ② 시간을 잘 활용하고 있는지를 반성하고 시간을 직절하게 활용할 수 있다.
              </p>
            </div>
          </div>
          {/* 활동방법 섹션 */}
          <div>
            <h4 className="font-semibold text-gray-800 mb-2">활동방법</h4>
            <div className="bg-pink-50 p-4 rounded-lg">
              <p className="text-sm text-gray-700">
                ① 고정 시간 및 지긴 관심 기록을 토대로 활동 영역별 시간을 주 단위로 기록한다.
              </p>
              <p className="text-sm text-gray-700 mt-2">
                ② 시간활용이 만족도를 구분하고 불만족스러운 부분의 개선 방법을 생각해 본다.
              </p>
              <p className="text-sm text-gray-700 mt-2">
                ③ 활동 후 소감을 적는다.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 기본 정보 설정 카드 */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="flex items-center space-x-3">
            <div className="p-2 rounded-lg bg-purple-500 text-white">
              <Search className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-semibold">기본 정보</h3>
              <p className="text-sm text-gray-500 font-normal">관찰 분석 이름과 날짜를 설정합니다</p>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* 관찰 분석 이름 */}
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-purple-500 rounded-full" />
              <h4 className="font-medium text-gray-800">관찰 분석 이름</h4>
            </div>
            {isEditMode ? (
              <Input
                placeholder="예: 2024년 3월 둘째 주 자기 관찰"
                value={observationName}
                onChange={(e) => setObservationName(e.target.value)}
              />
            ) : (
              <div className="p-3 bg-gray-50 rounded-md border text-sm text-gray-700">
                {observationName || '입력되지 않았습니다.'}
              </div>
            )}
          </div>

          {/* 관찰 날짜 */}
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-green-500 rounded-full" />
              <h4 className="font-medium text-gray-800">관찰 날짜</h4>
            </div>
            {isEditMode ? (
              <DatePicker
                value={observationDate}
                onChange={setObservationDate}
                placeholder="관찰 날짜를 선택하세요"
              />
            ) : (
              <div className="p-3 bg-gray-50 rounded-md border text-sm text-gray-700">
                {observationDate ? new Date(observationDate).toLocaleDateString('ko-KR', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                }) : '입력되지 않았습니다.'}
              </div>
            )}
          </div>

          {/* 통계 정보 */}
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-blue-500 rounded-full" />
              <h4 className="font-medium text-gray-800">현재 진행 상황</h4>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-3 bg-purple-50 rounded-md border border-purple-200">
                <div className="text-2xl font-bold text-purple-600">{stats.totalRows}</div>
                <div className="text-sm text-gray-600">총 시간대</div>
              </div>
              <div className="p-3 bg-indigo-50 rounded-md border border-indigo-200">
                <div className="text-2xl font-bold text-indigo-600">{stats.filledRows}</div>
                <div className="text-sm text-gray-600">작성된 시간대</div>
              </div>
              <div className="p-3 bg-green-50 rounded-md border border-green-200">
                <div className="text-2xl font-bold text-green-600">
                  {Math.round((stats.filledRows / stats.totalRows) * 100)}%
                </div>
                <div className="text-sm text-gray-600">완성도</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-8">
        {/* 자기 관찰 분석 테이블 */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center space-x-3">
                <div className="p-2 rounded-lg bg-blue-500 text-white">
                  <BarChart3 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold">자기 관찰 분석 활동</h3>
                  <p className="text-sm text-gray-500 font-normal">시간별로 활동을 관찰하고 분석해보세요</p>
                </div>
              </CardTitle>
              {isEditMode && (
                <div className="flex items-center space-x-2">
                  <Button
                    onClick={handleReset}
                    variant="outline"
                    size="sm"
                    className="flex items-center space-x-2"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>초기화</span>
                  </Button>
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <SelfObservationTable
              data={observationData}
              isEditMode={isEditMode}
              onUpdate={handleUpdateRow}
              onDelete={handleDeleteRow}
              onAddTimeSlot={handleAddTimeSlot}
            />
          </CardContent>
        </Card>
      </div>

      {/* 페이지 하단 버튼들 */}
      <div className="flex justify-between items-center mt-8">
        {/* 이전 버튼 */}
        <Button 
          onClick={handlePrevToFixedSchedule}
          variant="outline"
          className="flex items-center space-x-2 px-6 py-3 text-base font-medium"
        >
          <ArrowLeft className="h-5 w-5" />
          <span>고정 시간 관리</span>
        </Button>

        {/* 저장 및 다음 버튼 */}
        <div className="flex items-center space-x-4">
          {isEditMode ? (
            <Button 
              onClick={handleSaveObservation}
              className="flex items-center space-x-2 bg-purple-600 hover:bg-purple-700 px-8 py-3 text-base font-medium"
            >
              <Save className="h-5 w-5" />
              <span>자기 관찰 분석 저장하기</span>
            </Button>
          ) : (
            <Button 
              onClick={handleNextStep}
              className="flex items-center space-x-2 bg-green-600 hover:bg-green-700 px-8 py-3 text-base font-medium"
            >
              <span>다음 단계</span>
              <ArrowRight className="h-5 w-5" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}