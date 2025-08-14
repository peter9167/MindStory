'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import DatePicker from '@/components/ui/date-picker';
import { 
  Search,
  BarChart3,
  RotateCcw,
  Plus
} from 'lucide-react';
import { toast } from 'sonner';
import SelfObservationTable from '../../self-observation/SelfObservationTable';
import { weeklyPlanRowsApi } from '@/lib/api/time-management';
import { useAutoSave } from '@/hooks/useAutoSave';
import AutoSaveIndicator from '../AutoSaveIndicator';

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

interface SelfObservationData {
  observationName: string;
  observationDate: string;
  observationRows: ObservationRow[];
}

interface SelfObservationSectionProps {
  isEditMode: boolean;
  onDataChange: (data: SelfObservationData) => void;
}

export default function SelfObservationSection({ 
  isEditMode, 
  onDataChange 
}: SelfObservationSectionProps) {
  // 기본 정보 상태
  const [observationName, setObservationName] = useState('나의 자기 관찰 분석');
  const [observationDate, setObservationDate] = useState('');
  
  // 관찰 데이터 상태
  const [observationData, setObservationData] = useState<ObservationRow[]>([]);
  
  // 로딩 상태
  const [isLoading, setIsLoading] = useState(false);

  // 전체 데이터 결합
  const allData = {
    observationName,
    observationDate,
    observationRows: observationData
  };

  // 자동 저장 훅
  const autoSaveStatus = useAutoSave({
    data: allData,
    saveFunction: async (data: any) => {
      if (!data.observationName?.trim() || !data.observationDate?.trim()) {
        return; // 기본 정보가 없으면 저장하지 않음
      }

      // 기본 정보 저장
      await weeklyPlanRowsApi.create({
        weekLabel: 'SELF_OBS_BASIC',
        monday: data.observationName,
        tuesday: data.observationDate,
        wednesday: '',
        thursday: '',
        friday: '',
        saturday: '',
        sunday: ''
      });

      // 관찰 데이터 저장
      for (const row of data.observationRows || []) {
        if (row.category?.trim() && row.time?.trim()) {
          await weeklyPlanRowsApi.create({
            weekLabel: `SO_${row.id}`,
            monday: row.category,
            tuesday: row.time,
            wednesday: row.interruption || '',
            thursday: row.content || '',
            friday: row.method || '',
            saturday: '',
            sunday: ''
          });
        }
      }
    },
    enabled: isEditMode && !isLoading
  });

  // 컴포넌트 마운트 시 데이터 로드
  useEffect(() => {
    loadObservationData();
  }, []);

  // 데이터 변경 시 부모에게 알림 (초기 로딩 제외)
  useEffect(() => {
    if (!isLoading) {
      onDataChange(allData);
    }
  }, [observationName, observationDate, observationData, isLoading]); // onDataChange 제거하여 의존성 순환 방지

  const loadObservationData = async () => {
    try {
      setIsLoading(true);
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
      toast.error('관찰 데이터를 불러오는데 실패했습니다.');
    } finally {
      setIsLoading(false);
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
    toast.success('행이 삭제되었습니다.');
  }, []);

  /**
   * 새 관찰 행 추가
   */
  const handleAddRow = () => {
    const newRow: ObservationRow = {
      id: `time-${Date.now()}`,
      category: '',
      time: '',
      interruption: '',
      content: '',
      method: ''
    };
    setObservationData(prev => [...prev, newRow]);
  };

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

    try {
      // 1. 기존 자기관찰 데이터 삭제
      const existingRows = await weeklyPlanRowsApi.getAll();
      const selfObsRows = existingRows.filter(row => 
        row.weekLabel.startsWith('SO_') || row.weekLabel.startsWith('SELF_OBS_')
      );
      
      for (const row of selfObsRows) {
        try {
          await weeklyPlanRowsApi.delete(row.id);
        } catch (deleteError) {
          console.error(`기존 관찰 행 삭제 실패 (${row.weekLabel}):`, deleteError);
        }
      }

      // 2. 기본 정보 저장
      await weeklyPlanRowsApi.create({
        weekLabel: 'SELF_OBS_BASIC',
        monday: observationName,
        tuesday: observationDate,
        wednesday: '',
        thursday: '',
        friday: '',
        saturday: '',
        sunday: '',
        startDate: null,
        endDate: null
      });

      // 3. 관찰 데이터 저장
      for (const row of observationData) {
        const hasContent = row.category.trim() || row.time.trim() || row.interruption.trim() || 
                          row.content.trim() || row.method.trim();
        
        if (!hasContent) {
          continue;
        }

        try {
          const shortId = row.id.replace('time-', '').slice(-8);
          const weekLabel = `SO_${shortId}`;
          
          await weeklyPlanRowsApi.create({
            weekLabel: weekLabel,
            monday: row.category || '',
            tuesday: row.time || '',
            wednesday: row.interruption || '',
            thursday: row.content || '',
            friday: row.method || '',
            saturday: '',
            sunday: '',
            startDate: null,
            endDate: null
          });
        } catch (rowError) {
          console.error(`관찰 행 저장 실패 (${row.id}):`, rowError);
        }
      }
      
      toast.success(`자기 관찰 분석이 저장되었습니다. (${observationData.length}개 시간대)`);
    } catch (error) {
      console.error('관찰 데이터 저장 실패:', error);
      toast.error('저장에 실패했습니다.');
    }
  }, [observationName, observationDate, observationData]);

  /**
   * 데이터 초기화
   */
  const handleResetData = async () => {
    if (window.confirm('모든 관찰 데이터를 삭제하시겠습니까?')) {
      try {
        const existingRows = await weeklyPlanRowsApi.getAll();
        const selfObsRows = existingRows.filter(row => 
          row.weekLabel.startsWith('SO_') || row.weekLabel.startsWith('SELF_OBS_')
        );
        
        for (const row of selfObsRows) {
          await weeklyPlanRowsApi.delete(row.id);
        }

        setObservationData([]);
        setObservationName('나의 자기 관찰 분석');
        setObservationDate('');
        
        toast.success('관찰 데이터가 초기화되었습니다.');
      } catch (error) {
        console.error('데이터 초기화 실패:', error);
        toast.error('초기화에 실패했습니다.');
      }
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
          <div className="flex items-center space-x-3">
            <CardTitle className="text-xl font-semibold text-gray-800">
              자기 관찰 기본 정보
            </CardTitle>
            <AutoSaveIndicator
              isSaving={autoSaveStatus.isSaving}
              lastSaved={autoSaveStatus.lastSaved}
              hasUnsavedChanges={autoSaveStatus.hasUnsavedChanges}
            />
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* 관찰 이름 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              관찰 이름
            </label>
            {isEditMode ? (
              <Input
                value={observationName}
                onChange={(e) => setObservationName(e.target.value)}
                placeholder="관찰 이름을 입력해주세요"
                className="w-full"
              />
            ) : (
              <div className="p-3 bg-gray-50 rounded-md text-gray-900">
                {observationName || '관찰 이름이 설정되지 않았습니다'}
              </div>
            )}
          </div>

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
                <Button
                  onClick={handleResetData}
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
          {isLoading ? (
            <div className="flex justify-center items-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600" />
              <span className="ml-2 text-gray-600">데이터를 불러오는 중...</span>
            </div>
          ) : (
            <SelfObservationTable
              data={observationData}
              isEditMode={isEditMode}
              onUpdateRow={handleUpdateRow}
              onDeleteRow={handleDeleteRow}
              categories={DEFAULT_CATEGORIES}
            />
          )}
        </CardContent>
      </Card>

    </div>
  );
}