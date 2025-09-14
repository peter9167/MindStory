'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import DatePicker from '@/components/ui/date-picker';

/**
 * 학습 현황 데이터 구조
 */
interface StudyStatus {
  id: string;
  subject: string;
  textbook: string;
  purpose: string;
  priority: '높음' | '보통' | '낮음';
  weeklyHours: number;
  periodStartDate: Date | null;
  periodEndDate: Date | null;
  rolePerformance: string;
}

/**
 * StudyStatusTable 컴포넌트 Props
 */
interface StudyStatusTableProps {
  data: StudyStatus[];
  isEditMode: boolean;
  onUpdate: (id: string, updatedItem: Partial<StudyStatus>) => void;
  onDelete: (id: string) => Promise<void>;
}

/**
 * 학습 현황 테이블 컴포넌트
 * 
 * 기능:
 * - 학습 현황 데이터를 테이블 형태로 표시
 * - 편집 모드에서 인라인 편집 기능 제공
 * - 우선순위별 시각적 구분 (배지 색상)
 * - 반응형 디자인으로 모바일 지원
 * 
 * 특징:
 * - 7개 컬럼: 과목, 교재명, 목적, 우선순위, 주간 평균시간, 기간, 역할 수행
 * - 우선순위별 색상 구분 (높음: 빨강, 보통: 노랑, 낮음: 초록)
 * - 편집 모드에서 실시간 데이터 수정 가능
 */
