import React from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';
import { EventClickArg } from '@fullcalendar/core';
import type { DateClickArg } from '@fullcalendar/interaction';
import { MonthlyPlanEvent } from '../types/monthlyPlanning.types';
import { isWeeklyPlan } from '../utils/monthlyPlanning.utils';

interface MonthlyCalendarProps {
  events: MonthlyPlanEvent[];
  onDateClick: (clickInfo: DateClickArg) => void;
  onEventClick: (clickInfo: EventClickArg) => void;
  isEditMode: boolean;
}

export default function MonthlyCalendar({ 
  events, 
  onDateClick, 
  onEventClick,
  isEditMode 
}: MonthlyCalendarProps) {
  
  // 주차별 계획의 색상을 강제로 에메랄드로 변경
  const processEvents = () => {
    return events.map(event => {
      if (isWeeklyPlan(event)) {
        return {
          ...event,
          backgroundColor: '#10b981',
          borderColor: '#059669',
          color: 'white'
        };
      }
      return event;
    });
  };

  return (
    <FullCalendar
      key={`calendar-${events.length}-${Date.now()}`}
      plugins={[dayGridPlugin, interactionPlugin]}
      initialView="dayGridMonth"
      events={processEvents()}
      locale="ko"
      dateClick={isEditMode ? onDateClick : undefined}
      eventClick={onEventClick}
      height="auto"
      headerToolbar={{
        left: 'prev,next today',
        center: 'title',
        right: ''
      }}
      buttonText={{
        today: '오늘'
      }}
      eventDisplay="block"
      dayMaxEvents={4}
      moreLinkText="개 더 보기"
      eventDidMount={(arg) => {
        // 주차별 계획 이벤트의 스타일을 직접 강제 적용
        if (isWeeklyPlan(arg.event)) {
          const element = arg.el;
          element.style.setProperty('background-color', '#10b981', 'important');
          element.style.setProperty('border-color', '#059669', 'important');
          element.style.setProperty('border-left-color', '#059669', 'important');
          element.classList.add('force-emerald-color');
        }
      }}
      eventClassNames={(arg) => {
        const classes = [];
        
        if (arg.event.id.startsWith('table-event-')) {
          classes.push('table-event');
        } else if (arg.event.id.startsWith('weekly-plan-')) {
          classes.push('weekly-plan-event');
          const weekIndex = arg.event.extendedProps?.weekIndex;
          if (weekIndex) {
            classes.push(`week-${weekIndex}`);
          }
        } else if (arg.event.id.startsWith('daily-plan-')) {
          classes.push('daily-plan-event');
        } else {
          classes.push('manual-event');
        }
        
        return classes;
      }}
      dayCellDidMount={(arg) => {
        // 주차별 계획 날짜 표시 커스터마이징
        const date = arg.date;
        const dayNumber = date.getDate();
        const matchingEvents = events.filter(event => {
          const eventDate = new Date(event.date);
          return eventDate.toDateString() === date.toDateString();
        });
        
        const weeklyPlanEvent = matchingEvents.find(e => 
          e.id.startsWith('weekly-plan-') || e.extendedProps?.isWeeklyPlan
        );
        
        if (weeklyPlanEvent) {
          const weeklyTitle = weeklyPlanEvent.extendedProps?.originalTitle || 
                             weeklyPlanEvent.title || '주차별 계획';
          const dayNumberElement = arg.el.querySelector('.fc-daygrid-day-number');
          
          if (dayNumberElement) {
            const isCompleted = weeklyPlanEvent.extendedProps?.completed || false;
            const completedClass = isCompleted ? ' completed' : '';
            dayNumberElement.innerHTML = `
              <span class="day-number">${dayNumber}일</span>
              <span class="weekly-plan-prefix${completedClass}" 
                    data-weekly-plan-id="${weeklyPlanEvent.id}">[${weeklyTitle}]</span>
            `;
          }
          
          // 클릭 이벤트 리스너 추가
          setTimeout(() => {
            const weeklyPlanElement = arg.el.querySelector('.weekly-plan-prefix');
            if (weeklyPlanElement) {
              weeklyPlanElement.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                
                const event = events.find(e => e.id === weeklyPlanEvent.id);
                if (event && (window as any).handleWeeklyPlanClick) {
                  (window as any).handleWeeklyPlanClick(event.id);
                }
              });
            }
          }, 100);
        }
      }}
    />
  );
}