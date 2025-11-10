import type { MonthlyPlanCalendarEvent } from '@/types/monthly-plan';
import dayGridPlugin from '@fullcalendar/daygrid';
import type { DateClickArg } from '@fullcalendar/interaction';
import interactionPlugin from '@fullcalendar/interaction';
import listPlugin from '@fullcalendar/list';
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
}

export default function MonthlyCalendar({
  events,
  onDateClick,
  onEventClick,
  onCopyEvent,
  onMoveEvent,
  onViewChange,
  isEditMode,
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

  return (
    <div className="fullcalendar-container px-2 sm:px-4">
      <FullCalendar
        plugins={[dayGridPlugin, listPlugin, interactionPlugin]}
        initialView="dayGridMonth"
        events={events}
        eventOrder="order"
        locale="ko"
        dateClick={handleDateClick}
        eventClick={handleEventClick}
        editable={isEditMode}
        eventDurationEditable={isEditMode}
        eventResizableFromStart={isEditMode}
        eventResize={handleEventResize}
        eventDrop={handleEventDrop}
        datesSet={(dateInfo) => {
          if (onViewChange) {
            // view.currentStart를 사용하여 실제 월의 시작일 전달
            // dateInfo.start는 캘린더 뷰의 첫 날(이전 달 포함)이므로 부정확
            const currentMonthStart = dateInfo.view.currentStart;
            onViewChange(currentMonthStart, dateInfo.end);
          }
        }}
        height="auto"
        contentHeight="auto"
        headerToolbar={{
          left: 'prev,next',
          center: 'title',
          right: 'dayGridMonth,listWeek',
        }}
        buttonText={{
          dayGridMonth: '월간',
          listWeek: '목록',
        }}
        eventDisplay="block"
        dayMaxEvents={3}
        moreLinkText="개 더 보기"
        dayHeaderFormat={{ weekday: 'short' }}
        titleFormat={{ year: 'numeric', month: 'short' }}
        views={{
          listWeek: {
            titleFormat: { year: 'numeric', month: 'long', day: 'numeric' }
          }
        }}
        eventContent={(arg) => {
          const { event, view } = arg;
          const title = event.title || '학습 계획';
          const subjectCount = event.extendedProps?.subjectCount || 0;
          const avgScore = event.extendedProps?.averageAttitudeScore;
          const hasReflection = event.extendedProps?.hasReflection;

          // listWeek 뷰에서는 상세 정보 표시
          if (view.type === 'listWeek') {
            const dayOfMonth = event.start ? dayjs(event.start).date() : '';

            return (
              <div className="px-2 py-1">
                <div className="font-semibold text-sm mb-1">
                  {dayOfMonth && <span className="text-gray-500 mr-2">{dayOfMonth}일</span>}
                  {title}
                </div>
                <div className="text-xs text-gray-600 space-y-0.5">
                  {subjectCount > 0 && <div>📚 과목: {subjectCount}개</div>}
                  {avgScore && <div>⭐ 평균 학습태도: {avgScore.toFixed(1)}점</div>}
                  {hasReflection && <div>📝 성찰 작성 완료</div>}
                </div>
              </div>
            );
          }

          // dayGridMonth 뷰에서는 간단히 표시
          return (
            <div className="px-1 py-0.5 text-xs">
              <div className="font-semibold truncate">{title}</div>
            </div>
          );
        }}
      />
    </div>
  );
}