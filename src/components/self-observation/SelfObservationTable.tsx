'use client';

import React, { useCallback, useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { 
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Trash2, Plus, Clock } from 'lucide-react';
import { ObservationRow, DEFAULT_CATEGORIES } from './SelfObservationManager';
import TimeSelectionModal from './TimeSelectionModal';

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
  isEditMode: boolean;
  onUpdate: (id: string, updatedRow: Partial<ObservationRow>) => void;
  onDelete: (id: string) => void;
  onAddTimeSlot: () => void;
}


export default function SelfObservationTable({
  data,
  isEditMode,
  onUpdate,
  onDelete,
  onAddTimeSlot
}: SelfObservationTableProps) {
  // 시간 선택 모달 상태
  const [isTimeModalOpen, setIsTimeModalOpen] = useState(false);
  const [selectedRowId, setSelectedRowId] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState<string>('');

  /**
   * 시간 문자열을 분단위로 변환하여 정렬용 숫자 반환
   */
  const parseTimeForSorting = useCallback((timeString: string): number => {
    if (!timeString || !timeString.includes('-')) return 0;
    
    const [startTime] = timeString.split('-');
    if (!startTime || !startTime.includes(':')) return 0;
    
    const [hours, minutes] = startTime.split(':').map(Number);
    if (isNaN(hours) || isNaN(minutes)) return 0;
    
    return hours * 60 + minutes; // 분 단위로 변환
  }, []);

  /**
   * 시간순으로 정렬된 데이터
   */
  const sortedData = useMemo(() => {
    return [...data].sort((a, b) => {
      const timeA = parseTimeForSorting(a.time);
      const timeB = parseTimeForSorting(b.time);
      return timeA - timeB; // 시간이 낮은 순서대로 정렬
    });
  }, [data, parseTimeForSorting]);

  /**
   * 셀 값 업데이트 핸들러
   */
  const handleCellUpdate = useCallback((
    id: string,
    field: keyof ObservationRow,
    value: string
  ) => {
    onUpdate(id, { [field]: value });
  }, [onUpdate]);

  /**
   * 시간 선택 모달 열기
   */
  const handleOpenTimeModal = useCallback((rowId: string, time: string) => {
    setSelectedRowId(rowId);
    setCurrentTime(time);
    setIsTimeModalOpen(true);
  }, []);

  /**
   * 시간 선택 저장
   */
  const handleSaveTime = useCallback((time: string) => {
    if (selectedRowId) {
      handleCellUpdate(selectedRowId, 'time', time);
    }
    setIsTimeModalOpen(false);
    setSelectedRowId(null);
  }, [selectedRowId, handleCellUpdate]);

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

  if (!isEditMode) {
    // View 모드: 읽기 전용 테이블
    return (
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-50">
              <TableHead className="text-center font-semibold min-w-[80px]">활동</TableHead>
              <TableHead className="text-center font-semibold min-w-[80px]">시간</TableHead>
              <TableHead className="text-center font-semibold min-w-[80px]">만족</TableHead>
              <TableHead className="text-center font-semibold min-w-[200px]">저해 요인</TableHead>
              <TableHead className="text-center font-semibold min-w-[150px]">전환 방법</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedData.map((row) => (
              <TableRow key={row.id} className="hover:bg-gray-50">
                <TableCell className="text-center">
                  {row.content || '-'}
                </TableCell>
                <TableCell className="text-center">
                  {row.time || '-'}
                </TableCell>
                <TableCell className="text-center">
                  {row.interruption ? getSatisfactionText(row.interruption) : '-'}
                </TableCell>
                <TableCell>
                  {row.category || '-'}
                </TableCell>
                <TableCell>
                  {row.method || '-'}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    );
  }

  // Edit 모드: 편집 가능한 테이블
  return (
    <div className="space-y-4">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-50">
              <TableHead className="text-center font-semibold min-w-[120px]">활동</TableHead>
              <TableHead className="text-center font-semibold min-w-[100px]">시간</TableHead>
              <TableHead className="text-center font-semibold min-w-[100px]">만족</TableHead>
              <TableHead className="text-center font-semibold min-w-[200px]">저해 요인</TableHead>
              <TableHead className="text-center font-semibold min-w-[200px]">전환 방법</TableHead>
              <TableHead className="text-center font-semibold min-w-[80px]">작업</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedData.map((row) => (
              <TableRow key={row.id} className="hover:bg-gray-50">
                {/* 활동 내용 */}
                <TableCell>
                  <Select
                    value={row.content}
                    onValueChange={(value) => handleCellUpdate(row.id, 'content', value)}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="활동 선택" />
                    </SelectTrigger>
                    <SelectContent>
                      {DEFAULT_CATEGORIES.map((category) => (
                        <div key={category.id}>
                          <div className="px-2 py-1 text-xs font-medium text-gray-500 bg-gray-100">
                            {category.label}
                          </div>
                          {category.activities.map((activity) => (
                            <SelectItem key={activity} value={activity}>
                              {activity}
                            </SelectItem>
                          ))}
                        </div>
                      ))}
                      <SelectItem value="custom">직접 입력</SelectItem>
                    </SelectContent>
                  </Select>
                  {row.content === 'custom' && (
                    <Input
                      className="mt-2"
                      placeholder="활동 내용 입력"
                      value={row.content}
                      onChange={(e) => handleCellUpdate(row.id, 'content', e.target.value)}
                    />
                  )}
                </TableCell>

                {/* 시간 */}
                <TableCell>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleOpenTimeModal(row.id, row.time)}
                    className="w-full flex items-center justify-center space-x-2"
                  >
                    <Clock className="h-4 w-4" />
                    <span>{row.time || '시간 선택'}</span>
                  </Button>
                </TableCell>

                {/* 만족도 */}
                <TableCell>
                  <Select
                    value={row.interruption}
                    onValueChange={(value) => handleCellUpdate(row.id, 'interruption', value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="만족도" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="very-satisfied">매우 만족</SelectItem>
                      <SelectItem value="satisfied">만족</SelectItem>
                      <SelectItem value="normal">보통</SelectItem>
                      <SelectItem value="dissatisfied">불만족</SelectItem>
                      <SelectItem value="very-dissatisfied">매우 불만족</SelectItem>
                    </SelectContent>
                  </Select>
                </TableCell>

                {/* 저해 요인 */}
                <TableCell>
                  <Textarea
                    placeholder={getObstaclePlaceholder(row.interruption)}
                    value={row.category}
                    onChange={(e) => handleCellUpdate(row.id, 'category', e.target.value)}
                    className="min-h-[60px] resize-none placeholder:text-gray-400 placeholder:font-normal"
                  />
                </TableCell>

                {/* 전환 방법 */}
                <TableCell>
                  <Textarea
                    placeholder="개선 방법을 입력하세요"
                    value={row.method}
                    onChange={(e) => handleCellUpdate(row.id, 'method', e.target.value)}
                    className="min-h-[60px] resize-none"
                  />
                </TableCell>

                {/* 작업 버튼 */}
                <TableCell>
                  <div className="flex justify-center">
                    <Button
                      onClick={() => onDelete(row.id)}
                      variant="outline"
                      size="sm"
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* 시간대 추가 버튼 */}
      <div className="flex justify-center pt-4">
        <Button
          onClick={onAddTimeSlot}
          variant="outline"
          className="flex items-center space-x-2"
        >
          <Plus className="h-4 w-4" />
          <span>시간대 추가</span>
        </Button>
      </div>

      {/* 시간 선택 모달 */}
      <TimeSelectionModal
        isOpen={isTimeModalOpen}
        onClose={() => setIsTimeModalOpen(false)}
        onSave={handleSaveTime}
        currentTime={currentTime}
      />
    </div>
  );
}