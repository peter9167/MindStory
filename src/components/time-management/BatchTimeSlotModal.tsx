'use client';

import * as React from 'react';
import { v4 as uuidv4 } from 'uuid';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { TimePicker } from '@/components/ui/time-picker';
import { ActivitySelect } from '@/components/ui/activity-select';
import { toast } from 'sonner';

// 활동명 → Time Type 매핑
const ACTIVITY_TO_TIME_TYPE: Record<string, { isFixed: boolean; isNetStudy: boolean }> = {
  // 고정
  '수면': { isFixed: true, isNetStudy: false },
  '식사': { isFixed: true, isNetStudy: false },
  '이동': { isFixed: true, isNetStudy: false },
  '학교': { isFixed: true, isNetStudy: false },
  '학원': { isFixed: true, isNetStudy: false },
  '과외': { isFixed: true, isNetStudy: false },

  // 순공
  '마인드스토리': { isFixed: false, isNetStudy: true },
  '공부': { isFixed: false, isNetStudy: true },

  // 가용
  '숙제': { isFixed: false, isNetStudy: false },
  '준비': { isFixed: false, isNetStudy: false },
  '휴식': { isFixed: false, isNetStudy: false },
  '인적교류': { isFixed: false, isNetStudy: false },
  '취미': { isFixed: false, isNetStudy: false },
  'TV': { isFixed: false, isNetStudy: false },
  '스마트폰': { isFixed: false, isNetStudy: false },
  '종교': { isFixed: false, isNetStudy: false },
  '게임': { isFixed: false, isNetStudy: false },
  '운동': { isFixed: false, isNetStudy: false }
};

// 요일 정보 (월~일)
const WEEKDAYS = [
  { label: '월', value: 1 },
  { label: '화', value: 2 },
  { label: '수', value: 3 },
  { label: '목', value: 4 },
  { label: '금', value: 5 },
  { label: '토', value: 6 },
  { label: '일', value: 0 }
];

export interface BatchTimeSlotData {
  activity: string;
  startTime: number;  // minutes from midnight
  endTime: number;    // minutes from midnight
  selectedDays: number[];  // 0=일요일, 1=월요일, ..., 6=토요일
  isFixed: boolean;
  isNetStudy: boolean;
}

interface BatchTimeSlotModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onBatchCreate: (data: BatchTimeSlotData) => void;
  sessionId: string;
}

