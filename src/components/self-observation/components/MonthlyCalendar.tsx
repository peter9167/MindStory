import type { MonthlyPlanCalendarEvent } from '@/types/monthly-plan';
import dayGridPlugin from '@fullcalendar/daygrid';
import type { DateClickArg } from '@fullcalendar/interaction';
import interactionPlugin from '@fullcalendar/interaction';
import FullCalendar from '@fullcalendar/react';
import dayjs, { parseDateString, formatDateString } from '@/utils/dayjs';

interface MonthlyCalendarProps {
  events: MonthlyPlanCalendarEvent[];
  onDateClick: (date: string) => void;
  onEventClick: (monthlyPlanId: string, date: string, eventType?: 'subjects' | 'todo') => void;
  onCopyEvent?: (monthlyPlanId: string, targetDates: string[]) => void;
  onMoveEvent?: (monthlyPlanId: string, newDate: string, eventType?: 'subjects' | 'todo', currentDate?: string) => void;
  onViewChange?: (start: Date, end: Date) => void;
  isEditMode: boolean;
  sessionStartDate?: string;  // 세션 기간 시작일 (YYYY-MM-DD)
  sessionEndDate?: string;    // 세션 기간 종료일 (YYYY-MM-DD)
  fixedScheduleStartDate?: Date | null;  // 고정시간표 시작일 (우선순위 높음)
  fixedScheduleEndDate?: Date | null;    // 고정시간표 종료일 (우선순위 높음)
}

export default function MonthlyCalendar({
  events,
  onDateClick,
  onEventClick,
  onCopyEvent,
  onMoveEvent,
  onViewChange,
  isEditMode,
  sessionStartDate,
  sessionEndDate,
  fixedScheduleStartDate,
  fixedScheduleEndDate,
}: MonthlyCalendarProps) {

  // 날짜 클릭 핸들러
  const handleDateClick = (clickInfo: DateClickArg) => {
    if (!isEditMode) return;
    const dateStr = clickInfo.dateStr; // YYYY-MM-DD 형식
    onDateClick(dateStr);
  };

  // 이벤트 클릭 핸들러
  const handleEventClick = (clickInfo: any) => {
    const event = clickInfo.event;
    const monthlyPlanId = event.extendedProps?.monthlyPlanId;
    const eventType = event.extendedProps?.eventType;
    const date = event.startStr; // YYYY-MM-DD

    if (monthlyPlanId) {
      onEventClick(monthlyPlanId, date, eventType);
    }
  };

  // 이벤트 resize 핸들러 - 다른 날에 복사
  const handleEventResize = (resizeInfo: any) => {
    if (!isEditMode || !onCopyEvent) {
      resizeInfo.revert();
      return;
    }

    const event = resizeInfo.event;
    const monthlyPlanId = event.extendedProps?.monthlyPlanId;

    if (!monthlyPlanId || !event.startStr || !event.endStr) {
      resizeInfo.revert();
      return;
    }

    // YYYY-MM-DD 형식의 문자열 직접 사용 (시간대 문제 회피)
    const startDateStr = event.startStr; // YYYY-MM-DD
    const endDateStr = event.endStr;     // YYYY-MM-DD

    // 복사할 날짜들 생성 (시작일 다음 날부터 종료일 전까지) - dayjs 사용
    const targetDates: string[] = [];
    let currentDate = dayjs(startDateStr).add(1, 'day'); // 다음 날부터 시작
    const endDate = dayjs(endDateStr);

    while (currentDate.isBefore(endDate)) {
      targetDates.push(currentDate.format('YYYY-MM-DD'));
      currentDate = currentDate.add(1, 'day');
    }

    // 복사 실행
    if (targetDates.length > 0) {
      onCopyEvent(monthlyPlanId, targetDates);
    }

    // 항상 원래대로 되돌려서 원본 이벤트는 1일만 유지
    resizeInfo.revert();
  };

  // 이벤트 drop 핸들러 - 드래그로 다른 날로 이동
  const handleEventDrop = (dropInfo: any) => {
    if (!isEditMode || !onMoveEvent) {
      dropInfo.revert();
      return;
    }

    const event = dropInfo.event;
    const monthlyPlanId = event.extendedProps?.monthlyPlanId;
    const eventType = event.extendedProps?.eventType; // 'subjects' 또는 'todo'
    const currentDate = event.extendedProps?.targetDate; // 현재 날짜
    const newDateStr = event.startStr; // YYYY-MM-DD

    if (monthlyPlanId && newDateStr) {
      onMoveEvent(monthlyPlanId, newDateStr, eventType, currentDate);
    } else {
      dropInfo.revert();
    }
  };

  // 세션 기간 강조 함수 (우선순위: 고정시간표 > 세션 기간)
  const getDayCellClassNames = (arg: any) => {
    const dateStr = dayjs(arg.date).format('YYYY-MM-DD');

    // 1. 고정시간표 기간이 설정되어 있으면 우선 사용
    if (fixedScheduleStartDate && fixedScheduleEndDate) {
      const fixedStart = dayjs(fixedScheduleStartDate).format('YYYY-MM-DD');
      const fixedEnd = dayjs(fixedScheduleEndDate).format('YYYY-MM-DD');

      if (dateStr >= fixedStart && dateStr <= fixedEnd) {
        return ['session-highlight'];
      }
    }
    // 2. 고정시간표가 없으면 세션 기간 사용
    else if (sessionStartDate && sessionEndDate) {
      if (dateStr >= sessionStartDate && dateStr <= sessionEndDate) {
        return ['session-highlight'];
      }
    }

    return [];
  };

  return (
    <div className="fullcalendar-container">
      <FullCalendar
        plugins={[dayGridPlugin, interactionPlugin]}
        initialView="dayGridMonth"
        events={events}
        locale="ko"
        firstDay={0}
        dateClick={handleDateClick}
        eventClick={handleEventClick}
        editable={isEditMode}
        eventDurationEditable={isEditMode}
        eventResizableFromStart={isEditMode}
        eventResize={handleEventResize}
        eventDrop={handleEventDrop}
        datesSet={(dateInfo) => {
          if (onViewChange) {
            const currentMonthStart = dateInfo.view.currentStart;
            onViewChange(currentMonthStart, dateInfo.end);
          }
        }}
        height="auto"
        contentHeight="auto"
        expandRows={true}
        headerToolbar={{
          left: 'prev,next',
          center: 'title',
          right: 'dayGridMonth',
        }}
        buttonText={{
          dayGridMonth: '월간',
        }}
        eventDisplay="block"
        eventOrder={(a, b) => {
          const orderA = a.extendedProps?.order ?? 99;
          const orderB = b.extendedProps?.order ?? 99;
          return orderA - orderB;
        }}
        dayMaxEvents={false}
        dayHeaderFormat={{ weekday: 'short' }}
        titleFormat={{ year: 'numeric', month: 'short' }}
        eventContent={(arg) => {
          return (
            <div className="px-1 py-0.5 text-xs">
              <div className="font-semibold truncate">{arg.event.title}</div>
            </div>
          );
        }}
        dayCellClassNames={getDayCellClassNames}
      />
    </div>
  );
}