'use client';

import { Button } from '@/components/ui/button';
import { DebouncedInput } from '@/components/ui/debounced-input';
import { Label } from '@/components/ui/label';
import { PublisherSelect } from '@/components/ui/publisher-select';
import { RolePerformanceSelect } from '@/components/ui/role-performance-select';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { SubjectSelect } from '@/components/ui/subject-select';
import { TextbookSelect } from '@/components/ui/textbook-select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { TimePicker } from '@/components/ui/time-picker';
import type { StudySubject } from '@/types/time-management';
import { Trash2 } from 'lucide-react';

/**
 * 컬럼 너비 상수 (한 곳에서 관리)
 */
const COLUMN_WIDTHS = {
  subject: 'w-[7.2%]',          // 90/1250
  textbookName: 'w-[10.8%]',    // 135/1250
  publisher: 'w-[10.8%]',       // 135/1250
  purpose: 'w-[31.2%]',         // 390/1250
  priority: 'w-[7.2%]',         // 90/1250
  weeklyHours: 'w-[9.2%]',      // 115/1250
  rolePerformance: 'w-[9.6%]',  // 120/1250
  learningPeriod: 'w-[9.6%]',   // 120/1250
  actions: 'w-[4.4%]',          // 55/1250
};

/**
 * StudyStatusTable 컴포넌트 Props
 */
interface StudyStatusTableProps {
  data: StudySubject[];
  isEditMode: boolean;
  onUpdate: (id: string, updatedItem: Partial<StudySubject>) => void;
  onDelete: (id: string) => Promise<void>;
}

/**
 * 학습 현황 테이블 컴포넌트
 *
 * 기능:
 * - 학습 현황 데이터를 테이블 형태로 표시
 * - 편집 모드에서 인라인 편집 기능 제공
 * - 반응형 디자인으로 모바일 지원
 *
 * 특징:
 * - 7개 컬럼: 과목, 교재명(출판사), 목적, 우선순위, 주간 평균시간, 기간, 역할 수행
 * - 편집 모드에서 실시간 데이터 수정 가능
 */
