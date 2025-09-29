"use client";

import React, { useState, useCallback, useMemo } from 'react';
import { Calendar, momentLocalizer, View, SlotInfo, Event } from 'react-big-calendar';
import moment from 'moment';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { TimeScheduleRow } from '@/types/schedule';
import { DayOfWeek } from '@/types/time-management';
import { Trash2, Edit3 } from 'lucide-react';

// moment를 로컬라이저로 설정
const localizer = momentLocalizer(moment);

interface CalendarEvent extends Event {
  id: string;
  title: string;
  start: Date;
  end: Date;
  resource: {
    timeType: 'fixed' | 'available';
    activity: string;
    day: DayOfWeek;
    originalStartTime: string;
    originalEndTime: string;
    rowId: string;
  };
}

interface BigCalendarTimeTableProps {
  data: TimeScheduleRow[];
  isEditMode: boolean;
  onUpdate: (id: string, updatedRow: Partial<TimeScheduleRow>) => void;
  onDelete: (id: string) => void;
  onAddTimeSlot: (startTime: string, endTime: string, day: DayOfWeek, timeType: 'fixed' | 'available', activity: string) => void;
}

export default function BigCalendarTimeTable({
  data,
  isEditMode,
  onUpdate,
  onDelete,
  onAddTimeSlot
}: BigCalendarTimeTableProps) {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<SlotInfo | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [formData, setFormData] = useState({
    activity: '',
    timeType: 'available' as 'fixed' | 'available'
  });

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
    return days[date.getDay()] as DayOfWeek;
  }, []);

  // TimeScheduleRow 데이터를 Calendar 이벤트로 변환
  const events = useMemo((): CalendarEvent[] => {
    const calendarEvents: CalendarEvent[] = [];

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

          calendarEvents.push({
            id: `${row.id}-${dayField}`,
            title: activity || (isEditMode ? '+ 활동 추가' : ''),
            start: startDateTime,
            end: endDateTime,
            resource: {
              timeType,
              activity: activity || '',
              day: dayEnums[dayIndex] as DayOfWeek,
              originalStartTime: startTime,
              originalEndTime: endTime,
              rowId: row.id
            }
          });
        }
      });
    });

    return calendarEvents;
  }, [data, isEditMode, dayToDate]);

  // 빈 시간 슬롯 선택 시
  const handleSelectSlot = useCallback((slotInfo: SlotInfo) => {
    if (!isEditMode) return;

    setSelectedSlot(slotInfo);
    setFormData({ activity: '', timeType: 'available' });
    setIsAddModalOpen(true);
  }, [isEditMode]);

  // 기존 이벤트 클릭 시
  const handleSelectEvent = useCallback((event: CalendarEvent) => {
    if (!isEditMode) return;

    setSelectedEvent(event);
    setFormData({
      activity: event.resource.activity,
      timeType: event.resource.timeType
    });
    setIsEditModalOpen(true);
  }, [isEditMode]);

  // 새 시간 슬롯 추가
  const handleAddTimeSlot = useCallback(() => {
    if (!selectedSlot || !formData.activity.trim()) return;

    const start = new Date(selectedSlot.start);
    const end = new Date(selectedSlot.end);
    const day = dateToDay(start);

    const startTime = `${start.getHours().toString().padStart(2, '0')}:${start.getMinutes().toString().padStart(2, '0')}`;
    const endTime = `${end.getHours().toString().padStart(2, '0')}:${end.getMinutes().toString().padStart(2, '0')}`;

    onAddTimeSlot(startTime, endTime, day, formData.timeType, formData.activity);

    setIsAddModalOpen(false);
    setSelectedSlot(null);
    setFormData({ activity: '', timeType: 'available' });
  }, [selectedSlot, formData, dateToDay, onAddTimeSlot]);

  // 기존 시간 슬롯 수정
  const handleUpdateTimeSlot = useCallback(() => {
    if (!selectedEvent || !formData.activity.trim()) return;

    const { day, rowId } = selectedEvent.resource;
    const dayField = day.toLowerCase();
    const timeTypeField = `${dayField}TimeType`;

    onUpdate(rowId, {
      [dayField]: formData.activity,
      [timeTypeField]: formData.timeType
    });

    setIsEditModalOpen(false);
    setSelectedEvent(null);
    setFormData({ activity: '', timeType: 'available' });
  }, [selectedEvent, formData, onUpdate]);

  // 시간 슬롯 삭제
  const handleDeleteTimeSlot = useCallback(() => {
    if (!selectedEvent) return;

    onDelete(selectedEvent.resource.rowId);
    setIsEditModalOpen(false);
    setSelectedEvent(null);
  }, [selectedEvent, onDelete]);

  // 이벤트 스타일링
  const eventStyleGetter = useCallback((event: CalendarEvent) => {
    const { timeType } = event.resource;

    if (timeType === 'fixed') {
      return {
        style: {
          backgroundColor: '#fee2e2',
          borderColor: '#ef4444',
          color: '#dc2626'
        }
      };
    } else {
      return {
        style: {
          backgroundColor: '#dbeafe',
          borderColor: '#3b82f6',
          color: '#1d4ed8'
        }
      };
    }
  }, []);

  return (
    <div className="space-y-6">
      {/* 달력 */}
      <div>
        {isEditMode && (
          <p className="text-sm text-gray-600 mb-4">
            • 빈 시간을 클릭하여 새 시간 슬롯 추가
            • 기존 이벤트를 클릭하여 수정/삭제
          </p>
        )}
        <div style={{ height: '600px' }}>
          <Calendar
            localizer={localizer}
            events={events}
            startAccessor="start"
            endAccessor="end"
            view="week"
            views={['week']}
            step={30}
            timeslots={2}
            min={new Date(2025, 0, 1, 6, 0, 0)}
            max={new Date(2025, 0, 1, 23, 59, 59)}
            selectable={isEditMode}
            onSelectSlot={handleSelectSlot}
            onSelectEvent={handleSelectEvent}
            eventPropGetter={eventStyleGetter}
            style={{ height: 600 }}
            messages={{
              week: '주간',
              today: '오늘',
              previous: '이전',
              next: '다음',
              allDay: '종일',
              time: '시간',
              event: '일정'
            }}
            formats={{
              dayHeaderFormat: 'M/D (ddd)',
              timeGutterFormat: 'HH:mm'
            }}
          />
        </div>
      </div>

      {/* 새 시간 슬롯 추가 모달 */}
      <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>새 시간 슬롯 추가</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {selectedSlot && (
              <div className="text-sm text-gray-600">
                <p>시간: {moment(selectedSlot.start).format('YYYY-MM-DD HH:mm')} - {moment(selectedSlot.end).format('HH:mm')}</p>
                <p>요일: {selectedSlot.start.toLocaleDateString('ko-KR', { weekday: 'long' })}</p>
              </div>
            )}
            <div>
              <label className="block text-sm font-medium mb-2">활동 내용</label>
              <Input
                value={formData.activity}
                onChange={(e) => setFormData(prev => ({ ...prev, activity: e.target.value }))}
                placeholder="예: 수학 공부, 운동, 식사 등"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">시간 유형</label>
              <select
                value={formData.timeType}
                onChange={(e) => setFormData(prev => ({ ...prev, timeType: e.target.value as 'fixed' | 'available' }))}
                className="w-full px-3 py-2 border rounded-md"
              >
                <option value="available">가용시간</option>
                <option value="fixed">고정시간</option>
              </select>
            </div>
            <div className="flex gap-2">
              <Button onClick={handleAddTimeSlot} className="flex-1">
                추가
              </Button>
              <Button
                variant="outline"
                onClick={() => setIsAddModalOpen(false)}
                className="flex-1"
              >
                취소
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* 시간 슬롯 수정 모달 */}
      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>시간 슬롯 수정</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {selectedEvent && (
              <div className="text-sm text-gray-600">
                <p>시간: {moment(selectedEvent.start).format('YYYY-MM-DD HH:mm')} - {moment(selectedEvent.end).format('HH:mm')}</p>
                <p>요일: {selectedEvent.start.toLocaleDateString('ko-KR', { weekday: 'long' })}</p>
              </div>
            )}
            <div>
              <label className="block text-sm font-medium mb-2">활동 내용</label>
              <Input
                value={formData.activity}
                onChange={(e) => setFormData(prev => ({ ...prev, activity: e.target.value }))}
                placeholder="예: 수학 공부, 운동, 식사 등"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">시간 유형</label>
              <select
                value={formData.timeType}
                onChange={(e) => setFormData(prev => ({ ...prev, timeType: e.target.value as 'fixed' | 'available' }))}
                className="w-full px-3 py-2 border rounded-md"
              >
                <option value="available">가용시간</option>
                <option value="fixed">고정시간</option>
              </select>
            </div>
            <div className="flex gap-2">
              <Button onClick={handleUpdateTimeSlot} className="flex-1">
                수정
              </Button>
              <Button
                variant="destructive"
                onClick={handleDeleteTimeSlot}
                className="flex items-center gap-2"
              >
                <Trash2 className="h-4 w-4" />
                삭제
              </Button>
              <Button
                variant="outline"
                onClick={() => setIsEditModalOpen(false)}
              >
                취소
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}