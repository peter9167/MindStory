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
  Plus,
  Save,
  CheckCircle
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
  sessionId: string;
  onManualSave?: () => Promise<void>;
  hasPendingChanges?: boolean;
  isAutoSaving?: boolean;
}

export default function SelfObservationSection({ 
  isEditMode, 
  onDataChange,
  sessionId,
  onManualSave,
  hasPendingChanges = false,
  isAutoSaving = false
}: SelfObservationSectionProps) {
  // 기본 정보 상태
  const [observationName, setObservationName] = useState('');
  const [observationDate, setObservationDate] = useState('');
  
  // 관찰 데이터 상태
  const [observationData, setObservationData] = useState<ObservationRow[]>([]);
  
  // 로딩 상태
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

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

      // 1. 기존 자기관찰 데이터 모두 삭제
      try {
        const existingRows = await weeklyPlanRowsApi.getAll(sessionId);
        const selfObsRows = existingRows.filter(row => 
          row.weekLabel.startsWith('SO_') || row.weekLabel.startsWith('SELF_OBS_')
        );
        
        console.log(`삭제할 자기관찰 행 ${selfObsRows.length}개 발견`);
        
        // 삭제 작업을 병렬로 처리하되 각각의 에러는 개별 처리
        const deletePromises = selfObsRows.map(async (row) => {
          try {
            await weeklyPlanRowsApi.delete(row.id);
            console.log(`자기관찰 행 삭제 성공: ${row.weekLabel}`);
            return { success: true, weekLabel: row.weekLabel };
          } catch (deleteError: any) {
            console.error(`기존 관찰 행 삭제 실패 (${row.weekLabel}):`, deleteError);
            // 이미 삭제된 경우는 에러가 아님
            const isAlreadyDeleted = deleteError.message?.includes('이미 삭제') || 
                                    deleteError.message?.includes('not found') ||
                                    deleteError.message?.includes('P2025');
            return { 
              success: isAlreadyDeleted, 
              weekLabel: row.weekLabel, 
              error: deleteError.message 
            };
          }
        });
        
        const deleteResults = await Promise.all(deletePromises);
        const failedDeletes = deleteResults.filter(result => !result.success);
        
        if (failedDeletes.length > 0) {
          console.warn(`${failedDeletes.length}개 행 삭제 실패, 계속 진행:`, failedDeletes);
        }
        
      } catch (listError) {
        console.error('기존 데이터 조회/삭제 실패, 계속 진행:', listError);
        // 기존 데이터 삭제에 실패해도 새 데이터 저장은 계속 진행
      }

      // 2. 기본 정보 저장
      try {
        await weeklyPlanRowsApi.create({
          sessionId: sessionId,
          weekLabel: 'SELF_OBS_BASIC',
          monday: data.observationName,
          tuesday: data.observationDate,
          wednesday: '',
          thursday: '',
          friday: '',
          saturday: '',
          sunday: ''
        });
        console.log('자기관찰 기본 정보 저장 성공');
      } catch (createError: any) {
        console.error('기본 정보 저장 실패:', createError);
        // 기본 정보 저장 실패 시 전체 프로세스 중단하지 않고 계속 진행
      }

      // 3. 현재 관찰 데이터 저장
      for (const row of data.observationRows || []) {
        const hasContent = row.category?.trim() || row.time?.trim() || row.interruption?.trim() || 
                          row.content?.trim() || row.method?.trim();
        
        if (hasContent) {
          // weekLabel 길이 제한 (20자)을 고려한 짧은 ID 생성
          const shortId = row.id.replace('time-', '').slice(-8); // 마지막 8자리만 사용
          const weekLabel = `SO_${shortId}`; // SO_ (3) + 8자리 = 11자리 (20자 제한 내)
          
          await weeklyPlanRowsApi.create({
            sessionId: sessionId,
            weekLabel: weekLabel,
            monday: row.category || '',
            tuesday: row.time || '',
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

  // 컴포넌트 마운트 시 데이터 로드
  useEffect(() => {
    loadObservationData();
  }, []);

  // 데이터 변경 시 부모에게 알림 (초기 로딩 제외)
  useEffect(() => {
    if (!isLoading) {
      console.log('Final observation data being passed to parent:', observationData.map(row => row.id));
      onDataChange(allData);
    }
  }, [observationName, observationDate, observationData, isLoading]); // onDataChange 제거하여 의존성 순환 방지

  const loadObservationData = async () => {
    try {
      setIsLoading(true);
      const planRows = await weeklyPlanRowsApi.getAll(sessionId);
      // SO_ (새 형식) 또는 SELF_OBS_ (기존 형식) 모두 지원
      const observationRows = planRows.filter(row => 
        row.weekLabel.startsWith('SO_') || row.weekLabel.startsWith('SELF_OBS_')
      );
      
      if (observationRows.length > 0) {
        const basicInfo = planRows.find(row => row.weekLabel === 'SELF_OBS_BASIC');
        if (basicInfo) {
          setObservationName(basicInfo.monday || '');
          setObservationDate(basicInfo.tuesday || '');
        }
        
        const loadedData: ObservationRow[] = observationRows
          .filter(row => row.weekLabel !== 'SELF_OBS_BASIC')
          .map((row, index) => {
            // weekLabel에서 원본 ID 복원 (고유성 보장)
            let originalId = row.weekLabel;
            if (row.weekLabel.startsWith('SO_')) {
              // 새 형식: SO_12345678 -> time-12345678-uniqueIndex
              const shortId = row.weekLabel.replace('SO_', '');
              originalId = `time-${shortId}-${Date.now()}-${index}`;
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
        
        console.log('Loaded observation data IDs:', loadedData.map(row => row.id));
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
  const handleDeleteRow = useCallback(async (id: string) => {
    try {
      // 1. 로컬 상태에서 삭제
      setObservationData(prev => prev.filter(row => row.id !== id));
      
      // 2. 삭제 즉시 자동 저장 강제 실행 (500ms 후)
      setTimeout(() => {
        autoSaveStatus.forceSave?.().catch(error => {
          console.error('삭제 후 자동 저장 실패:', error);
        });
      }, 600); // 디바운싱보다 약간 더 길게 설정
      
      toast.success('행이 삭제되었습니다.');
    } catch (error) {
      console.error('행 삭제 실패:', error);
      toast.error('삭제에 실패했습니다.');
    }
  }, [autoSaveStatus]);

  /**
   * 새 관찰 행 추가
   */
  const handleAddRow = () => {
    const newRow: ObservationRow = {
      id: `time-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      category: '',
      time: '',
      interruption: '',
      content: '',
      method: ''
    };
    console.log('Adding new row with ID:', newRow.id);
    setObservationData(prev => {
      console.log('Current data IDs before add:', prev.map(row => row.id));
      return [...prev, newRow];
    });
  };

  /**
   * 중학생 2학년 테스트 데이터로 채우기
   */
  const handleFillTestData = () => {
    const today = new Date();
    const dateStr = today.toISOString().split('T')[0];
    
    // 기본 정보 설정
    setObservationName('중2 하루 시간 사용 관찰 분석');
    setObservationDate(dateStr);

    // 중학생 2학년의 하루 일과 관찰 데이터
    const testObservationData: ObservationRow[] = [
      {
        id: `time-${Date.now()}-1`,
        category: '기본',
        time: '06:30-07:00',
        interruption: '없음',
        content: '기상, 세면, 아침 준비',
        method: '일상적 루틴'
      },
      {
        id: `time-${Date.now()}-2`,
        category: '기본',
        time: '07:00-07:30',
        interruption: '스마트폰',
        content: '아침식사',
        method: '가족과 함께'
      },
      {
        id: `time-${Date.now()}-3`,
        category: '기본',
        time: '07:30-08:10',
        interruption: '없음',
        content: '등교 준비 및 이동',
        method: '버스 이용'
      },
      {
        id: `time-${Date.now()}-4`,
        category: '기본',
        time: '08:10-15:30',
        interruption: '친구들과의 대화',
        content: '학교 수업 (1~7교시)',
        method: '강의 수강, 노트 필기'
      },
      {
        id: `time-${Date.now()}-5`,
        category: '여가활동',
        time: '15:30-16:00',
        interruption: '스마트폰',
        content: '하교 및 휴식',
        method: '친구들과 이동'
      },
      {
        id: `time-${Date.now()}-6`,
        category: '학습',
        time: '16:00-17:30',
        interruption: '없음',
        content: '수학 학원 수업',
        method: '개념 학습, 문제 풀이'
      },
      {
        id: `time-${Date.now()}-7`,
        category: '기본',
        time: '18:00-19:00',
        interruption: 'TV',
        content: '저녁식사 및 휴식',
        method: '가족과 함께'
      },
      {
        id: `time-${Date.now()}-8`,
        category: '학습',
        time: '19:00-20:30',
        interruption: '스마트폰',
        content: '숙제 및 복습 (영어, 국어)',
        method: '자기주도학습'
      },
      {
        id: `time-${Date.now()}-9`,
        category: '학습',
        time: '20:30-21:30',
        interruption: '없음',
        content: '수학 문제 풀이',
        method: '개인 학습'
      },
      {
        id: `time-${Date.now()}-10`,
        category: '여가활동',
        time: '21:30-22:30',
        interruption: '게임',
        content: '휴식, 스마트폰 사용',
        method: '개인 시간'
      },
      {
        id: `time-${Date.now()}-11`,
        category: '기본',
        time: '22:30-23:00',
        interruption: '없음',
        content: '세면 및 취침 준비',
        method: '일상적 루틴'
      }
    ];

    setObservationData(testObservationData);
    toast.success('중학생 2학년 자기관찰 테스트 데이터가 입력되었습니다.');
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
        sessionId: sessionId,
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
            sessionId: sessionId,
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
        const existingRows = await weeklyPlanRowsApi.getAll(sessionId);
        const selfObsRows = existingRows.filter(row => 
          row.weekLabel.startsWith('SO_') || row.weekLabel.startsWith('SELF_OBS_')
        );
        
        for (const row of selfObsRows) {
          await weeklyPlanRowsApi.delete(row.id);
        }

        setObservationData([]);
        setObservationName('');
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
                  className="bg-orange-50 hover:bg-orange-100 text-orange-600 border-orange-200"
                >
                  중2 데이터로 채우기
                </Button>
              )} */}
            </div>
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
              data={observationData.filter((row, index, arr) => 
                // 중복 ID 제거 (같은 ID의 첫 번째 항목만 유지)
                arr.findIndex(r => r.id === row.id) === index
              )}
              isEditMode={isEditMode}
              onUpdate={handleUpdateRow}
              onDelete={handleDeleteRow}
              onAddTimeSlot={handleAddRow}
            />
          )}
        </CardContent>
      </Card>

    </div>
  );
}