'use client';

import React, { useState, useCallback } from 'react';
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

  const renderCell = useCallback((row: TimeScheduleRow, field: string) => {
    const value = row[field as keyof TimeScheduleRow] as string || '';
    const isEditing = editingCell?.rowId === row.id && editingCell?.field === field;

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

    return (
      <div
        className={`min-h-[40px] p-2 rounded cursor-pointer transition-colors ${
          isEditMode 
            ? 'hover:bg-gray-100 border border-dashed border-gray-200' 
            : ''
        } ${value ? 'bg-blue-50 border-blue-200' : 'bg-gray-50'}`}
        onClick={() => startEdit(row.id, field, value)}
      >
        {value ? (
          <span className="text-sm font-medium text-gray-800">{value}</span>
        ) : (
          isEditMode && (
            <div className="flex items-center justify-center opacity-50">
              <Plus className="h-4 w-4 text-gray-400" />
            </div>
          )
        )}
      </div>
    );
  }, [editingCell, editValue, isEditMode, startEdit, saveEdit, handleKeyPress]);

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
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow className="bg-gray-50">
            <TableHead className="w-[120px] font-semibold text-center">시간</TableHead>
            {dayFields.map((day) => (
              <TableHead key={day.key} className="text-center font-semibold min-w-[140px]">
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
            <TableRow key={row.id} className="hover:bg-gray-50/50">
              <TableCell className="font-medium text-center text-sm bg-gray-50/50">
                {row.timeSlot}
              </TableCell>
              {dayFields.map((day) => (
                <TableCell key={day.key} className="p-2">
                  {renderCell(row, day.key)}
                </TableCell>
              ))}
              {isEditMode && (
                <TableCell className="text-center">
                  <div className="flex items-center justify-center space-x-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => onDelete(row.id)}
                      className="h-8 w-8 p-0 text-red-500 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}