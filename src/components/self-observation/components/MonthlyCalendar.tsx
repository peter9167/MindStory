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

    console.log('=== Event Resize Debug ===');
    console.log('1. 원본 이벤트 정보:');
    console.log('   - event.startStr:', event.startStr);
    console.log('   - event.endStr:', event.endStr);
    console.log('   - monthlyPlanId:', monthlyPlanId);

    if (!monthlyPlanId || !event.startStr || !event.endStr) {
      console.log('   → 필수 값 누락으로 revert');
      resizeInfo.revert();
      return;
    }

    // YYYY-MM-DD 형식의 문자열 직접 사용 (시간대 문제 회피)
    const startDateStr = event.startStr; // YYYY-MM-DD
    const endDateStr = event.endStr;     // YYYY-MM-DD

    console.log('2. 날짜 문자열 (시간대 문제 없음):');
    console.log('   - startDateStr:', startDateStr);
    console.log('   - endDateStr:', endDateStr);

    // 복사할 날짜들 생성 (시작일 다음 날부터 종료일 전까지)
    const targetDates: string[] = [];
    const currentDate = new Date(startDateStr + 'T00:00:00'); // 로컬 시간대로 생성
    currentDate.setDate(currentDate.getDate() + 1); // 다음 날부터 시작

    const endDate = new Date(endDateStr + 'T00:00:00'); // 로컬 시간대로 생성

    console.log('3. while 루프 시작 전:');
    console.log('   - currentDate:', currentDate.toLocaleDateString('ko-KR'));
    console.log('   - endDate:', endDate.toLocaleDateString('ko-KR'));
    console.log('   - currentDate < endDate:', currentDate < endDate);

    let iteration = 0;
    while (currentDate < endDate) {
      iteration++;
      const year = currentDate.getFullYear();
      const month = String(currentDate.getMonth() + 1).padStart(2, '0');
      const day = String(currentDate.getDate()).padStart(2, '0');
      const dateStr = `${year}-${month}-${day}`;
      console.log(`4. while 루프 [${iteration}]:`, dateStr);
      targetDates.push(dateStr);
      currentDate.setDate(currentDate.getDate() + 1);
    }

    console.log('5. 최종 결과:');
    console.log('   - targetDates:', targetDates);
    console.log('   - targetDates.length:', targetDates.length);

    // 복사 실행
    if (targetDates.length > 0) {
      console.log('   → onCopyEvent 호출');
      onCopyEvent(monthlyPlanId, targetDates);
    } else {
      console.log('   → targetDates가 비어있어서 복사 안함');
    }

    console.log('   → revert 호출 (원본 유지)');
    console.log('=========================');

    // 항상 원래대로 되돌려서 원본 이벤트는 1일만 유지
    resizeInfo.revert();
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
      eventDurationEditable={isEditMode}
      eventResizableFromStart={isEditMode}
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
          const dayOfMonth = event.start ? new Date(event.start).getDate() : '';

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
  );
}