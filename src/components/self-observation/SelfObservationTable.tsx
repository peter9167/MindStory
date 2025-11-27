'use client';

import ActivityCombobox from '@/components/ui/activity-combobox';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { DebouncedTextarea } from '@/components/ui/debounced-input';
import { formatMinutesToTimeString } from '@/lib/time-utils';
import { ChevronDown, ChevronUp } from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { DEFAULT_CATEGORIES, type ActivityCategory } from '@/lib/constants/activity-categories';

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
  isFixed?: boolean;      // 고정 시간 여부
  isNetStudy?: boolean;   // 순공시간 여부
  isOvernight?: boolean;  // 자정 넘김 여부 (다음날까지 이어지는 활동)
  activityDate?: Date | null; // 활동 날짜
}

// 시간 슬롯 정보
interface TimeSlotInfo {
  id: string;                // 시간 슬롯 ID
  startTime: number | null;  // 시작 시간 (분)
  endTime: number | null;    // 종료 시간 (분)
  isOvernight?: boolean;     // 자정 넘김 여부
  activityDate?: Date | null; // 활동 날짜
}

// 활동별 그룹 인터페이스
interface ActivityGroup {
  id: string;                    // 그룹 고유 ID (React key용)
  activity: string;              // 활동명
  timeSlots: TimeSlotInfo[];     // 시간 목록 (여러 개)
  totalMinutes: number;          // 총 합계 시간 (분)
  interruption: string;          // 만족도 (그룹당 1개)
  obstacleFactors: string;       // 요인 분석 (그룹당 1개)
  method: string;                // 개선 방법 (그룹당 1개)
  backgroundColor: string;       // 그룹 배경색
  isFixed?: boolean;             // 고정 시간 여부
  isNetStudy?: boolean;          // 순공시간 여부
}

// 만족도에 따른 저해 요인 제안
const OBSTACLE_SUGGESTIONS = {
  'very-satisfied': [
    '특별한 저해 요인 없음',
    '계속 집중할 수 있었음',
    '환경이 최적화되어 있음'
  ],
  'satisfied': [
    '가끔 주의가 분산됨',
    '약간의 소음',
    '가벼운 피로감'
  ],
  'normal': [
    '스마트폰 알림',
    '주변 소음',
    '집중력 부족',
    '졸음'
  ],
  'dissatisfied': [
    '지속적인 방해',
    '환경 부적절',
    '동기 부족',
    '스트레스',
    '피로감'
  ],
  'very-dissatisfied': [
    '심각한 방해 요소',
    '극도의 집중력 부족',
    '강한 스트레스',
    '환경 매우 부적절',
    '의욕 상실'
  ]
};

interface SelfObservationTableProps {
  data: ObservationRow[];
  categories?: ActivityCategory[];
  sessionId: string;
  isEditMode: boolean;
  onUpdate: (id: string, updatedRow: Partial<ObservationRow>) => void;
  onSimpleUpdate: (id: string, updates: { obstacleFactors?: string | null; conversionMethod?: string | null }) => void;
  onDelete: (id: string) => void;
}

