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

// shadcn/ui 컴포넌트
import ActivityCombobox from '@/components/ui/activity-combobox';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DEFAULT_CATEGORIES } from '@/lib/constants/activity-categories';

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
    backgroundColor: 'var(--color-secondary-50)',
    borderColor: 'var(--color-secondary-500)',
    textColor: 'var(--color-secondary-700)'
  },
  available: {
    backgroundColor: 'var(--color-primary-50)',
    borderColor: 'var(--color-primary-500)',
    textColor: 'var(--color-primary-600)'
  },
  netStudy: {
    backgroundColor: '#faf5ff',
    borderColor: '#9333ea',
    textColor: '#7e22ce'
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
}

// forwardRef로 노출할 메서드 타입 정의
export interface TimeSlotCalendarRef {
  loadCustomActivities: () => Promise<void>;
  getCustomActivities: () => string[];
  gotoDate: (date: Date) => void;  // 특정 날짜로 캘린더 이동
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
  },
  ref
) => {
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([]);
  const [currentView, setCurrentView] = useState<'timeGridWeek' | 'dayGridMonth'>('timeGridWeek');
  const [isMobile, setIsMobile] = useState(false);
  const calendarRef = useRef<FullCalendar>(null);

  // 시간 슬롯 추가 다이얼로그 관련 state
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [pendingTimeSlot, setPendingTimeSlot] = useState<{ start: Date; end: Date } | null>(null);
  const [activityInput, setActivityInput] = useState('');
  const [isCustomInput, setIsCustomInput] = useState(false);
  const [customInputValue, setCustomInputValue] = useState('');
  const [selectedCustomActivity, setSelectedCustomActivity] = useState<string | null>(null);
  const [showCustomActivityConfirm, setShowCustomActivityConfirm] = useState(false);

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
  const [editIsCustomInput, setEditIsCustomInput] = useState(false);
  const [editCustomInputValue, setEditCustomInputValue] = useState('');
  const [editSelectedCustomActivity, setEditSelectedCustomActivity] = useState<string | null>(null);
  const [showEditCustomActivityConfirm, setShowEditCustomActivityConfirm] = useState(false);

  // 사용자 정의 활동 목록 (DB 기반)
  const [customActivities, setCustomActivities] = useState<string[]>([]);

  // DB에서 사용자 정의 활동 로드
  const loadCustomActivities = useCallback(async () => {
    try {
      const response = await fetch(`/api/time-management/custom-activities?sessionId=${sessionId}`);
      if (response.ok) {
        const activities: { name: string; usageCount: number }[] = await response.json();
        // API 응답에서 활동 이름만 추출
        setCustomActivities(activities.map(a => a.name));
      }
    } catch (error) {
      console.error('Failed to load custom activities:', error);
    }
  }, [sessionId]);

  // Optimistic Update: 새 활동을 즉시 customActivities에 추가
  const addCustomActivityOptimistic = useCallback((activity: string) => {
    const trimmedActivity = activity.trim();
    if (!trimmedActivity || trimmedActivity === '직접입력') {
      return;
    }

    setCustomActivities(prev => {
      // 이미 존재하면 추가하지 않음
      if (prev.includes(trimmedActivity)) {
        return prev;
      }
      // 새 활동 추가 후 알파벳순 정렬
      return [...prev, trimmedActivity].sort();
    });
  }, []);

  // 초기 로드
  useEffect(() => {
    loadCustomActivities();
  }, [loadCustomActivities]);

  // forwardRef로 메서드 노출
  useImperativeHandle(ref, () => ({
    loadCustomActivities,
    getCustomActivities: () => customActivities,
    gotoDate: (date: Date) => {
      calendarRef.current?.getApi().gotoDate(date);
    }
  }));

  // 사용자 정의 활동을 "기타" 카테고리에 추가
  const categories = useMemo(() => {
    return DEFAULT_CATEGORIES.map(category => {
      if (category.id === 'other') {
        // "기타" 카테고리에 직접입력 + 사용자 정의 활동 추가
        return {
          ...category,
          activities: ['직접입력', ...customActivities]
        };
      }
      return category;
    });
  }, [customActivities]);

  // 모든 활동 목록 (중복 체크용)
  const allActivities = useMemo(() => {
    const activities = new Set<string>();

    // DEFAULT_CATEGORIES의 모든 활동 추가
    DEFAULT_CATEGORIES.forEach(category => {
      category.activities.forEach(activity => {
        if (activity !== '직접입력') {
          activities.add(activity);
        }
      });
    });

    // customActivities 추가
    customActivities.forEach(activity => {
      activities.add(activity);
    });

    return activities;
  }, [customActivities]);

  // 활동 중복 체크 함수 (활동명 자체의 중복)
  const isDuplicateActivity = useCallback((activity: string): boolean => {
    return allActivities.has(activity.trim());
  }, [allActivities]);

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
    if (!pendingTimeSlot) return;

    // 직접 입력 모드인 경우 customInputValue 사용, 아니면 activityInput 사용
    const finalActivity = isCustomInput
      ? customInputValue.trim()
      : activityInput.trim();

    if (!finalActivity) {
      toast.error('활동 내용을 입력해주세요.');
      return;
    }

    // 직접 입력 모드에서 기존 활동과 이름이 같으면 안내 메시지 표시
    if (isCustomInput && finalActivity !== selectedCustomActivity && isDuplicateActivity(finalActivity)) {
      toast.info(`기존 활동 "${finalActivity}"을(를) 사용합니다.`);
    }

    // 시간 유형별 중복 체크 (같은 과목은 하나의 시간 유형만)
    const isFixed = timeType === 'fixed';
    const isNetStudy = timeType === 'net';
    const validation = validateUniqueActivityPerTimeType(finalActivity, isFixed, isNetStudy);
    if (!validation.isValid) {
      toast.error(validation.message || '중복된 활동입니다.');
      return;
    }

    try {
      await onAddTimeSlot(
        pendingTimeSlot.start,
        pendingTimeSlot.end,
        timeType,
        finalActivity
      );

      // Optimistic Update: 직접 입력한 활동이고 기존에 없으면 customActivities에 추가
      if (isCustomInput && !isDuplicateActivity(finalActivity)) {
        addCustomActivityOptimistic(finalActivity);
      }

      toast.success('시간 슬롯이 추가되었습니다.');
      setIsAddDialogOpen(false);
      setPendingTimeSlot(null);
      setActivityInput('');
      setIsCustomInput(false);
      setCustomInputValue('');
      setSelectedCustomActivity(null);
    } catch (error) {
      // onAddTimeSlot에서 throw한 에러는 여기서 캐치됨
      // 이미 에러 Toast가 표시되었으므로 중복 표시하지 않음
      console.error('시간 슬롯 추가 실패:', error);
    }
  };

  const handleCloseDialog = () => {
    setIsAddDialogOpen(false);
    setPendingTimeSlot(null);
    setActivityInput('');
    setIsCustomInput(false);
    setCustomInputValue('');
    setSelectedCustomActivity(null);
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

    // 사용자 정의 활동인지 확인 (customActivities에 포함되어 있는지)
    const isCustomActivity = customActivities.includes(timeSlot.activity);

    // 사용자 정의 활동이면 직접입력 모드로 열기
    if (isCustomActivity) {
      setEditIsCustomInput(true);
      setEditCustomInputValue(timeSlot.activity);
      setEditActivityInput('');
      setEditSelectedCustomActivity(timeSlot.activity);
    } else {
      // 기본 활동이면 일반 모드로 열기
      setEditActivityInput(timeSlot.activity);
      setEditIsCustomInput(false);
      setEditCustomInputValue('');
      setEditSelectedCustomActivity(null);
    }

    setIsEditDialogOpen(true);
  };

  // 수정 다이얼로그 닫기
  const handleCloseEditDialog = () => {
    setIsEditDialogOpen(false);
    setEditingTimeSlot(null);
    setEditActivityInput('');
    setEditIsCustomInput(false);
    setEditCustomInputValue('');
    setEditSelectedCustomActivity(null);
  };

  // 일괄 변경 함수 (자동 실행)
  const performBulkUpdate = (activity: string, currentIsFixed: boolean, currentIsNetStudy: boolean, newIsFixed: boolean, newIsNetStudy: boolean, excludeId: string) => {
    const currentType = currentIsNetStudy ? 'net' : currentIsFixed ? 'fixed' : 'available';
    const newType = newIsNetStudy ? 'net' : newIsFixed ? 'fixed' : 'available';

    // 시간 유형이 변경되지 않았으면 일괄 변경 불필요
    if (currentType === newType) {
      return 0;
    }

    // 같은 활동명을 가진 다른 타임슬롯 찾기 (시간 유형이 현재와 같은 것만)
    const affectedSlots = timeSlots.filter(slot => {
      if (slot.id === excludeId) return false;
      if (slot.activity.trim() !== activity.trim()) return false;

      const slotType = slot.isNetStudy ? 'net' : slot.isFixed ? 'fixed' : 'available';
      return slotType === currentType;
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
  const handleUpdateTimeSlot = (timeType: 'fixed' | 'available' | 'net') => {
    if (!editingTimeSlot) return;

    const finalActivity = editIsCustomInput
      ? editCustomInputValue.trim()
      : editActivityInput.trim();

    if (!finalActivity) {
      toast.error('활동 내용을 입력해주세요.');
      return;
    }

    // 직접 입력 모드에서 기존 활동과 이름이 같으면 안내 메시지 표시
    if (editIsCustomInput &&
      finalActivity !== editingTimeSlot.activity &&
      finalActivity !== editSelectedCustomActivity &&
      isDuplicateActivity(finalActivity)) {
      toast.info(`기존 활동 "${finalActivity}"을(를) 사용합니다.`);
    }

    const isFixed = timeType === 'fixed';
    const isNetStudy = timeType === 'net';

    // 활동명이 변경되지 않고 시간 유형만 변경된 경우 → 일괄 변경 로직
    const activityUnchanged = finalActivity === editingTimeSlot.activity;

    if (activityUnchanged) {
      // 현재 타임슬롯 업데이트
      onUpdateTimeSlot(editingTimeSlot.id, {
        isFixed: timeType === 'fixed',
        isNetStudy: timeType === 'net'
      });

      // 일괄 변경 자동 실행
      const affectedCount = performBulkUpdate(
        finalActivity,
        editingTimeSlot.isFixed,
        editingTimeSlot.isNetStudy,
        isFixed,
        isNetStudy,
        editingTimeSlot.id
      );

      if (affectedCount > 0) {
        const newTypeName = timeType === 'fixed' ? '고정시간' : timeType === 'net' ? '순공시간' : '가용시간';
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
      onUpdateTimeSlot(editingTimeSlot.id, {
        activity: finalActivity,
        isFixed: timeType === 'fixed',
        isNetStudy: timeType === 'net'
      });

      // Optimistic Update: 직접 입력한 활동이고 기존에 없으면 customActivities에 추가
      if (editIsCustomInput && !isDuplicateActivity(finalActivity)) {
        addCustomActivityOptimistic(finalActivity);
      }

      toast.success('시간 슬롯이 수정되었습니다.');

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

  return (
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
        slotLabelFormat={
          isMobile
            ? undefined
            : {
              hour: 'numeric',
              minute: '2-digit',
              hour12: false
            }
        }
        slotLabelContent={
          isMobile
            ? (arg) => {
              const hour = arg.date.getHours();
              return hour.toString();
            }
            : undefined
        }
        eventTimeFormat={{
          hour: 'numeric',
          minute: '2-digit',
          hour12: false
        }}
        views={{
          listWeek: {
            titleFormat: { year: 'numeric', month: 'long', day: 'numeric' }
          }
        }}
        height="auto"
        allDaySlot={currentView === 'dayGridMonth'}
        selectable={true}
        editable={isEditMode}
        events={calendarEvents}
        datesSet={(arg) => {
          const newView = arg.view.type as 'timeGridWeek' | 'dayGridMonth';
          setCurrentView(newView);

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

            const { timeSlotId, activity, isFixed, isNetStudy, originalStartDateTime, originalEndDateTime } = info.event.extendedProps;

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
      />

      {/* 시간 슬롯 추가 다이얼로그 */}
      <Dialog open={isAddDialogOpen} onOpenChange={(open) => {
        if (!open) handleCloseDialog();
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>시간 슬롯 추가</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* 선택한 시간 범위 표시 */}
            {pendingTimeSlot && (
              <div className="text-sm text-gray-600">
                <span className="font-medium">선택한 시간:</span>{' '}
                {dayjs(pendingTimeSlot.start).format('HH:mm')} - {dayjs(pendingTimeSlot.end).format('HH:mm')}
              </div>
            )}

            {/* 활동 내용 선택 */}
            <div className="space-y-2">
              <Label htmlFor="activity">활동 내용 <span className="text-red-500">*</span></Label>
              <ActivityCombobox
                categories={categories}
                value={isCustomInput ? 'custom' : activityInput}
                onChange={(value) => {
                  if (value === 'custom') {
                    // "직접입력" 선택 시 기존 사용자 정의 활동이 있으면 확인 다이얼로그 표시
                    if (customActivities.length > 0) {
                      setShowCustomActivityConfirm(true);
                    } else {
                      // 기존 활동이 없으면 바로 직접입력 모드로 전환
                      setIsCustomInput(true);
                      setActivityInput('');
                      setCustomInputValue('');
                      setSelectedCustomActivity(null);
                    }
                  } else if (customActivities.includes(value)) {
                    // 사용자 정의 활동 선택 → 직접입력 모드로 전환 (수정 가능하도록)
                    setIsCustomInput(true);
                    setActivityInput('');
                    setCustomInputValue(value);
                    setSelectedCustomActivity(value);
                  } else {
                    // 기본 활동 선택
                    setIsCustomInput(false);
                    setActivityInput(value);
                    setCustomInputValue('');
                    setSelectedCustomActivity(null);
                  }
                }}
                placeholder="활동 선택"
                className="w-full"
              />

              {/* 직접 입력 모드 */}
              {isCustomInput && (
                <div className="mt-2 space-y-2">
                  <Input
                    value={customInputValue}
                    onChange={(e) => setCustomInputValue(e.target.value)}
                    placeholder={customInputValue ? "활동 이름을 수정하세요" : "활동 내용을 입력하세요"}
                    onKeyDown={(e) => {
                      // Enter 키로 가용시간 추가 (기본 작업)
                      if (e.key === 'Enter' && customInputValue.trim()) {
                        handleAddTimeSlot('available');
                      }
                    }}
                    autoFocus
                  />
                  <div className="text-xs text-gray-500">
                    {customInputValue ? '기존 활동을 수정하거나 새로 입력하세요 • ' : ''}Enter: 가용시간으로 추가
                  </div>
                </div>
              )}
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={handleCloseDialog}>
              취소
            </Button>
            <Button
              onClick={() => handleAddTimeSlot('fixed')}
              className="bg-secondary-600 hover:bg-secondary-700"
            >
              고정시간
            </Button>
            <Button onClick={() => handleAddTimeSlot('available')}>
              가용시간
            </Button>
            <Button
              onClick={() => handleAddTimeSlot('net')}
              className="bg-purple-600 hover:bg-purple-700 text-white"
            >
              순공시간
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
                {dayjs(editingTimeSlot.startDateTime).format('HH:mm')} - {dayjs(editingTimeSlot.endDateTime).format('HH:mm')}
              </div>
            )}

            {/* 활동 내용 선택 */}
            <div className="space-y-2">
              <Label htmlFor="edit-activity">활동 내용 <span className="text-red-500">*</span></Label>
              <ActivityCombobox
                categories={categories}
                value={editIsCustomInput ? 'custom' : editActivityInput}
                onChange={(value) => {
                  if (value === 'custom') {
                    // "직접입력" 선택 시 기존 사용자 정의 활동이 있으면 확인 다이얼로그 표시
                    if (customActivities.length > 0) {
                      setShowEditCustomActivityConfirm(true);
                    } else {
                      // 기존 활동이 없으면 바로 직접입력 모드로 전환
                      setEditIsCustomInput(true);
                      setEditActivityInput('');
                      setEditCustomInputValue('');
                      setEditSelectedCustomActivity(null);
                    }
                  } else if (customActivities.includes(value)) {
                    // 사용자 정의 활동 선택 → 직접입력 모드로 전환 (수정 가능하도록)
                    setEditIsCustomInput(true);
                    setEditActivityInput('');
                    setEditCustomInputValue(value);
                    setEditSelectedCustomActivity(value);
                  } else {
                    // 기본 활동 선택
                    setEditIsCustomInput(false);
                    setEditActivityInput(value);
                    setEditCustomInputValue('');
                    setEditSelectedCustomActivity(null);
                  }
                }}
                placeholder="활동 선택"
                className="w-full"
              />

              {/* 직접 입력 모드 */}
              {editIsCustomInput && (
                <div className="mt-2 space-y-2">
                  <Input
                    value={editCustomInputValue}
                    onChange={(e) => setEditCustomInputValue(e.target.value)}
                    placeholder={editCustomInputValue ? "활동 이름을 수정하세요" : "활동 내용을 입력하세요"}
                    onKeyDown={(e) => {
                      // Enter 키로 가용시간으로 수정
                      if (e.key === 'Enter' && editCustomInputValue.trim()) {
                        handleUpdateTimeSlot('available');
                      }
                    }}
                    autoFocus
                  />
                  <div className="text-xs text-gray-500">
                    {editCustomInputValue ? '기존 활동을 수정하거나 새로 입력하세요 • ' : ''}Enter: 가용시간으로 수정
                  </div>
                </div>
              )}
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={handleDeleteTimeSlot}
              className="mr-auto bg-secondary-600 hover:bg-secondary-700 text-white"
            >
              삭제
            </Button>
            <Button variant="outline" onClick={handleCloseEditDialog}>
              취소
            </Button>
            <Button
              onClick={() => handleUpdateTimeSlot('fixed')}
              className="bg-secondary-600 hover:bg-secondary-700"
            >
              고정시간
            </Button>
            <Button onClick={() => handleUpdateTimeSlot('available')}>
              가용시간
            </Button>
            <Button
              onClick={() => handleUpdateTimeSlot('net')}
              className="bg-purple-600 hover:bg-purple-700 text-white"
            >
              순공시간
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* "직접입력" 확인 다이얼로그 (시간 슬롯 추가) */}
      <AlertDialog open={showCustomActivityConfirm} onOpenChange={(open) => {
        if (!open) {
          // 닫힐 때 ActivityCombobox 상태를 이전 값으로 복원
          setActivityInput('');
          setShowCustomActivityConfirm(false);
        }
      }}>
        <AlertDialogContent className="bg-[#f0fdf7] border-[#dcfce9]">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-secondary-600">
              사용자 정의 활동 확인
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-3">
              <p>이미 등록된 사용자 정의 활동이 있습니다. 기존 활동을 사용하시겠습니까?</p>

              <div className="bg-white p-3 rounded-md border border-primary-200 max-h-40 overflow-y-auto">
                <p className="text-sm font-medium text-gray-700 mb-2">등록된 활동 목록:</p>
                <ul className="space-y-1">
                  {customActivities.map((activity, index) => (
                    <li key={index} className="text-sm text-gray-600">• {activity}</li>
                  ))}
                </ul>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setIsCustomInput(true);
                setActivityInput('');
                setCustomInputValue('');
                setSelectedCustomActivity(null);
                setShowCustomActivityConfirm(false);
              }}
              className="bg-secondary-600 hover:bg-secondary-700"
            >
              새 활동 추가
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* "직접입력" 확인 다이얼로그 (시간 슬롯 수정) */}
      <AlertDialog open={showEditCustomActivityConfirm} onOpenChange={(open) => {
        if (!open) {
          // 닫힐 때 ActivityCombobox 상태를 이전 값으로 복원
          setEditActivityInput('');
          setShowEditCustomActivityConfirm(false);
        }
      }}>
        <AlertDialogContent className="bg-[#f0fdf7] border-[#dcfce9]">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-secondary-600">
              사용자 정의 활동 확인
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-3">
              <p>이미 등록된 사용자 정의 활동이 있습니다. 기존 활동을 사용하시겠습니까?</p>

              <div className="bg-white p-3 rounded-md border border-primary-200 max-h-40 overflow-y-auto">
                <p className="text-sm font-medium text-gray-700 mb-2">등록된 활동 목록:</p>
                <ul className="space-y-1">
                  {customActivities.map((activity, index) => (
                    <li key={index} className="text-sm text-gray-600">• {activity}</li>
                  ))}
                </ul>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setEditIsCustomInput(true);
                setEditActivityInput('');
                setEditCustomInputValue('');
                setEditSelectedCustomActivity(null);
                setShowEditCustomActivityConfirm(false);
              }}
              className="bg-secondary-600 hover:bg-secondary-700"
            >
              새 활동 추가
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
});

TimeSlotCalendar.displayName = 'TimeSlotCalendar';

export default TimeSlotCalendar;