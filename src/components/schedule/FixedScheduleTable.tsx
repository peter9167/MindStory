'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { Plus, Trash2 } from 'lucide-react';
import { TimeScheduleRow } from '@/types/schedule';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface FixedScheduleTableProps {
  data: TimeScheduleRow[];
  isEditMode: boolean;
  onUpdate: (id: string, updatedRow: Partial<TimeScheduleRow>) => void;
  onDelete: (id: string) => void;
}

export default function FixedScheduleTable({ 
  data, 
  isEditMode, 
  onUpdate, 
  onDelete 
}: FixedScheduleTableProps) {
  const [editingCell, setEditingCell] = useState<{ rowId: string; field: string } | null>(null);
  const [editValue, setEditValue] = useState('');

  const dayFields = [
    { key: 'monday', label: '월' },
    { key: 'tuesday', label: '화' },
    { key: 'wednesday', label: '수' },
    { key: 'thursday', label: '목' },
    { key: 'friday', label: '금' },
    { key: 'saturday', label: '토' },
    { key: 'sunday', label: '일' }
  ];

  const startEdit = useCallback((rowId: string, field: string, currentValue: string) => {
    if (!isEditMode) return;
    setEditingCell({ rowId, field });
    setEditValue(currentValue || '');
  }, [isEditMode]);

  const saveEdit = useCallback(() => {
    if (editingCell) {
      onUpdate(editingCell.rowId, { [editingCell.field]: editValue.trim() });
      setEditingCell(null);
      setEditValue('');
    }
  }, [editingCell, editValue, onUpdate]);

  const cancelEdit = useCallback(() => {
    setEditingCell(null);
    setEditValue('');
  }, []);

  const handleKeyPress = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      saveEdit();
    } else if (e.key === 'Escape') {
      cancelEdit();
    }
  }, [saveEdit, cancelEdit]);

  // 시간 슬롯의 실제 분 단위 시간 계산 함수
  const calculateSlotDuration = useCallback((timeSlot: string): number => {
    if (!timeSlot || !timeSlot.includes('-')) return 0;

    const [startTime, endTime] = timeSlot.split('-');
    if (!startTime || !endTime) return 0;

    const [startHour, startMinute] = startTime.split(':').map(Number);
    const [endHour, endMinute] = endTime.split(':').map(Number);

    const startTotalMinutes = (startHour || 0) * 60 + (startMinute || 0);
    const endTotalMinutes = (endHour || 0) * 60 + (endMinute || 0);

    return endTotalMinutes - startTotalMinutes;
  }, []);

  // 고정시간 계산 함수 (체크된 시간 슬롯의 실제 시간 합계, 분 단위)
  const calculateFixedTime = useCallback((dayField: string) => {
    // 비고정 시간 슬롯들 가져오기
    const timeSlotRows = data.filter(row => !row.isFixed);
    
    // 해당 요일의 체크된 시간 슬롯들의 실제 시간 합계
    const checkedFieldName = `${dayField}Checked` as keyof TimeScheduleRow;
    
    
    const totalMinutes = timeSlotRows
      .filter(row => row[checkedFieldName] === true)
      .reduce((total, row) => {
        return total + calculateSlotDuration(row.timeSlot);
      }, 0);
    
    return totalMinutes;
  }, [data, calculateSlotDuration]);

  // 가용시간 계산 함수 (체크되지 않은 시간 슬롯의 실제 시간 합계, 분 단위)
  const calculateAvailableTime = useCallback((dayField: string) => {
    // 비고정 시간 슬롯들 가져오기
    const timeSlotRows = data.filter(row => !row.isFixed);
    
    if (timeSlotRows.length === 0) return 0;
    
    // 해당 요일의 체크되지 않은 시간 슬롯들의 실제 시간 합계
    const checkedFieldName = `${dayField}Checked` as keyof TimeScheduleRow;
    
    
    const totalMinutes = timeSlotRows
      .filter(row => row[checkedFieldName] !== true)
      .reduce((total, row) => {
        return total + calculateSlotDuration(row.timeSlot);
      }, 0);
    
    return totalMinutes;
  }, [data, calculateSlotDuration]);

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

  // 각 요일의 고정시간 및 가용시간 자동 계산
  useEffect(() => {
    const fixedTimeRow = data.find(row => row.id === 'fixed-time');
    const availableTimeRow = data.find(row => row.id === 'available-time');
    
    dayFields.forEach(day => {
      // 고정시간 자동 계산 (분 단위)
      if (fixedTimeRow) {
        const fixedMinutes = calculateFixedTime(day.key);
        if (fixedTimeRow[day.key as keyof TimeScheduleRow] !== fixedMinutes) {
          onUpdate(fixedTimeRow.id, { [day.key]: fixedMinutes });
        }
      }
      
      // 가용시간 자동 계산 (분 단위)
      if (availableTimeRow) {
        const availableMinutes = calculateAvailableTime(day.key);
        if (availableTimeRow[day.key as keyof TimeScheduleRow] !== availableMinutes) {
          onUpdate(availableTimeRow.id, { [day.key]: availableMinutes });
        }
      }
    });
  }, [data, dayFields, calculateFixedTime, calculateAvailableTime, onUpdate]);

  const renderCell = useCallback((row: TimeScheduleRow, field: string) => {
    const value = row[field as keyof TimeScheduleRow];
    const isEditing = editingCell?.rowId === row.id && editingCell?.field === field;
    const isFixedRow = row.isFixed;

    // 고정시간 행 (자동 계산된 값 표시)
    if (row.id === 'fixed-time') {
      const fixedTimeMinutes = calculateFixedTime(field);
      return (
        <div className="flex items-center justify-center p-2 bg-indigo-50 rounded">
          <span className="text-sm font-semibold text-indigo-600">
            {formatMinutesToHoursAndMinutes(fixedTimeMinutes)}
          </span>
        </div>
      );
    }

    // 가용시간 행 (자동 계산)
    if (row.id === 'available-time') {
      const availableTimeMinutes = calculateAvailableTime(field);
      return (
        <div className="flex items-center justify-center p-2 bg-blue-50 rounded">
          <span className="text-sm font-semibold text-blue-600">
            {formatMinutesToHoursAndMinutes(availableTimeMinutes)}
          </span>
        </div>
      );
    }

    // 순공시간 행 (분 단위 시간 선택)
    if (row.id === 'net-time') {
      if (isEditMode) {
        // 30분 단위로 24시간까지 옵션 생성 (0분부터 1440분까지)
        const timeOptions = [];
        for (let minutes = 0; minutes <= 1440; minutes += 30) {
          timeOptions.push(minutes);
        }

        return (
          <div className="p-1">
            <Select
              value={value?.toString() || '0'}
              onValueChange={(val) => onUpdate(row.id, { [field]: parseInt(val) })}
            >
              <SelectTrigger className="w-full h-9 bg-green-50 border-green-200 text-green-700">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="max-h-[200px]">
                {timeOptions.map(minutes => (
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
        <div className="flex items-center justify-center p-2 bg-green-50 rounded">
          <span className="text-sm font-semibold text-green-600">
            {formatMinutesToHoursAndMinutes(typeof value === 'number' ? value : 0)}
          </span>
        </div>
      );
    }

    // 일반 시간 슬롯 행 (체크박스와 활동 입력)
    if (!isFixedRow) {
      const checkedFieldName = `${field}Checked` as keyof TimeScheduleRow;
      const isChecked = row[checkedFieldName] === true;
      const activity = typeof value === 'string' ? value : '';
      const timeType = row.timeType || 'study';

      if (isEditing) {
        return (
          <Input
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onBlur={saveEdit}
            onKeyDown={handleKeyPress}
            className="min-w-[120px] text-sm"
            placeholder="활동 입력..."
            autoFocus
          />
        );
      }

      // 시간 유형에 따른 배경색 및 테두리 색상
      const getTimeTypeStyles = () => {
        switch (timeType) {
          case 'fixed':
            return {
              bg: isChecked ? 'bg-rose-50' : 'bg-gray-50',
              border: isChecked ? 'border-rose-200' : 'border-gray-200',
              text: isChecked ? 'text-rose-700' : 'text-gray-700',
              badge: 'bg-rose-100 text-rose-700 border-rose-300'
            };
          case 'available':
            return {
              bg: isChecked ? 'bg-blue-50' : 'bg-gray-50',
              border: isChecked ? 'border-blue-200' : 'border-gray-200',
              text: isChecked ? 'text-blue-700' : 'text-gray-700',
              badge: 'bg-blue-100 text-blue-700 border-blue-300'
            };
          case 'study':
          default:
            return {
              bg: isChecked ? 'bg-green-50' : 'bg-gray-50',
              border: isChecked ? 'border-green-200' : 'border-gray-200',
              text: isChecked ? 'text-green-700' : 'text-gray-700',
              badge: 'bg-green-100 text-green-700 border-green-300'
            };
        }
      };

      const styles = getTimeTypeStyles();

      return (
        <div className="w-full space-y-2">
          {/* 시간 유형 선택 - 체크박스 제거 */}
          <div className="flex items-center justify-between">
            {/* 시간 유형 변경 버튼 - 내용 입력과 동일한 너비 */}
            {isEditMode && (
              <div className="flex space-x-1 w-full justify-end">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onUpdate(row.id, { timeType: 'fixed' });
                  }}
                  className={`flex-1 max-w-[60px] h-8 rounded text-sm font-medium ${
                    timeType === 'fixed'
                      ? 'bg-rose-100 text-rose-700 border-rose-300 border-2'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200 border border-gray-300'
                  }`}
                  title="고정시간으로 변경"
                >
                  고정
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onUpdate(row.id, { timeType: 'available' });
                  }}
                  className={`flex-1 max-w-[60px] h-8 rounded text-sm font-medium ${
                    timeType === 'available'
                      ? 'bg-blue-100 text-blue-700 border-blue-300 border-2'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200 border border-gray-300'
                  }`}
                  title="가용시간으로 변경"
                >
                  가용
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onUpdate(row.id, { timeType: 'study' });
                  }}
                  className={`flex-1 max-w-[60px] h-8 rounded text-sm font-medium ${
                    timeType === 'study'
                      ? 'bg-green-100 text-green-700 border-green-300 border-2'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200 border border-gray-300'
                  }`}
                  title="학습시간으로 변경"
                >
                  학습
                </button>
              </div>
            )}
          </div>

          {/* 활동 입력 영역 - 독립적인 영역 */}
          <div
            className={`min-h-[50px] rounded p-2 overflow-hidden ${isEditMode ? 'hover:bg-gray-100 cursor-pointer' : ''} ${styles.bg} border ${styles.border}`}
            onClick={() => startEdit(row.id, field, activity)}
          >
            {activity ? (
              <div className="w-full overflow-hidden">
                <span className={`text-sm font-medium break-all whitespace-pre-wrap ${styles.text}`}>
                  {activity}
                </span>
              </div>
            ) : (
              isEditMode && (
                <div className="flex items-center justify-center h-full">
                  <Plus className="h-4 w-4 text-blue-400" />
                  <span className="ml-1 text-sm text-blue-600">내용 입력</span>
                </div>
              )
            )}
          </div>
        </div>
      );
    }

    // 다른 고정 행들의 기존 처리 로직
    const fixedTimeRow = data.find(r => r.id === 'fixed-time');
    const isFixedTimeSlot = fixedTimeRow && fixedTimeRow[field as keyof TimeScheduleRow] === true;
    
    const cellBaseClass = isFixedTimeSlot
      ? "min-h-[40px] p-2 rounded transition-colors bg-rose-50 border border-rose-200"
      : "min-h-[40px] p-2 rounded transition-colors bg-gray-50 border border-gray-200";

    const cellHoverClass = isEditMode && !isFixedRow
      ? 'hover:bg-gray-100 cursor-pointer' 
      : '';

    return (
      <div
        className={`${cellBaseClass} ${cellHoverClass}`}
        onClick={() => !isFixedRow && startEdit(row.id, field, value as string || '')}
      >
        {value ? (
          <span className={`text-sm font-medium ${isFixedTimeSlot ? 'text-rose-700' : 'text-gray-700'}`}>
            {value}
          </span>
        ) : (
          isEditMode && !isFixedRow && (
            <div className="flex items-center justify-center">
              <Plus className="h-5 w-5 text-blue-400" />
              <span className="ml-1 text-sm text-blue-600">내용 입력</span>
            </div>
          )
        )}
      </div>
    );
  }, [editingCell, editValue, isEditMode, startEdit, saveEdit, handleKeyPress, data, onUpdate, calculateFixedTime, calculateAvailableTime, formatMinutesToHoursAndMinutes]);

  if (data.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        <div className="mb-4">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gray-100 flex items-center justify-center">
            <Plus className="h-8 w-8 text-gray-400" />
          </div>
          <p className="text-lg font-medium">시간 슬롯이 없습니다</p>
          <p className="text-sm">시간 슬롯을 추가하여 고정 스케줄을 만들어보세요.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="max-h-[500px] overflow-y-auto">
      <Table className="table-fixed w-full">
        <TableHeader>
          <TableRow className="bg-gray-50">
            <TableHead className="w-[120px] font-semibold text-center">시간</TableHead>
            {dayFields.map((day) => (
              <TableHead key={day.key} className="text-center font-semibold">
                {day.label}
              </TableHead>
            ))}
            {isEditMode && (
              <TableHead className="w-[80px] text-center">관리</TableHead>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.map((row) => (
            <TableRow key={row.id} className={`hover:bg-gray-50/50 ${row.isFixed ? 'bg-purple-50/30' : ''}`}>
              <TableCell className={`font-medium text-center text-sm ${
                row.id === 'fixed-time' ? 'bg-indigo-50 font-semibold text-indigo-700' :
                row.id === 'available-time' ? 'bg-blue-50 font-semibold text-blue-700' :
                row.id === 'net-time' ? 'bg-green-50 font-semibold text-green-700' :
                'bg-gray-50/50'
              }`}>
                {row.timeSlot}
              </TableCell>
              {dayFields.map((day) => (
                <TableCell key={day.key} className="p-2 w-0 min-w-0 max-w-0 overflow-hidden">
                  {renderCell(row, day.key)}
                </TableCell>
              ))}
              {isEditMode && (
                <TableCell className="text-center">
                  <div className="flex items-center justify-center space-x-1">
                    {!row.isFixed && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => onDelete(row.id)}
                        className="h-8 w-8 p-0 text-red-500 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      </div>
    </div>
  );
}