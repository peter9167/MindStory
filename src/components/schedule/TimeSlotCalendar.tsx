'use client';

// DayOfWeek import 제거됨 - 날짜 기반으로 변경
import type { TimeSlot, TimeSlotUpdateFields } from '@/types/time-management';
import dayjs from '@/utils/dayjs';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';
import listPlugin from '@fullcalendar/list';
import FullCalendar from '@fullcalendar/react';
import timeGridPlugin from '@fullcalendar/timegrid';
import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Grid3x3 } from 'lucide-react';

// shadcn/ui 컴포넌트
import { ActivitySelect } from '@/components/ui/activity-select';
import { Button } from '@/components/ui/button';
import { SectionLoading } from '@/components/ui/section-loading';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { TimePicker } from '@/components/ui/time-picker';

// FullCalendar 이벤트 인터페이스
interface CalendarEvent {
  id: string;
  title: string;
  start: string;
  end?: string;
  allDay?: boolean;
  editable?: boolean;
  startEditable?: boolean;
  durationEditable?: boolean;
  backgroundColor: string;
  borderColor: string;
  textColor: string;
  extendedProps: {
    timeSlotId: string;
    isFixed: boolean;
    isNetStudy: boolean;
    activity: string;
    originalStartDateTime: string; // 원본 시간 정보 보존 (ISO string)
    originalEndDateTime: string;   // 원본 시간 정보 보존 (ISO string)
  };
}

// 요일 매핑 상수들 (사용하지 않음 - 날짜 기반으로 변경됨)

// 색상 테마 - MindStory 디자인 시스템 사용
const EVENT_COLORS = {
  fixed: {
    backgroundColor: 'var(--color-secondary-500)',
    borderColor: 'var(--color-secondary-500)',
    textColor: '#ffffff'
  },
  available: {
    backgroundColor: 'var(--color-primary-500)',
    borderColor: 'var(--color-primary-500)',
    textColor: '#ffffff'
  },
  netStudy: {
    backgroundColor: '#9333ea',
    borderColor: '#9333ea',
    textColor: '#ffffff'
  }
};

interface TimeSlotCalendarProps {
  timeSlots: TimeSlot[];
  isEditMode: boolean;
  sessionId: string;
  onUpdateTimeSlot: (id: string, updates: TimeSlotUpdateFields) => void;
  onDeleteTimeSlot: (id: string) => void;
  onAddTimeSlot: (startDateTime: Date, endDateTime: Date, timeType: 'fixed' | 'available' | 'net', activity: string) => void | Promise<void>;
  onDateSelect?: (date: Date) => void;
  onViewChange?: (view: 'timeGridWeek' | 'dayGridMonth') => void;
  onDateRangeChange?: (start: Date, end: Date) => void;
  initialDate?: Date;  // 초기 표시할 날짜 (해당 주 표시)
  onBatchInput?: () => void;  // 일괄 입력 버튼 클릭 핸들러
  // 세션 기간 하이라이트용
  sessionStartDate?: string;  // YYYY-MM-DD 형식
  sessionEndDate?: string;    // YYYY-MM-DD 형식
  fixedScheduleStartDate?: Date | null;  // 고정시간표 시작일 (우선순위 높음)
  fixedScheduleEndDate?: Date | null;    // 고정시간표 종료일 (우선순위 높음)
}

// forwardRef로 노출할 메서드 타입 정의
export interface TimeSlotCalendarRef {
  loadCustomActivities: () => Promise<void>;
  getCustomActivities: () => string[];
  gotoDate: (date: Date) => void;  // 특정 날짜로 캘린더 이동
}

// 모바일 주간 뷰 컴포넌트
interface MobileWeekViewProps {
  timeSlots: TimeSlot[];
  currentDateRange: { start: Date; end: Date } | null;
  isEditMode: boolean;
  onAddTimeSlot: (dateKey: string) => void; // 날짜만 전달, 시간은 다이얼로그에서 선택
  onEditTimeSlot: (slot: TimeSlot) => void;
  onNavigate: (direction: 'prev' | 'next') => void;
  onBatchInput?: () => void;
}

