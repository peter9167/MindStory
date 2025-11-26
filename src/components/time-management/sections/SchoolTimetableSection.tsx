'use client';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { SectionLoading } from '@/components/ui/section-loading';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { SubjectSelect } from '@/components/ui/subject-select';
import { useAutoSave } from '@/hooks/useAutoSave';
import { schoolTimetableApi } from '@/lib/api/school-timetable';
import { validateTimetableCells } from '@/lib/validations/school-timetable';
import type { DayOfWeek, TimetableCell } from '@/types/time-management/school-timetable.types';
import { createDefaultTimetableCell, DAY_LABELS, DAYS_OF_WEEK, findCell } from '@/types/time-management/school-timetable.types';
import { RotateCw, Settings } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { v4 as uuidv4 } from 'uuid';

// 학교 시간표 테이블 컬럼 너비
const SCHOOL_TIMETABLE_COLUMN_WIDTHS = {
  period: 'w-[60px]',
  day: 'w-auto', // 5개 요일이 균등하게 분배
};

interface SchoolTimetableSectionProps {
  sessionId: string;
  isEditMode: boolean;
  onSavingChange?: (isSaving: boolean) => void;
  renderHeaderButtons?: (buttons: React.ReactNode) => void;
}

export function SchoolTimetableSection({
  sessionId,
  isEditMode,
  onSavingChange,
  renderHeaderButtons,
}: SchoolTimetableSectionProps) {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [periodsPerDay, setPeriodsPerDay] = useState(7);
  const [tempPeriodsPerDay, setTempPeriodsPerDay] = useState(7);
  const timetableIdRef = useRef<string>(uuidv4());

  // useAutoSave 설정
  const cellHandler = useAutoSave<TimetableCell>({
    sessionId,
    defaultItem: () => createDefaultTimetableCell(
      timetableIdRef.current,
      '', // userId는 서버에서 자동 설정
      sessionId,
      'MONDAY',
      0,
      ''
    ),
    validate: (cells) => validateTimetableCells(cells, periodsPerDay),
    loadData: async (sessionId) => {
      const cells = await schoolTimetableApi.getAll(sessionId);

      // 시간표 메타데이터 로드 (periodsPerDay)
      const timetable = await schoolTimetableApi.get(sessionId);
      if (timetable) {
        setPeriodsPerDay(timetable.periodsPerDay);
        setTempPeriodsPerDay(timetable.periodsPerDay);
        timetableIdRef.current = timetable.id;
      }

      return cells;
    },
    saveData: async (sessionId, cells) => {
      await schoolTimetableApi.saveAll(
        sessionId,
        cells,
        periodsPerDay,
        '', // userId는 서버에서 자동 설정
        timetableIdRef.current
      );
    },
  });

  // cellHandler를 ref로 저장 (handleReset에서 최신 값 참조용)
  const cellHandlerRef = useRef(cellHandler);
  useEffect(() => {
    cellHandlerRef.current = cellHandler;
  }, [cellHandler]);

  // isSaving 상태 변경을 부모에게 알림
  useEffect(() => {
    if (onSavingChange) {
      onSavingChange(cellHandler.isSaving);
    }
  }, [cellHandler.isSaving, onSavingChange]);

  // 과목명 변경 핸들러 (Cell-based)
  const handleSubjectChange = (day: DayOfWeek, periodIndex: number, value: string) => {
    // 기존 셀 찾기 (UI index는 0부터이지만, DB period는 1부터이므로 +1)
    const existingCell = findCell(cellHandler.data, day, periodIndex + 1);

    if (existingCell) {
      // 기존 셀 업데이트
      cellHandler.updateItem(existingCell.id, { subject: value });
    } else {
      // 새 셀 생성 (클라이언트 UUID)
      cellHandler.addItem({
        timetableId: timetableIdRef.current,
        userId: '', // 서버에서 자동 설정
        sessionId,
        dayOfWeek: day,
        period: periodIndex + 1, // UI는 1교시부터 시작하므로 +1
        subject: value,
      } as Partial<TimetableCell>);
    }
  };

  // 설정 변경 핸들러 (교시 수 변경)
  const handleSettingsChange = useCallback(async () => {
    // 교시 수가 줄어들면 해당 교시의 셀들을 제거 (period는 1부터 시작하므로 > 사용)
    const cellsToRemove = cellHandler.data.filter(cell => cell.period > tempPeriodsPerDay);
    cellsToRemove.forEach(cell => cellHandler.deleteItem(cell.id));

    // periodsPerDay 업데이트
    setPeriodsPerDay(tempPeriodsPerDay);
    setIsSettingsOpen(false);

    // 즉시 저장
    await cellHandler.saveNow();
  }, [cellHandler, tempPeriodsPerDay]);

  // 전체 초기화 (ref를 사용하여 안정적인 함수 참조 유지)
  const handleReset = useCallback(() => {
    const confirmed = window.confirm('전체 시간표를 초기화하시겠습니까?');
    if (!confirmed) return;

    // 모든 셀 삭제 (ref를 통해 최신 cellHandler 접근)
    const handler = cellHandlerRef.current;
    handler.data.forEach(cell => handler.deleteItem(cell.id));
  }, []);

  // 헤더 버튼을 상위로 전달 (isEditMode 변경 시에만)
  useEffect(() => {
    if (!renderHeaderButtons) return;

    if (!isEditMode) {
      renderHeaderButtons(null);
      return;
    }

    renderHeaderButtons(
      <div className="flex flex-col md:flex-row gap-2 w-full md:w-auto">
        <Button
          variant="outline"
          onClick={handleReset}
          className="flex items-center gap-1.5 w-full md:w-auto bg-white hover:bg-gray-50 justify-start md:justify-center"
          size="sm"
        >
          <RotateCw className="h-4 w-4" />
          <span className="text-sm">전체 초기화</span>
        </Button>
        <Button
          onClick={() => setIsSettingsOpen(true)}
          className="flex items-center gap-1.5 w-full md:w-auto justify-start md:justify-center"
          size="sm"
        >
          <Settings className="h-4 w-4" />
          <span className="text-sm">교시 수 설정</span>
        </Button>
      </div>
    );
    // handleReset은 ref를 사용하므로 안정적인 참조를 가짐
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEditMode]);

  return (
    <div className="space-y-4">
      {cellHandler.isLoading ? (
        <SectionLoading />
      ) : (
        <>
      {/* 데스크톱: 테이블 */}
      <div className="hidden min-[1100px]:block border-r border-l border-t border-gray-300 rounded-md overflow-hidden">
        <table className="w-full border-collapse table-fixed">
          <thead>
            <tr className="bg-[#3d7a5e]">
              <th className={`border-b border-r border-gray-300 py-3.5 px-3 text-center text-sm font-semibold text-white ${SCHOOL_TIMETABLE_COLUMN_WIDTHS.period}`}>
                교시
              </th>
              {DAYS_OF_WEEK.map((day, dayIndex) => (
                <th
                  key={day}
                  className={`border-b ${dayIndex < DAYS_OF_WEEK.length - 1 ? 'border-r' : ''} border-gray-300 py-3.5 px-3 text-center text-sm font-semibold text-white ${SCHOOL_TIMETABLE_COLUMN_WIDTHS.day}`}
                >
                  {DAY_LABELS[day]}요일
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: periodsPerDay }, (_, index) => {
              const isLastRow = index === periodsPerDay - 1;
              return (
                <tr key={index} className="hover:bg-primary-50/30">
                  <td className={`border-b border-gray-300 py-3 px-3 text-center text-sm font-medium text-gray-800 bg-white ${isLastRow ? 'rounded-bl-md' : ''} ${SCHOOL_TIMETABLE_COLUMN_WIDTHS.period}`}>
                    {index + 1}
                  </td>
                  {DAYS_OF_WEEK.map((day, dayIndex) => {
                    const isLastColumn = dayIndex === DAYS_OF_WEEK.length - 1;
                    const isFirstColumn = dayIndex === 0;
                    const cell = findCell(cellHandler.data, day, index + 1);
                    return (
                      <td
                        key={day}
                        className={`border-b ${isFirstColumn ? 'border-l' : ''} ${!isLastColumn ? 'border-r' : ''} border-gray-300 bg-white ${isLastRow && isLastColumn ? 'rounded-br-md' : ''} ${SCHOOL_TIMETABLE_COLUMN_WIDTHS.day}`}
                      >
                        {isEditMode ? (
                          <SubjectSelect
                            value={cell?.subject || ''}
                            onChange={(value) =>
                              handleSubjectChange(day, index, value)
                            }
                            placeholder="과목을 선택하세요"
                            className="w-full h-full border-0 bg-transparent shadow-none text-sm text-center justify-center [&_button]:h-full [&_button]:py-3 [&_button]:justify-center"
                            enableDebounce={true}
                          />
                        ) : (
                          <div className="text-sm text-gray-800 py-4 px-4 text-center">
                            {cell?.subject || '-'}
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* 모바일: 카드 */}
      <div className="block min-[1100px]:hidden max-h-[500px] overflow-y-auto space-y-4">
        {DAYS_OF_WEEK.map((day) => (
          <Card key={day} className="p-4 gap-2 bg-white border-0">
            <h3 className="text-base font-bold text-gray-800 mb-2">
              {DAY_LABELS[day]}요일
            </h3>
            <div className="space-y-2">
              {Array.from({ length: periodsPerDay }, (_, index) => {
                const cell = findCell(cellHandler.data, day, index + 1);
                return (
                  <div key={index} className="flex items-center gap-2">
                    <Label className="w-16 text-xs font-semibold text-gray-600">{index + 1}교시:</Label>
                    {isEditMode ? (
                      <SubjectSelect
                        value={cell?.subject || ''}
                        onChange={(value) =>
                          handleSubjectChange(day, index, value)
                        }
                        placeholder="과목명"
                        className="flex-1 text-sm bg-white justify-start"
                        enableDebounce={true}
                      />
                    ) : (
                      <div className="flex-1 text-sm text-gray-900 font-medium">
                        {cell?.subject || '-'}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>
        ))}
      </div>

      {/* 교시 수 설정 Dialog */}
      <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
        <DialogContent className="w-[300px] max-w-[300px]">
          <DialogHeader className="!text-center">
            <DialogTitle>교시 수 설정</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* 하루 교시 수 */}
            <div className="space-y-2">
              <Label className="text-center block">하루 교시 수</Label>
              <Select
                value={tempPeriodsPerDay.toString()}
                onValueChange={(value) => setTempPeriodsPerDay(parseInt(value))}
              >
                <SelectTrigger className="w-full justify-center text-center">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[4, 5, 6, 7, 8, 9, 10].map((num) => (
                    <SelectItem key={num} value={num.toString()}>
                      {num}교시
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter className="!flex !flex-row w-full gap-2">
            <Button variant="outline" onClick={() => setIsSettingsOpen(false)} className="flex-1">
              취소
            </Button>
            <Button
              className="bg-secondary-600 hover:bg-secondary-700 flex-1"
              onClick={handleSettingsChange}
            >
              저장
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
        </>
      )}
    </div>
  );
}
