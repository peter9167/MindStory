'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { SubjectSelect } from '@/components/ui/subject-select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Settings } from 'lucide-react';
import { schoolTimetableApi } from '@/lib/api/school-timetable';
import type { SchoolTimetable, DayOfWeek } from '@/types/time-management/school-timetable.types';
import { DAY_LABELS, DAYS_OF_WEEK, createEmptySchedule } from '@/types/time-management/school-timetable.types';
import { v4 as uuidv4 } from 'uuid';
import DatePicker from '@/components/ui/date-picker';

interface SchoolTimetableSectionProps {
  sessionId: string;
  isEditMode: boolean;
  onSavingChange?: (isSaving: boolean) => void;
}

export function SchoolTimetableSection({
  sessionId,
  isEditMode,
  onSavingChange,
}: SchoolTimetableSectionProps) {
  const [timetable, setTimetable] = useState<SchoolTimetable | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [tempPeriodsPerDay, setTempPeriodsPerDay] = useState(7);
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const timetableRef = useRef<SchoolTimetable | null>(null);

  // timetableRef를 항상 최신 state와 동기화
  useEffect(() => {
    timetableRef.current = timetable;
  }, [timetable]);

  // 초기 데이터 로드
  useEffect(() => {
    loadTimetable();
  }, [sessionId]);

  const loadTimetable = async () => {
    try {
      setIsLoading(true);
      const data = await schoolTimetableApi.get(sessionId);

      if (data) {
        setTimetable(data);
        setTempPeriodsPerDay(data.periodsPerDay);
      } else {
        // 데이터가 없으면 기본 시간표 생성 (userId는 서버에서 처리)
        const defaultTimetable: SchoolTimetable = {
          id: uuidv4(),
          userId: '', // 서버에서 자동 설정
          sessionId,
          periodsPerDay: 7,
          schedule: createEmptySchedule(7),
          isActive: true,
        };
        setTimetable(defaultTimetable);
        setTempPeriodsPerDay(7);
      }
    } catch (error) {
      console.error('Failed to load timetable:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Auto-save (1초 debounce)
  const scheduleAutoSave = useCallback(() => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    saveTimeoutRef.current = setTimeout(async () => {
      if (!timetableRef.current) return;

      try {
        setIsSaving(true);
        onSavingChange?.(true);
        await schoolTimetableApi.save(sessionId, timetableRef.current);
      } catch (error) {
        console.error('Auto-save failed:', error);
      } finally {
        setIsSaving(false);
        onSavingChange?.(false);
      }
    }, 1000);
  }, [sessionId]);

  // 과목명 변경 핸들러
  const handleSubjectChange = (day: DayOfWeek, periodIndex: number, value: string) => {
    if (!timetable) return;

    const newSchedule = { ...timetable.schedule };
    newSchedule[day] = [...newSchedule[day]];
    newSchedule[day][periodIndex] = value;

    setTimetable({
      ...timetable,
      schedule: newSchedule,
    });

    scheduleAutoSave();
  };

  // 설정 변경 핸들러 (이름, 기간, 교시 수)
  const handleSettingsChange = () => {
    if (!timetable) return;

    const newSchedule = createEmptySchedule(tempPeriodsPerDay);

    // 기존 데이터 복사 (새 교시 수만큼)
    DAYS_OF_WEEK.forEach((day) => {
      const oldPeriods = timetable.schedule[day];
      newSchedule[day] = Array(tempPeriodsPerDay)
        .fill('')
        .map((_, index) => oldPeriods[index] || '');
    });

    setTimetable({
      ...timetable,
      periodsPerDay: tempPeriodsPerDay,
      schedule: newSchedule,
    });

    setIsSettingsOpen(false);
    scheduleAutoSave();
  };

  // 전체 초기화
  const handleReset = () => {
    if (!timetable) return;

    const confirmed = window.confirm('전체 시간표를 초기화하시겠습니까?');
    if (!confirmed) return;

    setTimetable({
      ...timetable,
      schedule: createEmptySchedule(timetable.periodsPerDay),
    });

    scheduleAutoSave();
  };

  if (isLoading) {
    return <div className="text-center py-8">로딩 중...</div>;
  }

  if (!timetable) {
    return <div className="text-center py-8">시간표를 불러올 수 없습니다.</div>;
  }

  return (
    <div className="space-y-4">
      {/* 헤더 */}
      {isEditMode && (
        <div className="flex items-center justify-end gap-2 mb-4">
          <Button variant="outline" size="sm" onClick={handleReset}>
            전체 초기화
          </Button>

          <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
            <DialogTrigger asChild>
              <Button variant="ghost" size="sm">
                <Settings className="h-4 w-4 mr-2" />
                교시 수 설정
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader className="text-center">
                <DialogTitle>교시 수 설정</DialogTitle>
                <DialogDescription>
                  하루 교시 수를 설정합니다.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-4">
                {/* 하루 교시 수 */}
                <div className="space-y-2">
                  <Label className="text-center block">하루 교시 수</Label>
                  <div className="flex justify-center">
                    <Select
                      value={tempPeriodsPerDay.toString()}
                      onValueChange={(value) => setTempPeriodsPerDay(parseInt(value))}
                    >
                      <SelectTrigger>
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
              </div>

              <DialogFooter className="flex justify-center gap-2">
                <Button variant="outline" onClick={() => setIsSettingsOpen(false)}>
                  취소
                </Button>
                <Button
                  className="bg-secondary-600 hover:bg-secondary-700"
                  onClick={handleSettingsChange}
                >
                  저장
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      )}

      {/* 데스크톱: 테이블 */}
      <div className="hidden md:block overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-24 bg-gray-100">교시</TableHead>
              {DAYS_OF_WEEK.map((day) => (
                <TableHead key={day} className="text-center bg-primary-50">
                  {DAY_LABELS[day]}요일
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from({ length: timetable.periodsPerDay }, (_, index) => (
              <TableRow key={index}>
                <TableCell className="font-medium bg-gray-50">
                  {index + 1}교시
                </TableCell>
                {DAYS_OF_WEEK.map((day) => (
                  <TableCell key={day} className="p-2">
                    {isEditMode ? (
                      <SubjectSelect
                        value={timetable.schedule[day][index] || ''}
                        onChange={(value) =>
                          handleSubjectChange(day, index, value)
                        }
                        placeholder="과목명"
                        className="text-center"
                      />
                    ) : (
                      <div className="text-center py-2">
                        {timetable.schedule[day][index] || '-'}
                      </div>
                    )}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* 모바일: 카드 */}
      <div className="md:hidden space-y-4">
        {DAYS_OF_WEEK.map((day) => (
          <Card key={day} className="p-4">
            <h3 className="font-semibold mb-3 text-primary-700">
              {DAY_LABELS[day]}요일
            </h3>
            <div className="space-y-2">
              {Array.from({ length: timetable.periodsPerDay }, (_, index) => (
                <div key={index} className="flex items-center gap-2">
                  <Label className="w-16 text-sm">{index + 1}교시:</Label>
                  {isEditMode ? (
                    <SubjectSelect
                      value={timetable.schedule[day][index] || ''}
                      onChange={(value) =>
                        handleSubjectChange(day, index, value)
                      }
                      placeholder="과목명"
                      className="flex-1"
                    />
                  ) : (
                    <div className="flex-1 py-2">
                      {timetable.schedule[day][index] || '-'}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
