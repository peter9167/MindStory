'use client';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Trash2, CheckCircle } from 'lucide-react';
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

// 기타 계획 행 컴포넌트
function OtherPlanRow({
  plan,
  isEditMode,
  onUpdate,
  onDelete
}: {
  plan: OtherPlan;
  isEditMode: boolean;
  onUpdate: (id: string, updatedPlan: Partial<OtherPlan>) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <tr className="hover">
      {/* 계획 내용 */}
      <td className="px-2 py-3 text-center">
        {isEditMode ? (
          <Textarea
            value={plan.planContent}
            onChange={(e) => onUpdate(plan.id, { planContent: e.target.value })}
            className="w-full min-h-[80px] resize-none rounded-md text-center"
            placeholder="기타 계획 내용을 입력하세요"
          />
        ) : (
          <span className="text-sm text-gray-700 whitespace-pre-wrap">
            {plan.planContent}
          </span>
        )}
      </td>

      {/* 예상 시기 */}
      <td className="px-4 py-3 text-center">
        {isEditMode ? (
          <DateRangePicker
            value={
              plan.expectedPeriodStartDate && plan.expectedPeriodEndDate
                ? `${new Date(plan.expectedPeriodStartDate).toISOString().split('T')[0].replace(/-/g, '.')} ~ ${new Date(plan.expectedPeriodEndDate).toISOString().split('T')[0].replace(/-/g, '.')}`
                : ''
            }
            onChange={(value) => {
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
      <td className="px-4 py-3 text-center">
        {isEditMode ? (
          <div className="flex items-center justify-center">
            <Checkbox
              checked={plan.confirmed}
              onCheckedChange={(checked) => onUpdate(plan.id, { confirmed: !!checked })}
              className="w-5 h-5"
            />
          </div>
        ) : (
          <div className="flex items-center justify-center">
            {plan.confirmed ? (
              <CheckCircle className="w-5 h-5 text-green-500" />
            ) : (
              <div className="w-5 h-5 border-2 border-gray-300 rounded" />
            )}
          </div>
        )}
      </td>

      {/* 액션 버튼 */}
      {isEditMode && (
        <td className="px-2 py-3 text-center">
          <div className="flex justify-center">
            <Button
              onClick={() => onDelete(plan.id)}
              size="sm"
              className="bg-secondary-600 hover:bg-secondary-700"
            >
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
        </td>
      )}
    </tr>
  );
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
   * 항목 삭제 처리 (useBatchDataHandler가 confirm과 toast 처리)
   */
  const handleDelete = (id: string) => {
    onDelete(id);
  };

  return (
    <div className="space-y-4 px-6">
      {/* 데스크톱 테이블 뷰 */}
      <div className="hidden lg:block overflow-hidden rounded-lg border border-border">
        <table className="w-full border-separate border-spacing-0">
          <colgroup>
            <col className="w-[71%]" />
            <col className="w-[23%]" />
            <col className="w-[6%]" />
            {isEditMode && <col className="w-[6%]" />}
          </colgroup>
          <thead>
            <tr className="bg-gray-50">
              <th className="px-4 py-3 text-center text-sm font-semibold text-gray-900 rounded-tl-md">
                계획 내용 <span className="text-red-500">*</span>
              </th>
              <th className="px-4 py-3 text-center text-sm font-semibold text-gray-900">
                예상 시기 <span className="text-red-500">*</span>
              </th>
              <th className={`px-4 py-3 text-center text-sm font-semibold text-gray-900 ${!isEditMode ? 'rounded-tr-md' : ''}`}>
                확인
              </th>
              {isEditMode && (
                <th className="px-4 py-3 text-center text-sm font-semibold text-gray-900 rounded-tr-md">
                  액션
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {data.length === 0 ? (
              <tr>
                <td colSpan={isEditMode ? 4 : 3} className="px-4 py-8 text-center text-gray-500">
                  등록된 기타 계획이 없습니다.
                  {isEditMode && <p className="text-sm mt-2">우상단의 &apos;기타 계획 추가&apos; 버튼을 클릭하여 새로운 계획을 추가해보세요.</p>}
                </td>
              </tr>
            ) : (
              data.map((plan) => (
                <OtherPlanRow
                  key={plan.id}
                  plan={plan}
                  isEditMode={isEditMode}
                  onUpdate={onUpdate}
                  onDelete={handleDelete}
                />
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* 모바일 카드 뷰 */}
      <div className="block lg:hidden space-y-3 sm:space-y-4">
        {data.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <p>등록된 기타 계획이 없습니다.</p>
            {isEditMode && (
              <p className="text-sm mt-2">우상단의 &apos;기타 계획 추가&apos; 버튼을 클릭하여 새로운 계획을 추가해보세요.</p>
            )}
          </div>
        ) : (
          data.map((plan) => (
            <div key={plan.id} className="rounded-lg p-3 sm:p-4 space-y-2 sm:space-y-3 bg-white shadow-sm">
              {/* 계획 내용 */}
              <div>
                <Label className="text-xs text-gray-600 mb-1">
                  계획 내용 <span className="text-red-500">*</span>
                </Label>
                {isEditMode ? (
                  <Textarea
                    value={plan.planContent}
                    onChange={(e) => onUpdate(plan.id, { planContent: e.target.value })}
                    className="min-h-[60px] sm:min-h-[80px] resize-none text-sm"
                    placeholder="기타 계획 내용을 입력하세요"
                  />
                ) : (
                  <div className="text-sm text-gray-700 whitespace-pre-wrap">{plan.planContent}</div>
                )}
              </div>

              {/* 예상 시기 */}
              <div>
                <Label className="text-xs text-gray-600 mb-1">
                  예상 시기 <span className="text-red-500">*</span>
                </Label>
                {isEditMode ? (
                  <DateRangePicker
                    value={
                      plan.expectedPeriodStartDate && plan.expectedPeriodEndDate
                        ? `${new Date(plan.expectedPeriodStartDate).toISOString().split('T')[0].replace(/-/g, '.')} ~ ${new Date(plan.expectedPeriodEndDate).toISOString().split('T')[0].replace(/-/g, '.')}`
                        : ''
                    }
                    onChange={(value) => {
                      const parts = value.split(' ~ ');
                      const startDate = parts[0] ? new Date(parts[0].replace(/\./g, '-')) : null;
                      const endDate = parts[1] ? new Date(parts[1].replace(/\./g, '-')) : startDate;
                      onUpdate(plan.id, {
                        expectedPeriodStartDate: startDate,
                        expectedPeriodEndDate: endDate
                      });
                    }}
                    placeholder="예상 시기 선택"
                    className="text-sm"
                  />
                ) : (
                  <div className="text-sm text-gray-700">
                    {plan.expectedPeriodStartDate && plan.expectedPeriodEndDate
                      ? `${new Date(plan.expectedPeriodStartDate).toISOString().split('T')[0].replace(/-/g, '.')} ~ ${new Date(plan.expectedPeriodEndDate).toISOString().split('T')[0].replace(/-/g, '.')}`
                      : '-'
                    }
                  </div>
                )}
              </div>

              {/* 확인 */}
              <div className="flex items-center justify-between p-2 sm:p-3 bg-gray-50 rounded-md">
                <Label className="text-xs sm:text-sm font-medium text-gray-700">확인</Label>
                {isEditMode ? (
                  <Checkbox
                    checked={plan.confirmed}
                    onCheckedChange={(checked) => onUpdate(plan.id, { confirmed: !!checked })}
                    className="w-5 h-5"
                  />
                ) : (
                  plan.confirmed ? (
                    <CheckCircle className="w-5 h-5 text-green-500" />
                  ) : (
                    <div className="w-5 h-5 border-2 border-gray-300 rounded" />
                  )
                )}
              </div>

              {/* 삭제 버튼 (편집 모드에서만 표시) */}
              {isEditMode && (
                <div className="pt-1.5 sm:pt-2">
                  <Button
                    onClick={() => handleDelete(plan.id)}
                    size="sm"
                    className="bg-secondary-600 hover:bg-secondary-700 w-full"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    삭제
                  </Button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}