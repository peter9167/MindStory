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
import { Input } from '@/components/ui/input';
import { TimePicker } from '@/components/ui/time-picker';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';

// 활동 목록 (시간 유형별 분류)
const FIXED_ACTIVITIES = ['수면', '아침 식사', '점심 식사', '저녁 식사', '이동', '학교', '학원', '과외'];
const NET_STUDY_ACTIVITIES = ['마인드스토리', '공부'];
const AVAILABLE_ACTIVITIES = ['숙제', '준비', '휴식', '인적교류', '취미', 'TV', '스마트폰', '종교', '게임', '운동'];

// 활동명 → Time Type 매핑
const ACTIVITY_TO_TIME_TYPE: Record<string, { isFixed: boolean; isNetStudy: boolean }> = {
  // 고정
  '수면': { isFixed: true, isNetStudy: false },
  '아침 식사': { isFixed: true, isNetStudy: false },
  '점심 식사': { isFixed: true, isNetStudy: false },
  '저녁 식사': { isFixed: true, isNetStudy: false },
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

  // 직접입력 모드
  const [isCustomInput, setIsCustomInput] = React.useState(false);
  const [customInputValue, setCustomInputValue] = React.useState('');

  // 커스텀 활동 목록
  const [customActivities, setCustomActivities] = React.useState<string[]>([]);

  // 커스텀 활동 로드
  React.useEffect(() => {
    if (open && sessionId) {
      loadCustomActivities();
    }
  }, [open, sessionId]);

  const loadCustomActivities = async () => {
    try {
      const response = await fetch(`/api/time-management/custom-activities?sessionId=${sessionId}`);
      if (response.ok) {
        const activities: { name: string; usageCount: number }[] = await response.json();
        setCustomActivities(activities.map(a => a.name));
      }
    } catch (error) {
      console.error('Failed to load custom activities:', error);
    }
  };

  // 모달 닫힐 때 초기화
  React.useEffect(() => {
    if (!open) {
      setActivity('');
      setStartTime(null);
      setEndTime(null);
      setSelectedDays([]);
      setIsCustomInput(false);
      setCustomInputValue('');
    }
  }, [open]);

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
    // 활동명 결정 (직접입력 모드면 customInputValue 사용)
    const finalActivity = isCustomInput ? customInputValue.trim() : activity.trim();

    // 검증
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

    if (startTime >= endTime) {
      toast.error('시작 시간은 끝 시간보다 빨라야 합니다.');
      return;
    }

    if (selectedDays.length === 0) {
      toast.error('최소 하나 이상의 요일을 선택해주세요.');
      return;
    }

    // Time Type 결정 (직접입력은 가용시간으로 처리)
    const timeType = ACTIVITY_TO_TIME_TYPE[finalActivity] || { isFixed: false, isNetStudy: false };

    // 일괄 생성 데이터 전달
    onBatchCreate({
      activity: finalActivity,
      startTime,
      endTime,
      selectedDays,
      isFixed: timeType.isFixed,
      isNetStudy: timeType.isNetStudy
    });

    // 커스텀 활동인 경우 목록에 추가 (Optimistic Update)
    if (isCustomInput && !customActivities.includes(finalActivity)) {
      setCustomActivities(prev => [...prev, finalActivity].sort());
    }

    // 모달 닫기
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>일괄 입력</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* 활동 내용 - Select 또는 직접입력 Input */}
          <div className="space-y-2">
            <Label htmlFor="activity">활동내용</Label>
            {!isCustomInput ? (
              <Select
                value={isCustomInput ? customInputValue : activity}
                onValueChange={(value) => {
                  if (value === 'custom') {
                    // "직접 입력" 선택
                    setIsCustomInput(true);
                    setActivity('');
                    setCustomInputValue('');
                  } else if (customActivities.includes(value)) {
                    // 커스텀 활동 선택 → 직접입력 모드로 전환하고 값 설정
                    setIsCustomInput(true);
                    setActivity('');
                    setCustomInputValue(value);
                  } else {
                    // 기본 활동 선택
                    setIsCustomInput(false);
                    setActivity(value);
                    setCustomInputValue('');
                  }
                }}
              >
                <SelectTrigger
                  id="activity"
                  className="w-full border-gray-700 justify-center text-center focus-visible:ring-0 data-[placeholder]:text-gray-500 data-[placeholder]:text-xs hover:bg-gray-50 transition-colors"
                >
                  <SelectValue placeholder="활동을 선택하세요" />
                </SelectTrigger>
                <SelectContent className="max-h-[300px] overflow-y-auto">
                  {/* 기타 (회색) - 직접 입력 + 커스텀 활동들 */}
                  <div className="px-2 py-1.5 text-sm font-semibold text-gray-700 bg-gray-50">기타</div>
                  <SelectItem value="custom" className="text-center pl-6">
                    직접 입력
                  </SelectItem>
                  {customActivities.map(act => (
                    <SelectItem key={act} value={act} className="text-center pl-6">
                      {act}
                    </SelectItem>
                  ))}

                  {/* 고정 (빨강) */}
                  <div className="px-2 py-1.5 text-sm font-semibold text-secondary-700 bg-secondary-50 mt-1">고정</div>
                  {FIXED_ACTIVITIES.map(act => (
                    <SelectItem key={act} value={act} className="text-center pl-6">
                      {act}
                    </SelectItem>
                  ))}

                  {/* 순공 (보라) */}
                  <div className="px-2 py-1.5 text-sm font-semibold text-purple-700 bg-purple-50 mt-1">순공</div>
                  {NET_STUDY_ACTIVITIES.map(act => (
                    <SelectItem key={act} value={act} className="text-center pl-6">
                      {act}
                    </SelectItem>
                  ))}

                  {/* 가용 (초록) */}
                  <div className="px-2 py-1.5 text-sm font-semibold text-primary-700 bg-primary-50 mt-1">가용</div>
                  {AVAILABLE_ACTIVITIES.map(act => (
                    <SelectItem key={act} value={act} className="text-center pl-6">
                      {act}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <div className="space-y-2">
                <Input
                  value={customInputValue}
                  onChange={(e) => setCustomInputValue(e.target.value)}
                  placeholder="활동 내용을 입력하세요"
                  className="border-gray-700 text-center placeholder:text-gray-500 focus-visible:ring-0"
                  autoFocus
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setIsCustomInput(false);
                    setCustomInputValue('');
                  }}
                  className="w-full text-xs"
                >
                  목록에서 선택하기
                </Button>
              </div>
            )}
          </div>

          {/* 시작 시간, 끝 시간 */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="startTime">시작 시간</Label>
              <TimePicker
                value={startTime}
                onChange={setStartTime}
                minuteStep={5}
                placeholder="시작 시간"
                size="md"
                width="w-full"
                className="w-full"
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
                className="w-full"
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
            <div className="flex gap-2">
              {WEEKDAYS.map(day => (
                <Button
                  key={day.value}
                  type="button"
                  variant={selectedDays.includes(day.value) ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => handleDayToggle(day.value)}
                  className="flex-1"
                >
                  {day.label}
                </Button>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter className="grid grid-cols-2 gap-3">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="w-full"
          >
            취소
          </Button>
          <Button
            className="w-full"
            onClick={handleSubmit}
          >
            추가
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
