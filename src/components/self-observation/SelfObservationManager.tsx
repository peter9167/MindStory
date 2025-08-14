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
import { weeklyPlanRowsApi } from '@/lib/api/time-management';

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

  // DB에서 데이터 로드
  useEffect(() => {
    loadObservationData();
  }, []);

  const loadObservationData = async () => {
    try {
      const planRows = await weeklyPlanRowsApi.getAll();
      // SO_ (새 형식) 또는 SELF_OBS_ (기존 형식) 모두 지원
      const observationRows = planRows.filter(row => 
        row.weekLabel.startsWith('SO_') || row.weekLabel.startsWith('SELF_OBS_')
      );
      
      if (observationRows.length > 0) {
        const basicInfo = planRows.find(row => row.weekLabel === 'SELF_OBS_BASIC');
        if (basicInfo) {
          setObservationName(basicInfo.monday || '나의 자기 관찰 분석');
          setObservationDate(basicInfo.tuesday || '');
        }
        
        const loadedData: ObservationRow[] = observationRows
          .filter(row => row.weekLabel !== 'SELF_OBS_BASIC')
          .map(row => {
            // weekLabel에서 원본 ID 복원
            let originalId = row.weekLabel;
            if (row.weekLabel.startsWith('SO_')) {
              // 새 형식: SO_12345678 -> time-12345678
              originalId = `time-${row.weekLabel.replace('SO_', '')}`;
            } else if (row.weekLabel.startsWith('SELF_OBS_')) {
              // 기존 형식: SELF_OBS_time-12345678 -> time-12345678
              originalId = row.weekLabel.replace('SELF_OBS_', '');
            }
            
            return {
              id: originalId,
              category: row.monday || '',     // 저해 요인
              time: row.tuesday || '',        // 시간
              interruption: row.wednesday || '', // 만족도
              content: row.thursday || '',     // 활동 내용
              method: row.friday || ''        // 전환 방법
            };
          });
        
        setObservationData(loadedData);
      }
    } catch (error) {
      console.error('관찰 데이터 로드 실패:', error);
      
      // 상세 에러 정보 출력
      if (error instanceof Error) {
        console.error('Load error message:', error.message);
        if (error.message.includes('인증') || error.message.includes('401')) {
          console.log('인증 오류로 인한 로드 실패 - localStorage 백업 사용');
        }
      }
      
      // 실패시 localStorage 백업 사용
      const savedData = localStorage.getItem('self-observation-data');
      if (savedData) {
        try {
          const parsedData = JSON.parse(savedData);
          setObservationData(parsedData.observationData || []);
          setObservationName(parsedData.observationName || '나의 자기 관찰 분석');
          setObservationDate(parsedData.observationDate || '');
          console.log('localStorage에서 백업 데이터 로드 완료');
        } catch (error) {
          console.error('localStorage 데이터 로드 실패:', error);
        }
      }
    }
  };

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
   * API 연결 상태 확인
   */
  const checkApiHealth = useCallback(async () => {
    try {
      console.log('API 상태 확인 중...');
      await weeklyPlanRowsApi.getAll();
      console.log('API 연결 정상');
      return true;
    } catch (error) {
      console.error('API 연결 실패:', error);
      return false;
    }
  }, []);

  /**
   * 전체 관찰 데이터 저장
   */
  const handleSaveObservation = useCallback(async () => {
    if (!observationName.trim()) {
      toast.error('관찰 분석 이름을 입력해주세요.');
      return;
    }

    if (!observationDate) {
      toast.error('관찰 날짜를 입력해주세요.');
      return;
    }

    // API 상태 먼저 확인
    const isApiHealthy = await checkApiHealth();
    if (!isApiHealthy) {
      toast.error('서버 연결에 문제가 있습니다. 페이지를 새로고침하거나 잠시 후 다시 시도해주세요.');
      // API 실패시에도 localStorage에 저장
      try {
        const dataToSave = {
          observationName,
          observationDate,
          observationData,
          updatedAt: new Date().toISOString()
        };
        localStorage.setItem('self-observation-data', JSON.stringify(dataToSave));
        toast.success('로컬에 임시 저장되었습니다. 서버 연결 복구 후 다시 저장해주세요.');
      } catch (localError) {
        console.error('localStorage 저장 실패:', localError);
      }
      return;
    }

    try {
      // 1. 기존 자기관찰 데이터 삭제
      const existingRows = await weeklyPlanRowsApi.getAll();
      // SO_ (새 형식) 또는 SELF_OBS_ (기존 형식) 모두 삭제
      const selfObsRows = existingRows.filter(row => 
        row.weekLabel.startsWith('SO_') || row.weekLabel.startsWith('SELF_OBS_')
      );
      
      for (const row of selfObsRows) {
        try {
          await weeklyPlanRowsApi.delete(row.id);
          console.log(`기존 관찰 행 삭제 성공: ${row.weekLabel} (${row.id})`);
        } catch (deleteError) {
          console.error(`기존 관찰 행 삭제 실패 (${row.weekLabel}):`, deleteError);
          // 개별 삭제 실패는 계속 진행
        }
      }

      // 2. 기본 정보 저장
      await weeklyPlanRowsApi.create({
        weekLabel: 'SELF_OBS_BASIC',
        monday: observationName,
        tuesday: observationDate,
      });

      // 3. 관찰 데이터 저장
      for (const row of observationData) {
        // 빈 행은 건너뛰기 (모든 필드가 비어있거나 ID만 있는 경우)
        const hasContent = row.category.trim() || row.time.trim() || row.interruption.trim() || 
                          row.content.trim() || row.method.trim();
        
        if (!hasContent) {
          console.log(`빈 관찰 행 건너뛰기: ${row.id}`);
          continue;
        }

        try {
          // weekLabel 길이 제한 (20자)을 고려한 짧은 ID 생성
          const shortId = row.id.replace('time-', '').slice(-8); // 마지막 8자리만 사용
          const weekLabel = `SO_${shortId}`; // SO_ (3) + 8자리 = 11자리 (20자 제한 내)
          
          await weeklyPlanRowsApi.create({
            weekLabel: weekLabel,
            monday: row.category || '',      // 저해 요인
            tuesday: row.time || '',         // 시간
            wednesday: row.interruption || '', // 만족도
            thursday: row.content || '',     // 활동 내용
            friday: row.method || '',        // 전환 방법
          });
          console.log(`관찰 행 저장 성공: ${row.id} -> ${weekLabel}`);
        } catch (rowError) {
          console.error(`관찰 행 저장 실패 (${row.id}):`, rowError);
          // 개별 행 실패는 전체 저장을 중단하지 않음
        }
      }

      // 4. localStorage 백업도 유지
      const dataToSave = {
        observationName,
        observationDate,
        observationData,
        updatedAt: new Date().toISOString()
      };
      localStorage.setItem('self-observation-data', JSON.stringify(dataToSave));
      
      toast.success(`자기 관찰 분석이 저장되었습니다. (${observationData.length}개 시간대)`);
      setIsEditMode(false);
    } catch (error) {
      console.error('관찰 데이터 저장 실패:', error);
      
      // 상세 에러 정보 출력
      if (error instanceof Error) {
        console.error('Error message:', error.message);
        console.error('Error stack:', error.stack);
        
        // 인증 오류인 경우 특별 처리
        if (error.message.includes('인증') || error.message.includes('401')) {
          toast.error('로그인이 필요합니다. 다시 로그인해주세요.');
        } else if (error.message.includes('500')) {
          toast.error('서버 오류가 발생했습니다. 잠시 후 다시 시도해주세요.');
        } else if (error.message.includes('네트워크') || error.message.includes('연결')) {
          toast.error('네트워크 오류입니다. 인터넷 연결을 확인하고 페이지를 새로고침해주세요.');
        } else if (error.message.includes('파싱')) {
          toast.error('서버 응답 오류입니다. 페이지를 새로고침해주세요.');
        } else {
          toast.error(`저장 실패: ${error.message}`);
        }
      } else {
        toast.error('알 수 없는 오류가 발생했습니다. 페이지를 새로고침해주세요.');
      }
      
      // 실패시에도 localStorage에는 백업 저장
      try {
        const dataToSave = {
          observationName,
          observationDate,
          observationData,
          updatedAt: new Date().toISOString()
        };
        localStorage.setItem('self-observation-data', JSON.stringify(dataToSave));
        console.log('localStorage 백업 저장 완료');
      } catch (localError) {
        console.error('localStorage 백업 저장 실패:', localError);
      }
    }
  }, [observationName, observationDate, observationData]);

  /**
   * 관찰 데이터 초기화
   */
  const handleReset = useCallback(async () => {
    try {
      // 1. DB에서 자기관찰 데이터 삭제
      const existingRows = await weeklyPlanRowsApi.getAll();
      // SO_ (새 형식) 또는 SELF_OBS_ (기존 형식) 모두 삭제
      const selfObsRows = existingRows.filter(row => 
        row.weekLabel.startsWith('SO_') || row.weekLabel.startsWith('SELF_OBS_')
      );
      
      for (const row of selfObsRows) {
        await weeklyPlanRowsApi.delete(row.id);
      }

      // 2. 로컬 상태 초기화
      setObservationData([]);
      setObservationName('나의 자기 관찰 분석');
      setObservationDate('');
      
      // 3. localStorage도 삭제
      localStorage.removeItem('self-observation-data');
      
      toast.success('관찰 데이터가 초기화되었습니다.');
    } catch (error) {
      console.error('데이터 초기화 실패:', error);
      toast.error('초기화에 실패했습니다.');
    }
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