'use client';

import React, { useState, useCallback, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus, Trash2, Clock, Settings } from 'lucide-react';
import { TimeScheduleRow } from '@/types/schedule';
import { DayOfWeek } from '@/types/time-management';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface WeeklyCalendarScheduleProps {
  data: TimeScheduleRow[];
  isEditMode: boolean;
  onUpdate: (id: string, updatedRow: Partial<TimeScheduleRow>) => void;
  onDelete: (id: string) => void;
  onAddTimeSlot: () => void;
}

interface TimeSlot {
  startTime: string;
  endTime: string;
  activity: string;
  timeType: 'fixed' | 'available';
}

export default function WeeklyCalendarSchedule({
  data,
  isEditMode,
  onUpdate,
  onDelete,
  onAddTimeSlot
}: WeeklyCalendarScheduleProps) {
  const [editingCell, setEditingCell] = useState<{ timeSlot: string; day: string } | null>(null);
  const [editValue, setEditValue] = useState('');

  const dayFields = [
    { key: 'monday', label: '월요일', shortLabel: '월' },
    { key: 'tuesday', label: '화요일', shortLabel: '화' },
    { key: 'wednesday', label: '수요일', shortLabel: '수' },
    { key: 'thursday', label: '목요일', shortLabel: '목' },
    { key: 'friday', label: '금요일', shortLabel: '금' },
    { key: 'saturday', label: '토요일', shortLabel: '토' },
    { key: 'sunday', label: '일요일', shortLabel: '일' }
  ];

  // 시간 슬롯 데이터 정리 (고정 행 제외)
  const timeSlots = useMemo(() => {
    return data
      .filter(row => !row.isFixed)
      .sort((a, b) => a.timeSlot.localeCompare(b.timeSlot));
  }, [data]);

  // 고정 행들 데이터
  const fixedRows = useMemo(() => {
    return {
      fixed: data.find(row => row.id === 'fixed-time'),
      available: data.find(row => row.id === 'available-time'),
      net: data.find(row => row.id === 'net-time')
    };
  }, [data]);

  // 분을 시간과 분으로 변환하는 함수
  const formatMinutesToHoursAndMinutes = useCallback((totalMinutes: number): string => {
    if (totalMinutes === 0) return '0분';

    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    if (hours === 0) {
      return `${minutes}분`;
    } else if (minutes === 0) {
      return `${hours}시간`;
    } else {
      return `${hours}시간 ${minutes}분`;
    }
  }, []);

  // 셀 편집 시작
  const startEdit = useCallback((timeSlot: string, day: string, currentValue: string) => {
    if (!isEditMode) return;
    setEditingCell({ timeSlot, day });
    setEditValue(currentValue || '');
  }, [isEditMode]);

  // 편집 저장
  const saveEdit = useCallback(() => {
    if (editingCell) {
      const row = timeSlots.find(r => r.timeSlot === editingCell.timeSlot);
      if (row) {
        onUpdate(row.id, { [editingCell.day]: editValue.trim() });
      }
      setEditingCell(null);
      setEditValue('');
    }
  }, [editingCell, editValue, timeSlots, onUpdate]);

  // 편집 취소
  const cancelEdit = useCallback(() => {
    setEditingCell(null);
    setEditValue('');
  }, []);

  // 키보드 이벤트 처리
  const handleKeyPress = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      saveEdit();
    } else if (e.key === 'Escape') {
      cancelEdit();
    }
  }, [saveEdit, cancelEdit]);

  // 시간 타입 변경
  const changeTimeType = useCallback((timeSlot: string, day: string, timeType: 'fixed' | 'available') => {
    const row = timeSlots.find(r => r.timeSlot === timeSlot);
    if (row) {
      const timeTypeField = `${day}TimeType` as keyof TimeScheduleRow;
      onUpdate(row.id, { [timeTypeField]: timeType });
    }
  }, [timeSlots, onUpdate]);

  // 활동 셀 렌더링
  const renderActivityCell = useCallback((timeSlot: string, day: { key: string; label: string; shortLabel: string }) => {
    const row = timeSlots.find(r => r.timeSlot === timeSlot);
    if (!row) return null;

    const activity = row[day.key as keyof TimeScheduleRow] as string || '';
    const timeTypeField = `${day.key}TimeType` as keyof TimeScheduleRow;
    const timeType = row[timeTypeField] || 'available';
    const isEditing = editingCell?.timeSlot === timeSlot && editingCell?.day === day.key;

    const getTimeTypeStyles = () => {
      switch (timeType) {
        case 'fixed':
          return {
            bg: 'bg-rose-50',
            border: 'border-rose-200',
            text: 'text-rose-700',
            buttonActive: 'bg-rose-100 text-rose-700 border-rose-300'
          };
        case 'available':
          return {
            bg: 'bg-blue-50',
            border: 'border-blue-200',
            text: 'text-blue-700',
            buttonActive: 'bg-blue-100 text-blue-700 border-blue-300'
          };
        default:
          return {
            bg: 'bg-gray-50',
            border: 'border-gray-200',
            text: 'text-gray-700',
            buttonActive: 'bg-gray-100 text-gray-700 border-gray-300'
          };
      }
    };

    const styles = getTimeTypeStyles();

    if (isEditing) {
      return (
        <div className="p-2">
          <Input
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onBlur={saveEdit}
            onKeyDown={handleKeyPress}
            className="text-sm"
            placeholder="활동 입력..."
            autoFocus
          />
        </div>
      );
    }

    return (
      <div className="h-full min-h-[120px] space-y-2 p-2">
        {/* 시간 타입 버튼들 */}
        {isEditMode && (
          <div className="flex space-x-1">
            <button
              onClick={() => changeTimeType(timeSlot, day.key, 'fixed')}
              className={`flex-1 px-2 py-1 rounded text-xs font-medium transition-colors ${
                timeType === 'fixed'
                  ? 'bg-rose-100 text-rose-700 border border-rose-300'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200 border border-gray-300'
              }`}
            >
              고정
            </button>
            <button
              onClick={() => changeTimeType(timeSlot, day.key, 'available')}
              className={`flex-1 px-2 py-1 rounded text-xs font-medium transition-colors ${
                timeType === 'available'
                  ? 'bg-blue-100 text-blue-700 border border-blue-300'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200 border border-gray-300'
              }`}
            >
              가용
            </button>
          </div>
        )}

        {/* 활동 내용 */}
        <div
          className={`flex-1 rounded p-2 min-h-[60px] transition-colors cursor-pointer ${styles.bg} border ${styles.border} ${
            isEditMode ? 'hover:opacity-80' : ''
          }`}
          onClick={() => startEdit(timeSlot, day.key, activity)}
        >
          {activity ? (
            <span className={`text-sm font-medium break-words ${styles.text}`}>
              {activity}
            </span>
          ) : (
            isEditMode && (
              <div className="flex items-center justify-center h-full text-gray-400">
                <Plus className="h-4 w-4 mr-1" />
                <span className="text-xs">활동 추가</span>
              </div>
            )
          )}
        </div>
      </div>
    );
  }, [timeSlots, editingCell, editValue, isEditMode, startEdit, saveEdit, handleKeyPress, changeTimeType]);

  // 요약 행 렌더링
  const renderSummaryRow = (title: string, type: 'fixed' | 'available' | 'net', bgColor: string) => {
    const row = type === 'fixed' ? fixedRows.fixed : type === 'available' ? fixedRows.available : fixedRows.net;
    if (!row) return null;

    return (
      <div className={`${bgColor} rounded-lg p-4 mb-4`}>
        <div className="grid grid-cols-8 gap-4">
          <div className="flex items-center justify-center font-semibold text-sm">
            {title}
          </div>
          {dayFields.map((day) => {
            const value = row[day.key as keyof TimeScheduleRow] as number || 0;

            if (type === 'net' && isEditMode) {
              return (
                <div key={day.key} className="flex items-center justify-center">
                  <Select
                    value={value.toString()}
                    onValueChange={(val) => onUpdate(row.id, { [day.key]: parseInt(val) })}
                  >
                    <SelectTrigger className="w-full h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="max-h-[200px]">
                      {Array.from({ length: 48 }, (_, i) => i * 30).map(minutes => (
                        <SelectItem key={minutes} value={minutes.toString()}>
                          {formatMinutesToHoursAndMinutes(minutes)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              );
            }

            return (
              <div key={day.key} className="flex items-center justify-center">
                <span className="text-sm font-medium">
                  {formatMinutesToHoursAndMinutes(value)}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  if (timeSlots.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gray-100 flex items-center justify-center">
          <Clock className="h-8 w-8 text-gray-400" />
        </div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">시간 슬롯이 없습니다</h3>
        <p className="text-sm text-gray-500 mb-6">시간 슬롯을 추가하여 주간 시간표를 만들어보세요.</p>
        {isEditMode && (
          <Button onClick={onAddTimeSlot} className="bg-blue-600 hover:bg-blue-700">
            <Plus className="h-4 w-4 mr-2" />
            첫 시간 슬롯 추가
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 요약 섹션 */}
      <div className="space-y-3">
        {renderSummaryRow('고정시간', 'fixed', 'bg-rose-50')}
        {renderSummaryRow('가용시간', 'available', 'bg-blue-50')}
        {renderSummaryRow('순공시간', 'net', 'bg-green-50')}
      </div>

      {/* 주간 달력 */}
      <Card>
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg font-semibold">주간 시간표</CardTitle>
            {isEditMode && (
              <Button onClick={onAddTimeSlot} size="sm" variant="outline">
                <Plus className="h-4 w-4 mr-2" />
                시간 슬롯 추가
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {/* 요일 헤더 */}
          <div className="grid grid-cols-8 gap-4 mb-4">
            <div className="flex items-center justify-center font-semibold text-sm bg-gray-100 rounded p-2">
              시간
            </div>
            {dayFields.map((day) => (
              <div key={day.key} className="flex flex-col items-center justify-center font-semibold text-sm bg-gray-100 rounded p-2">
                <div className="text-gray-900">{day.shortLabel}</div>
                <div className="text-xs text-gray-500">{day.label}</div>
              </div>
            ))}
          </div>

          {/* 시간 슬롯들 */}
          <div className="space-y-4">
            {timeSlots.map((row) => (
              <div key={row.id} className="grid grid-cols-8 gap-4">
                {/* 시간 열 */}
                <div className="flex flex-col items-center justify-center bg-gray-50 rounded p-2 min-h-[120px]">
                  <div className="text-sm font-semibold text-gray-900 text-center">
                    {row.timeSlot}
                  </div>
                  {isEditMode && (
                    <Button
                      size="sm"
                      onClick={() => {
                  if (!confirm('해당 시간표를 삭제하시겠습니까?')) return;
                  onDelete(row.id);
                }}
                      className="mt-2 bg-secondary-600 hover:bg-secondary-700 h-6 w-6 p-0"
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  )}
                </div>

                {/* 요일별 활동 셀들 */}
                {dayFields.map((day) => (
                  <div key={day.key} className="border border-gray-200 rounded min-h-[120px]">
                    {renderActivityCell(row.timeSlot, day)}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}