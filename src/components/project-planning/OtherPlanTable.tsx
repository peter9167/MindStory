'use client';

import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Trash2, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
import DateRangePicker from '@/components/ui/date-range-picker';

/**
 * 기타 계획 데이터 구조
 */
interface OtherPlan {
  id: string;
  planContent: string;
  expectedPeriodStartDate: Date | null;
  expectedPeriodEndDate: Date | null;
  confirmed: boolean;
}

/**
 * OtherPlanTable 컴포넌트 Props
 */
interface OtherPlanTableProps {
  data: OtherPlan[];
  isEditMode: boolean;
  onUpdate: (id: string, updatedPlan: Partial<OtherPlan>) => void;
  onDelete: (id: string) => void;
}

/**
 * 기타 계획 테이블 컴포넌트
 */
export default function OtherPlanTable({
  data,
  isEditMode,
  onUpdate,
  onDelete
}: OtherPlanTableProps) {

  /**
   * 항목 삭제 처리
   */
  const handleDelete = (id: string) => {
    if (window.confirm('이 기타 계획을 삭제하시겠습니까?')) {
      onDelete(id);
      toast.success('기타 계획이 삭제되었습니다.');
    }
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-separate border-spacing-0 border border-gray-200 rounded-lg">
        <colgroup><col className={isEditMode ? "w-[65%]" : "w-[71%]"} /><col className={isEditMode ? "w-[23%]" : "w-[23%]"} /><col className="w-[6%]" /><col className={isEditMode ? "w-[6%]" : "w-[0%]"} /></colgroup>
        <thead>
          <tr className="bg-gray-50">
            <th className="border-r border-gray-200 px-4 py-3 text-left text-sm font-semibold text-gray-900 rounded-tl-lg">
              계획 내용
            </th>
            <th className="border-r border-gray-200 px-4 py-3 text-left text-sm font-semibold text-gray-900">
              예상 시기
            </th>
            <th className={`px-4 py-3 text-center text-sm font-semibold text-gray-900 ${isEditMode ? 'border-r border-gray-200' : 'rounded-tr-lg'}`}>
              확인
            </th>
            {isEditMode && (
              <th className="px-4 py-3 text-center text-sm font-semibold text-gray-900 rounded-tr-lg">
                액션
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {data.map((plan, index) => (
            <tr key={plan.id} className="hover:bg-gray-50">
              {/* 계획 내용 */}
              <td className="border-r border-gray-200 px-4 py-3 border-b">
                {isEditMode ? (
                  <Textarea
                    value={plan.planContent || ''}
                    onChange={(e) => onUpdate(plan.id, { planContent: e.target.value })}
                    className="w-full min-h-[80px] resize-none border-gray-300 rounded-md"
                    placeholder="기타 계획 내용을 입력하세요"
                  />
                ) : (
                  <span className="text-sm text-gray-700 whitespace-pre-wrap">
                    {plan.planContent}
                  </span>
                )}
              </td>

              {/* 예상 시기 */}
              <td className="border-r border-gray-200 px-4 py-3 border-b">
                {isEditMode ? (
                  <DateRangePicker
                    value={
                      plan.expectedPeriodStartDate && plan.expectedPeriodEndDate
                        ? `${new Date(plan.expectedPeriodStartDate).toISOString().split('T')[0].replace(/-/g, '.')} ~ ${new Date(plan.expectedPeriodEndDate).toISOString().split('T')[0].replace(/-/g, '.')}`
                        : ''
                    }
                    onChange={(value) => {
                      // "2025.09.02 ~ 2025.09.03" 형식을 Date 객체로 변환
                      const parts = value.split(' ~ ');
                      const startDate = parts[0] ? new Date(parts[0].replace(/\./g, '-')) : null;
                      const endDate = parts[1] ? new Date(parts[1].replace(/\./g, '-')) : startDate;
                      onUpdate(plan.id, { 
                        expectedPeriodStartDate: startDate,
                        expectedPeriodEndDate: endDate
                      });
                    }}
                    placeholder="예상 시기 선택"
                    className="w-full"
                  />
                ) : (
                  <span className="text-sm text-gray-700">
                    {plan.expectedPeriodStartDate && plan.expectedPeriodEndDate
                      ? `${new Date(plan.expectedPeriodStartDate).toISOString().split('T')[0].replace(/-/g, '.')} ~ ${new Date(plan.expectedPeriodEndDate).toISOString().split('T')[0].replace(/-/g, '.')}`
                      : '-'
                    }
                  </span>
                )}
              </td>

              {/* 확인 */}
              <td className={`px-4 py-3 text-center border-b ${isEditMode ? 'border-r border-gray-200' : ''} ${index === data.length - 1 && !isEditMode ? 'rounded-br-lg' : ''}`}>
                {isEditMode ? (
                  <input
                    type="checkbox"
                    checked={plan.confirmed}
                    onChange={(e) => onUpdate(plan.id, { confirmed: e.target.checked })}
                    className="w-4 h-4 text-pink-600 border-2 border-gray-300 rounded focus:ring-pink-500"
                  />
                ) : (
                  <div className="flex justify-center">
                    {plan.confirmed ? (
                      <CheckCircle className="w-4 h-4 text-green-500" />
                    ) : (
                      <div className="w-4 h-4 border-2 border-gray-300 rounded" />
                    )}
                  </div>
                )}
              </td>

              {/* 액션 버튼 */}
              {isEditMode && (
                <td className={`px-4 py-3 border-b ${index === data.length - 1 ? 'rounded-br-lg' : ''}`}>
                  <div className="flex justify-center">
                    <Button
                      onClick={() => handleDelete(plan.id)}
                      size="sm"
                      variant="destructive"
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>

      {/* 데이터가 없을 때 표시할 메시지 */}
      {data.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          <p>등록된 기타 계획이 없습니다.</p>
          {isEditMode && (
            <p className="text-sm mt-2">우상단의 &apos;기타 계획 추가&apos; 버튼을 클릭하여 새로운 계획을 추가해보세요.</p>
          )}
        </div>
      )}
    </div>
  );
}