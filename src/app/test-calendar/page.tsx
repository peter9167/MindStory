'use client';

import TimeSlotCalendar from '@/components/schedule/TimeSlotCalendar';
import { useState } from 'react';
import { v4 as uuidv4 } from 'uuid';

export default function TestCalendarPage() {
  const [timeSlots, setTimeSlots] = useState([
    {
      id: uuidv4(),
      fixedScheduleId: 'test-schedule',
      startDateTime: new Date('2024-01-15T09:00:00'),
      endDateTime: new Date('2024-01-15T10:30:00'),
      activity: '국어',
      isFixed: true,
      isNetStudy: false,
      studyHours: 90,
      netStudyTimeId: null,
      netStudyTime: null,
      createdAt: new Date(),
      updatedAt: new Date()
    },
    {
      id: uuidv4(),
      fixedScheduleId: 'test-schedule',
      startDateTime: new Date('2024-01-15T11:00:00'),
      endDateTime: new Date('2024-01-15T12:00:00'),
      activity: '수학',
      isFixed: false,
      isNetStudy: false,
      studyHours: 60,
      netStudyTimeId: null,
      netStudyTime: null,
      createdAt: new Date(),
      updatedAt: new Date()
    },
    {
      id: uuidv4(),
      fixedScheduleId: 'test-schedule',
      startDateTime: new Date('2024-01-15T14:00:00'),
      endDateTime: new Date('2024-01-15T15:30:00'),
      activity: '영어',
      isFixed: false,
      isNetStudy: true,
      studyHours: 90,
      netStudyTimeId: null,
      netStudyTime: null,
      createdAt: new Date(),
      updatedAt: new Date()
    },
    // 토요일 슬롯들
    {
      id: uuidv4(),
      fixedScheduleId: 'test-schedule',
      startDateTime: new Date('2024-01-20T10:00:00'),
      endDateTime: new Date('2024-01-20T11:00:00'),
      activity: '과학',
      isFixed: true,
      isNetStudy: false,
      studyHours: 60,
      netStudyTimeId: null,
      netStudyTime: null,
      createdAt: new Date(),
      updatedAt: new Date()
    },
    {
      id: uuidv4(),
      fixedScheduleId: 'test-schedule',
      startDateTime: new Date('2024-01-20T13:00:00'),
      endDateTime: new Date('2024-01-20T14:30:00'),
      activity: '사회',
      isFixed: false,
      isNetStudy: false,
      studyHours: 90,
      netStudyTimeId: null,
      netStudyTime: null,
      createdAt: new Date(),
      updatedAt: new Date()
    },
    {
      id: uuidv4(),
      fixedScheduleId: 'test-schedule',
      startDateTime: new Date('2024-01-20T15:00:00'),
      endDateTime: new Date('2024-01-20T16:00:00'),
      activity: '역사',
      isFixed: false,
      isNetStudy: true,
      studyHours: 60,
      netStudyTimeId: null,
      netStudyTime: null,
      createdAt: new Date(),
      updatedAt: new Date()
    }
  ]);

  const handleUpdateTimeSlot = (id: string, updates: any) => {
    setTimeSlots(prev =>
      prev.map(slot => slot.id === id ? { ...slot, ...updates } : slot)
    );
  };

  const handleDeleteTimeSlot = (id: string) => {
    setTimeSlots(prev => prev.filter(slot => slot.id !== id));
  };

  const handleAddTimeSlot = (startDateTime: Date, endDateTime: Date, timeType: 'fixed' | 'available' | 'net', activity: string) => {
    const durationMinutes = (endDateTime.getTime() - startDateTime.getTime()) / (1000 * 60);

    const newSlot = {
      id: uuidv4(),
      fixedScheduleId: 'test-schedule',
      startDateTime,
      endDateTime,
      activity,
      isFixed: timeType === 'fixed',
      isNetStudy: timeType === 'net',
      studyHours: durationMinutes,
      netStudyTimeId: null,
      netStudyTime: null,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    setTimeSlots(prev => [...prev, newSlot]);
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-2xl font-bold mb-6 text-gray-900">FullCalendar 테스트 페이지</h1>

        <div className="bg-white rounded-lg shadow p-6">
          <TimeSlotCalendar
            timeSlots={timeSlots}
            isEditMode={true}
            sessionId="test-session"
            onUpdateTimeSlot={handleUpdateTimeSlot}
            onDeleteTimeSlot={handleDeleteTimeSlot}
            onAddTimeSlot={handleAddTimeSlot}
            initialDate={new Date('2024-01-15')}
          />
        </div>

        <div className="mt-6 bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold mb-4 text-gray-800">현재 TimeSlots</h2>
          <pre className="bg-gray-100 p-4 rounded text-xs overflow-auto">
            {JSON.stringify(timeSlots, null, 2)}
          </pre>
        </div>
      </div>
    </div>
  );
}
