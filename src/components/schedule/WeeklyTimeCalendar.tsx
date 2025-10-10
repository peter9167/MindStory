'use client';

import React, { useState, useCallback, useMemo } from 'react';
import FullCalendar from '@fullcalendar/react';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { EventClickArg, DateSelectArg } from '@fullcalendar/core';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TimeScheduleRow } from '@/types/schedule';
import { DayOfWeek } from '@/types/time-management';

interface TimeSlotEvent {
  id: string;
  title: string;
  start: string;
  end: string;
  backgroundColor: string;
  borderColor: string;
  extendedProps: {
    timeType: 'fixed' | 'available';
    activity: string;
    day: DayOfWeek;
    originalStartTime: string;
    originalEndTime: string;
  };
}

interface WeeklyTimeCalendarProps {
  data: TimeScheduleRow[];
  isEditMode: boolean;
  onUpdate: (id: string, updatedRow: Partial<TimeScheduleRow>) => void;
  onDelete: (id: string) => void;
  onAddTimeSlot: (startTime: string, endTime: string, day: DayOfWeek, timeType: 'fixed' | 'available', activity: string) => void;
}

export default function WeeklyTimeCalendar({
  data,
  isEditMode,
  onUpdate,
  onDelete,
  onAddTimeSlot
}: WeeklyTimeCalendarProps) {
  const [selectedEvent, setSelectedEvent] = useState<TimeSlotEvent | null>(null);

  // 현재 주의 일요일 날짜 계산
  const getThisWeekSunday = useCallback(() => {
    const today = new Date();
    const dayOfWeek = today.getDay(); // 0(일요일) ~ 6(토요일)
    const sunday = new Date(today);
    sunday.setDate(today.getDate() - dayOfWeek); // 일요일로 이동
    return sunday;
  }, []);

  // 요일을 날짜로 변환
  const dayToDate = useCallback((day: DayOfWeek): Date => {
    const sunday = getThisWeekSunday();
    const dayIndex = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'].indexOf(day);
    const date = new Date(sunday);
    date.setDate(sunday.getDate() + dayIndex);
    return date;
  }, [getThisWeekSunday]);

  // 날짜를 요일로 변환
  const dateToDay = useCallback((date: Date): DayOfWeek => {
    const days: DayOfWeek[] = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
    return days[date.getDay()];
  }, []);

  // TimeScheduleRow 데이터를 FullCalendar 이벤트로 변환
  const events = useMemo(() => {
    const calendarEvents: TimeSlotEvent[] = [];

    // 시간 슬롯 데이터만 처리 (고정 행 제외)
    const timeSlots = data.filter(row => !row.isFixed);

    timeSlots.forEach(row => {
      const [startTime, endTime] = row.timeSlot.split('-');
      if (!startTime || !endTime) return;

      // 각 요일별로 이벤트 생성 (일요일부터 시작)
      const dayFields = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
      const dayEnums: DayOfWeek[] = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];

      dayFields.forEach((dayField, dayIndex) => {
        const activity = row[dayField as keyof TimeScheduleRow] as string;
        const timeTypeField = `${dayField}TimeType` as keyof TimeScheduleRow;
        const timeType = (row[timeTypeField] as 'fixed' | 'available') || 'available';

        // 활동이 있거나 편집 모드일 때만 이벤트 생성
        if (activity || isEditMode) {
          const eventDate = dayToDate(dayEnums[dayIndex]);
          const startDateTime = new Date(eventDate);
          const endDateTime = new Date(eventDate);

          // 시간 설정
          const [startHour, startMinute] = startTime.split(':').map(Number);
          const [endHour, endMinute] = endTime.split(':').map(Number);

          if (startHour !== undefined && startMinute !== undefined) {
            startDateTime.setHours(startHour, startMinute, 0, 0);
          }
          if (endHour !== undefined && endMinute !== undefined) {
            endDateTime.setHours(endHour, endMinute, 0, 0);
          }

          // 색상 설정 - MindStory 디자인 시스템 사용
          const colors = timeType === 'fixed'
            ? { bg: 'var(--color-secondary-50)', border: 'var(--color-secondary-500)' } // secondary 색상
            : { bg: 'var(--color-primary-50)', border: 'var(--color-primary-500)' }; // primary 색상

          calendarEvents.push({
            id: `${row.id}-${dayField}`,
            title: activity || (isEditMode ? '+ 활동 추가' : ''),
            start: startDateTime.toISOString(),
            end: endDateTime.toISOString(),
            backgroundColor: colors.bg,
            borderColor: colors.border,
            extendedProps: {
              timeType,
              activity: activity || '',
              day: dayEnums[dayIndex] as DayOfWeek,
              originalStartTime: startTime,
              originalEndTime: endTime
            }
          });
        }
      });
    });

    return calendarEvents;
  }, [data, isEditMode, dayToDate]);

  // 시간 선택 이벤트 처리
  const handleSelect = useCallback((selectInfo: DateSelectArg) => {
    if (!isEditMode) return;

    const start = new Date(selectInfo.start);
    const end = new Date(selectInfo.end);
    const day = dateToDay(start);

    const startTime = `${start.getHours().toString().padStart(2, '0')}:${start.getMinutes().toString().padStart(2, '0')}`;
    const endTime = `${end.getHours().toString().padStart(2, '0')}:${end.getMinutes().toString().padStart(2, '0')}`;

    // 기본값으로 가용시간으로 생성
    const activity = prompt('활동 내용을 입력하세요:');
    if (activity !== null) {
      const timeType = confirm('고정시간으로 설정하시겠습니까? (취소 시 가용시간)') ? 'fixed' : 'available';
      onAddTimeSlot(startTime, endTime, day, timeType, activity);
    }

    selectInfo.view.calendar.unselect();
  }, [isEditMode, dateToDay, onAddTimeSlot]);

  // 분을 시간으로 변환
  const formatMinutesToHours = useCallback((minutes: number): string => {
    if (minutes === 0) return '0시간';
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours === 0) return `${mins}분`;
    if (mins === 0) return `${hours}시간`;
    return `${hours}시간 ${mins}분`;
  }, []);

  // 이벤트 클릭 처리
  const handleEventClick = useCallback((clickInfo: EventClickArg) => {
    if (!isEditMode) return;

    const event = clickInfo.event;
    const { timeType, activity, day, originalStartTime, originalEndTime } = event.extendedProps;

    const newActivity = prompt('활동 내용을 수정하세요:', activity);
    if (newActivity !== null) {
      const newTimeType = confirm('고정시간으로 설정하시겠습니까? (취소 시 가용시간)') ? 'fixed' : 'available';

      // 해당 시간대의 row 찾기
      const timeSlot = `${originalStartTime}-${originalEndTime}`;
      const targetRow = data.find(row => row.timeSlot === timeSlot && !row.isFixed);

      if (targetRow) {
        const dayField = day.toLowerCase();
        const timeTypeField = `${dayField}TimeType`;

        onUpdate(targetRow.id, {
          [dayField]: newActivity,
          [timeTypeField]: newTimeType
        });
      }
    }
  }, [isEditMode, data, onUpdate]);

  // 요약 정보 계산
  const summaryData = useMemo(() => {
    const fixedRow = data.find(row => row.id === 'fixed-time');
    const availableRow = data.find(row => row.id === 'available-time');
    const netRow = data.find(row => row.id === 'net-time');

    const dayFields = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const dayLabels = ['일', '월', '화', '수', '목', '금', '토'];

    return dayFields.map((dayField, index) => ({
      day: dayLabels[index],
      fixed: formatMinutesToHours((fixedRow?.[dayField as keyof TimeScheduleRow] as number) || 0),
      available: formatMinutesToHours((availableRow?.[dayField as keyof TimeScheduleRow] as number) || 0),
      net: formatMinutesToHours((netRow?.[dayField as keyof TimeScheduleRow] as number) || 0)
    }));
  }, [data, formatMinutesToHours]);

  return (
    <div className="space-y-6">
      {/* 요약 정보 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">주간 시간 요약</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-7 gap-4 text-center">
            {summaryData.map((daySummary, index) => (
              <div key={index} className="space-y-2">
                <div className="font-semibold text-gray-900">{daySummary.day}</div>
                <div className="space-y-1">
                  <div className="text-xs p-1 bg-red-50 rounded border border-red-200">
                    <span className="text-red-700">고정: {daySummary.fixed}</span>
                  </div>
                  <div className="text-xs p-1 bg-blue-50 rounded border border-blue-200">
                    <span className="text-blue-700">가용: {daySummary.available}</span>
                  </div>
                  <div className="text-xs p-1 bg-green-50 rounded border border-green-200">
                    <span className="text-green-700">순공: {daySummary.net}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* 달력 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">주간 시간표</CardTitle>
          {isEditMode && (
            <p className="text-sm text-gray-600">
              • 시간을 드래그하여 새 시간 슬롯 추가
              • 기존 이벤트를 클릭하여 수정
            </p>
          )}
        </CardHeader>
        <CardContent>
          <div className="calendar-container">
            <FullCalendar
              plugins={[timeGridPlugin, interactionPlugin]}
              initialView="timeGridWeek"
              headerToolbar={{
                left: 'prev,next today',
                center: 'title',
                right: ''
              }}
              locale="ko"
              firstDay={0} // 일요일부터 시작
              slotMinTime="06:00:00"
              slotMaxTime="24:00:00"
              slotDuration="01:00:00"
              slotLabelInterval="01:00:00"
              height="auto"
              selectable={isEditMode}
              selectMirror={true}
              events={events}
              select={handleSelect}
              eventClick={handleEventClick}
              eventDidMount={(arg) => {
                const { timeType } = arg.event.extendedProps;
                if (timeType === 'fixed') {
                  arg.el.style.setProperty('--fc-event-bg-color', 'var(--color-secondary-50)');
                  arg.el.style.setProperty('--fc-event-border-color', 'var(--color-secondary-500)');
                } else {
                  arg.el.style.setProperty('--fc-event-bg-color', 'var(--color-primary-50)');
                  arg.el.style.setProperty('--fc-event-border-color', 'var(--color-primary-500)');
                }
              }}
              buttonText={{
                today: '이번 주',
                week: '주간',
                day: '일간'
              }}
              dayHeaderFormat={{
                weekday: 'short',
                month: 'numeric',
                day: 'numeric'
              }}
              allDaySlot={false}
              expandRows={true}
            />
          </div>
        </CardContent>
      </Card>

      <style jsx global>{`
        .calendar-container .fc {
          font-family: inherit;
        }
        .calendar-container .fc-event {
          border-radius: 4px;
          font-size: 0.875rem;
          padding: 2px 4px;
        }
        .calendar-container .fc-event-title {
          font-weight: 500;
        }
        .calendar-container .fc-timegrid-slot {
          height: 40px;
        }
        .calendar-container .fc-timegrid-event {
          border-radius: 4px;
          font-size: 0.8rem;
        }
      `}</style>
    </div>
  );
}