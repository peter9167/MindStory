'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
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
import { selfObservationBatchApi } from '@/lib/api/time-management';

// 자기 관찰 분석 데이터 타입 정의
export interface ObservationRow {
  id: string;
  obstacleFactors: string;
  startTime: number | null;
  endTime: number | null;
  interruption: string;
  content: string;
  method: string;
  isAutoLoaded?: boolean; // 고정시간표에서 자동 로드된 행인지
}

// 기본 카테고리 정의
export const DEFAULT_CATEGORIES = [
  { id: 'basic', label: '기본', activities: ['수면', '아침 식사', '점심 식사', '저녁 식사', '준비', '이동', '학교'] },
  { id: 'study', label: '학습', activities: ['학원', '과외', '마인드스토리', '숙제', '공부'] },
  { id: 'leisure', label: '여가활동', activities: ['휴식', '인적교류', '취미', 'TV', '스마트폰', '종교', '게임', '운동'] },
  { id: 'other', label: '기타', activities: [] }
];

interface SelfObservationManagerProps {
  sessionId: string;
}

export default function SelfObservationManager({ sessionId }: SelfObservationManagerProps) {
  const router = useRouter();

  // 기본 정보 상태
  const [observationDate, setObservationDate] = useState('');

  // 관찰 데이터 상태
  const [observationData, setObservationData] = useState<ObservationRow[]>([]);

  // View/Edit 모드 상태 관리
  const [isEditMode, setIsEditMode] = useState(true);

  // 저장 상태
  const [isSaving, setIsSaving] = useState(false);

  // DB에서 데이터 로드
  useEffect(() => {
    loadObservationData();
  }, [sessionId]);

  const loadObservationData = useCallback(async () => {
    try {
      const observationData = await selfObservationBatchApi.get(sessionId);

      if (observationData) {
        // 날짜 설정
        const rawDate = observationData.observationDate;
        const dateValue = rawDate ? new Date(rawDate).toISOString().split('T')[0] : '';
        setObservationDate(dateValue);

        // 관찰 기록을 ObservationRow 형식으로 변환
        const records: ObservationRow[] = (observationData.selfObservationRecords || []).map((record: any) => {
          // 만족도 숫자를 문자열로 변환
          const satisfactionMap: Record<number, string> = {
            5: 'very-satisfied',
            4: 'satisfied',
            3: 'normal',
            2: 'dissatisfied',
            1: 'very-dissatisfied'
          };

          return {
            id: String(record.id || `record-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`),
            obstacleFactors: String(record.obstacleFactors || ''),
            startTime: record.startTime ?? null,
            endTime: record.endTime ?? null,
            interruption: satisfactionMap[record.satisfactionLevel] || 'normal',
            content: String(record.activity || ''),
            method: String(record.conversionMethod || '')
          };
        });

        setObservationData(records);
      }
    } catch (error) {
      console.error('관찰 데이터 로드 실패:', error);
      toast.error('관찰 데이터를 불러오는데 실패했습니다.');
    }
  }, [sessionId]);

  /**
   * 관찰 데이터 행 업데이트
   */
  const handleUpdateRow = useCallback((id: string, updatedRow: Partial<ObservationRow>) => {
    setObservationData(prev => {
      const currentRow = prev.find(row => row.id === id);

      if (!currentRow) {
        console.error('Row not found:', id);
        return prev;
      }

      // 안전한 업데이트: 기존 값들을 명시적으로 보존
      const safeUpdatedRow = {
        id: currentRow.id,
        obstacleFactors: updatedRow.obstacleFactors ?? currentRow.obstacleFactors,
        startTime: updatedRow.startTime ?? currentRow.startTime,
        endTime: updatedRow.endTime ?? currentRow.endTime,
        interruption: updatedRow.interruption ?? currentRow.interruption,
        content: updatedRow.content ?? currentRow.content,
        method: updatedRow.method ?? currentRow.method,
      };

      const newData = prev.map(row =>
        row.id === id ? safeUpdatedRow : row
      );

      return newData;
    });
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
      obstacleFactors: '',
      startTime: null,
      endTime: null,
      interruption: '',
      content: '',
      method: ''
    };

    setObservationData(prev => [...prev, newRow]);
  }, []);

  /**
   * 전체 관찰 데이터 저장
   */
  const handleSaveObservation = useCallback(async () => {
    if (!observationDate) {
      toast.error('관찰 날짜를 입력해주세요.');
      return;
    }

    if (!observationData || observationData.length === 0) {
      toast.error('관찰 기록을 하나 이상 추가해주세요.');
      return;
    }

    setIsSaving(true);
    try {
      // ObservationRow를 ObservationRecord로 변환
      const observationRecords = observationData
        .filter(row => {
          // 빈 행은 건너뛰기
          return row.obstacleFactors.trim() || row.startTime !== null ||
                 row.endTime !== null || row.interruption.trim() ||
                 row.content.trim() || row.method.trim();
        })
        .map(row => {
          // 만족도 문자열을 숫자로 변환
          const satisfactionMap: Record<string, number> = {
            'very-satisfied': 5,
            'satisfied': 4,
            'normal': 3,
            'dissatisfied': 2,
            'very-dissatisfied': 1
          };

          return {
            id: row.id.startsWith('record-') ? row.id : `record-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            activity: row.content,
            startTime: row.startTime,
            endTime: row.endTime,
            satisfactionLevel: satisfactionMap[row.interruption] || parseInt(row.interruption) || 3,
            obstacleFactors: row.obstacleFactors,
            conversionMethod: row.method
          };
        });

      // 기존 데이터 확인하여 create/update 구분
      const existingData = await selfObservationBatchApi.get(sessionId);

      await selfObservationBatchApi.batch({
        sessionId,
        settingsOperations: existingData
          ? { create: [], update: [{ id: existingData.id, data: { observationDate } }] }
          : { create: [{ observationDate }], update: [] },
        recordsOperations: {
          create: observationRecords,
          update: [],
          delete: []
        }
      });

      toast.success(`자기 관찰 분석이 저장되었습니다. (${observationRecords.length}개 기록)`);
      setIsEditMode(false);
    } catch (error) {
      console.error('관찰 데이터 저장 실패:', error);
      toast.error('저장에 실패했습니다.');
    } finally {
      setIsSaving(false);
    }
  }, [observationDate, observationData, sessionId]);

  /**
   * 관찰 데이터 초기화
   */
  const handleReset = useCallback(async () => {
    if (!window.confirm('정말로 모든 관찰 데이터를 초기화하시겠습니까?')) {
      return;
    }

    try {
      // DB에서 자기관찰 데이터 삭제
      const existingData = await selfObservationBatchApi.get(sessionId);
      if (existingData && existingData.id) {
        await selfObservationBatchApi.batch({
          sessionId,
          settingsOperations: { create: [], update: [], delete: [existingData.id] },
          recordsOperations: { create: [], update: [], delete: [] }
        });
      }

      // 로컬 상태 초기화
      setObservationData([]);
      setObservationDate('');

      toast.success('관찰 데이터가 초기화되었습니다.');
    } catch (error) {
      console.error('데이터 초기화 실패:', error);
      toast.error('초기화에 실패했습니다.');
    }
  }, [sessionId]);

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
            <div className="bg-purple-50 p-4 rounded-lg border border-border">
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
            <div className="bg-pink-50 p-4 rounded-lg border border-border">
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
                  {stats.totalRows > 0 ? Math.round((stats.filledRows / stats.totalRows) * 100) : 0}%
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
              disabled={isSaving}
              className="flex items-center space-x-2 bg-purple-600 hover:bg-purple-700 px-8 py-3 text-base font-medium"
            >
              {isSaving ? (
                <div className="animate-spin rounded-full h-5 w-5 border border-white border-t-transparent" />
              ) : (
                <Save className="h-5 w-5" />
              )}
              <span>{isSaving ? '저장 중...' : '자기 관찰 분석 저장하기'}</span>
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