export default function StudyStatusTable({
  data,
  isEditMode,
  onUpdate,
  onDelete
}: StudyStatusTableProps) {
  /**
   * 편집 데이터를 부모 컴포넌트에 전달
   */
  const handleEditChange = (id: string, field: keyof StudySubject, value: string | number | Date | null | undefined) => {
    onUpdate(id, { [field]: value });
  };

  /**
   * 항목 삭제 처리
   */
  const handleDelete = (id: string) => {
    if (!confirm('해당 과목을 삭제하시겠습니까?')) {
      return;
    }
    onDelete(id);
  };

  return (
    <div className="space-y-4">

      {/* 데스크톱 테이블 뷰 */}
      <div className="hidden min-[1100px]:block">
        <div className="border border-gray-300 rounded-md overflow-hidden max-w-[1325px] w-full mx-auto">
          <Table className="border-collapse w-full table-fixed">
            <TableHeader>
              <TableRow className="bg-[#3d7a5e] border-b border-gray-300">
                <TableHead className={`text-center ${COLUMN_WIDTHS.subject} px-2 py-3.5 text-white border-r border-gray-300 rounded-tl-md text-[11px] min-[1325px]:text-sm font-semibold`}>
                  과목 <span className="text-yellow-400">*</span>
                </TableHead>
                <TableHead className={`text-center ${COLUMN_WIDTHS.textbookName} px-2 py-3.5 text-white border-r border-gray-300 text-[11px] min-[1325px]:text-sm font-semibold`}>
                  교재명 <span className="text-yellow-400">*</span>
                </TableHead>
                <TableHead className={`text-center ${COLUMN_WIDTHS.publisher} px-2 py-3.5 text-white border-r border-gray-300 text-[11px] min-[1325px]:text-sm font-semibold`}>
                  출판사
                </TableHead>
                <TableHead className={`text-center ${COLUMN_WIDTHS.purpose} px-2 py-3.5 text-white border-r border-gray-300 text-[11px] min-[1325px]:text-sm font-semibold`}>
                  목적 <span className="text-yellow-400">*</span>
                </TableHead>
                <TableHead className={`text-center ${COLUMN_WIDTHS.priority} px-2 py-3.5 text-white border-r border-gray-300 text-[11px] min-[1325px]:text-sm font-semibold`}>
                  우선순위 <span className="text-yellow-400">*</span>
                </TableHead>
                <TableHead className={`text-center ${COLUMN_WIDTHS.weeklyHours} px-2 py-3.5 text-white border-r border-gray-300 text-[11px] min-[1325px]:text-sm font-semibold`}>
                  주간 평균시간 <span className="text-yellow-400">*</span>
                </TableHead>
                <TableHead className={`text-center ${COLUMN_WIDTHS.rolePerformance} px-2 py-3.5 text-white border-r border-gray-300 text-[11px] min-[1325px]:text-sm font-semibold`}>
                  역할 수행 <span className="text-yellow-400">*</span>
                </TableHead>
                <TableHead className={`text-center ${COLUMN_WIDTHS.learningPeriod} px-2 py-3.5 text-white ${isEditMode ? 'border-r border-gray-300' : ''} text-[11px] min-[1325px]:text-sm font-semibold`}>
                  학습기간 <span className="text-yellow-400">*</span>
                </TableHead>
                {isEditMode && (
                  <TableHead className={`text-center ${COLUMN_WIDTHS.actions} px-2 py-3.5 text-white rounded-tr-md text-[11px] min-[1325px]:text-sm font-semibold`}>
                    작업
                  </TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((item) => {
                return (
                  <TableRow key={item.id} className="hover:bg-primary-50/30 border-b border-gray-300 last:border-b-0">
                    {/* 과목 */}
                    <TableCell className={`text-center ${COLUMN_WIDTHS.subject} px-2 bg-white whitespace-normal`}>
                      {isEditMode ? (
                        <SubjectSelect
                          value={item.subject}
                          onChange={(value) => handleEditChange(item.id, 'subject', value)}
                          className="!w-full text-[11px] min-[1325px]:text-sm placeholder:text-[11px] min-[1325px]:placeholder:text-sm"
                          placeholder="과목"
                        />
                      ) : (
                        <div className="text-[11px] min-[1325px]:text-sm text-gray-800 font-medium py-4 break-all">
                          {item.subject || '-'}
                        </div>
                      )}
                    </TableCell>

                    {/* 교재명 */}
                    <TableCell className={`text-center ${COLUMN_WIDTHS.textbookName} px-2 bg-white whitespace-normal`}>
                      {isEditMode ? (
                        <TextbookSelect
                          value={item.textbookName}
                          onChange={(value) => handleEditChange(item.id, 'textbookName', value)}
                          className="!w-full text-[11px] min-[1325px]:text-sm placeholder:text-[11px] min-[1325px]:placeholder:text-sm"
                          placeholder="교재명 선택"
                        />
                      ) : (
                        <div className="text-[11px] min-[1325px]:text-sm text-gray-800 py-4 break-all">
                          {item.textbookName || '-'}
                        </div>
                      )}
                    </TableCell>

                    {/* 출판사 */}
                    <TableCell className={`text-center ${COLUMN_WIDTHS.publisher} px-2 bg-white whitespace-normal`}>
                      {isEditMode ? (
                        <PublisherSelect
                          value={item.publisher || ''}
                          onChange={(value) => handleEditChange(item.id, 'publisher', value)}
                          className="!w-full text-[11px] min-[1325px]:text-sm placeholder:text-[11px] min-[1325px]:placeholder:text-sm"
                          placeholder="출판사 선택"
                        />
                      ) : (
                        <div className="text-[11px] min-[1325px]:text-sm text-gray-800 py-4 break-all">
                          {item.publisher || '-'}
                        </div>
                      )}
                    </TableCell>

                    {/* 목적 */}
                    <TableCell className={`text-center ${COLUMN_WIDTHS.purpose} px-2 bg-white whitespace-normal`}>
                      {isEditMode ? (
                        <DebouncedInput
                          value={item.purpose}
                          onChange={(value) => handleEditChange(item.id, 'purpose', value)}
                          className="w-full text-[11px] min-[1325px]:text-sm placeholder:text-[11px] min-[1325px]:placeholder:text-sm"
                          placeholder="학습 목적"
                        />
                      ) : (
                        <div className="text-[11px] min-[1325px]:text-sm text-gray-800 break-all text-center py-4">
                          {item.purpose || '-'}
                        </div>
                      )}
                    </TableCell>

                    {/* 우선순위 */}
                    <TableCell className={`text-center ${COLUMN_WIDTHS.priority} px-2 bg-white`}>
                      {isEditMode ? (
                        <Select
                          value={item.priority || undefined}
                          onValueChange={(value) => handleEditChange(item.id, 'priority', value as '높음' | '보통' | '낮음')}
                        >
                          <SelectTrigger className="w-full text-[11px] min-[1325px]:text-sm data-[placeholder]:text-[11px] min-[1325px]:data-[placeholder]:text-sm !px-2 !gap-1 justify-center text-center">
                            <SelectValue placeholder="순위" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="높음">높음</SelectItem>
                            <SelectItem value="보통">보통</SelectItem>
                            <SelectItem value="낮음">낮음</SelectItem>
                          </SelectContent>
                        </Select>
                      ) : (
                        <div className="text-[11px] min-[1325px]:text-sm text-gray-800 py-4">
                          {item.priority || '-'}
                        </div>
                      )}
                    </TableCell>

                    {/* 주간 평균시간 */}
                    <TableCell className={`text-center ${COLUMN_WIDTHS.weeklyHours} px-2 bg-white`}>
                      {isEditMode ? (
                        <TimePicker
                          value={item.weeklyHours}
                          onChange={(value) => handleEditChange(item.id, 'weeklyHours', value)}
                          minuteStep={5}
                          placeholder="시간"
                          size="md"
                          width="w-full"
                          className="text-[11px] min-[1325px]:text-sm"
                        />
                      ) : (
                        <div className="text-[11px] min-[1325px]:text-sm text-gray-800 py-4">
                          {item.weeklyHours
                            ? `${Math.floor(item.weeklyHours / 60)}시간 ${item.weeklyHours % 60}분`
                            : '-'}
                        </div>
                      )}
                    </TableCell>

                    {/* 역할 수행 */}
                    <TableCell className={`text-center ${COLUMN_WIDTHS.rolePerformance} px-2 bg-white whitespace-normal`}>
                      {isEditMode ? (
                        <RolePerformanceSelect
                          value={item.rolePerformance || ''}
                          onChange={(value) => handleEditChange(item.id, 'rolePerformance', value)}
                          className="w-full text-[11px] min-[1325px]:text-sm placeholder:text-[11px] min-[1325px]:placeholder:text-sm"
                          placeholder="역할 수행"
                        />
                      ) : (
                        <div className="text-[11px] min-[1325px]:text-sm text-gray-800 py-4 break-all">
                          {item.rolePerformance || '-'}
                        </div>
                      )}
                    </TableCell>

                    {/* 학습기간 */}
                    <TableCell className={`text-center ${COLUMN_WIDTHS.learningPeriod} px-2 bg-white`}>
                      {isEditMode ? (
                        <Select
                          value={item.learningPeriod || undefined}
                          onValueChange={(value) => handleEditChange(item.id, 'learningPeriod', value as '1주' | '2주' | '3주' | '1개월' | '2개월' | '3개월이상' | '6개월이상')}
                        >
                          <SelectTrigger className="w-full text-[11px] min-[1325px]:text-sm data-[placeholder]:text-[11px] min-[1325px]:data-[placeholder]:text-sm !px-2 !gap-1 justify-center text-center">
                            <SelectValue placeholder="학습기간" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="1주">1주</SelectItem>
                            <SelectItem value="2주">2주</SelectItem>
                            <SelectItem value="3주">3주</SelectItem>
                            <SelectItem value="1개월">1개월</SelectItem>
                            <SelectItem value="2개월">2개월</SelectItem>
                            <SelectItem value="3개월이상">3개월 이상</SelectItem>
                            <SelectItem value="6개월이상">6개월 이상</SelectItem>
                          </SelectContent>
                        </Select>
                      ) : (
                        <div className="text-[11px] min-[1325px]:text-sm text-gray-800 py-4">
                          {item.learningPeriod === '3개월이상'
                            ? '3개월 이상'
                            : item.learningPeriod === '6개월이상'
                            ? '6개월 이상'
                            : item.learningPeriod || '-'}
                        </div>
                      )}
                    </TableCell>

                    {/* 작업 버튼들 (편집 모드에서만 표시) */}
                    {isEditMode && (
                      <TableCell className={`text-center ${COLUMN_WIDTHS.actions} px-2 bg-white`}>
                        <div className="flex justify-center">
                          {/* 삭제 버튼 */}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(item.id)}
                            className="text-secondary-600 hover:text-secondary-700 hover:bg-secondary-50 h-9 w-9 p-0"
                            title="삭제"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>

          {/* 데이터가 없을 때 표시할 메시지 */}
          {data.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              <p>등록된 학습 현황이 없습니다.</p>
              {isEditMode && (
                <p className="text-[11px] min-[1325px]:text-sm mt-2">우상단의 &apos;과목 추가&apos; 버튼을 클릭하여 새로운 과목을 추가해보세요.</p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 모바일 카드 뷰 */}
      <div className="block min-[1100px]:hidden max-h-[500px] overflow-y-auto space-y-3 sm:space-y-4">
        {data.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <p>등록된 학습 현황이 없습니다.</p>
            {isEditMode && (
              <p className="text-sm mt-2">우상단의 &apos;과목 추가&apos; 버튼을 클릭하여 새로운 과목을 추가해보세요.</p>
            )}
          </div>
        ) : (
          data.map((item) => {
            return (
              <div key={item.id} className="rounded-lg p-3 sm:p-4 space-y-2 sm:space-y-3 bg-white shadow-sm">
                {/* 과목 */}
                <div>
                  <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">
                    과목 <span className="text-yellow-400">*</span>
                  </Label>
                  {isEditMode ? (
                    <SubjectSelect
                      value={item.subject}
                      onChange={(value) => handleEditChange(item.id, 'subject', value)}
                      className="w-full text-sm text-left justify-start"
                      placeholder="과목"
                    />
                  ) : (
                    <div className="text-sm text-gray-900 font-medium break-all">
                      {item.subject || '-'}
                    </div>
                  )}
                </div>

                {/* 교재명 */}
                <div>
                  <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">
                    교재명 <span className="text-yellow-400">*</span>
                  </Label>
                  {isEditMode ? (
                    <TextbookSelect
                      value={item.textbookName}
                      onChange={(value) => handleEditChange(item.id, 'textbookName', value)}
                      placeholder="교재명 선택"
                      className="text-sm text-left"
                    />
                  ) : (
                    <div className="text-sm text-gray-900 font-medium break-all">
                      {item.textbookName || '-'}
                    </div>
                  )}
                </div>

                {/* 출판사 */}
                <div>
                  <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">
                    출판사
                  </Label>
                  {isEditMode ? (
                    <PublisherSelect
                      value={item.publisher || ''}
                      onChange={(value) => handleEditChange(item.id, 'publisher', value)}
                      placeholder="출판사 선택"
                      className="text-sm text-left"
                    />
                  ) : (
                    <div className="text-sm text-gray-900 font-medium break-all">
                      {item.publisher || '-'}
                    </div>
                  )}
                </div>

                {/* 목적 */}
                <div>
                  <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">
                    목적 <span className="text-yellow-400">*</span>
                  </Label>
                  {isEditMode ? (
                    <DebouncedInput
                      value={item.purpose}
                      onChange={(value) => handleEditChange(item.id, 'purpose', value)}
                      placeholder="학습 목적"
                      className="text-sm text-left"
                    />
                  ) : (
                    <div className="text-sm text-gray-900 font-medium break-all">
                      {item.purpose || '-'}
                    </div>
                  )}
                </div>

                {/* 우선순위 */}
                <div>
                  <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">우선순위 <span className="text-yellow-400">*</span></Label>
                  {isEditMode ? (
                    <Select
                      value={item.priority || undefined}
                      onValueChange={(value) => handleEditChange(item.id, 'priority', value as '높음' | '보통' | '낮음')}
                    >
                      <SelectTrigger className="w-full text-sm text-left justify-start">
                        <SelectValue placeholder="순위" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="높음">높음</SelectItem>
                        <SelectItem value="보통">보통</SelectItem>
                        <SelectItem value="낮음">낮음</SelectItem>
                      </SelectContent>
                    </Select>
                  ) : (
                    <div className="text-sm text-gray-900 font-medium">
                      {item.priority || '-'}
                    </div>
                  )}
                </div>

                {/* 주간 평균시간 */}
                <div>
                  <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">주간 평균시간 <span className="text-yellow-400">*</span></Label>
                  {isEditMode ? (
                    <TimePicker
                      value={item.weeklyHours}
                      onChange={(value) => handleEditChange(item.id, 'weeklyHours', value)}
                      minuteStep={5}
                      placeholder="시간"
                      size="md"
                      width="w-full"
                      className="w-full text-sm text-left justify-start"
                    />
                  ) : (
                    <div className="text-sm text-gray-900 font-medium">
                      {item.weeklyHours
                        ? `${Math.floor(item.weeklyHours / 60)}시간 ${item.weeklyHours % 60}분`
                        : '-'}
                    </div>
                  )}
                </div>

                {/* 역할 수행 */}
                <div>
                  <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">역할 수행 <span className="text-yellow-400">*</span></Label>
                  {isEditMode ? (
                    <RolePerformanceSelect
                      value={item.rolePerformance || ''}
                      onChange={(value) => handleEditChange(item.id, 'rolePerformance', value)}
                      placeholder="역할 수행"
                      className="text-sm text-left justify-start"
                    />
                  ) : (
                    <div className="text-sm text-gray-900 font-medium break-all">
                      {item.rolePerformance || '-'}
                    </div>
                  )}
                </div>

                {/* 학습기간 */}
                <div>
                  <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">
                    학습기간 <span className="text-yellow-400">*</span>
                  </Label>
                  {isEditMode ? (
                    <Select
                      value={item.learningPeriod || undefined}
                      onValueChange={(value) => handleEditChange(item.id, 'learningPeriod', value as '1주' | '2주' | '3주' | '1개월' | '2개월' | '3개월이상' | '6개월이상')}
                    >
                      <SelectTrigger className="w-full text-sm text-left justify-start">
                        <SelectValue placeholder="학습기간" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1주">1주</SelectItem>
                        <SelectItem value="2주">2주</SelectItem>
                        <SelectItem value="3주">3주</SelectItem>
                        <SelectItem value="1개월">1개월</SelectItem>
                        <SelectItem value="2개월">2개월</SelectItem>
                        <SelectItem value="3개월이상">3개월 이상</SelectItem>
                        <SelectItem value="6개월이상">6개월 이상</SelectItem>
                      </SelectContent>
                    </Select>
                  ) : (
                    <div className="text-sm text-gray-900 font-medium">
                      {item.learningPeriod === '3개월이상'
                        ? '3개월 이상'
                        : item.learningPeriod === '6개월이상'
                        ? '6개월 이상'
                        : item.learningPeriod || '-'}
                    </div>
                  )}
                </div>

                {/* 삭제 버튼 (편집 모드에서만 표시) */}
                {isEditMode && (
                  <div className="pt-1.5 sm:pt-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDelete(item.id)}
                      className="w-full text-secondary-600 border-secondary-300 hover:bg-secondary-50 hover:border-secondary-400"
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      삭제
                    </Button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
