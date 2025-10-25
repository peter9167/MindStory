'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import DatePicker from '@/components/ui/date-picker';
import {
  Search,
  BarChart3,
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  Edit,
  Eye,
  Plus
} from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import SelfObservationTable from './SelfObservationTable';
import { useAutoSave } from '@/hooks/useAutoSave';
import {
  selfObservationRecordsApi,
  createDefaultSelfObservationRecord,
  validateSelfObservationRecords
} from '@/lib/api/time-management/selfObservationRecords';
import { AutoSaveIndicator } from '@/components/ui/auto-save-indicator';
import type { SelfObservationRecord } from '@/types/time-management';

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

// 기본 카테고리 정의 (별도 파일로 분리됨)
export { DEFAULT_CATEGORIES } from '@/lib/constants/activity-categories';

interface SelfObservationManagerProps {
  sessionId: string;
}

export default function SelfObservationManager({ sessionId }: SelfObservationManagerProps) {
  const router = useRouter();

  // View/Edit 모드 상태 관리
  const [isEditMode, setIsEditMode] = useState(true);

  // 만족도 숫자 ↔ 문자열 매핑
  const satisfactionToString: Record<number, string> = {
    5: 'very-satisfied',
    4: 'satisfied',
    3: 'normal',
    2: 'dissatisfied',
    1: 'very-dissatisfied'
  };

  const satisfactionToNumber: Record<string, number> = {
    'very-satisfied': 5,
    'satisfied': 4,
    'normal': 3,
    'dissatisfied': 2,
    'very-dissatisfied': 1
  };

  // SelfObservationRecord → ObservationRow 변환
  const recordToRow = useCallback((record: SelfObservationRecord): ObservationRow => ({
    id: record.id,
    obstacleFactors: record.obstacleFactors || '',
    startTime: record.startTime,
    endTime: record.endTime,
    interruption: satisfactionToString[record.satisfactionLevel] || '',
    content: record.activity || '',
    method: record.conversionMethod || ''
  }), []);

  // ObservationRow → SelfObservationRecord 변환
  const rowToRecord = useCallback((row: ObservationRow, selfObservationId: string): SelfObservationRecord => ({
    id: row.id,
    selfObservationId,
    activity: row.content,
    startTime: row.startTime ?? 0,
    endTime: row.endTime ?? 0,
    satisfactionLevel: satisfactionToNumber[row.interruption] || 0,
    obstacleFactors: row.obstacleFactors || null,
    conversionMethod: row.method || null,
    isAutoLoaded: false,
    sourceTimeSlotId: null,
    createdAt: new Date(),
    updatedAt: new Date()
  }), []);

  // 커스텀 loadData: SelfObservationRecord[] → ObservationRow[]
  const loadObservationRows = useCallback(async (sessionId: string): Promise<ObservationRow[]> => {
    const records = await selfObservationRecordsApi.getAll(sessionId);
    return records.map(recordToRow);
  }, [recordToRow]);

  // 커스텀 saveData: ObservationRow[] → SelfObservationRecord[]
  const saveObservationRows = useCallback(async (sessionId: string, rows: ObservationRow[]): Promise<void> => {
    // selfObservationId가 필요한데, 여기서는 임시로 빈 문자열 사용
    // 실제로는 selfObservations 테이블에서 가져와야 함
    const records = rows.map(row => rowToRecord(row, 'temp-id'));
    await selfObservationRecordsApi.saveAll(sessionId, records);
  }, [rowToRecord]);

  // Auto-save 핸들러
  const observationHandler = useAutoSave<ObservationRow>({
    sessionId,
    defaultItem: () => ({
      id: `temp-${Date.now()}`,
      obstacleFactors: '',
      startTime: null,
      endTime: null,
      interruption: '',
      content: '',
      method: ''
    }),
    validate: (items) => {
      // 간단한 검증 (필요시 확장)
      const hasData = items.length > 0;
      return {
        hasData,
        isValid: true,
        missingItems: []
      };
    },
    loadData: loadObservationRows,
    saveData: saveObservationRows
  });

  /**
   * onSimpleUpdate: obstacleFactors, conversionMethod 업데이트용
   * (SelfObservationTable에서 Textarea 변경 시 사용)
   */
  const handleSimpleUpdate = useCallback((id: string, updates: { obstacleFactors?: string | null; conversionMethod?: string | null }) => {
    const mappedUpdates: Partial<ObservationRow> = {};
    if (updates.obstacleFactors !== undefined) {
      mappedUpdates.obstacleFactors = updates.obstacleFactors || '';
    }
    if (updates.conversionMethod !== undefined) {
      mappedUpdates.method = updates.conversionMethod || '';
    }
    observationHandler.updateItem(id, mappedUpdates);
  }, [observationHandler]);

  /**
   * 관찰 데이터 초기화
   */
  const handleReset = useCallback(async () => {
    if (!window.confirm('정말로 모든 관찰 데이터를 초기화하시겠습니까?')) {
      return;
    }

    try {
      // 모든 레코드 삭제 (빈 배열로 저장)
      await observationHandler.saveNow();
      await selfObservationRecordsApi.saveAll(sessionId, []);

      // 데이터 새로고침
      await observationHandler.reload();

      toast.success('관찰 데이터가 초기화되었습니다.');
    } catch (error) {
      console.error('데이터 초기화 실패:', error);
      toast.error('초기화에 실패했습니다.');
    }
  }, [sessionId, observationHandler]);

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
    const totalRows = observationHandler.data.length;
    const filledRows = observationHandler.data.filter(row =>
      row.content.trim() !== ''
    ).length;

    // 카테고리별 통계
    const categoryStats = DEFAULT_CATEGORIES.reduce((acc, category) => {
      const count = observationHandler.data.filter(row =>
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
  }, [observationHandler.data]);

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
                  <AutoSaveIndicator isSaving={observationHandler.isSaving} />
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
              data={observationHandler.data}
              sessionId={sessionId}
              isEditMode={isEditMode}
              onUpdate={observationHandler.updateItem}
              onSimpleUpdate={handleSimpleUpdate}
              onDelete={observationHandler.deleteItem}
              onAddTimeSlot={() => observationHandler.addItem()}
              onReorder={observationHandler.reorderItems}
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

        {/* 다음 버튼 */}
        <Button
          onClick={handleNextStep}
          className="flex items-center space-x-2 bg-green-600 hover:bg-green-700 px-8 py-3 text-base font-medium"
        >
          <span>다음 단계</span>
          <ArrowRight className="h-5 w-5" />
        </Button>
      </div>
    </div>
  );
}