function MobileWeekView({ timeSlots, currentDateRange, isEditMode, onAddTimeSlot, onEditTimeSlot, onNavigate, onBatchInput }: MobileWeekViewProps) {
  // 시간 유형별 색상
  const getTimeTypeColor = (isFixed: boolean, isNetStudy: boolean) => {
    if (isFixed) return 'bg-secondary-500 text-white';
    if (isNetStudy) return 'bg-purple-600 text-white';
    return 'bg-primary-500 text-white';
  };

  const getTimeTypeBadge = (isFixed: boolean, isNetStudy: boolean) => {
    if (isFixed) return '고정';
    if (isNetStudy) return '순공';
    return '가용';
  };

  // 날짜별로 타임슬롯 그룹화
  const groupedByDate = useMemo(() => {
    if (!currentDateRange) return {};

    const groups: Record<string, TimeSlot[]> = {};
    const startDate = dayjs(currentDateRange.start);
    const endDate = dayjs(currentDateRange.end);

    // 주간 범위의 모든 날짜 초기화
    let currentDate = startDate;
    while (currentDate.isBefore(endDate, 'day')) {
      const dateKey = currentDate.format('YYYY-MM-DD');
      groups[dateKey] = [];
      currentDate = currentDate.add(1, 'day');
    }

    // 타임슬롯 분배
    timeSlots.forEach(slot => {
      const slotDate = dayjs(slot.startDateTime).tz().format('YYYY-MM-DD');
      if (groups[slotDate]) {
        groups[slotDate].push(slot);
      }
    });

    // 각 날짜의 타임슬롯을 시간순 정렬
    Object.keys(groups).forEach(dateKey => {
      groups[dateKey].sort((a, b) =>
        new Date(a.startDateTime).getTime() - new Date(b.startDateTime).getTime()
      );
    });

    return groups;
  }, [timeSlots, currentDateRange]);

  // 날짜 포맷팅
  const formatDateHeader = (dateKey: string) => {
    const date = dayjs(dateKey);
    const dayOfWeek = ['일', '월', '화', '수', '목', '금', '토'][date.day()];
    return `${date.format('M/D')} (${dayOfWeek})`;
  };

  // 시간 포맷팅 (한국 시간대로 변환)
  const formatTime = (dateTime: Date) => {
    return dayjs(dateTime).tz().format('HH:mm');
  };

  if (!currentDateRange) {
    return <SectionLoading />;
  }

  return (
    <div className="space-y-3">
      {/* 헤더: 네비게이션 */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onNavigate('prev')}
            className="flex-1 h-9 text-sm"
          >
            ← 이전
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onNavigate('next')}
            className="flex-1 h-9 text-sm"
          >
            다음 →
          </Button>
        </div>
        <div className="text-center text-sm font-semibold text-gray-700 leading-snug mb-3">
          <div>{dayjs(currentDateRange.start).format('YYYY년 M월')}</div>
          <div>{dayjs(currentDateRange.start).format('D일')} ~ {dayjs(currentDateRange.end).subtract(1, 'day').format('M월 D일')}</div>
        </div>

        {/* 일괄 입력 버튼 */}
        {isEditMode && onBatchInput && (
          <Button
            onClick={onBatchInput}
            className="w-full flex items-center justify-center gap-1.5"
            size="sm"
          >
            <Grid3x3 className="h-4 w-4" />
            <span className="text-sm">일괄 입력</span>
          </Button>
        )}
      </div>

      {/* 날짜별 타임슬롯 카드 */}
      <div className="max-h-[600px] overflow-y-auto space-y-3">
        {Object.keys(groupedByDate).map(dateKey => (
          <div key={dateKey} className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          {/* 날짜 헤더 */}
          <div className="bg-[#3d7a5e] text-white px-3 py-2 flex items-center justify-between">
            <span className="font-semibold text-sm">{formatDateHeader(dateKey)}</span>
            {isEditMode && (
              <Button
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  onAddTimeSlot(dateKey);
                }}
                className="h-7 px-2 text-xs bg-white text-[#3d7a5e] hover:bg-gray-100"
              >
                + 추가
              </Button>
            )}
          </div>

          {/* 타임슬롯 목록 */}
          <div className="divide-y divide-gray-100">
            {groupedByDate[dateKey].length === 0 ? (
              <div className="px-3 py-4 text-center text-xs text-gray-400">
                시간 슬롯 없음
              </div>
            ) : (
              groupedByDate[dateKey].map(slot => (
                <div
                  key={slot.id}
                  onClick={() => isEditMode && onEditTimeSlot(slot)}
                  className={`px-3 py-3 ${isEditMode ? 'cursor-pointer hover:bg-gray-50 active:bg-gray-100' : ''}`}
                >
                  {/* 시간과 배지 */}
                  <div className="flex items-center justify-between gap-1 mb-1.5">
                    <span className="text-xs font-semibold text-gray-600 flex-shrink-0">
                      {formatTime(new Date(slot.startDateTime))} - {formatTime(new Date(slot.endDateTime))}
                    </span>
                    <span className={`text-xs px-1.5 py-0.5 rounded-full border font-medium flex-shrink-0 ${getTimeTypeColor(slot.isFixed, slot.isNetStudy)}`}>
                      {getTimeTypeBadge(slot.isFixed, slot.isNetStudy)}
                    </span>
                  </div>

                  {/* 활동명 */}
                  <div className="text-sm font-medium text-gray-900">
                    {slot.activity}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
        ))}
      </div>
    </div>
  );
}

const TimeSlotCalendar = forwardRef<TimeSlotCalendarRef, TimeSlotCalendarProps>((
  {
    timeSlots,
    isEditMode,
    sessionId,
    onUpdateTimeSlot,
    onDeleteTimeSlot,
    onAddTimeSlot,
    onDateSelect,
    onViewChange,
    onDateRangeChange,
    initialDate,
    onBatchInput,
    sessionStartDate,
    sessionEndDate,
    fixedScheduleStartDate,
    fixedScheduleEndDate,
  },
  ref
) => {
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([]);
  const [currentView, setCurrentView] = useState<'timeGridWeek' | 'dayGridMonth'>('timeGridWeek');
  const [currentDateRange, setCurrentDateRange] = useState<{ start: Date; end: Date } | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const calendarRef = useRef<FullCalendar>(null);

  // 시간 슬롯 추가 다이얼로그 관련 state
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [pendingTimeSlot, setPendingTimeSlot] = useState<{ start: Date; end: Date } | null>(null);
  const [pendingDate, setPendingDate] = useState<string | null>(null); // 모바일용: 선택된 날짜 (YYYY-MM-DD)
  const [pendingStartTime, setPendingStartTime] = useState<number | null>(480); // 모바일용: 시작 시간 (분, 기본 08:00)
  const [pendingEndTime, setPendingEndTime] = useState<number | null>(540); // 모바일용: 종료 시간 (분, 기본 09:00)
  const [activityInput, setActivityInput] = useState('');
  const [customTimeType, setCustomTimeType] = useState<{ isFixed: boolean; isNetStudy: boolean }>({ isFixed: false, isNetStudy: false });

  // 시간 슬롯 수정 다이얼로그 관련 state
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingTimeSlot, setEditingTimeSlot] = useState<{
    id: string;
    activity: string;
    startDateTime: Date;
    endDateTime: Date;
    isFixed: boolean;
    isNetStudy: boolean;
  } | null>(null);
  const [editActivityInput, setEditActivityInput] = useState('');
  const [editCustomTimeType, setEditCustomTimeType] = useState<{ isFixed: boolean; isNetStudy: boolean }>({ isFixed: false, isNetStudy: false });
  const [bulkUpdateActivityName, setBulkUpdateActivityName] = useState(false);

  // 사용자 정의 활동 목록 (DB 기반, 타입 정보 포함)
  const [customActivities, setCustomActivities] = useState<Array<{ name: string; isFixed: boolean; isNetStudy: boolean; usageCount: number }>>([]);

  // DB에서 사용자 정의 활동 로드
  const loadCustomActivities = useCallback(async () => {
    try {
      const response = await fetch(`/api/time-management/custom-activities?sessionId=${sessionId}`);
      if (response.ok) {
        const activities: { name: string; isFixed: boolean; isNetStudy: boolean; usageCount: number }[] = await response.json();
        setCustomActivities(activities);
      }
    } catch (error) {
      console.error('Failed to load custom activities:', error);
    }
  }, [sessionId]);

  // Optimistic Update: 새 활동을 즉시 customActivities에 추가
  const addCustomActivityOptimistic = useCallback((activity: string, isFixed: boolean, isNetStudy: boolean) => {
    const trimmedActivity = activity.trim();
    if (!trimmedActivity || trimmedActivity === '직접입력') {
      return;
    }

    setCustomActivities(prev => {
      // 이미 존재하면 추가하지 않음
      if (prev.find(a => a.name === trimmedActivity)) {
        return prev;
      }
      // 새 활동 추가 후 이름순 정렬
      return [...prev, { name: trimmedActivity, isFixed, isNetStudy, usageCount: 1 }].sort((a, b) => a.name.localeCompare(b.name));
    });
  }, []);

  // 초기 로드
  useEffect(() => {
    loadCustomActivities();
  }, [loadCustomActivities]);

  // 활동 선택 시 타입 자동 적용 (추가 다이얼로그)
  useEffect(() => {
    if (!activityInput) return;

    // 기본 활동인 경우 기본 타입 적용
    const FIXED_ACTIVITIES = ['수면', '식사', '이동', '학교', '학원', '과외'];
    const NET_STUDY_ACTIVITIES = ['마인드스토리', '공부'];

    if (FIXED_ACTIVITIES.includes(activityInput)) {
      setCustomTimeType({ isFixed: true, isNetStudy: false });
    } else if (NET_STUDY_ACTIVITIES.includes(activityInput)) {
      setCustomTimeType({ isFixed: false, isNetStudy: true });
    } else {
      // 가용 활동 또는 커스텀 활동
      const existingActivity = customActivities.find(a => a.name === activityInput);
      if (existingActivity) {
        // 기존 커스텀 활동이면 등록된 타입 사용
        setCustomTimeType({ isFixed: existingActivity.isFixed, isNetStudy: existingActivity.isNetStudy });
      }
      // 가용 활동이거나 새로운 커스텀 활동이면 타입 변경 안 함 (사용자가 선택)
    }
  }, [activityInput, customActivities]);

  // 활동 선택 시 타입 자동 적용 (수정 다이얼로그)
  useEffect(() => {
    if (!editActivityInput) return;

    // 기본 활동인 경우 기본 타입 적용
    const FIXED_ACTIVITIES = ['수면', '식사', '이동', '학교', '학원', '과외'];
    const NET_STUDY_ACTIVITIES = ['마인드스토리', '공부'];

    if (FIXED_ACTIVITIES.includes(editActivityInput)) {
      setEditCustomTimeType({ isFixed: true, isNetStudy: false });
    } else if (NET_STUDY_ACTIVITIES.includes(editActivityInput)) {
      setEditCustomTimeType({ isFixed: false, isNetStudy: true });
    } else {
      // 가용 활동 또는 커스텀 활동
      const existingActivity = customActivities.find(a => a.name === editActivityInput);
      if (existingActivity) {
        // 기존 커스텀 활동이면 등록된 타입 사용
        setEditCustomTimeType({ isFixed: existingActivity.isFixed, isNetStudy: existingActivity.isNetStudy });
      }
      // 가용 활동이거나 새로운 커스텀 활동이면 타입 변경 안 함 (사용자가 선택)
    }
  }, [editActivityInput, customActivities]);

  // forwardRef로 메서드 노출
  useImperativeHandle(ref, () => ({
    loadCustomActivities,
    getCustomActivities: () => customActivities.map(a => a.name),
    gotoDate: (date: Date) => {
      calendarRef.current?.getApi().gotoDate(date);
    }
  }));

  // 시간 유형별 활동 중복 체크 함수 (같은 과목은 하나의 시간 유형만 허용)
  const validateUniqueActivityPerTimeType = useCallback((
    activity: string,
    isFixed: boolean,
    isNetStudy: boolean,
    excludeId?: string
  ): { isValid: boolean; message?: string } => {
    const trimmedActivity = activity.trim();
    if (!trimmedActivity) {
      return { isValid: true }; // 빈 활동은 체크 안 함
    }

    // 새로 추가/수정하려는 시간 유형
    const newTimeType = isNetStudy ? 'net' : isFixed ? 'fixed' : 'available';
    const timeTypeNames = { fixed: '고정시간', available: '가용시간', net: '순공시간' };

    // 같은 활동명을 가진 다른 시간 유형이 있는지 확인
    const conflicts = timeSlots.filter(slot => {
      // 자기 자신 제외 (수정 시)
      if (excludeId && slot.id === excludeId) return false;

      // 활동명이 다르면 패스
      if (slot.activity.trim() !== trimmedActivity) return false;

      // 같은 시간 유형이면 패스 (중복 가능)
      const existingTimeType = slot.isNetStudy ? 'net' : slot.isFixed ? 'fixed' : 'available';
      if (existingTimeType === newTimeType) return false;

      // 다른 시간 유형이면 충돌
      return true;
    });

    if (conflicts.length > 0) {
      const existingTimeType = conflicts[0].isNetStudy ? 'net' : conflicts[0].isFixed ? 'fixed' : 'available';
      return {
        isValid: false,
        message: `"${trimmedActivity}"는 이미 ${timeTypeNames[existingTimeType]}으로 등록되어 있습니다.\n같은 과목은 하나의 시간 유형(고정/가용/순공)만 사용할 수 있습니다.`
      };
    }

    return { isValid: true };
  }, [timeSlots]);

  // 모바일 감지
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth <= 640);
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // TimeSlot 데이터를 CalendarEvent로 변환하는 함수
  const convertTimeSlotsToCalendarEvents = useCallback((timeSlots: TimeSlot[], viewType: 'timeGridWeek' | 'dayGridMonth'): CalendarEvent[] => {
    const events: CalendarEvent[] = [];

    timeSlots.forEach((slot) => {
      // 본문 빈 값 체크.
      if (!slot.activity || slot.activity.trim() === '') return;

      // fullcalendar timeZone="local"이므로 그대로 사용
      const startDateTime = dayjs(slot.startDateTime);
      const endDateTime = dayjs(slot.endDateTime);

      const colorTheme = slot.isNetStudy
        ? EVENT_COLORS.netStudy
        : slot.isFixed
          ? EVENT_COLORS.fixed
          : EVENT_COLORS.available;

      // FullCalendar에 ISO string으로 전달 (timeZone 설정과 함께 사용)
      const event: CalendarEvent = {
        id: `${slot.id}`,
        title: `${slot.activity} (${startDateTime.format('HH:mm')}-${endDateTime.format('HH:mm')})`,
        start: startDateTime.toISOString(),
        end: endDateTime.toISOString(),
        allDay: viewType === 'dayGridMonth', // Month 뷰에서만 allDay로 설정
        editable: true,
        startEditable: true,
        durationEditable: true,
        backgroundColor: colorTheme.backgroundColor,
        borderColor: colorTheme.borderColor,
        textColor: colorTheme.textColor,
        extendedProps: {
          timeSlotId: slot.id,
          isFixed: slot.isFixed,
          isNetStudy: slot.isNetStudy || false,
          activity: slot.activity,
          originalStartDateTime: startDateTime.toISOString(), // 원본 시간 보존
          originalEndDateTime: endDateTime.toISOString()      // 원본 시간 보존
        }
      };

      events.push(event);
    });
    return events;
  }, []);

  // TimeSlot 데이터가 변경될 때마다 calendarEvents 업데이트
  useEffect(() => {
    const newCalendarEvents = convertTimeSlotsToCalendarEvents(timeSlots, currentView);
    setCalendarEvents(newCalendarEvents);
  }, [timeSlots, currentView, convertTimeSlotsToCalendarEvents]);

  // 시간 슬롯 추가 다이얼로그 핸들러
  const handleAddTimeSlot = async (timeType: 'fixed' | 'available' | 'net') => {
    // 모바일 또는 데스크톱 모드 확인
    let startDate: Date;
    let endDate: Date;

    if (pendingDate && pendingStartTime !== null && pendingEndTime !== null) {
      // 모바일: pendingDate + pendingStartTime/pendingEndTime 사용
      const date = dayjs(pendingDate);
      const startHour = Math.floor(pendingStartTime / 60);
      const startMinute = pendingStartTime % 60;
      const endHour = Math.floor(pendingEndTime / 60);
      const endMinute = pendingEndTime % 60;

      startDate = date.hour(startHour).minute(startMinute).second(0).toDate();
      endDate = date.hour(endHour).minute(endMinute).second(0).toDate();

      // 시간 유효성 검사
      if (pendingStartTime >= pendingEndTime) {
        toast.error('종료 시간은 시작 시간보다 늦어야 합니다.');
        return;
      }
    } else if (pendingTimeSlot) {
      // 데스크톱: pendingTimeSlot 사용
      startDate = pendingTimeSlot.start;
      endDate = pendingTimeSlot.end;
    } else {
      return;
    }

    const finalActivity = activityInput.trim();

    if (!finalActivity) {
      toast.error('활동 내용을 입력해주세요.');
      return;
    }

    // 정의된 활동 목록
    const ALL_PREDEFINED = ['수면', '식사', '이동', '학교', '학원', '과외', '마인드스토리', '공부', '숙제', '준비', '휴식', '인적교류', '취미', 'TV', '스마트폰', '종교', '게임', '운동'];

    // 직접 입력인 경우 customTimeType 사용
    let isFixed: boolean;
    let isNetStudy: boolean;

    const existingCustomActivity = customActivities.find(a => a.name === finalActivity);

    if (!ALL_PREDEFINED.includes(finalActivity) && !existingCustomActivity) {
      // 완전히 새로운 커스텀 활동 -> customTimeType 사용
      isFixed = customTimeType.isFixed;
      isNetStudy = customTimeType.isNetStudy;
    } else if (existingCustomActivity) {
      // 이미 등록된 커스텀 활동 -> DB에서 가져온 타입 사용
      isFixed = existingCustomActivity.isFixed;
      isNetStudy = existingCustomActivity.isNetStudy;
    } else {
      // 기본 활동 -> timeType 파라미터 사용
      isFixed = timeType === 'fixed';
      isNetStudy = timeType === 'net';
    }

    // 시간 유형별 중복 체크 (같은 과목은 하나의 시간 유형만)
    const validation = validateUniqueActivityPerTimeType(finalActivity, isFixed, isNetStudy);
    if (!validation.isValid) {
      toast.error(validation.message || '중복된 활동입니다.');
      return;
    }

    try {
      await onAddTimeSlot(
        startDate,
        endDate,
        timeType,
        finalActivity
      );

      // Optimistic Update: 커스텀 활동이고 기존에 없으면 customActivities에 추가
      if (!ALL_PREDEFINED.includes(finalActivity) && !customActivities.find(a => a.name === finalActivity)) {
        addCustomActivityOptimistic(finalActivity, isFixed, isNetStudy);
      }

      toast.success('시간 슬롯이 추가되었습니다.');
      setIsAddDialogOpen(false);
      setPendingTimeSlot(null);
      setPendingDate(null);
      setPendingStartTime(480);
      setPendingEndTime(540);
      setActivityInput('');
      setCustomTimeType({ isFixed: false, isNetStudy: false }); // 초기화
    } catch (error) {
      // onAddTimeSlot에서 throw한 에러는 여기서 캐치됨
      // 이미 에러 Toast가 표시되었으므로 중복 표시하지 않음
      console.error('시간 슬롯 추가 실패:', error);
    }
  };

  const handleCloseDialog = () => {
    setIsAddDialogOpen(false);
    setPendingTimeSlot(null);
    setPendingDate(null);
    setPendingStartTime(480);
    setPendingEndTime(540);
    setActivityInput('');
    setCustomTimeType({ isFixed: false, isNetStudy: false });
  };

  // 수정 다이얼로그 열기
  const handleOpenEditDialog = (timeSlot: { id: string; activity: string; start: Date; end: Date; isFixed: boolean; isNetStudy: boolean }) => {
    setEditingTimeSlot({
      id: timeSlot.id,
      activity: timeSlot.activity,
      startDateTime: timeSlot.start,
      endDateTime: timeSlot.end,
      isFixed: timeSlot.isFixed,
      isNetStudy: timeSlot.isNetStudy
    });

    setEditActivityInput(timeSlot.activity);
    setEditCustomTimeType({ isFixed: timeSlot.isFixed, isNetStudy: timeSlot.isNetStudy });
    setIsEditDialogOpen(true);
  };

  // 수정 다이얼로그 닫기
  const handleCloseEditDialog = () => {
    setIsEditDialogOpen(false);
    setEditingTimeSlot(null);
    setEditActivityInput('');
    setEditCustomTimeType({ isFixed: false, isNetStudy: false });
    setBulkUpdateActivityName(false);
  };

  // 일괄 변경 함수 (자동 실행)
  const performBulkUpdate = (activity: string, currentIsFixed: boolean, currentIsNetStudy: boolean, newIsFixed: boolean, newIsNetStudy: boolean, excludeId: string) => {
    const currentType = currentIsNetStudy ? 'net' : currentIsFixed ? 'fixed' : 'available';
    const newType = newIsNetStudy ? 'net' : newIsFixed ? 'fixed' : 'available';

    // 시간 유형이 변경되지 않았으면 일괄 변경 불필요
    if (currentType === newType) {
      return 0;
    }

    // 같은 활동명을 가진 모든 다른 타임슬롯 찾기 (타입 무관 - 같은 이름이면 모두 같은 타입이어야 함)
    const affectedSlots = timeSlots.filter(slot => {
      if (slot.id === excludeId) return false;
      if (slot.activity.trim() !== activity.trim()) return false;
      return true;
    });

    if (affectedSlots.length === 0) {
      return 0;
    }

    // 모든 영향받는 타임슬롯 자동 업데이트
    affectedSlots.forEach(slot => {
      onUpdateTimeSlot(slot.id, {
        isFixed: newIsFixed,
        isNetStudy: newIsNetStudy
      });
    });

    return affectedSlots.length;
  };

  // 수정 완료 핸들러 (고정시간 또는 가용시간 또는 순공시간)
  const handleUpdateTimeSlot = () => {
    if (!editingTimeSlot) return;

    const finalActivity = editActivityInput.trim();

    if (!finalActivity) {
      toast.error('활동 내용을 입력해주세요.');
      return;
    }

    // 정의된 활동 목록
    const ALL_PREDEFINED = ['수면', '식사', '이동', '학교', '학원', '과외', '마인드스토리', '공부', '숙제', '준비', '휴식', '인적교류', '취미', 'TV', '스마트폰', '종교', '게임', '운동'];

    // 사용자가 선택한 타입 사용 (editCustomTimeType)
    const isFixed = editCustomTimeType.isFixed;
    const isNetStudy = editCustomTimeType.isNetStudy;

    // 활동명이 변경되지 않고 시간 유형만 변경된 경우 → 일괄 변경 로직
    const activityUnchanged = finalActivity === editingTimeSlot.activity;

    if (activityUnchanged) {
      // 현재 타임슬롯 업데이트
      onUpdateTimeSlot(editingTimeSlot.id, {
        isFixed,
        isNetStudy
      });

      // 일괄 변경 자동 실행 (같은 이름의 모든 활동 타입 변경)
      const affectedCount = performBulkUpdate(
        finalActivity,
        editingTimeSlot.isFixed,
        editingTimeSlot.isNetStudy,
        isFixed,
        isNetStudy,
        editingTimeSlot.id
      );

      if (affectedCount > 0) {
        const newTypeName = isNetStudy ? '순공시간' : isFixed ? '고정시간' : '가용시간';
        toast.success(`'${finalActivity}' 타임슬롯 ${affectedCount + 1}개가 ${newTypeName}(으)로 변경되었습니다.`);
      } else {
        toast.success('시간 슬롯이 수정되었습니다.');
      }

      // 커스텀 활동 목록 리로드 (Auto-save 후 실제 사용 중인 활동만 표시)
      setTimeout(() => {
        loadCustomActivities();
      }, 1500);

      handleCloseEditDialog();
      return;
    }

    // 활동명이 변경된 경우 → 검증 후 업데이트
    const validation = validateUniqueActivityPerTimeType(finalActivity, isFixed, isNetStudy, editingTimeSlot.id);
    if (!validation.isValid) {
      toast.error(validation.message || '중복된 활동입니다.');
      return;
    }

    try {
      // 일괄 변경 옵션이 선택된 경우, 같은 이름의 모든 타임슬롯 활동명 변경
      if (bulkUpdateActivityName) {
        const affectedSlots = timeSlots.filter(slot =>
          slot.activity.trim() === editingTimeSlot.activity.trim()
        );

        affectedSlots.forEach(slot => {
          onUpdateTimeSlot(slot.id, {
            activity: finalActivity,
            isFixed,
            isNetStudy
          });
        });

        toast.success(`'${editingTimeSlot.activity}' 타임슬롯 ${affectedSlots.length}개가 '${finalActivity}'(으)로 변경되었습니다.`);
      } else {
        // 현재 타임슬롯만 변경
        onUpdateTimeSlot(editingTimeSlot.id, {
          activity: finalActivity,
          isFixed,
          isNetStudy
        });

        toast.success('시간 슬롯이 수정되었습니다.');
      }

      // Optimistic Update: 커스텀 활동이고 기존에 없으면 customActivities에 추가
      const ALL_PREDEFINED = ['수면', '아침 식사', '점심 식사', '저녁 식사', '이동', '학교', '학원', '과외', '마인드스토리', '공부', '숙제', '준비', '휴식', '인적교류', '취미', 'TV', '스마트폰', '종교', '게임', '운동'];
      if (!ALL_PREDEFINED.includes(finalActivity) && !customActivities.find(a => a.name === finalActivity)) {
        addCustomActivityOptimistic(finalActivity, isFixed, isNetStudy);
      }

      // 커스텀 활동 목록 리로드 (활동명 변경 시 이전 활동명 제거)
      setTimeout(() => {
        loadCustomActivities();
      }, 1500);

      handleCloseEditDialog();
    } catch {
      toast.error('시간 슬롯 수정 중 오류가 발생했습니다.');
    }
  };

  // 삭제 핸들러
  const handleDeleteTimeSlot = () => {
    if (!editingTimeSlot) return;

    if (confirm('이 시간 슬롯을 삭제하시겠습니까?')) {
      onDeleteTimeSlot(editingTimeSlot.id);
      toast.success('시간 슬롯이 삭제되었습니다.');

      // 커스텀 활동 목록 리로드 (삭제된 활동이 더 이상 사용되지 않으면 제거)
      setTimeout(() => {
        loadCustomActivities();
      }, 1500);

      handleCloseEditDialog();
    }
  };

  // 세션 기간 강조 함수 (우선순위: 고정시간표 > 세션 기간)
  const getDayCellClassNames = useCallback((arg: any) => {
    // 1. 고정시간표 기간이 설정되어 있으면 우선 사용
    if (fixedScheduleStartDate && fixedScheduleEndDate) {
      const dateStr = dayjs(arg.date).format('YYYY-MM-DD');
      const fixedStart = dayjs(fixedScheduleStartDate).format('YYYY-MM-DD');
      const fixedEnd = dayjs(fixedScheduleEndDate).format('YYYY-MM-DD');

      if (dateStr >= fixedStart && dateStr <= fixedEnd) {
        return ['session-highlight'];
      }
    }
    // 2. 고정시간표가 없으면 세션 기간 사용
    else if (sessionStartDate && sessionEndDate) {
      const dateStr = dayjs(arg.date).format('YYYY-MM-DD');

      if (dateStr >= sessionStartDate && dateStr <= sessionEndDate) {
        return ['session-highlight'];
      }
    }

    return [];
  }, [sessionStartDate, sessionEndDate, fixedScheduleStartDate, fixedScheduleEndDate]);

  // 모바일 네비게이션 핸들러
  const handleMobileNavigate = useCallback((direction: 'prev' | 'next') => {
    if (!currentDateRange) return;

    const startDate = dayjs(currentDateRange.start);
    const newStartDate = direction === 'prev'
      ? startDate.subtract(1, 'week')
      : startDate.add(1, 'week');

    const newEndDate = newStartDate.add(7, 'day');
    setCurrentDateRange({
      start: newStartDate.toDate(),
      end: newEndDate.toDate()
    });

    // 부모 컴포넌트에 알림
    if (onDateRangeChange) {
      onDateRangeChange(newStartDate.toDate(), newEndDate.toDate());
    }
  }, [currentDateRange, onDateRangeChange]);

  // 초기 날짜 범위 설정 (모바일용)
  useEffect(() => {
    if (isMobile && !currentDateRange) {
      const startDate = initialDate ? dayjs(initialDate).startOf('week') : dayjs().startOf('week');
      const endDate = startDate.add(7, 'day');
      setCurrentDateRange({
        start: startDate.toDate(),
        end: endDate.toDate()
      });
    }
  }, [isMobile, currentDateRange, initialDate]);

  return (
    <div className="w-full max-w-full">
      {/* 데스크톱: FullCalendar */}
      {!isMobile ? (
        <div className="fullcalendar-container">
          <FullCalendar
            ref={calendarRef}
            plugins={[dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin]}
            initialView="timeGridWeek"
            initialDate={initialDate}
            locale="ko"
            timeZone="local"
            headerToolbar={{
              left: 'prev,next',
              center: 'title',
              right: 'dayGridMonth,timeGridWeek,listWeek'
            }}
            buttonText={{
              dayGridMonth: '월간',
              timeGridWeek: '주간',
              listWeek: '목록',
            }}
            height="700px"
            slotDuration="00:30:00"
            allDaySlot={currentView === 'dayGridMonth'}
            selectable={true}
            editable={isEditMode}
            events={calendarEvents}
        datesSet={(arg) => {
          const newView = arg.view.type as 'timeGridWeek' | 'dayGridMonth';
          setCurrentView(newView);
          setCurrentDateRange({ start: arg.start, end: arg.end });

          // 뷰 변경 콜백 호출
          if (onViewChange) {
            onViewChange(newView);
          }

          // 날짜 범위 콜백 호출
          if (onDateRangeChange) {
            onDateRangeChange(arg.start, arg.end);
          }
        }}

        eventResize={(info) => {
          if (isEditMode) {
            if (!info.event.start || !info.event.end) return;

            const { timeSlotId, activity, isFixed, isNetStudy, originalStartDateTime, originalEndDateTime } = info.event.extendedProps;
            const newStartDate = new Date(info.event.start);
            const newEndDate = new Date(info.event.end);

            // 월간 뷰에서 multi-day resize 처리
            const currentView = calendarRef.current?.getApi().view.type;
            if (currentView === 'dayGridMonth') {
              // extendedProps에서 원본 시간 정보 가져오기
              const originalStart = dayjs(originalStartDateTime);
              const originalEnd = dayjs(originalEndDateTime);

              // 원본 이벤트의 시간(HH:mm:ss)만 추출
              const startHour = originalStart.hour();
              const startMinute = originalStart.minute();
              const startSecond = originalStart.second();
              const endHour = originalEnd.hour();
              const endMinute = originalEnd.minute();
              const endSecond = originalEnd.second();

              // 첫 날은 이미 존재하므로 다음 날부터 시작
              const currentDate = dayjs(newStartDate).add(1, 'day');
              const endDate = dayjs(newEndDate);
              let addedCount = 0;

              // 추가 날짜에 새 이벤트 생성
              let iterDate = currentDate;
              while (iterDate.isBefore(endDate, 'day')) {
                // 해당 날짜에 원본 시간을 조합
                const newStartDateTime = iterDate
                  .hour(startHour)
                  .minute(startMinute)
                  .second(startSecond);
                const newEndDateTime = iterDate
                  .hour(endHour)
                  .minute(endMinute)
                  .second(endSecond);

                // 새 이벤트 생성
                const timeType = isNetStudy ? 'net' : isFixed ? 'fixed' : 'available';
                onAddTimeSlot(
                  newStartDateTime.toDate(),
                  newEndDateTime.toDate(),
                  timeType,
                  activity
                );

                addedCount++;
                iterDate = iterDate.add(1, 'day');
              }

              toast.success(`이벤트가 ${addedCount}일 추가되었습니다.`);
            } else {
              // 주간 뷰에서 옆으로 드래그 시 복사, 아래로 드래그 시 시간 변경
              const originalStart = dayjs(originalStartDateTime);
              const originalEnd = dayjs(originalEndDateTime);
              const newStart = dayjs(newStartDate);
              const newEnd = dayjs(newEndDate);

              // 날짜가 변경되었는지 확인 (옆으로 드래그)
              const originalDate = originalStart.format('YYYY-MM-DD');
              const newDate = newStart.format('YYYY-MM-DD');

              if (originalDate !== newDate) {
                // 옆으로 드래그 → 새 날짜에 복사
                // 원본 이벤트의 시간(HH:mm:ss)만 추출
                const startHour = originalStart.hour();
                const startMinute = originalStart.minute();
                const startSecond = originalStart.second();
                const endHour = originalEnd.hour();
                const endMinute = originalEnd.minute();
                const endSecond = originalEnd.second();

                // 새 날짜에 원본 시간 적용
                const newStartDateTime = newStart
                  .hour(startHour)
                  .minute(startMinute)
                  .second(startSecond);
                const newEndDateTime = newStart
                  .hour(endHour)
                  .minute(endMinute)
                  .second(endSecond);

                // 새 이벤트 생성
                const timeType = isNetStudy ? 'net' : isFixed ? 'fixed' : 'available';
                onAddTimeSlot(
                  newStartDateTime.toDate(),
                  newEndDateTime.toDate(),
                  timeType,
                  activity
                );

                toast.success('시간 슬롯이 복사되었습니다.');
              } else {
                // 아래로 드래그 → 시간 변경
                onUpdateTimeSlot(timeSlotId, {
                  startDateTime: newStart.toDate(),
                  endDateTime: newEnd.toDate()
                });

                toast.success('시간이 변경되었습니다.');
              }
            }
          }
        }}
        eventDrop={(info) => {
          if (isEditMode) {
            if (!info.event.start || !info.event.end) return;

            const { timeSlotId, activity, isFixed, isNetStudy } = info.event.extendedProps;

            // Cmd/Ctrl + 드래그 시 복사
            const isCopyMode = info.jsEvent.ctrlKey || info.jsEvent.metaKey;

            if (isCopyMode) {
              // 복사 모드: 원본 유지하고 드롭 위치에 복사
              // 드롭한 위치의 시간 그대로 사용
              const newStartDateTime = dayjs(info.event.start);
              const newEndDateTime = dayjs(info.event.end);

              // 새 이벤트 생성
              const timeType = isNetStudy ? 'net' : isFixed ? 'fixed' : 'available';
              onAddTimeSlot(
                newStartDateTime.toDate(),
                newEndDateTime.toDate(),
                timeType,
                activity
              );

              // 원본 위치로 되돌리기 (FullCalendar는 자동으로 이동시키므로)
              info.revert();

              toast.success('시간 슬롯이 복사되었습니다.');
            } else {
              // 일반 드래그: 이동
              const newStartDate = dayjs(info.event.start);
              const newEndDate = dayjs(info.event.end);

              onUpdateTimeSlot(timeSlotId, {
                startDateTime: newStartDate.toDate(),
                endDateTime: newEndDate.toDate()
              });

              toast.success('시간 슬롯이 이동되었습니다.');
            }
          }
        }}
        eventClick={(info) => {
          // 월간 뷰에서 이벤트 클릭 시 주간 뷰로 이동
          const currentView = calendarRef.current?.getApi().view.type;
          if (currentView === 'dayGridMonth' && info.event.start) {
            calendarRef.current?.getApi().changeView('timeGridWeek', info.event.start);
            return;
          }

          if (isEditMode) {
            const { timeSlotId, activity, isFixed, isNetStudy } = info.event.extendedProps;

            // Shift + 클릭이면 바로 삭제
            if (info.jsEvent.shiftKey) {
              if (confirm('이 시간 슬롯을 삭제하시겠습니까?')) {
                onDeleteTimeSlot(timeSlotId);
                toast.success('시간 슬롯이 삭제되었습니다.');
              }
              return;
            }

            // 일반 클릭이면 수정 다이얼로그 열기
            if (info.event.start && info.event.end) {
              handleOpenEditDialog({
                id: timeSlotId,
                activity,
                start: info.event.start,
                end: info.event.end,
                isFixed,
                isNetStudy
              });
            }
          }
        }}
        dateClick={(info) => {
          // 날짜 선택 시 부모 컴포넌트에 알림
          if (onDateSelect) {
            onDateSelect(new Date(info.date));
          }
        }}
        select={(info) => {
          if (isEditMode) {
            // 월간 뷰에서는 주간 뷰로 이동
            const currentView = calendarRef.current?.getApi().view.type;
            if (currentView === 'dayGridMonth') {
              toast.info('시간 추가는 주간 뷰에서만 가능합니다. 주간 뷰로 이동합니다.');
              calendarRef.current?.getApi().changeView('timeGridWeek', info.start);
              return;
            }

            // fullcalendar timeZone="local"이므로 그대로 사용
            const startDate = dayjs(info.start);
            const endDate = dayjs(info.end);

            // 다이얼로그 오픈 (prompt/confirm 대신 Dialog 사용)
            setPendingTimeSlot({ start: startDate.toDate(), end: endDate.toDate() });
            setActivityInput('');
            setIsAddDialogOpen(true);
          }
        }}
        dayCellClassNames={getDayCellClassNames}
      />
        </div>
      ) : (
        /* 모바일: 커스텀 카드 뷰 */
        <MobileWeekView
          timeSlots={timeSlots}
          currentDateRange={currentDateRange}
          isEditMode={isEditMode}
          onAddTimeSlot={(dateKey: string) => {
            // 모바일: 날짜만 저장, 시간은 다이얼로그에서 선택
            setPendingDate(dateKey);
            setPendingStartTime(480); // 기본 08:00
            setPendingEndTime(540);   // 기본 09:00
            setPendingTimeSlot(null); // 데스크톱용 state 초기화
            setActivityInput('');
            setIsAddDialogOpen(true);
          }}
          onEditTimeSlot={(slot) => {
            handleOpenEditDialog({
              id: slot.id,
              activity: slot.activity,
              start: new Date(slot.startDateTime),
              end: new Date(slot.endDateTime),
              isFixed: slot.isFixed,
              isNetStudy: slot.isNetStudy
            });
          }}
          onNavigate={handleMobileNavigate}
          onBatchInput={onBatchInput}
        />
      )}

      {/* 시간 슬롯 추가 다이얼로그 */}
      <Dialog open={isAddDialogOpen} onOpenChange={(open) => {
        if (!open) handleCloseDialog();
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>시간 슬롯 추가</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* 데스크톱: 선택한 시간 범위 표시 (읽기 전용) */}
            {pendingTimeSlot && (
              <div className="text-sm text-gray-600">
                <span className="font-medium">선택한 시간:</span>{' '}
                {dayjs(pendingTimeSlot.start).format('HH:mm')} - {dayjs(pendingTimeSlot.end).format('HH:mm')}
              </div>
            )}

            {/* 모바일: 시간 선택 (TimePicker) */}
            {pendingDate && (
              <div className="space-y-3">
                <div className="text-sm text-gray-600">
                  <span className="font-medium">날짜:</span>{' '}
                  {dayjs(pendingDate).format('M월 D일 (ddd)')}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">시작 시간</Label>
                    <TimePicker
                      value={pendingStartTime}
                      onChange={(val) => setPendingStartTime(val)}
                      size="sm"
                      width="w-full"
                      placeholder="시작"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">종료 시간</Label>
                    <TimePicker
                      value={pendingEndTime}
                      onChange={(val) => setPendingEndTime(val)}
                      size="sm"
                      width="w-full"
                      placeholder="종료"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 활동 내용 선택 */}
            <div className="space-y-2">
              <Label htmlFor="activity">활동 내용 <span className="text-red-500">*</span></Label>
              <ActivitySelect
                value={activityInput}
                onChange={(value) => setActivityInput(value)}
                placeholder="활동 선택"
                className="w-full"
                customActivities={customActivities.map(a => a.name)}
                enableDebounce={false}
                timeType={customTimeType}
                onTimeTypeChange={setCustomTimeType}
                readOnlyType={customActivities.some(a => a.name === activityInput)}
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={handleCloseDialog}>
              취소
            </Button>
            <Button
              onClick={() => {
                // 활동명에 따라 자동으로 시간 유형 결정
                const finalActivity = activityInput.trim();
                if (!finalActivity) {
                  toast.error('활동 내용을 입력해주세요.');
                  return;
                }

                // 기본 활동 목록
                const FIXED_ACTIVITIES = ['수면', '식사', '이동', '학교', '학원', '과외'];
                const NET_STUDY_ACTIVITIES = ['마인드스토리', '공부'];

                // 시간 유형 결정
                let timeType: 'fixed' | 'available' | 'net';
                if (FIXED_ACTIVITIES.includes(finalActivity)) {
                  timeType = 'fixed';
                } else if (NET_STUDY_ACTIVITIES.includes(finalActivity)) {
                  timeType = 'net';
                } else {
                  // 커스텀 활동인 경우 customTimeType 사용
                  timeType = customTimeType.isFixed ? 'fixed' : customTimeType.isNetStudy ? 'net' : 'available';
                }

                handleAddTimeSlot(timeType);
              }}
              className="bg-secondary-600 hover:bg-secondary-700"
            >
              추가
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 시간 슬롯 수정 다이얼로그 */}
      <Dialog open={isEditDialogOpen} onOpenChange={(open) => {
        if (!open) handleCloseEditDialog();
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>시간 슬롯 수정</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* 현재 시간 범위 표시 */}
            {editingTimeSlot && (
              <div className="text-sm text-gray-600">
                <span className="font-medium">시간:</span>{' '}
                {dayjs(editingTimeSlot.startDateTime).tz().format('HH:mm')} - {dayjs(editingTimeSlot.endDateTime).tz().format('HH:mm')}
              </div>
            )}

            {/* 활동 내용 선택 */}
            <div className="space-y-2">
              <Label htmlFor="edit-activity">활동 내용 <span className="text-red-500">*</span></Label>
              <ActivitySelect
                value={editActivityInput}
                onChange={(value) => setEditActivityInput(value)}
                placeholder="활동 선택"
                className="w-full"
                customActivities={customActivities.map(a => a.name)}
                enableDebounce={false}
                timeType={editCustomTimeType}
                onTimeTypeChange={setEditCustomTimeType}
                readOnlyType={false}
              />
            </div>

            {/* 활동명이 변경된 경우 일괄 변경 옵션 표시 */}
            {editingTimeSlot && editActivityInput.trim() !== editingTimeSlot.activity && editActivityInput.trim() && (
              <div className="flex items-center space-x-2 pt-2">
                <Checkbox
                  id="bulk-update-name"
                  checked={bulkUpdateActivityName}
                  onCheckedChange={(checked) => setBulkUpdateActivityName(checked === true)}
                />
                <Label
                  htmlFor="bulk-update-name"
                  className="text-sm font-normal cursor-pointer"
                >
                  같은 이름의 모든 &apos;{editingTimeSlot.activity}&apos; 타임슬롯을 함께 변경
                </Label>
              </div>
            )}
          </div>

          <DialogFooter className="gap-2">
            <Button
              onClick={handleDeleteTimeSlot}
              className="mr-auto bg-secondary-600 hover:bg-secondary-700"
            >
              삭제
            </Button>
            <Button variant="outline" onClick={handleCloseEditDialog}>
              취소
            </Button>
            <Button
              onClick={handleUpdateTimeSlot}
              className="bg-secondary-600 hover:bg-secondary-700"
            >
              저장
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  );
});

TimeSlotCalendar.displayName = 'TimeSlotCalendar';

export default TimeSlotCalendar;