export default function BatchTimeSlotModal({
  open,
  onOpenChange,
  onBatchCreate,
  sessionId
}: BatchTimeSlotModalProps) {
  const [activity, setActivity] = React.useState<string>('');
  const [startTime, setStartTime] = React.useState<number | null>(null);
  const [endTime, setEndTime] = React.useState<number | null>(null);
  const [selectedDays, setSelectedDays] = React.useState<number[]>([]);
  const [customTimeType, setCustomTimeType] = React.useState<{ isFixed: boolean; isNetStudy: boolean }>({ isFixed: false, isNetStudy: false });

  // 커스텀 활동 목록 (타입 정보 포함)
  const [customActivities, setCustomActivities] = React.useState<Array<{ name: string; isFixed: boolean; isNetStudy: boolean; usageCount: number }>>([]);
  const [isLoadingActivities, setIsLoadingActivities] = React.useState(false);

  // 커스텀 활동 로드
  React.useEffect(() => {
    if (open && sessionId) {
      setIsLoadingActivities(true);
      loadCustomActivities();
    }
  }, [open, sessionId]);

  const loadCustomActivities = async () => {
    try {
      const response = await fetch(`/api/time-management/custom-activities?sessionId=${sessionId}`);
      if (response.ok) {
        const activities: { name: string; isFixed: boolean; isNetStudy: boolean; usageCount: number }[] = await response.json();
        setCustomActivities(activities);
      }
    } catch (error) {
      console.error('Failed to load custom activities:', error);
    } finally {
      setIsLoadingActivities(false);
    }
  };

  // 모달 닫힐 때 초기화
  React.useEffect(() => {
    if (!open) {
      setActivity('');
      setStartTime(null);
      setEndTime(null);
      setSelectedDays([]);
      setCustomTimeType({ isFixed: false, isNetStudy: false });
    }
  }, [open]);

  // 활동 선택 시 타입 자동 설정
  React.useEffect(() => {
    if (!activity) return;

    // 1순위: 기본 활동의 타입 찾기
    const activityType = ACTIVITY_TO_TIME_TYPE[activity];
    if (activityType) {
      setCustomTimeType(activityType);
      return;
    }

    // 2순위: 커스텀 활동의 타입 찾기 (로딩 완료 후)
    if (!isLoadingActivities) {
      const customActivity = customActivities.find(a => a.name === activity);
      if (customActivity) {
        setCustomTimeType({ isFixed: customActivity.isFixed, isNetStudy: customActivity.isNetStudy });
        return;
      }
    }

    // 3순위: 새로운 활동이면 customTimeType 유지 (사용자가 직접 선택한 값)
  }, [activity, customActivities, isLoadingActivities]);

  // 요일 토글
  const handleDayToggle = (dayValue: number) => {
    setSelectedDays(prev =>
      prev.includes(dayValue)
        ? prev.filter(d => d !== dayValue)
        : [...prev, dayValue]
    );
  };

  // 전체 선택/해제
  const handleToggleAllDays = () => {
    if (selectedDays.length === WEEKDAYS.length) {
      setSelectedDays([]);
    } else {
      setSelectedDays(WEEKDAYS.map(d => d.value));
    }
  };

  // 검증 및 일괄 생성
  const handleSubmit = () => {
    // 검증
    const finalActivity = activity.trim();

    if (!finalActivity) {
      toast.error('활동 내용을 입력해주세요.');
      return;
    }

    if (startTime === null || startTime === undefined) {
      toast.error('시작 시간을 선택해주세요.');
      return;
    }

    if (endTime === null || endTime === undefined) {
      toast.error('끝 시간을 선택해주세요.');
      return;
    }

    if (selectedDays.length === 0) {
      toast.error('최소 하나 이상의 요일을 선택해주세요.');
      return;
    }

    // Time Type은 이미 customTimeType에 설정되어 있음 (useEffect에서 자동 설정됨)
    const timeType = customTimeType;

    // 일괄 생성 데이터 전달
    onBatchCreate({
      activity: finalActivity,
      startTime,
      endTime,
      selectedDays,
      isFixed: timeType.isFixed,
      isNetStudy: timeType.isNetStudy
    });

    // 모달 닫기
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md sm:max-w-md max-h-[95vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>일괄 입력</DialogTitle>
          <DialogDescription className="text-sm text-gray-500">
            한 번에 여러 요일에 같은 시간 슬롯을 추가합니다
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* 활동 내용 */}
          <div className="space-y-2">
            <Label htmlFor="activity">활동내용</Label>
            <ActivitySelect
              value={activity}
              onChange={setActivity}
              placeholder={isLoadingActivities ? "활동 목록 로딩 중..." : "활동을 선택하세요"}
              customActivities={customActivities.map(a => a.name)}
              className="w-full justify-start text-left"
              enableDebounce={false}
              timeType={customTimeType}
              onTimeTypeChange={setCustomTimeType}
              disabled={isLoadingActivities}
            />
          </div>

          {/* 시작 시간, 끝 시간 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="startTime">시작 시간</Label>
              <TimePicker
                value={startTime}
                onChange={setStartTime}
                minuteStep={5}
                placeholder="시작 시간"
                size="md"
                width="w-full"
                className="w-full justify-start text-left"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="endTime">끝 시간</Label>
              <TimePicker
                value={endTime}
                onChange={setEndTime}
                minuteStep={5}
                placeholder="끝 시간"
                size="md"
                width="w-full"
                className="w-full justify-start text-left"
              />
            </div>
          </div>

          {/* 요일 선택 */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>요일 선택</Label>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleToggleAllDays}
                className="h-8 px-2 text-xs"
              >
                {selectedDays.length === WEEKDAYS.length ? '전체 해제' : '전체 선택'}
              </Button>
            </div>
            <div className="grid grid-cols-7 gap-1 sm:gap-2">
              {WEEKDAYS.map(day => (
                <Button
                  key={day.value}
                  type="button"
                  variant={selectedDays.includes(day.value) ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => handleDayToggle(day.value)}
                  className="text-xs sm:text-sm px-1 sm:px-2"
                >
                  {day.label}
                </Button>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter className="flex flex-col sm:flex-row gap-2 sm:gap-3">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="w-full sm:w-auto flex-1"
          >
            취소
          </Button>
          <Button
            className="w-full sm:w-auto flex-1 bg-secondary-600 hover:bg-secondary-700"
            onClick={handleSubmit}
          >
            추가
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