export default function SelfObservationTable({
  data,
  categories: initialCategories = DEFAULT_CATEGORIES,
  sessionId,
  isEditMode,
  onUpdate,
  onSimpleUpdate,
  onDelete
}: SelfObservationTableProps) {
  // 직접 입력 관리를 위한 state
  const [customInputs, setCustomInputs] = useState<Record<string, string>>({});
  // 사용자 정의 활동 목록 (DB 기반)
  const [customActivities, setCustomActivities] = useState<string[]>([]);
  // 아코디언 펼침/접힘 상태 (활동명 기준)
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());

  // DB에서 사용자 정의 활동 로드
  const loadCustomActivities = useCallback(async () => {
    try {
      const response = await fetch(`/api/time-management/custom-activities?sessionId=${sessionId}`);
      if (response.ok) {
        const activities = await response.json();
        setCustomActivities(activities);
      }
    } catch (error) {
      console.error('Failed to load custom activities:', error);
    }
  }, [sessionId]);

  // 초기 로드
  useEffect(() => {
    loadCustomActivities();
  }, [loadCustomActivities]);

  // 사용자 정의 활동을 "기타" 카테고리에 추가
  const categories = useMemo(() => {
    return initialCategories.map(category => {
      if (category.id === 'other') {
        // "기타" 카테고리에 직접입력 + 사용자 정의 활동 추가
        return {
          ...category,
          activities: ['직접입력', ...customActivities]
        };
      }
      return category;
    });
  }, [initialCategories, customActivities]);

  /**
   * 시간순으로 정렬된 데이터
   */
  const sortedData = useMemo(() => {
    return [...data].sort((a, b) => {
      const timeA = a.startTime ?? 0;
      const timeB = b.startTime ?? 0;
      return timeA - timeB; // 시간이 낮은 순서대로 정렬
    });
  }, [data]);

  /**
   * 시간 유형 레이블 가져오기
   */
  const getTimeTypeLabel = useCallback((isFixed?: boolean, isNetStudy?: boolean): string => {
    if (isFixed) return '고정';
    if (isNetStudy) return '순공';
    return '가용';
  }, []);

  /**
   * 시간 유형별 색상 스타일 가져오기 (고정시간표와 동일한 색상 시스템)
   */
  const getTimeTypeStyle = useCallback((isFixed?: boolean, isNetStudy?: boolean): string => {
    if (isFixed) {
      // 고정시간: 레드 계열
      return 'bg-secondary-50 text-secondary-700 border border-secondary-500';
    }
    if (isNetStudy) {
      // 순공시간: 퍼플 계열
      return 'bg-purple-50 text-purple-700 border border-purple-600';
    }
    // 가용시간: 민트 그린 계열
    return 'bg-primary-50 text-primary-600 border border-primary-500';
  }, []);

  /**
   * 날짜와 시간을 함께 포맷 (MM/DD(HH:mm~HH:mm))
   * 종료 시간이 시작 시간보다 작으면 "(다음날)" 표시
   */
  const formatDateTimeSlot = useCallback((activityDate: Date | null | undefined, startTime: number | null, endTime: number | null): string => {
    if (startTime === null || endTime === null) return '-';

    // 날짜 포맷 (MM/DD)
    let datePrefix = '';
    if (activityDate) {
      const date = new Date(activityDate);
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      datePrefix = `${month}/${day}`;
    }

    // 시간 포맷 (HH:mm~HH:mm) + 다음날 표시
    const endTimeStr = formatMinutesToTimeString(Number(endTime));
    const nextDayIndicator = Number(endTime) < Number(startTime) ? '(다음날)' : '';
    const timeRange = `${formatMinutesToTimeString(Number(startTime))} ~ ${endTimeStr}${nextDayIndicator}`;

    // 날짜가 있으면 "MM/DD(HH:mm~HH:mm)", 없으면 "HH:mm~HH:mm"만
    return datePrefix ? `${datePrefix}(${timeRange})` : timeRange;
  }, []);

  /**
   * 활동별로 그룹화된 데이터 (시간 슬롯별로 분리)
   */
  const groupedData = useMemo(() => {
    const groups = new Map<string, ActivityGroup>();

    sortedData.forEach((record) => {
      const activity = record.content || '미분류';

      if (!groups.has(activity)) {
        // 첫 번째 레코드의 값을 그룹 대표값으로 사용
        groups.set(activity, {
          id: `group-${activity}`, // 그룹 고유 ID
          activity,
          timeSlots: [],
          totalMinutes: 0,
          interruption: record.interruption || '',
          obstacleFactors: record.obstacleFactors || '',
          method: record.method || '',
          backgroundColor: '', // 배경색 제거
          isFixed: record.isFixed,
          isNetStudy: record.isNetStudy
        });
      }

      const group = groups.get(activity)!;

      // interruption, obstacleFactors, method 업데이트 (빈 값이 아니면 덮어쓰기)
      // 모든 레코드의 최신 값을 반영 (handleGroupInterruptionUpdate가 모든 레코드를 동일하게 업데이트함)
      if (record.interruption) {
        group.interruption = record.interruption;
      }
      if (record.obstacleFactors) {
        group.obstacleFactors = record.obstacleFactors;
      }
      if (record.method) {
        group.method = record.method;
      }

      // 시간 슬롯 추가
      group.timeSlots.push({
        id: record.id,
        startTime: record.startTime,
        endTime: record.endTime,
        isOvernight: record.isOvernight,
        activityDate: record.activityDate
      });

      // 시간 계산
      if (record.startTime !== null && record.endTime !== null) {
        let duration = Number(record.endTime) - Number(record.startTime);
        // 종료 시간이 시작 시간보다 작으면 다음날로 처리
        if (duration < 0) {
          duration += 1440; // 24시간(1440분) 추가
        }
        group.totalMinutes += duration;
      }
    });

    return Array.from(groups.values());
  }, [sortedData]);

  /**
   * 셀 값 업데이트 핸들러
   */
  const handleCellUpdate = useCallback((
    id: string,
    field: keyof ObservationRow,
    value: string | number | null
  ) => {
    onUpdate(id, { [field]: value });
  }, [onUpdate]);

  /**
   * 그룹 내 공통 필드 업데이트 핸들러 (만족도용)
   */
  const handleGroupInterruptionUpdate = useCallback((
    activity: string,
    value: string
  ) => {
    // 실제 데이터 업데이트
    const activityRecords = data.filter(record => record.content === activity);
    activityRecords.forEach(record => {
      onUpdate(record.id, { interruption: value });
    });
  }, [data, onUpdate]);

  /**
   * 요인 분석 필드 업데이트
   * DebouncedTextarea에서 2초 debounce 후 호출됨
   */
  const handleObstacleFactorsChange = useCallback((activity: string, value: string) => {
    const activityRecords = data.filter(record => record.content === activity);
    activityRecords.forEach(record => {
      onSimpleUpdate(record.id, { obstacleFactors: value || null });
    });
  }, [data, onSimpleUpdate]);

  /**
   * 개선 방법 필드 업데이트
   * DebouncedTextarea에서 2초 debounce 후 호출됨
   */
  const handleMethodChange = useCallback((activity: string, value: string) => {
    const activityRecords = data.filter(record => record.content === activity);
    activityRecords.forEach(record => {
      onSimpleUpdate(record.id, { conversionMethod: value || null });
    });
  }, [data, onSimpleUpdate]);

  /**
   * 직접 입력 핸들러
   */
  const handleCustomInputChange = useCallback((id: string, value: string) => {
    setCustomInputs(prev => ({
      ...prev,
      [id]: value
    }));
  }, []);

  /**
   * 직접 입력 완료 핸들러
   */
  const handleCustomInputComplete = useCallback((id: string) => {
    const customValue = customInputs[id]?.trim();

    if (customValue) {
      // 레코드 업데이트
      onUpdate(id, { content: customValue });

      // 직접 입력한 활동은 DB에 자동 저장됨 (activity 필드)
      // customActivities 재로드
      setTimeout(() => loadCustomActivities(), 500);

      // 입력 상태 정리
      setCustomInputs(prev => {
        const newInputs = { ...prev };
        delete newInputs[id];
        return newInputs;
      });
    }
  }, [customInputs, onUpdate, loadCustomActivities]);

  /**
   * 직접 입력 취소 핸들러
   */
  const handleCustomInputCancel = useCallback((id: string) => {
    onUpdate(id, { content: '' });
    setCustomInputs(prev => {
      const newInputs = { ...prev };
      delete newInputs[id];
      return newInputs;
    });
  }, [onUpdate]);

  /**
   * 아코디언 토글 핸들러
   */
  const toggleGroup = useCallback((activity: string) => {
    setExpandedGroups(prev => {
      const next = new Set(prev);
      if (next.has(activity)) {
        next.delete(activity);
      } else {
        next.add(activity);
      }
      return next;
    });
  }, []);


  /**
   * 만족도 영어 값을 한국어로 변환
   */
  const getSatisfactionText = useCallback((satisfaction: string) => {
    const satisfactionMap: Record<string, string> = {
      'very-satisfied': '매우 만족',
      'satisfied': '만족',
      'normal': '보통',
      'dissatisfied': '불만족',
      'very-dissatisfied': '매우 불만족'
    };
    return satisfactionMap[satisfaction] || satisfaction;
  }, []);

  /**
   * 만족도에 따른 저해 요인 제안 텍스트 가져오기
   */
  const getObstaclePlaceholder = useCallback((satisfaction: string) => {
    const suggestions = OBSTACLE_SUGGESTIONS[satisfaction as keyof typeof OBSTACLE_SUGGESTIONS];
    if (suggestions && suggestions.length > 0) {
      return `예: ${suggestions.slice(0, 3).join(', ')}`;
    }
    return '저해 요인을 입력하세요';
  }, []);

  /**
   * 만족도에 따른 저해 요인 / 성공 요인 label 결정
   */
  const getObstacleLabel = useCallback((satisfaction: string) => {
    if (satisfaction === 'satisfied' || satisfaction === 'very-satisfied') {
      return '성공 요인';
    }
    return '저해 요인';
  }, []);

  /**
   * 만족도에 따른 전환 방법 label 결정
   */
  const getConversionLabel = useCallback((satisfaction: string) => {
    if (satisfaction === 'satisfied' || satisfaction === 'very-satisfied') {
      return '유지/발전 방법';
    }
    return '전환 방법';
  }, []);

  /**
   * 만족도에 따른 전환 방법 placeholder 결정
   */
  const getConversionPlaceholder = useCallback((satisfaction: string) => {
    if (satisfaction === 'satisfied' || satisfaction === 'very-satisfied') {
      return '유지하거나 더 발전시킬 방법을 입력하세요';
    }
    return '개선하거나 전환할 방법을 입력하세요';
  }, []);

  if (!isEditMode) {
    // View 모드: 읽기 전용 테이블
    return (
      <>
        {/* 데스크톱 테이블 뷰 */}
        <div className="hidden md:block overflow-x-auto border border-gray-300 rounded-lg">
          <Table className="table-fixed w-full">
            <TableHeader>
              <TableRow className="bg-[#3d7a5e] border-b border-gray-300">
                <TableHead className="text-center font-semibold w-[100px] text-white py-3.5 border-r border-gray-300">활동</TableHead>
                <TableHead className="text-center font-semibold w-[250px] text-white py-3.5 border-r border-gray-300">시간</TableHead>
                <TableHead className="text-center font-semibold w-[110px] text-white py-3.5 border-r border-gray-300">만족</TableHead>
                <TableHead className="text-center font-semibold w-[200px] text-white py-3.5 border-r border-gray-300">요인 분석</TableHead>
                <TableHead className="text-center font-semibold w-[200px] text-white py-3.5">개선 방법</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {groupedData.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-gray-500">
                    추가된 항목이 없습니다
                  </TableCell>
                </TableRow>
              ) : groupedData.map((group) => {
                return (
                  <TableRow
                    key={group.activity}
                    className="hover:bg-primary-50/30 border-b border-gray-300"
                  >
                    {/* 활동 컬럼 */}
                    <TableCell className="text-center align-middle font-medium bg-white text-gray-800 py-4 whitespace-normal">
                      <div className="flex flex-col items-center gap-1">
                        <span className="text-sm break-all">{group.activity}</span>
                        <span className={`text-xs px-2 py-0.5 rounded ${getTimeTypeStyle(group.isFixed, group.isNetStudy)}`}>
                          {getTimeTypeLabel(group.isFixed, group.isNetStudy)}
                        </span>
                      </div>
                    </TableCell>

                    {/* 시간 컬럼 - 아코디언 방식 */}
                    <TableCell className="align-middle text-center bg-white text-gray-800 py-4">
                      {group.timeSlots.length > 1 ? (
                        <div>
                          {/* 종합시간 헤더 (클릭 가능) */}
                          <button
                            onClick={() => toggleGroup(group.activity)}
                            className="w-full flex items-center justify-center gap-2 text-sm font-semibold text-primary-700 bg-primary-50 hover:bg-primary-100 rounded-md py-2 px-4 transition-colors"
                          >
                            <span className="whitespace-nowrap">총합: {formatMinutesToTimeString(group.totalMinutes)} ({group.timeSlots.length}개)</span>
                            {expandedGroups.has(group.activity) ? (
                              <ChevronUp className="h-4 w-4 flex-shrink-0" />
                            ) : (
                              <ChevronDown className="h-4 w-4 flex-shrink-0" />
                            )}
                          </button>

                          {/* 시간 슬롯 목록 (펼쳐졌을 때만 표시) */}
                          {expandedGroups.has(group.activity) && (
                            <div className="mt-2 grid grid-cols-1 gap-2">
                              {group.timeSlots.map((slot) => (
                                <div key={slot.id} className="flex items-center justify-center px-2 py-1 bg-white rounded-md border border-gray-200 text-sm whitespace-nowrap">
                                  {formatDateTimeSlot(slot.activityDate, slot.startTime, slot.endTime)}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ) : (
                        // 시간 슬롯이 1개일 때는 바로 표시
                        <div className="flex justify-center">
                          {group.timeSlots[0] && (
                            <div className="inline-flex items-center px-2 py-1 bg-white rounded-md border border-gray-200 text-sm whitespace-nowrap">
                              {formatDateTimeSlot(group.timeSlots[0].activityDate, group.timeSlots[0].startTime, group.timeSlots[0].endTime)}
                            </div>
                          )}
                        </div>
                      )}
                    </TableCell>

                    {/* 만족도 컬럼 - 그룹당 1개 */}
                    <TableCell className="text-center align-middle bg-white text-gray-800 py-4">
                      {group.interruption ? getSatisfactionText(group.interruption) : '-'}
                    </TableCell>

                    {/* 요인 분석 컬럼 - 만족도 선택 시에만 표시 */}
                    <TableCell className="align-top text-center bg-white text-gray-800 py-4 whitespace-normal">
                      {group.interruption ? (
                        <>
                          <div className="text-sm text-white mb-2 text-center font-semibold bg-primary-600 rounded px-2 py-1">
                            {getObstacleLabel(group.interruption)}
                          </div>
                          <div className="text-center break-all">{group.obstacleFactors || '-'}</div>
                        </>
                      ) : (
                        <div className="text-center text-gray-400">-</div>
                      )}
                    </TableCell>

                    {/* 개선 방법 컬럼 - 만족도 선택 시에만 표시 */}
                    <TableCell className="align-top text-center bg-white text-gray-800 py-4 whitespace-normal">
                      {group.interruption ? (
                        <>
                          <div className="text-sm text-white mb-2 text-center font-semibold bg-primary-600 rounded px-2 py-1">
                            {getConversionLabel(group.interruption)}
                          </div>
                          <div className="text-center break-all">{group.method || '-'}</div>
                        </>
                      ) : (
                        <div className="text-center text-gray-400">-</div>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>

        {/* 모바일 카드 뷰 */}
        <div className="block md:hidden max-h-[600px] overflow-y-auto space-y-3 sm:space-y-4 pr-1">
          {groupedData.length === 0 ? (
            <div className="text-center py-8 text-gray-500 bg-white rounded-lg border border-gray-300">
              추가된 항목이 없습니다
            </div>
          ) : groupedData.map((group) => {
            return (
              <div key={group.activity} className="rounded-lg bg-white shadow-sm border border-gray-300">
                {/* 활동별 단일 카드 (시간 목록 포함) */}
                <div className="p-3 sm:p-4 space-y-2 sm:space-y-3">
                  <div>
                    <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">활동</Label>
                    <div className="flex items-center gap-2">
                      <div className="text-sm font-medium text-gray-900">{group.activity}</div>
                      <span className={`text-xs px-2 py-0.5 rounded ${getTimeTypeStyle(group.isFixed, group.isNetStudy)}`}>
                        {getTimeTypeLabel(group.isFixed, group.isNetStudy)}
                      </span>
                    </div>
                  </div>
                  <div>
                    <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">시간</Label>
                    {group.timeSlots.length > 1 ? (
                      <div>
                        {/* 종합시간 헤더 (클릭 가능) */}
                        <button
                          onClick={() => toggleGroup(group.activity)}
                          className="w-full flex items-center justify-center gap-2 text-sm font-semibold text-primary-700 bg-primary-50 hover:bg-primary-100 rounded-md py-2 px-4 transition-colors"
                        >
                          <span className="whitespace-nowrap">총합: {formatMinutesToTimeString(group.totalMinutes)} ({group.timeSlots.length}개)</span>
                          {expandedGroups.has(group.activity) ? (
                            <ChevronUp className="h-4 w-4 flex-shrink-0" />
                          ) : (
                            <ChevronDown className="h-4 w-4 flex-shrink-0" />
                          )}
                        </button>

                        {/* 시간 슬롯 목록 (펼쳐졌을 때만 표시) */}
                        {expandedGroups.has(group.activity) && (
                          <div className="mt-2 grid grid-cols-1 gap-2">
                            {group.timeSlots.map((slot) => (
                              <div key={slot.id} className="flex items-center justify-center px-2 py-1 bg-white rounded-md border border-gray-200 text-sm whitespace-nowrap">
                                {formatDateTimeSlot(slot.activityDate, slot.startTime, slot.endTime)}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : (
                      // 시간 슬롯이 1개일 때는 바로 표시
                      <div className="flex flex-wrap gap-2 justify-start">
                        {group.timeSlots[0] && (
                          <div className="inline-flex items-center px-2 py-1 bg-white rounded-md border border-gray-200 text-sm whitespace-nowrap">
                            {formatDateTimeSlot(group.timeSlots[0].activityDate, group.timeSlots[0].startTime, group.timeSlots[0].endTime)}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  <div>
                    <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">만족</Label>
                    <div className="text-sm text-gray-900 font-medium">
                      {group.interruption ? getSatisfactionText(group.interruption) : '-'}
                    </div>
                  </div>
                  {group.interruption && (
                    <div>
                      <div className="text-sm text-white mb-2 font-semibold bg-primary-600 rounded px-2 py-1 text-left">
                        {getObstacleLabel(group.interruption)}
                      </div>
                      <div className="text-sm text-gray-900 whitespace-pre-wrap">{group.obstacleFactors || '-'}</div>
                    </div>
                  )}
                  {group.interruption && (
                    <div>
                      <div className="text-sm text-white mb-2 font-semibold bg-primary-600 rounded px-2 py-1 text-left">
                        {getConversionLabel(group.interruption)}
                      </div>
                      <div className="text-sm text-gray-900 whitespace-pre-wrap">{group.method || '-'}</div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </>
    );
  }

  // Edit 모드: 편집 가능한 테이블
  return (
    <div className="space-y-4">
      {/* 데스크톱 테이블 뷰 */}
      <div className="hidden md:block overflow-x-auto border border-gray-300 rounded-lg">
        <Table className="table-fixed w-full">
          <TableHeader>
            <TableRow className="bg-[#3d7a5e] border-b border-gray-300">
              <TableHead className="text-center font-semibold w-[100px] text-white py-3.5 border-r border-gray-300">활동</TableHead>
              <TableHead className="text-center font-semibold w-[250px] text-white py-3.5 border-r border-gray-300">시간</TableHead>
              <TableHead className="text-center font-semibold w-[110px] text-white py-3.5 border-r border-gray-300">만족</TableHead>
              <TableHead className="text-center font-semibold w-[200px] text-white py-3.5 border-r border-gray-300">요인 분석</TableHead>
              <TableHead className="text-center font-semibold w-[200px] text-white py-3.5">개선 방법</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {groupedData.map((group) => {
              return (
                <TableRow key={group.id} className="hover:bg-primary-50/30 border-b border-gray-300">
                  {/* 활동 내용 - 보기 모드처럼 텍스트로 표시 */}
                  <TableCell className="align-middle text-center bg-white text-gray-800 whitespace-normal">
                    <div className="flex flex-col items-center gap-1">
                      <div className="text-sm font-medium break-all">
                        {group.activity}
                      </div>
                      <span className={`text-xs px-2 py-0.5 rounded ${getTimeTypeStyle(group.isFixed, group.isNetStudy)}`}>
                        {getTimeTypeLabel(group.isFixed, group.isNetStudy)}
                      </span>
                    </div>
                  </TableCell>

                  {/* 시간 - 아코디언 방식 */}
                  <TableCell className="align-middle text-center bg-white text-gray-800">
                    {group.timeSlots.length > 1 ? (
                      <div>
                        {/* 종합시간 헤더 (클릭 가능) */}
                        <button
                          onClick={() => toggleGroup(group.activity)}
                          className="w-full flex items-center justify-center gap-2 text-sm font-semibold text-primary-700 bg-primary-50 hover:bg-primary-100 rounded-md py-2 px-4 transition-colors"
                        >
                          <span className="whitespace-nowrap">총합: {formatMinutesToTimeString(group.totalMinutes)} ({group.timeSlots.length}개)</span>
                          {expandedGroups.has(group.activity) ? (
                            <ChevronUp className="h-4 w-4 flex-shrink-0" />
                          ) : (
                            <ChevronDown className="h-4 w-4 flex-shrink-0" />
                          )}
                        </button>

                        {/* 시간 슬롯 목록 (펼쳐졌을 때만 표시) */}
                        {expandedGroups.has(group.activity) && (
                          <div className="mt-2 grid grid-cols-1 gap-2">
                            {group.timeSlots.map((slot) => (
                              <div key={slot.id} className="flex items-center justify-center px-2 py-1 bg-white rounded-md border border-gray-200 text-sm whitespace-nowrap">
                                {formatDateTimeSlot(slot.activityDate, slot.startTime, slot.endTime)}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : (
                      // 시간 슬롯이 1개일 때는 바로 표시
                      <div className="flex justify-center">
                        {group.timeSlots[0] && (
                          <div className="inline-flex items-center px-2 py-1 bg-white rounded-md border border-gray-200 text-sm whitespace-nowrap">
                            {formatDateTimeSlot(group.timeSlots[0].activityDate, group.timeSlots[0].startTime, group.timeSlots[0].endTime)}
                          </div>
                        )}
                      </div>
                    )}
                  </TableCell>

                  {/* 만족도 - 그룹 전체 동기화 */}
                  <TableCell className="align-middle text-center bg-white text-gray-800">
                    <div className="flex justify-center">
                      <Select
                        value={group.interruption || undefined}
                        onValueChange={(value) => handleGroupInterruptionUpdate(group.activity, value)}
                      >
                        <SelectTrigger className="text-base justify-center text-center w-[130px]">
                          <SelectValue placeholder="선택" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="very-satisfied">매우 만족</SelectItem>
                          <SelectItem value="satisfied">만족</SelectItem>
                          <SelectItem value="normal">보통</SelectItem>
                          <SelectItem value="dissatisfied">불만족</SelectItem>
                          <SelectItem value="very-dissatisfied">매우 불만족</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </TableCell>

                  {/* 요인 분석 - 만족도 선택 시에만 표시 */}
                  <TableCell className="align-middle text-center bg-white text-gray-800">
                    {group.interruption && (
                      <div className="flex flex-col">
                        {/* 라벨 */}
                        <div className="text-sm text-white text-center font-semibold bg-primary-600 rounded px-2 py-2 mb-2">
                          {getObstacleLabel(group.interruption)}
                        </div>
                        {/* DebouncedTextarea - 2초 debounce */}
                        <DebouncedTextarea
                          placeholder={
                            getObstacleLabel(group.interruption) === '성공 요인'
                              ? '잘된 점을 입력하세요'
                              : getObstaclePlaceholder(group.interruption)
                          }
                          value={group.obstacleFactors || ''}
                          onChange={(value) => handleObstacleFactorsChange(group.activity, value)}
                          className="min-h-[60px] resize-none placeholder:text-gray-400 placeholder:font-normal text-center"
                          debounceMs={1000}
                        />
                      </div>
                    )}
                  </TableCell>

                  {/* 개선 방법 - 만족도 선택 시에만 표시 */}
                  <TableCell className="align-middle text-center bg-white text-gray-800">
                    {group.interruption && (
                      <div className="flex flex-col">
                        {/* 라벨 */}
                        <div className="text-sm text-white text-center font-semibold bg-primary-600 rounded px-2 py-2 mb-2">
                          {getConversionLabel(group.interruption)}
                        </div>
                        {/* DebouncedTextarea - 2초 debounce */}
                        <DebouncedTextarea
                          placeholder={getConversionPlaceholder(group.interruption)}
                          value={group.method || ''}
                          onChange={(value) => handleMethodChange(group.activity, value)}
                          className="min-h-[60px] resize-none placeholder:text-gray-400 placeholder:font-normal text-center"
                          debounceMs={1000}
                        />
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {/* 모바일 카드 뷰 */}
      <div className="block md:hidden max-h-[600px] overflow-y-auto space-y-3 sm:space-y-4 pr-1">
        {groupedData.map((group) => {
          return (
            <div key={group.activity} className="rounded-lg bg-white shadow-sm border border-gray-300">
              {/* 활동별 단일 카드 */}
              <div className="p-3 sm:p-4 space-y-2 sm:space-y-3">
                {/* 활동 - 텍스트로 표시 */}
                <div>
                  <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">활동</Label>
                  <div className="flex items-center gap-2">
                    <div className="text-sm font-medium">{group.activity}</div>
                    <span className={`text-xs px-2 py-0.5 rounded ${getTimeTypeStyle(group.isFixed, group.isNetStudy)}`}>
                      {getTimeTypeLabel(group.isFixed, group.isNetStudy)}
                    </span>
                  </div>
                </div>

                {/* 시간 슬롯 목록 - 아코디언 방식 */}
                <div>
                  <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">시간</Label>
                  {group.timeSlots.length > 1 ? (
                    <div>
                      {/* 종합시간 헤더 (클릭 가능) */}
                      <button
                        onClick={() => toggleGroup(group.activity)}
                        className="w-full flex items-center justify-center gap-2 text-sm font-semibold text-primary-700 bg-primary-50 hover:bg-primary-100 rounded-md py-2 px-4 transition-colors"
                      >
                        <span className="whitespace-nowrap">총합: {formatMinutesToTimeString(group.totalMinutes)} ({group.timeSlots.length}개)</span>
                        {expandedGroups.has(group.activity) ? (
                          <ChevronUp className="h-4 w-4 flex-shrink-0" />
                        ) : (
                          <ChevronDown className="h-4 w-4 flex-shrink-0" />
                        )}
                      </button>

                      {/* 시간 슬롯 목록 (펼쳐졌을 때만 표시) */}
                      {expandedGroups.has(group.activity) && (
                        <div className="mt-2 grid grid-cols-1 gap-2">
                          {group.timeSlots.map((slot) => (
                            <div key={slot.id} className="flex items-center justify-center px-2 py-1 bg-white rounded-md border border-gray-200 text-sm whitespace-nowrap">
                              {formatDateTimeSlot(slot.activityDate, slot.startTime, slot.endTime)}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    // 시간 슬롯이 1개일 때는 바로 표시
                    <div className="flex flex-wrap gap-2 justify-start">
                      {group.timeSlots[0] && (
                        <div className="inline-flex items-center px-2 py-1 bg-white rounded-md border border-gray-200 text-sm whitespace-nowrap">
                          {formatDateTimeSlot(group.timeSlots[0].activityDate, group.timeSlots[0].startTime, group.timeSlots[0].endTime)}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* 만족도 - 그룹 전체 공유 */}
                <div>
                  <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">만족도</Label>
                  <Select
                    value={group.interruption || undefined}
                    onValueChange={(value) => handleGroupInterruptionUpdate(group.activity, value)}
                  >
                    <SelectTrigger className="w-full text-sm text-left justify-start data-[placeholder]:text-gray-500 focus-visible:ring-0">
                      <SelectValue placeholder="선택" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="very-satisfied">매우 만족</SelectItem>
                      <SelectItem value="satisfied">만족</SelectItem>
                      <SelectItem value="normal">보통</SelectItem>
                      <SelectItem value="dissatisfied">불만족</SelectItem>
                      <SelectItem value="very-dissatisfied">매우 불만족</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* 요인 분석 - 만족도 선택 시에만 표시 */}
                {group.interruption && (
                  <div>
                    <div className="text-sm text-white mb-2 font-semibold bg-primary-600 rounded px-2 py-1 text-left">
                      {getObstacleLabel(group.interruption)}
                    </div>
                    <DebouncedTextarea
                      placeholder={
                        getObstacleLabel(group.interruption) === '성공 요인'
                          ? '잘된 점을 입력하세요'
                          : getObstaclePlaceholder(group.interruption)
                      }
                      value={group.obstacleFactors || ''}
                      onChange={(value) => handleObstacleFactorsChange(group.activity, value)}
                      className="min-h-[60px] resize-none placeholder:text-gray-400 placeholder:font-normal text-sm text-left"
                      debounceMs={1000}
                    />
                  </div>
                )}

                {/* 개선 방법 - 만족도 선택 시에만 표시 */}
                {group.interruption && (
                  <div>
                    <div className="text-sm text-white mb-2 font-semibold bg-primary-600 rounded px-2 py-1 text-left">
                      {getConversionLabel(group.interruption)}
                    </div>
                    <DebouncedTextarea
                      placeholder={getConversionPlaceholder(group.interruption)}
                      value={group.method || ''}
                      onChange={(value) => handleMethodChange(group.activity, value)}
                      className="min-h-[60px] resize-none placeholder:text-gray-400 placeholder:font-normal text-sm text-left"
                      debounceMs={1000}
                    />
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

    </div>
  );
}