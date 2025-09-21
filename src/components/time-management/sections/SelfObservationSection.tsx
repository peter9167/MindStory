'use client';

import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import DatePicker from '@/components/ui/date-picker';
import {
  BarChart3,
  Plus,
  Save
} from 'lucide-react';
import { toast } from 'sonner';
import SelfObservationTable from '../../self-observation/SelfObservationTable';
import { selfObservationsApi } from '@/lib/api/time-management';
import { ObservationRow } from '../../self-observation/SelfObservationManager';

// 자기 관찰 분석 데이터 타입 정의 (DB 스키마 기반)
export interface ObservationRecord {
  id: string;
  activity: string;
  startTime: string;
  endTime: string;
  satisfactionLevel: number;
  obstacleFactors: string;
  conversionMethod: string;
}

interface SelfObservationData {
  observationDate: string;
  observationRecords: ObservationRecord[];
}

interface SelfObservationSectionProps {
  isEditMode: boolean;
  onDataChange: (data: SelfObservationData) => void;
  sessionId: string;
  onManualSave?: () => Promise<void>;
  hasPendingChanges?: boolean;
}

export default function SelfObservationSection({
  isEditMode,
  onDataChange,
  sessionId,
  onManualSave,
  hasPendingChanges = false
}: SelfObservationSectionProps) {
  // 기본 정보 상태
  const [observationDate, setObservationDate] = useState('');

  // 관찰 데이터 상태
  const [observationData, setObservationData] = useState<ObservationRecord[]>([]);

  // ObservationRecord를 ObservationRow로 변환
  const convertToObservationRows = (records: ObservationRecord[]): ObservationRow[] => {
    return records.map(record => {
      // 만족도 숫자를 문자열로 변환
      const satisfactionMap: Record<number, string> = {
        5: 'very-satisfied',
        4: 'satisfied',
        3: 'normal',
        2: 'dissatisfied',
        1: 'very-dissatisfied'
      };

      return {
        id: record.id,
        obstacleFactors: record.obstacleFactors,
        startTime: record.startTime,
        endTime: record.endTime,
        interruption: satisfactionMap[record.satisfactionLevel] || 'normal',
        content: record.activity,
        method: record.conversionMethod
      };
    });
  };

  // 로딩 상태
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // 전체 데이터 결합 (useMemo로 불필요한 재생성 방지)
  const allData = useMemo(() => ({
    observationDate,
    observationRecords: observationData
  }), [observationDate, observationData]);

  /**
   * 수동 저장 함수
   */
  const handleManualSave = async () => {
    if (!onManualSave) return;

    setIsSaving(true);
    try {
      await onManualSave();
      toast.success('자기 관찰 분석이 저장되었습니다!');
    } catch (error) {
      console.error('수동 저장 실패:', error);
      toast.error('저장에 실패했습니다.');
    } finally {
      setIsSaving(false);
    }
  };

  const loadObservationData = useCallback(async () => {
    try {
      setIsLoading(true);
      const observationData = await selfObservationsApi.get(sessionId);

      if (observationData) {
        const rawDate = observationData.observationDate;
        const dateValue = rawDate ? new Date(rawDate).toISOString().split('T')[0] : '';
        setObservationDate(dateValue);

        const records: ObservationRecord[] = (observationData.selfObservationRecords || []).map((record: unknown) => {
          const recordData = record as Record<string, unknown>;
          return {
            id: String(recordData.id || ''),
            activity: String(recordData.activity || ''),
            startTime: String(recordData.startTime || ''),
            endTime: String(recordData.endTime || ''),
            satisfactionLevel: Number(recordData.satisfactionLevel) || 1,
            obstacleFactors: String(recordData.obstacleFactors || ''),
            conversionMethod: String(recordData.conversionMethod || '')
          };
        });

        setObservationData(records);
      }
    } catch (error) {
      console.error('관찰 데이터 로드 실패:', error);
      toast.error('관찰 데이터를 불러오는데 실패했습니다.');
    } finally {
      setIsLoading(false);
    }
  }, [sessionId]);

  // 컴포넌트 마운트 시 데이터 로드
  useEffect(() => {
    loadObservationData();
  }, [loadObservationData]);

  // 데이터 변경 시 부모에게 알림 (초기 로딩 제외, 실제 변경시만)
  useEffect(() => {
    if (!isLoading && (observationDate || observationData.length > 0)) {
      onDataChange(allData);
    }
  }, [observationDate, observationData, isLoading]); // onDataChange 제거하여 무한 루프 방지

  /**
   * 관찰 데이터 행 업데이트
   */
  const handleUpdateRow = useCallback((id: string, updatedRow: Partial<ObservationRecord>) => {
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
    if (window.confirm('이 관찰 기록을 삭제하시겠습니까?')) {
      setObservationData(prev => prev.filter(row => row.id !== id));
      toast.success('관찰 기록이 삭제 목록에 추가되었습니다. 저장 버튼을 눌러주세요.');
    }
  }, []);

  /**
   * 새 관찰 행 추가
   */
  const handleAddRow = () => {
    const newRow: ObservationRecord = {
      id: `record-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      activity: '',
      startTime: '',
      endTime: '',
      satisfactionLevel: 3,
      obstacleFactors: '',
      conversionMethod: ''
    };
    setObservationData(prev => [...prev, newRow]);
  };

  return (
    <div className="space-y-6">
      {/* 활동 목표 및 방법 안내 카드 */}
      <Card>
        <CardContent className="pt-6 space-y-4">
          {/* 활동목표 섹션 */}
          <div>
            <h4 className="font-semibold text-gray-800 mb-2">활동목표</h4>
            <div className="bg-orange-50 p-4 rounded-lg">
              <p className="text-sm text-gray-700 leading-relaxed">
                ① 학습 과정을 관찰하고 분석하여 개선점을 찾고 더 효율적인 학습 방법을 개발할 수 있다.
              </p>
              <p className="text-sm text-gray-700 leading-relaxed mt-2">
                ② 시간대별 활동과 방해 요인을 기록하여 학습 패턴을 분석하고 개선 방안을 도출할 수 있다.
              </p>
            </div>
          </div>

          {/* 활동방법 섹션 */}
          <div>
            <h4 className="font-semibold text-gray-800 mb-2">활동방법</h4>
            <div className="bg-blue-50 p-4 rounded-lg">
              <p className="text-sm text-gray-700">
                하루 동안의 시간대별 활동을 상세하게 기록하고, 각 활동에서 발생한 방해 요인, 만족도, 그리고 개선 방안을 분석하여 자신의 학습 패턴을 파악한다.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 기본 정보 설정 */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-xl font-semibold text-gray-800">
              자기 관찰 기본 정보
            </CardTitle>

            <div className="flex items-center space-x-3">
              {/* 저장 상태 표시 */}
              {hasPendingChanges && (
                <div className="flex items-center gap-2 px-2 py-1 bg-yellow-50 border border-yellow-200 rounded text-xs text-yellow-700">
                  <div className="h-2 w-2 bg-yellow-500 rounded-full" />
                  <span>저장 대기 중</span>
                </div>
              )}

              {/* 수동 저장 버튼 - 항상 표시 */}
              {isEditMode && onManualSave && (
                <Button
                  onClick={handleManualSave}
                  disabled={isSaving}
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
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* 관찰 날짜 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              관찰 날짜
            </label>
            {isEditMode ? (
              <DatePicker
                value={observationDate}
                onChange={setObservationDate}
                placeholder="관찰할 날짜를 선택해주세요"
                className="w-full"
              />
            ) : (
              <div className="p-3 bg-gray-50 rounded-md text-gray-900">
                {observationDate || '관찰 날짜가 설정되지 않았습니다'}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* 관찰 데이터 테이블 */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <BarChart3 className="h-5 w-5 text-orange-600" />
              <CardTitle className="text-xl font-semibold text-gray-800">
                시간대별 자기 관찰 기록
              </CardTitle>
            </div>
            <div className="flex items-center space-x-3">
              {/* 저장 상태 표시 */}
              {hasPendingChanges && (
                <div className="flex items-center gap-2 px-2 py-1 bg-yellow-50 border border-yellow-200 rounded text-xs text-yellow-700">
                  <div className="h-2 w-2 bg-yellow-500 rounded-full" />
                  <span>저장 대기 중</span>
                </div>
              )}

              {/* 수동 저장 버튼 - 항상 표시 */}
              {isEditMode && onManualSave && (
                <Button
                  onClick={handleManualSave}
                  disabled={isSaving}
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

              {isEditMode && (
                <div className="flex items-center space-x-2">
                  <Button
                    onClick={handleAddRow}
                    className="flex items-center space-x-2 bg-orange-600 hover:bg-orange-700"
                    size="sm"
                  >
                    <Plus className="h-4 w-4" />
                    <span>행 추가</span>
                  </Button>
                </div>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center items-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600" />
              <span className="ml-2 text-gray-600">데이터를 불러오는 중...</span>
            </div>
          ) : (
            <SelfObservationTable
              data={convertToObservationRows(observationData.filter((row, index, arr) =>
                // 중복 ID 제거 (같은 ID의 첫 번째 항목만 유지)
                arr.findIndex(r => r.id === row.id) === index
              ))}
              isEditMode={isEditMode}
              onUpdate={(id, updatedRow) => {
                // ObservationRow를 ObservationRecord로 역변환
                const recordUpdate: Partial<ObservationRecord> = {};

                // 각 필드별로 안전하게 업데이트
                if (updatedRow.content !== undefined) {
                  recordUpdate.activity = updatedRow.content;
                }
                if (updatedRow.startTime !== undefined) {
                  recordUpdate.startTime = updatedRow.startTime;
                }
                if (updatedRow.endTime !== undefined) {
                  recordUpdate.endTime = updatedRow.endTime;
                }
                if (updatedRow.interruption !== undefined) {
                  // 만족도는 숫자로 변환
                  const satisfactionMap: Record<string, number> = {
                    'very-satisfied': 5,
                    'satisfied': 4,
                    'normal': 3,
                    'dissatisfied': 2,
                    'very-dissatisfied': 1
                  };
                  recordUpdate.satisfactionLevel = satisfactionMap[updatedRow.interruption] || parseInt(updatedRow.interruption) || 3;
                }
                if (updatedRow.obstacleFactors !== undefined) {
                  recordUpdate.obstacleFactors = updatedRow.obstacleFactors;
                }
                if (updatedRow.method !== undefined) {
                  recordUpdate.conversionMethod = updatedRow.method;
                }

                handleUpdateRow(id, recordUpdate);
              }}
              onDelete={handleDeleteRow}
              onAddTimeSlot={handleAddRow}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}