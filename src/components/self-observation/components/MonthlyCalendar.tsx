import React from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import listPlugin from '@fullcalendar/list';
import interactionPlugin from '@fullcalendar/interaction';
import type { DateClickArg } from '@fullcalendar/interaction';
import type { MonthlyPlanCalendarEvent } from '@/types/monthly-plan';

interface MonthlyCalendarProps {
  events: MonthlyPlanCalendarEvent[];
  onDateClick: (date: string) => void;
  onEventClick: (monthlyPlanId: string, date: string) => void;
  onCopyEvent?: (monthlyPlanId: string, targetDates: string[]) => void;
  isEditMode: boolean;
}

export default function MonthlyCalendar({
  events,
  onDateClick,
  onEventClick,
  onCopyEvent,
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
    const date = event.startStr; // YYYY-MM-DD

    if (monthlyPlanId) {
      onEventClick(monthlyPlanId, date);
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

    if (!monthlyPlanId || !event.start || !event.end) {
      resizeInfo.revert();
      return;
    }

    // 시작일과 종료일 계산
    const startDate = new Date(event.start);
    const endDate = new Date(event.end);

    // 날짜 차이 계산 (일 단위)
    const dayDiff = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));

    if (dayDiff > 1) {
      // 복사할 날짜들 생성 (다음 날부터)
      const targetDates: string[] = [];
      for (let i = 1; i < dayDiff; i++) {
        const copyDate = new Date(startDate);
        copyDate.setDate(copyDate.getDate() + i);
        const dateStr = copyDate.toISOString().split('T')[0];
        targetDates.push(dateStr);
      }

      // 복사 실행
      if (targetDates.length > 0) {
        onCopyEvent(monthlyPlanId, targetDates);
      }
      // revert() 제거 - 원본 이벤트는 그대로 유지
    } else {
      // dayDiff가 1 이하면 복사할 필요 없으므로 되돌림
      resizeInfo.revert();
    }
  };

  return (
    <FullCalendar
      plugins={[dayGridPlugin, listPlugin, interactionPlugin]}
      initialView="dayGridMonth"
      events={events}
      locale="ko"
      dateClick={handleDateClick}
      eventClick={handleEventClick}
      editable={isEditMode}
      eventResize={handleEventResize}
      height="auto"
      contentHeight="auto"
      headerToolbar={{
        left: 'prev,next',
        center: 'title',
        right: 'today dayGridMonth,listWeek',
      }}
      buttonText={{
        today: '오늘',
        dayGridMonth: '월간',
        listWeek: '목록',
      }}
      eventDisplay="block"
      dayMaxEvents={3}
      moreLinkText="개 더 보기"
      dayHeaderFormat={{ weekday: 'short' }}
      titleFormat={{ year: 'numeric', month: 'short' }}
      eventContent={(arg) => {
        const { event, view } = arg;
        const title = event.title || '학습 계획';
        const subjectCount = event.extendedProps?.subjectCount || 0;
        const avgScore = event.extendedProps?.averageAttitudeScore;
        const hasReflection = event.extendedProps?.hasReflection;

        // listWeek 뷰에서는 상세 정보 표시
        if (view.type === 'listWeek') {
          return (
            <div className="px-2 py-1">
              <div className="font-semibold text-sm mb-1">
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
  );
}