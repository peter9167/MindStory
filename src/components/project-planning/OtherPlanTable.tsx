'use client';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import DateRangePicker from '@/components/ui/date-range-picker';
import { DebouncedInput } from '@/components/ui/debounced-input';
import { Label } from '@/components/ui/label';
import { CheckCircle, Trash2 } from 'lucide-react';
import type { TimeManagementSessionData } from '@/lib/api/sessions';
import type { FixedScheduleSettings } from '@/types/time-management';
import { getHighlightDates } from '@/lib/utils/highlight-dates';

/**
 * 기타 계획 데이터 구조
 */
interface OtherPlan {
  id: string;
  planContent: string;
  expectedPeriodStartDate: string | null;
  expectedPeriodEndDate: string | null;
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
  sessionData?: TimeManagementSessionData | null;
  fixedScheduleData?: FixedScheduleSettings | null;
}

// 기타 계획 행 컴포넌트
function OtherPlanRow({
  plan,
  isEditMode,
  onUpdate,
  onDelete,
  sessionData,
  fixedScheduleData
}: {
  plan: OtherPlan;
  isEditMode: boolean;
  onUpdate: (id: string, updatedPlan: Partial<OtherPlan>) => void;
  onDelete: (id: string) => void;
  sessionData?: TimeManagementSessionData | null;
  fixedScheduleData?: FixedScheduleSettings | null;
}) {
  return (
    <tr className="hover:bg-primary-50/30 border-b border-gray-300 last:border-b-0">
      {/* 계획 내용 */}
      <td className="px-2 py-3 text-center bg-white">
        {isEditMode ? (
          <DebouncedInput
            value={plan.planContent}
            onChange={(value) => onUpdate(plan.id, { planContent: value })}
            className="w-full text-[11px] min-[1325px]:text-sm placeholder:text-gray-500 placeholder:text-[11px] min-[1325px]:placeholder:text-sm focus-visible:ring-0"
            placeholder="기타 계획 내용을 입력하세요"
          />
        ) : (
          <span className="text-[11px] min-[1325px]:text-sm text-gray-800 break-all">
            {plan.planContent}
          </span>
        )}
      </td>

      {/* 예상 시기 */}
      <td className="px-4 py-3 text-center bg-white">
        {isEditMode ? (
          <DateRangePicker
            startDate={plan.expectedPeriodStartDate}
            endDate={plan.expectedPeriodEndDate}
            onDateChange={(startDate, endDate) => {
              onUpdate(plan.id, {
                expectedPeriodStartDate: startDate,
                expectedPeriodEndDate: endDate
              });
            }}
            placeholder="예상 시기 선택"
            className="w-full"
            {...getHighlightDates(sessionData, fixedScheduleData)}
          />
        ) : (
          <span className="text-[11px] min-[1325px]:text-sm text-gray-800">
            {plan.expectedPeriodStartDate && plan.expectedPeriodEndDate
              ? `${plan.expectedPeriodStartDate.replace(/-/g, '.')} ~ ${plan.expectedPeriodEndDate.replace(/-/g, '.')}`
              : '-'
            }
          </span>
        )}
      </td>

      {/* 확인 */}
      <td className="px-4 py-3 text-center bg-white">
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

      {/* 작업 버튼 */}
      {isEditMode && (
        <td className="px-2 py-3 text-center bg-white">
          <div className="flex justify-center">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                if (!confirm('해당 항목을 삭제하시겠습니까?')) return;
                onDelete(plan.id);
              }}
              className="text-secondary-600 hover:text-secondary-700 hover:bg-secondary-50 h-9 w-9 p-0"
              title="삭제"
            >
              <Trash2 className="h-4 w-4" />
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
  onDelete,
  sessionData,
  fixedScheduleData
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
      <div className="hidden lg:block overflow-hidden rounded-lg border border-gray-300">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-[#3d7a5e] border-b border-gray-300">
              <th className="px-4 py-3.5 text-center text-sm font-semibold text-white border-r border-gray-300 rounded-tl-md">
                계획 내용 <span className="text-yellow-400">*</span>
              </th>
              <th className="px-4 py-3.5 text-center text-sm font-semibold text-white border-r border-gray-300 w-[220px]">
                예상 시기 <span className="text-yellow-400">*</span>
              </th>
              <th className={`px-4 py-3.5 text-center text-sm font-semibold text-white w-[80px] ${isEditMode ? 'border-r border-gray-300' : ''} ${!isEditMode ? 'rounded-tr-md' : ''}`}>
                확인
              </th>
              {isEditMode && (
                <th className="px-4 py-3.5 text-center text-sm font-semibold text-white w-[80px] rounded-tr-md">
                  작업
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
                  sessionData={sessionData}
                  fixedScheduleData={fixedScheduleData}
                />
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* 모바일 카드 뷰 */}
      <div className="block lg:hidden max-h-[500px] overflow-y-auto space-y-3 sm:space-y-4">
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
                <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">
                  계획 내용 <span className="text-yellow-400">*</span>
                </Label>
                {isEditMode ? (
                  <DebouncedInput
                    value={plan.planContent}
                    onChange={(value) => onUpdate(plan.id, { planContent: value })}
                    className="text-sm text-left placeholder:text-gray-500 focus-visible:ring-0"
                    placeholder="기타 계획 내용을 입력하세요"
                  />
                ) : (
                  <div className="text-sm text-gray-900 font-medium break-all">{plan.planContent}</div>
                )}
              </div>

              {/* 예상 시기 */}
              <div>
                <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">
                  예상 시기 <span className="text-yellow-400">*</span>
                </Label>
                {isEditMode ? (
                  <DateRangePicker
                    startDate={plan.expectedPeriodStartDate}
                    endDate={plan.expectedPeriodEndDate}
                    onDateChange={(startDate, endDate) => {
                      onUpdate(plan.id, {
                        expectedPeriodStartDate: startDate,
                        expectedPeriodEndDate: endDate
                      });
                    }}
                    placeholder="예상 시기 선택"
                    className="text-sm"
                    {...getHighlightDates(sessionData, fixedScheduleData)}
                  />
                ) : (
                  <div className="text-sm text-gray-900 font-medium">
                    {plan.expectedPeriodStartDate && plan.expectedPeriodEndDate
                      ? `${plan.expectedPeriodStartDate.replace(/-/g, '.')} ~ ${plan.expectedPeriodEndDate.replace(/-/g, '.')}`
                      : '-'
                    }
                  </div>
                )}
              </div>

              {/* 확인 */}
              <div>
                <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">확인</Label>
                <div className="flex items-center justify-start">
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
              </div>

              {/* 삭제 버튼 (편집 모드에서만 표시) */}
              {isEditMode && (
                <div className="pt-1.5 sm:pt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDelete(plan.id)}
                    className="w-full text-secondary-600 border-secondary-300 hover:bg-secondary-50 hover:border-secondary-400"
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