export default function StudyStatusTable({
  data,
  isEditMode,
  onUpdate,
  onDelete
}: StudyStatusTableProps) {
  // 편집 중인 항목들의 임시 데이터
  const [editingData, setEditingData] = useState<{ [key: string]: StudyStatus }>({});

  /**
   * 우선순위에 따른 배지 색상 반환
   */
  const getPriorityBadgeVariant = (priority: string) => {
    switch (priority) {
      case '높음':
        return 'destructive'; // 빨간색
      case '보통':
        return 'default'; // 회색
      case '낮음':
        return 'secondary'; // 초록색
      default:
        return 'default';
    }
  };


  /**
   * 편집 데이터를 부모 컴포넌트에 전달 (실시간 업데이트)
   */
  const handleEditChange = (id: string, field: keyof StudyStatus, value: string | number | Date | null) => {
    console.log('🎯 [StudyStatusTable] 필드 변경:', { id, field, value });
    
    const updatedItem = {
      ...(editingData[id] || data.find(item => item.id === id)!),
      [field]: value
    };
    
    setEditingData(prev => ({
      ...prev,
      [id]: updatedItem
    }));
    
    // 부모 컴포넌트에 즉시 반영
    console.log('🚀 [StudyStatusTable] onUpdate 호출:', { id, field, value });
    onUpdate(id, { [field]: value });
  };

  /**
   * 현재 표시할 데이터 반환 (편집 중이면 편집 데이터, 아니면 원본 데이터)
   */
  const getDisplayData = (item: StudyStatus) => {
    return editingData[item.id] || item;
  };

  /**
   * 항목 삭제 처리
   */
  const handleDelete = (id: string) => {
    if (window.confirm('이 항목을 삭제하시겠습니까?')) {
      onDelete(id);
      // 편집 데이터에서도 제거
      setEditingData(prev => {
        const newData = { ...prev };
        delete newData[id];
        return newData;
      });
      toast.success('항목이 삭제되었습니다.');
    }
  };

  return (
    <div className="space-y-4">
      
      <div className="overflow-x-auto">
        <table className="w-full border-collapse border border-gray-200" style={{ minWidth: '900px' }}>
        <thead>
          <tr className="bg-gray-50">
            <th className="border border-gray-200 px-3 py-3 text-left text-sm font-semibold text-gray-900 min-w-[100px]">
              과목
            </th>
            <th className="border border-gray-200 px-3 py-3 text-left text-sm font-semibold text-gray-900 min-w-[120px]">
              교재명
            </th>
            <th className="border border-gray-200 px-3 py-3 text-left text-sm font-semibold text-gray-900 min-w-[140px]">
              목적
            </th>
            <th className="border border-gray-200 px-3 py-3 text-left text-sm font-semibold text-gray-900 min-w-[100px]">
              우선순위
            </th>
            <th className="border border-gray-200 px-3 py-3 text-left text-sm font-semibold text-gray-900 min-w-[120px]">
              주간 평균시간
            </th>
            <th className="border border-gray-200 px-3 py-3 text-left text-sm font-semibold text-gray-900 min-w-[200px]">
              기간
            </th>
            <th className="border border-gray-200 px-3 py-3 text-left text-sm font-semibold text-gray-900 min-w-[100px]">
              역할 수행
            </th>
            {isEditMode && (
              <th className="border border-gray-200 px-3 py-3 text-center text-sm font-semibold text-gray-900 min-w-[80px]">
                액션
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {data.map((item) => {
            const displayData = getDisplayData(item);

            return (
              <tr key={item.id} className="hover:bg-gray-50">
                {/* 과목 */}
                <td className="border border-gray-200 px-3 py-3">
                  {isEditMode ? (
                    <Input
                      value={displayData.subject}
                      onChange={(e) => handleEditChange(item.id, 'subject', e.target.value)}
                      className="min-w-[90px] text-sm"
                      placeholder="과목명"
                    />
                  ) : (
                    <div className="text-sm text-gray-900 font-medium">
                      {displayData.subject}
                    </div>
                  )}
                </td>

                {/* 교재명 */}
                <td className="border border-gray-200 px-3 py-3">
                  {isEditMode ? (
                    <Input
                      value={displayData.textbook}
                      onChange={(e) => handleEditChange(item.id, 'textbook', e.target.value)}
                      className="min-w-[110px] text-sm"
                      placeholder="교재명"
                    />
                  ) : (
                    <div className="text-sm text-gray-700">
                      {displayData.textbook}
                    </div>
                  )}
                </td>

                {/* 목적 */}
                <td className="border border-gray-200 px-3 py-3">
                  {isEditMode ? (
                    <Input
                      value={displayData.purpose}
                      onChange={(e) => handleEditChange(item.id, 'purpose', e.target.value)}
                      className="min-w-[130px] text-sm"
                      placeholder="학습 목적"
                    />
                  ) : (
                    <div className="text-sm text-gray-700">
                      {displayData.purpose}
                    </div>
                  )}
                </td>

                {/* 우선순위 */}
                <td className="border border-gray-200 px-3 py-3">
                  {isEditMode ? (
                    <Select
                      value={displayData.priority}
                      onValueChange={(value) => handleEditChange(item.id, 'priority', value as '높음' | '보통' | '낮음')}
                    >
                      <SelectTrigger className="min-w-[90px] text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="높음">높음</SelectItem>
                        <SelectItem value="보통">보통</SelectItem>
                        <SelectItem value="낮음">낮음</SelectItem>
                      </SelectContent>
                    </Select>
                  ) : (
                    <Badge variant={getPriorityBadgeVariant(displayData.priority)}>
                      {displayData.priority}
                    </Badge>
                  )}
                </td>

                {/* 주간 평균시간 */}
                <td className="border border-gray-200 px-3 py-3">
                  {isEditMode ? (
                    <div className="flex items-center space-x-2">
                      <Input
                        type="number"
                        min="0"
                        max="168"
                        value={displayData.weeklyHours === 0 ? '' : displayData.weeklyHours}
                        onChange={(e) => handleEditChange(item.id, 'weeklyHours', parseInt(e.target.value) || 0)}
                        className="w-[70px] text-sm"
                        placeholder="0"
                      />
                      <span className="text-sm text-gray-500">시간</span>
                    </div>
                  ) : (
                    <div className="text-sm text-gray-700">
                      {displayData.weeklyHours}시간
                    </div>
                  )}
                </td>

                {/* 기간 */}
                <td className="border border-gray-200 px-3 py-3">
                  {isEditMode ? (
                    <div className="flex items-center space-x-2">
                      <DatePicker
                        value={displayData.periodStartDate ? (displayData.periodStartDate instanceof Date ? displayData.periodStartDate.toISOString().split('T')[0] : new Date(displayData.periodStartDate).toISOString().split('T')[0]) : ''}
                        onChange={(dateString) => handleEditChange(item.id, 'periodStartDate', dateString ? new Date(dateString) : null)}
                        placeholder="시작일"
                        className="min-w-[120px] text-sm"
						minDate={(() => {
							const d = new Date();
							d.setHours(0, 0, 0, 0);
							return d;
						})()}
                      />
                      <span className="text-xs text-gray-500">~</span>
                      <DatePicker
                        value={displayData.periodEndDate ? (displayData.periodEndDate instanceof Date ? displayData.periodEndDate.toISOString().split('T')[0] : new Date(displayData.periodEndDate).toISOString().split('T')[0]) : ''}
                        onChange={(dateString) => handleEditChange(item.id, 'periodEndDate', dateString ? new Date(dateString) : null)}
                        placeholder="종료일"
                        className="min-w-[120px] text-sm"
                        minDate={displayData.periodStartDate ? (displayData.periodStartDate instanceof Date ? displayData.periodStartDate : new Date(displayData.periodStartDate)) : undefined}
                      />
                    </div>
                  ) : (
                    <div className="text-sm text-gray-700">
                      {displayData.periodStartDate && displayData.periodEndDate
                        ? `${displayData.periodStartDate instanceof Date ? displayData.periodStartDate.toLocaleDateString('ko-KR') : new Date(displayData.periodStartDate).toLocaleDateString('ko-KR')} ~ ${displayData.periodEndDate instanceof Date ? displayData.periodEndDate.toLocaleDateString('ko-KR') : new Date(displayData.periodEndDate).toLocaleDateString('ko-KR')}`
                        : displayData.periodStartDate
                        ? `${displayData.periodStartDate instanceof Date ? displayData.periodStartDate.toLocaleDateString('ko-KR') : new Date(displayData.periodStartDate).toLocaleDateString('ko-KR')} ~`
                        : displayData.periodEndDate
                        ? `~ ${displayData.periodEndDate instanceof Date ? displayData.periodEndDate.toLocaleDateString('ko-KR') : new Date(displayData.periodEndDate).toLocaleDateString('ko-KR')}`
                        : '-'
                      }
                    </div>
                  )}
                </td>

                {/* 역할 수행 */}
                <td className="border border-gray-200 px-3 py-3">
                  {isEditMode ? (
                    <Select
                      value={displayData.rolePerformance}
                      onValueChange={(value) => handleEditChange(item.id, 'rolePerformance', value)}
                    >
                      <SelectTrigger className="min-w-[90px] text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="계획 중">계획 중</SelectItem>
                        <SelectItem value="진행 중">진행 중</SelectItem>
                        <SelectItem value="일시 중단">일시 중단</SelectItem>
                        <SelectItem value="완료">완료</SelectItem>
                        <SelectItem value="보류">보류</SelectItem>
                      </SelectContent>
                    </Select>
                  ) : (
                    <Badge 
                      variant={
                        displayData.rolePerformance === '완료' ? 'secondary' :
                        displayData.rolePerformance === '진행 중' ? 'default' :
                        displayData.rolePerformance === '일시 중단' ? 'destructive' :
                        'outline'
                      }
                    >
                      {displayData.rolePerformance}
                    </Badge>
                  )}
                </td>

                {/* 액션 버튼들 (편집 모드에서만 표시) */}
                {isEditMode && (
                  <td className="border border-gray-200 px-3 py-3">
                    <div className="flex justify-center">
                      {/* 삭제 버튼 */}
                      <Button
                        onClick={() => handleDelete(item.id)}
                        size="sm"
                        variant="destructive"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
        </table>

        {/* 데이터가 없을 때 표시할 메시지 */}
        {data.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            <p>등록된 학습 현황이 없습니다.</p>
            {isEditMode && (
              <p className="text-sm mt-2">우상단의 &apos;과목 추가&apos; 버튼을 클릭하여 새로운 과목을 추가해보세요.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}