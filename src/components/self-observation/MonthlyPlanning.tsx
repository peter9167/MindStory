'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import DatePicker from '@/components/ui/date-picker';
import { 
  Calendar,
  Save,
  Edit,
  Eye,
  ArrowLeft,
  ArrowRight,
  Trash2,
  CheckCircle,
  Clock
} from 'lucide-react';
import TimeSelectionModal from './TimeSelectionModal';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';
import { EventClickArg, DateClickArg } from '@fullcalendar/core';

// 학습 태도 타입
export interface LearningAttitude {
  preview: { checked: boolean; startTime: string; endTime: string }; // 예습
  note: { checked: boolean; startTime: string; endTime: string }; // 필기
  review: { checked: boolean; startTime: string; endTime: string }; // 복습
  understand: { checked: boolean; startTime: string; endTime: string }; // 이해
  remember: { checked: boolean; startTime: string; endTime: string }; // 기억
  media: { checked: boolean; startTime: string; endTime: string }; // 미디어
}

// 과목별 학습 내용
export interface SubjectContent {
  id: string;
  subject: string; // 과목명
  content: string; // 학습 내용
}

// 일일 학습 계획 데이터
export interface DailyStudyPlan {
  attitude: LearningAttitude;
  subjects: SubjectContent[];
  meta: string; // Meta 정보
}

// 월간 계획 이벤트 데이터 타입
export interface MonthlyPlanEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD 형식
  description?: string;
  backgroundColor?: string;
  borderColor?: string;
  dailyPlan?: DailyStudyPlan; // 일일 학습 계획 데이터
}

// 주간 계획 데이터 타입 (테이블 뷰용)
export interface WeeklyPlanRow {
  id: string;
  weekLabel: string; // "1주차", "2주차" 등
  startDate?: string; // 시작 날짜 (YYYY-MM-DD)
  endDate?: string; // 종료 날짜 (YYYY-MM-DD)
  monday: string;
  tuesday: string;
  wednesday: string;
  thursday: string;
  friday: string;
  saturday: string;
  sunday: string;
  // 점검 관련 필드
  mondayCompleted?: boolean;
  tuesdayCompleted?: boolean;
  wednesdayCompleted?: boolean;
  thursdayCompleted?: boolean;
  fridayCompleted?: boolean;
  saturdayCompleted?: boolean;
  sundayCompleted?: boolean;
}

// 월간 계획 전체 데이터 타입
export interface MonthlyPlanningData {
  events: MonthlyPlanEvent[];
  weeklyPlans: WeeklyPlanRow[];
}


// 기본 주간 계획 행 생성
const createDefaultWeeklyPlanRow = (weekNumber: number): WeeklyPlanRow => ({
  id: `week-${Date.now()}-${Math.random()}`,
  weekLabel: `${weekNumber}주차`,
  monday: '',
  tuesday: '',
  wednesday: '',
  thursday: '',
  friday: '',
  saturday: '',
  sunday: '',
  mondayCompleted: false,
  tuesdayCompleted: false,
  wednesdayCompleted: false,
  thursdayCompleted: false,
  fridayCompleted: false,
  saturdayCompleted: false,
  sundayCompleted: false
});

// 날짜를 안전하게 문자열로 변환하는 헬퍼 함수
const formatDateToString = (date: Date | string | undefined): string | undefined => {
  if (!date) return undefined;
  try {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    if (isNaN(dateObj.getTime())) return undefined;
    return dateObj.toISOString().split('T')[0];
  } catch {
    return undefined;
  }
};

// 기본 데이터
const DEFAULT_DATA: MonthlyPlanningData = {
  events: [],
  weeklyPlans: [
    createDefaultWeeklyPlanRow(1),
    createDefaultWeeklyPlanRow(2),
    createDefaultWeeklyPlanRow(3),
    createDefaultWeeklyPlanRow(4)
  ]
};

export default function MonthlyPlanning() {
  const router = useRouter();
  
  // Edit/View 모드 상태 관리
  const [isEditMode, setIsEditMode] = useState(true);
  
  // 전체 데이터 상태
  const [data, setData] = useState<MonthlyPlanningData>(DEFAULT_DATA);
  
  // 이벤트 편집 모달 상태
  const [selectedEvent, setSelectedEvent] = useState<MonthlyPlanEvent | null>(null);
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [eventTitle, setEventTitle] = useState('');
  const [eventDescription, setEventDescription] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [planType, setPlanType] = useState<'weekly' | 'daily'>('daily');
  const [startDate, setStartDate] = useState<Date | undefined>(undefined);
  const [endDate, setEndDate] = useState<Date | undefined>(undefined);
  const [isCheckMode, setIsCheckMode] = useState(false);
  
  // 일일 학습 계획 상태
  const [learningAttitude, setLearningAttitude] = useState<LearningAttitude>({
    preview: { checked: false, startTime: '', endTime: '' },
    note: { checked: false, startTime: '', endTime: '' },
    review: { checked: false, startTime: '', endTime: '' },
    understand: { checked: false, startTime: '', endTime: '' },
    remember: { checked: false, startTime: '', endTime: '' },
    media: { checked: false, startTime: '', endTime: '' }
  });
  const [subjectContents, setSubjectContents] = useState<SubjectContent[]>([
    { id: `subject-${Date.now()}`, subject: '', content: '' }
  ]);
  const [metaInfo, setMetaInfo] = useState('');
  
  // 시간 선택 모달 상태
  const [isTimeModalOpen, setIsTimeModalOpen] = useState(false);
  const [selectedTimeField, setSelectedTimeField] = useState<{
    attitude: keyof LearningAttitude;
    type: 'startTime' | 'endTime';
  } | null>(null);

  // 상세보기 모달 상태
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [detailEvent, setDetailEvent] = useState<MonthlyPlanEvent | null>(null);

  // 주차별 계획 클릭 핸들러를 전역으로 등록
  useEffect(() => {
    (window as any).handleWeeklyPlanClick = (eventId: string) => {
      console.log('주차별 계획 클릭됨:', eventId);
      const events = Array.isArray(data.events) ? data.events : [];
      const event = events.find(e => e.id === eventId);
      console.log('찾은 이벤트:', event);
      console.log('편집 모드:', isEditMode);
      if (event && isEditMode) {
        setSelectedEvent(event);
        setEventTitle(event.extendedProps?.originalTitle || event.title);
        setEventDescription(event.description || '');
        setEventDate(event.date);
        setPlanType('weekly');
        setIsCheckMode(true);
        
        // 그룹의 날짜 범위 로드
        const groupStartDate = event.extendedProps?.startDate;
        const groupEndDate = event.extendedProps?.endDate;
        if (groupStartDate) {
          setStartDate(new Date(groupStartDate));
        }
        if (groupEndDate) {
          setEndDate(new Date(groupEndDate));
        }
        
        setIsEventModalOpen(true);
      }
    };
    
    return () => {
      delete (window as any).handleWeeklyPlanClick;
    };
  }, [data.events, isEditMode]);

  // 로컬 스토리지에서 데이터 로드
  useEffect(() => {
    const savedData = localStorage.getItem('monthly-planning-data');
    if (savedData) {
      try {
        const parsedData = JSON.parse(savedData);
        
        // 기존 데이터에 events 필드가 없는 경우 기본값 설정
        const normalizedData: MonthlyPlanningData = {
          events: Array.isArray(parsedData.events) ? parsedData.events : [],
          weeklyPlans: Array.isArray(parsedData.weeklyPlans) ? parsedData.weeklyPlans : DEFAULT_DATA.weeklyPlans
        };
        
        setData(normalizedData);
      } catch (error) {
        console.error('저장된 월간 계획 데이터를 불러오는데 실패했습니다:', error);
        setData(DEFAULT_DATA);
      }
    }
  }, []);

  // 테이블 데이터를 달력 이벤트로 변환하는 함수
  const convertTableToCalendarEvents = useCallback(() => {
    const events: MonthlyPlanEvent[] = [];
    const currentDate = new Date();
    const currentYear = currentDate.getFullYear();
    const currentMonth = currentDate.getMonth();
    
    // 이번 달의 첫 번째 월요일 찾기
    const firstDayOfMonth = new Date(currentYear, currentMonth, 1);
    const firstMonday = new Date(firstDayOfMonth);
    const daysUntilMonday = (1 - firstDayOfMonth.getDay() + 7) % 7;
    firstMonday.setDate(firstDayOfMonth.getDate() + daysUntilMonday);
    
    data.weeklyPlans.forEach((week, weekIndex) => {
      const weekStartDate = new Date(firstMonday);
      weekStartDate.setDate(firstMonday.getDate() + (weekIndex * 7));
      
      const dayFields = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
      
      dayFields.forEach((day, dayIndex) => {
        const dayValue = week[day as keyof WeeklyPlanRow] as string;
        if (dayValue && dayValue.trim()) {
          const eventDate = new Date(weekStartDate);
          eventDate.setDate(weekStartDate.getDate() + dayIndex);
          
          // 이번 달에 속하는 날짜만 이벤트로 추가
          if (eventDate.getMonth() === currentMonth) {
            events.push({
              id: `table-event-${week.id}-${day}`,
              title: `[${week.weekLabel}] ${dayValue}`,
              date: eventDate.toISOString().split('T')[0],
              description: `${week.weekLabel} ${getDayName(dayIndex)} 계획`,
              backgroundColor: '#06b6d4',
              borderColor: '#0891b2'
            });
          }
        }
      });
    });
    
    return events;
  }, [data.weeklyPlans]);

  // 요일 이름 가져오기
  const getDayName = (dayIndex: number) => {
    const dayNames = ['월요일', '화요일', '수요일', '목요일', '금요일', '토요일', '일요일'];
    return dayNames[dayIndex];
  };

  // 통합된 이벤트 목록 (수동 이벤트 + 테이블에서 변환된 이벤트)
  const allEvents = useCallback(() => {
    const tableEvents = convertTableToCalendarEvents();
    const manualEvents = Array.isArray(data.events) ? data.events : [];
    return [...manualEvents, ...tableEvents];
  }, [data.events, convertTableToCalendarEvents]);

  /**
   * 달력에서 날짜 클릭 시 해당 날짜의 계획 편집
   */
  const handleDateClick = useCallback((clickInfo: DateClickArg) => {
    // 편집 모드가 아닐 때는 클릭 비활성화
    if (!isEditMode) return;
    
    // 주차별 계획 클릭인지 확인
    const target = clickInfo.jsEvent.target as HTMLElement;
    if (target && (target.classList.contains('weekly-plan-prefix') || target.closest('.weekly-plan-prefix'))) {
      console.log('주차별 계획 클릭 - 날짜 클릭 이벤트 무시');
      return; // 주차별 계획 클릭이면 날짜 클릭 이벤트 무시
    }
    
    const selectedDate = clickInfo.dateStr;
    
    // 선택된 날짜에 해당하는 테이블 이벤트가 있는지 확인
    const tableEvents = convertTableToCalendarEvents();
    const existingTableEvent = tableEvents.find(event => event.date === selectedDate);
    
    // 선택된 날짜에 해당하는 수동 이벤트가 있는지 확인
    const manualEvents = Array.isArray(data.events) ? data.events : [];
    const existingManualEvent = manualEvents.find(event => event.date === selectedDate);
    
    // 날짜 클릭 시 항상 새 계획 추가 모드로 처리
    // (기존 이벤트 편집은 이벤트를 직접 클릭해야만 가능)
    setEventDate(selectedDate);
    setEventTitle('');
    setEventDescription('');
    setSelectedEvent(null);
    setPlanType('daily');
    // 주차별 계획 시작 날짜는 오늘로 기본 설정
    setStartDate(new Date());
    setEndDate(undefined);
    setIsCheckMode(false);
    
    // 항상 모달 열기
    setIsEventModalOpen(true);
  }, [isEditMode, convertTableToCalendarEvents, data.events]);

  /**
   * 이벤트 클릭 시 편집
   */
  const handleEventClick = useCallback((clickInfo: EventClickArg) => {
    console.log('이벤트 클릭됨:', {
      eventId: clickInfo.event.id,
      isEditMode,
      eventTitle: clickInfo.event.title
    });
    
    const eventId = clickInfo.event.id;
    const allEventsData = Array.isArray(data.events) ? data.events : [];
    const clickedEvent = allEventsData.find(e => e.id === eventId);
    
    console.log('찾은 이벤트:', clickedEvent);

    // 모든 경우에 먼저 상세보기 모달 표시
    console.log('상세보기 모달 표시');
    if (clickedEvent) {
      console.log('상세보기 모달 설정 중...');
      setDetailEvent(clickedEvent);
      setIsDetailModalOpen(true);
      console.log('상세보기 모달 열림 설정 완료');
    } else {
      console.log('클릭된 이벤트를 찾을 수 없음');
    }
    return;
    
    // 테이블에서 온 이벤트인지 확인
    if (eventId.startsWith('table-event-')) {
      // 테이블 이벤트도 편집 가능하게 수정
      const tableEvents = convertTableToCalendarEvents();
      const tableEvent = tableEvents.find(e => e.id === eventId);
      
      if (tableEvent) {
        // 테이블 이벤트의 경우 제목에서 실제 내용 추출
        const titleMatch = tableEvent.title.match(/\[.*?\] (.+)/);
        const actualTitle = titleMatch ? titleMatch[1] : tableEvent.title;
        
        setSelectedEvent(tableEvent);
        setEventTitle(actualTitle);
        setEventDescription(tableEvent.description || '');
        setEventDate(tableEvent.date);
        setIsEventModalOpen(true);
      }
      return;
    }
    
    // 수동으로 추가된 이벤트 편집
    const manualEvents = Array.isArray(data.events) ? data.events : [];
    const event = manualEvents.find(e => e.id === eventId);
    if (event) {
      setSelectedEvent(event);
      setEventTitle(event.title);
      setEventDescription(event.description || '');
      setEventDate(event.date);
      
      // 주차별 계획인 경우 편집 모드 활성화 및 그룹 정보 로드
      if (event.id.startsWith('weekly-plan-')) {
        setIsCheckMode(true);
        setPlanType('weekly');
        
        // 그룹의 원본 제목 로드
        const originalTitle = event.extendedProps?.originalTitle;
        if (originalTitle) {
          setEventTitle(originalTitle);
        } else {
          setEventTitle(event.title);
        }
        
        // 그룹의 날짜 범위 로드
        const groupStartDate = event.extendedProps?.startDate;
        const groupEndDate = event.extendedProps?.endDate;
        if (groupStartDate) {
          setStartDate(new Date(groupStartDate));
        }
        if (groupEndDate) {
          setEndDate(new Date(groupEndDate));
        }
      } 
      // 일일 학습 계획인 경우 데이터 로드
      else if (event.id.startsWith('daily-plan-') && event.dailyPlan) {
        setIsCheckMode(false);
        setPlanType('daily');
        setStartDate(undefined);
        setEndDate(undefined);
        
        // 기존 일일 학습 계획 데이터 로드
        console.log('일일 학습 계획 데이터 로드:', event.dailyPlan);
        if (event.dailyPlan.attitude) {
          setLearningAttitude(event.dailyPlan.attitude);
        }
        if (event.dailyPlan.subjects) {
          setSubjectContents(event.dailyPlan.subjects);
        }
        if (event.dailyPlan.meta) {
          setMetaInfo(event.dailyPlan.meta);
        }
      } else {
        setIsCheckMode(false);
        setPlanType('daily');
        setStartDate(undefined);
        setEndDate(undefined);
      }
      
      setIsEventModalOpen(true);
    }
  }, [data.events, isEditMode, convertTableToCalendarEvents]);

  /**
   * 테이블 데이터를 이벤트 정보로 업데이트
   */
  const updateTableDataFromEvent = useCallback((date: string, title: string) => {
    const eventDate = new Date(date);
    const currentDate = new Date();
    const currentYear = currentDate.getFullYear();
    const currentMonth = currentDate.getMonth();
    
    // 이번 달의 첫 번째 월요일 찾기
    const firstDayOfMonth = new Date(currentYear, currentMonth, 1);
    const firstMonday = new Date(firstDayOfMonth);
    const daysUntilMonday = (1 - firstDayOfMonth.getDay() + 7) % 7;
    firstMonday.setDate(firstDayOfMonth.getDate() + daysUntilMonday);
    
    // 해당 날짜가 몇 주차, 몇 요일인지 계산
    const diffTime = eventDate.getTime() - firstMonday.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    const weekIndex = Math.floor(diffDays / 7);
    const dayIndex = diffDays % 7;
    
    const dayFields = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    const dayField = dayFields[dayIndex] as keyof WeeklyPlanRow;
    
    if (weekIndex >= 0 && weekIndex < data.weeklyPlans.length && dayField) {
      setData(prev => ({
        ...prev,
        weeklyPlans: prev.weeklyPlans.map((week, index) => 
          index === weekIndex ? { ...week, [dayField]: title } : week
        )
      }));
    }
  }, [data.weeklyPlans]);

  /**
   * 이벤트 저장 (테이블 데이터와 통합)
   */
  const handleSaveEvent = useCallback(() => {
    console.log('저장 시도:', { planType, eventTitle, startDate, endDate, selectedEvent });
    
    // 주차별 계획의 경우 eventTitle과 날짜 범위 필요
    if (planType === 'weekly' && (!eventTitle.trim() || !startDate || !endDate)) {
      console.log('주차별 계획 유효성 검사 실패:', { eventTitle: eventTitle.trim(), startDate, endDate });
      toast.error('주차별 계획은 계획 내용과 날짜 범위가 필요합니다.');
      return;
    }
    // 일일 학습 계획의 경우 eventDate만 필요
    if (planType === 'daily' && !eventDate) {
      toast.error('날짜를 선택해주세요.');
      return;
    }
    // 기타 계획의 경우 eventTitle과 eventDate 필요
    if (planType !== 'weekly' && planType !== 'daily' && (!eventTitle.trim() || !eventDate)) {
      return;
    }

    // 테이블 이벤트인지 확인
    if (selectedEvent?.id.startsWith('table-event-')) {
      // 테이블 데이터 업데이트
      updateTableDataFromEvent(eventDate, eventTitle.trim());
    } else if (selectedEvent?.id.startsWith('weekly-plan-')) {
      // 기존 주차별 계획 그룹 전체 수정
      const planGroup = selectedEvent.extendedProps?.planGroup;
      if (planGroup) {
        setData(prev => {
          const currentEvents = Array.isArray(prev.events) ? prev.events : [];
          return {
            ...prev,
            events: currentEvents.map(event => {
              if (event.extendedProps?.planGroup === planGroup) {
                // 같은 그룹의 모든 이벤트 업데이트
                return {
                  ...event,
                  title: eventTitle.trim(),
                  extendedProps: {
                    ...event.extendedProps,
                    originalTitle: eventTitle.trim()
                  }
                };
              }
              return event;
            })
          };
        });
      }
    } else if (planType === 'weekly') {
      console.log('새로운 주차별 계획 생성 시작');
      // 주차별 계획으로 저장 - 날짜 범위의 모든 날에 적용
      if (!startDate || !endDate) {
        toast.error('시작 날짜와 종료 날짜를 선택해주세요.');
        return;
      }
      
      if (startDate > endDate) {
        toast.error('시작 날짜는 종료 날짜보다 이전이어야 합니다.');
        return;
      }
      
      // 날짜 범위를 주차별로 그룹핑하여 이벤트 생성
      const events: MonthlyPlanEvent[] = [];
      const currentDate = new Date(startDate);
      const endDateObj = new Date(endDate);
      
      // 주차별 그룹핑을 위한 Map
      const weeklyGroups = new Map<string, Date[]>();
      
      // 날짜들을 주차별로 그룹핑
      while (currentDate <= endDateObj) {
        const dateStr = formatDateToString(currentDate);
        if (dateStr) {
          // 월요일을 기준으로 주차 시작 계산
          const tempDate = new Date(currentDate);
          const dayOfWeek = tempDate.getDay(); // 0: 일요일, 1: 월요일, ...
          const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1; // 월요일까지의 거리
          const mondayOfWeek = new Date(tempDate);
          mondayOfWeek.setDate(tempDate.getDate() - daysToMonday);
          
          const weekKey = formatDateToString(mondayOfWeek) || '';
          
          if (!weeklyGroups.has(weekKey)) {
            weeklyGroups.set(weekKey, []);
          }
          weeklyGroups.get(weekKey)!.push(new Date(currentDate));
        }
        currentDate.setDate(currentDate.getDate() + 1);
      }
      
      // 각 주차별로 이벤트 생성
      const groupId = `weekly-group-${Date.now()}-${Math.random()}`;
      let weekIndex = 1;
      
      // 주차별 색깔 배열 - 부드러운 아쿠아색 계열
      const weekColors = [
        { bg: '#a7f3d0', border: '#6ee7b7' }, // 1주차: 부드러운 아쿠아색
        { bg: '#7dd3fc', border: '#38bdf8' }, // 2주차: 부드러운 하늘색
        { bg: '#c4b5fd', border: '#a78bfa' }, // 3주차: 부드러운 보라색
        { bg: '#fda4af', border: '#fb7185' }, // 4주차: 부드러운 핑크색
        { bg: '#fde68a', border: '#fbbf24' }, // 5주차: 부드러운 노란색
        { bg: '#bfdbfe', border: '#93c5fd' }, // 6주차: 부드러운 파란색
      ];
      
      for (const [weekStart, dates] of weeklyGroups) {
        // 주차에 맞는 색깔 선택 (배열 범위를 벗어나면 순환)
        const colorIndex = (weekIndex - 1) % weekColors.length;
        const weekColor = weekColors[colorIndex];
        
        for (const date of dates) {
          const dateStr = formatDateToString(date);
          if (dateStr) {
            events.push({
              id: `weekly-plan-${groupId}-${weekIndex}-${dateStr}`,
              title: eventTitle.trim(),
              date: dateStr,
              description: `${weekIndex}주차 계획 (${formatDateToString(startDate)} ~ ${formatDateToString(endDate)})`,
              backgroundColor: weekColor.bg,
              borderColor: weekColor.border,
              extendedProps: {
                weekIndex: weekIndex,
                isWeeklyPlan: true,
                planGroup: groupId,
                totalWeeks: weeklyGroups.size,
                originalTitle: eventTitle.trim(),
                startDate: formatDateToString(startDate),
                endDate: formatDateToString(endDate)
              }
            });
          }
        }
        weekIndex++;
      }
      
      // 기존 이벤트에 새 이벤트들 추가
      console.log('생성된 주차별 이벤트들:', events);
      setData(prev => {
        const currentEvents = Array.isArray(prev.events) ? prev.events : [];
        const newData = {
          ...prev,
          events: [...currentEvents, ...events]
        };
        console.log('저장할 데이터:', newData);
        return newData;
      });
    } else if (planType === 'daily') {
      // 일일 학습 계획으로 저장
      const dailyPlan: DailyStudyPlan = {
        attitude: learningAttitude,
        subjects: subjectContents.filter(s => s.subject.trim() || s.content.trim()),
        meta: metaInfo.trim()
      };

      const eventData: MonthlyPlanEvent = {
        id: selectedEvent?.id || `daily-plan-${Date.now()}-${Math.random()}`,
        title: eventTitle.trim() || '일일 학습 계획',
        date: eventDate,
        description: '일일 학습 계획',
        backgroundColor: '#3b82f6',
        borderColor: '#2563eb',
        dailyPlan: dailyPlan
      };

      setData(prev => {
        const currentEvents = Array.isArray(prev.events) ? prev.events : [];
        return {
          ...prev,
          events: selectedEvent 
            ? currentEvents.map(e => e.id === selectedEvent.id ? eventData : e)
            : [...currentEvents, eventData]
        };
      });
    }

    setIsEventModalOpen(false);
    setSelectedEvent(null);
    setEventTitle('');
    setEventDescription('');
    setEventDate('');
    setPlanType('daily');
    setStartDate(undefined);
    setEndDate(undefined);
    setIsCheckMode(false);
    
    // 일일 학습 계획 상태 초기화
    setLearningAttitude({
      preview: { checked: false, startTime: '', endTime: '' },
      note: { checked: false, startTime: '', endTime: '' },
      review: { checked: false, startTime: '', endTime: '' },
      understand: { checked: false, startTime: '', endTime: '' },
      remember: { checked: false, startTime: '', endTime: '' },
      media: { checked: false, startTime: '', endTime: '' }
    });
    setSubjectContents([{ id: `subject-${Date.now()}`, subject: '', content: '' }]);
    setMetaInfo('');
  }, [eventTitle, eventDate, eventDescription, selectedEvent, planType, startDate, endDate, learningAttitude, subjectContents, metaInfo, updateTableDataFromEvent]);

  /**
   * 이벤트 삭제
   */
  const handleDeleteEvent = useCallback(() => {
    if (!selectedEvent) return;

    // 테이블 이벤트인지 확인
    if (selectedEvent.id.startsWith('table-event-')) {
      // 테이블 데이터에서 해당 내용 삭제 (빈 문자열로 설정)
      updateTableDataFromEvent(selectedEvent.date, '');
    } else if (selectedEvent.id.startsWith('weekly-plan-')) {
      // 주차별 계획 그룹 전체 삭제
      const planGroup = selectedEvent.extendedProps?.planGroup;
      if (planGroup) {
        setData(prev => {
          const currentEvents = Array.isArray(prev.events) ? prev.events : [];
          return {
            ...prev,
            events: currentEvents.filter(e => e.extendedProps?.planGroup !== planGroup)
          };
        });
        toast.success('연결된 주차별 계획이 모두 삭제되었습니다.');
      }
    } else {
      // 수동 이벤트 삭제
      setData(prev => {
        const currentEvents = Array.isArray(prev.events) ? prev.events : [];
        return {
          ...prev,
          events: currentEvents.filter(e => e.id !== selectedEvent.id)
        };
      });
    }

    setIsEventModalOpen(false);
    setSelectedEvent(null);
    setEventTitle('');
    setEventDescription('');
    setEventDate('');
  }, [selectedEvent, updateTableDataFromEvent]);


  /**
   * 전체 데이터 저장
   */
  const handleSave = useCallback(() => {
    const dataToSave = {
      ...data,
      updatedAt: new Date().toISOString()
    };

    localStorage.setItem('monthly-planning-data', JSON.stringify(dataToSave));
    toast.success('월간 계획이 저장되었습니다.');
  }, [data]);


  return (
    <div className="container mx-auto px-4 py-8">
      {/* 페이지 헤더 섹션 */}
      <div className="text-center mb-8">
        <Badge variant="outline" className="mb-4">
          월간 계획 세우기
        </Badge>
        <div className="flex items-center justify-center mb-4 space-x-4">
          <h1 className="text-3xl font-bold text-gray-900">
            월간 계획 세우기
          </h1>
          {/* View/Edit 토글 버튼 */}
          <Button
            onClick={() => setIsEditMode(!isEditMode)}
            variant="outline"
            size="sm"
            className="flex items-center space-x-2"
          >
            {isEditMode ? (
              <>
                <Eye className="h-4 w-4" />
                <span>View</span>
              </>
            ) : (
              <>
                <Edit className="h-4 w-4" />
                <span>Edit</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {/* 활동 목표 및 방법 안내 카드 */}
      <Card className="mb-8">
        <CardContent className="space-y-4">
          {/* 활동목표 섹션 */}
          <div>
            <h4 className="font-semibold text-gray-800 mb-2">활동목표</h4>
            <div className="bg-purple-50 p-4 rounded-lg">
              <p className="text-sm text-gray-700 leading-relaxed">
                ① 월간 일정을 통해 학습 목표를 오일별로 분산 배치한다.
              </p>
              <p className="text-sm text-gray-700 leading-relaxed mt-2">
                ② 학습 기간 동안 고려해야 할 사항을 알 수 있다.
              </p>
            </div>
          </div>
          {/* 활동방법 섹션 */}
          <div>
            <h4 className="font-semibold text-gray-800 mb-2">활동방법</h4>
            <div className="bg-pink-50 p-4 rounded-lg">
              <p className="text-sm text-gray-700">
                ① 학습 로드맵을 참고로 월간 일정을 오일별로 분산 배치한다.
              </p>
              <p className="text-sm text-gray-700 mt-2">
                ② 학습 주간에 발생할 일이나 점검해야 할 사항을 나타낸다.
              </p>
              <p className="text-sm text-gray-700 mt-2">
                ③ 기록 후 소감을 적고 의견을 나눈다.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 월간 달력 계획 */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="flex items-center space-x-3">
            <div className="p-2 rounded-lg bg-purple-500 text-white">
              <Calendar className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-semibold">월간 달력 계획</h3>
              <p className="text-sm text-gray-500 font-normal">
                {isEditMode ? (
                  <>
                    <span className="inline-block w-3 h-3 bg-emerald-300 rounded mr-2" />
                    <span className="text-emerald-700 font-medium">에메랄드: 주차별 계획</span>
                    <span className="mx-2">|</span>
                    <span className="inline-block w-3 h-3 bg-blue-500 rounded mr-2" />
                    <span className="text-blue-700 font-medium">파란색: 일일 학습 계획</span>
                    <br />
                    날짜를 클릭하여 계획을 추가하거나 편집하세요
                  </>
                ) : (
                  '모든 계획이 달력에 표시됩니다'
                )}
              </p>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="fullcalendar-container">
            <FullCalendar
              key={`calendar-${data.events.length}-${Date.now()}`}
              plugins={[dayGridPlugin, interactionPlugin]}
              initialView="dayGridMonth"
              events={allEvents()}
              locale="ko"
              dateClick={handleDateClick}
              eventClick={handleEventClick}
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
                  // 완료 상태 확인
                  if (arg.event.backgroundColor === '#22c55e') {
                    classes.push('completed');
                  }
                } else if (arg.event.id.startsWith('daily-plan-')) {
                  classes.push('daily-plan-event');
                } else {
                  classes.push('manual-event');
                }
                
                return classes;
              }}
              eventContent={(arg) => {
                // 주차별 계획의 경우 날짜 왼쪽에 배치
                if (arg.event.id.startsWith('weekly-plan-')) {
                  const weekIndex = arg.event.extendedProps?.weekIndex;
                  return {
                    html: `
                      <div class="weekly-plan-left-badge">
                        <span class="weekly-plan-number">${weekIndex || 1}</span>
                        <div class="weekly-plan-title">${arg.event.title}</div>
                      </div>
                    `
                  };
                }
                
                // 일일 학습 계획의 경우 기본 스타일
                if (arg.event.id.startsWith('daily-plan-')) {
                  return {
                    html: `
                      <div class="daily-plan-content">
                        <div class="daily-plan-icon">📚</div>
                        <div class="daily-plan-title">${arg.event.title}</div>
                      </div>
                    `
                  };
                }
                
                // 기본 이벤트는 기본 렌더링
                return { html: `<div class="default-event">${arg.event.title}</div>` };
              }}
              dayCellDidMount={(arg) => {
                // 해당 날짜에 주차별 계획이 있는지 확인
                const dateStr = arg.date.toISOString().split('T')[0];
                const events = allEvents();
                console.log(`${dateStr} 날짜의 모든 이벤트:`, events.filter(e => e.date === dateStr));
                const weeklyPlanEvent = events.find(event => 
                  event.date === dateStr && event.id.startsWith('weekly-plan-')
                );
                console.log(`${dateStr} 날짜의 주차별 계획:`, weeklyPlanEvent);
                
                const dayNumber = arg.date.getDate();
                
                if (weeklyPlanEvent) {
                  const weeklyTitle = weeklyPlanEvent.extendedProps?.originalTitle || weeklyPlanEvent.title;
                  
                  // 기존 날짜 숫자를 찾아서 수정
                  const dayNumberElement = arg.el.querySelector('.fc-daygrid-day-number');
                  if (dayNumberElement) {
                    const isCompleted = weeklyPlanEvent.extendedProps?.completed || false;
                    const completedClass = isCompleted ? ' completed' : '';
                    dayNumberElement.innerHTML = `
                      <span class="day-number">${dayNumber}일</span>
                      <span class="weekly-plan-prefix${completedClass}" data-weekly-plan-id="${weeklyPlanEvent.id}">[${weeklyTitle}]</span>
                    `;
                  }
                  
                  // setTimeout을 사용해서 DOM이 완전히 렌더링된 후 이벤트 리스너 추가
                  setTimeout(() => {
                    const weeklyPlanElement = arg.el.querySelector('.weekly-plan-prefix');
                    if (weeklyPlanElement) {
                      console.log('이벤트 리스너 추가됨:', weeklyPlanEvent.id);
                      weeklyPlanElement.addEventListener('click', (e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        console.log('주차별 계획 클릭됨:', weeklyPlanEvent.id);
                        
                        const weeklyEvents = Array.isArray(data.events) ? data.events : [];
                        const event = weeklyEvents.find(e => e.id === weeklyPlanEvent.id);
                        console.log('찾은 이벤트:', event);
                        console.log('편집 모드:', isEditMode);
                        
                        if (event) {
                          // 모든 경우에 먼저 상세보기 모달 표시
                          setDetailEvent(event);
                          setIsDetailModalOpen(true);
                        }
                      });
                    }
                  }, 100);
                }
              }}
            />
          </div>
        </CardContent>
      </Card>


      {/* 이벤트 편집 모달 */}
      <Dialog open={isEventModalOpen} onOpenChange={setIsEventModalOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-3">
              {selectedEvent?.id.startsWith('table-event-') ? (
                <>
                  <div className="p-2 rounded-lg bg-emerald-400 text-white">
                    <Calendar className="h-4 w-4" />
                  </div>
                  <div>
                    <span>주차별 계획 편집</span>
                    <p className="text-sm text-gray-500 font-normal">
                      주간 계획표의 내용을 수정합니다
                    </p>
                  </div>
                </>
              ) : selectedEvent?.id.startsWith('weekly-plan-') ? (
                <>
                  <div className="p-2 rounded-lg bg-emerald-400 text-white">
                    <Calendar className="h-4 w-4" />
                  </div>
                  <div>
                    <span>주차별 계획 편집</span>
                    <p className="text-sm text-gray-500 font-normal">
                      연결된 모든 주차의 계획이 함께 수정됩니다
                    </p>
                  </div>
                </>
              ) : selectedEvent?.id.startsWith('daily-plan-') ? (
                <>
                  <div className="p-2 rounded-lg bg-blue-500 text-white">
                    <Calendar className="h-4 w-4" />
                  </div>
                  <div>
                    <span>일일 학습 계획 편집</span>
                    <p className="text-sm text-gray-500 font-normal">
                      일일 학습 계획을 수정합니다
                    </p>
                  </div>
                </>
              ) : selectedEvent ? (
                <>
                  <div className="p-2 rounded-lg bg-purple-500 text-white">
                    <Calendar className="h-4 w-4" />
                  </div>
                  <div>
                    <span>추가 계획 편집</span>
                    <p className="text-sm text-gray-500 font-normal">
                      별도로 추가한 계획을 수정합니다
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div className="p-2 rounded-lg bg-purple-500 text-white">
                    <Calendar className="h-4 w-4" />
                  </div>
                  <div>
                    <span>새 계획 추가</span>
                    <p className="text-sm text-gray-500 font-normal">
                      {new Date(eventDate).toLocaleDateString('ko-KR', { 
                        year: 'numeric', 
                        month: 'long', 
                        day: 'numeric',
                        weekday: 'long'
                      })}
                    </p>
                  </div>
                </>
              )}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {/* 계획 유형 선택 (새 계획일 때만) */}
            {!selectedEvent && (
              <div>
                <Label htmlFor="plan-type">계획 유형</Label>
                <Select value={planType} onValueChange={(value: 'weekly' | 'daily') => setPlanType(value)}>
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="계획 유형을 선택하세요" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="weekly">
                      <div className="flex items-center space-x-2">
                        <span className="inline-block w-3 h-3 bg-emerald-300 rounded" />
                        <span>주차별 계획</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="daily">
                      <div className="flex items-center space-x-2">
                        <span className="inline-block w-3 h-3 bg-blue-500 rounded" />
                        <span>일일 학습 계획</span>
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* 주차별 계획일 때 날짜 범위 설정 */}
            {planType === 'weekly' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="start-date" className="flex items-center space-x-2 mb-2">
                      <Calendar className="h-4 w-4 text-emerald-600" />
                      <span>시작 날짜</span>
                    </Label>
                    <DatePicker
                      value={startDate ? formatDateToString(startDate) : undefined}
                      onChange={(dateStr) => setStartDate(dateStr ? new Date(dateStr) : undefined)}
                      placeholder="시작 날짜 선택"
                    />
                  </div>
                  <div>
                    <Label htmlFor="end-date" className="flex items-center space-x-2 mb-2">
                      <Calendar className="h-4 w-4 text-emerald-600" />
                      <span>종료 날짜</span>
                    </Label>
                    <DatePicker
                      value={endDate ? formatDateToString(endDate) : undefined}
                      onChange={(dateStr) => setEndDate(dateStr ? new Date(dateStr) : undefined)}
                      placeholder="종료 날짜 선택"
                      minDate={startDate ? new Date(startDate.getTime() + 24 * 60 * 60 * 1000) : undefined}
                    />
                  </div>
                </div>
                
                {/* 날짜 범위 안내 */}
                {startDate && endDate && (
                  <div className="p-3 bg-blue-50 rounded-lg text-sm">
                    <p className="text-blue-700 font-medium">
                      📅 {formatDateToString(startDate)} ~ {formatDateToString(endDate)} 기간을 주차별로 나누어 계획이 적용됩니다.
                    </p>
                    <p className="text-blue-600 text-xs mt-1">
                      각 주차별 계획이 부드러운 색깔로 구분되어 달력 맨 위에 표시됩니다.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* 일일 학습 계획일 때 상세 입력 폼 */}
            {planType === 'daily' && (
              <div className="space-y-6">
                {/* 활동목표 및 활동방법 */}
                <div className="p-4 bg-blue-50 rounded-lg space-y-3">
                  <div>
                    <h4 className="font-semibold text-blue-800 mb-2">활동목표</h4>
                    <p className="text-sm text-blue-700">
                      ① 주간 일정 학습 내용을 날짜에 맞추어 분산 배치한다.
                    </p>
                    <p className="text-sm text-blue-700">
                      ② 학습 기간동안 발생할 일이나 고려해야 할 사항을 알 수 있다.
                    </p>
                  </div>
                  <div>
                    <h4 className="font-semibold text-blue-800 mb-2">활동방법</h4>
                    <p className="text-sm text-blue-700">
                      ① 학습 로드맵과 월간 학습 계획을 참고로 일일 학습 계획을 세운다.
                    </p>
                    <p className="text-sm text-blue-700">
                      ② 예습 필기 등 생활학습 양식을 참고여 일일 학습 내용을 작성한다.
                    </p>
                    <p className="text-sm text-blue-700">
                      ③ 과목의 작은 컬럼에 과목을 기록하고 큰 칸에 학습할 주요 작업 간 이해는 학습 당일에 실행 손신을 첨여여 기록한다.
                    </p>
                    <p className="text-sm text-blue-700">
                      ④ 체크란의 위쪽에는 시각 시간을, 아래쪽에는 끝 시간을 기록한다.
                    </p>
                    <p className="text-sm text-blue-700">
                      ⑤ 소감 및 다짐란에는 공부 후 마무리하면서 느낀 다짐, 각오, 소감 등을 기록한다.
                    </p>
                  </div>
                </div>

                {/* 학습 태도 체크박스 */}
                <div>
                  <Label className="text-base font-semibold mb-4 block">학습태도</Label>
                  <div className="grid grid-cols-3 gap-4">
                    {[
                      { key: 'preview' as keyof LearningAttitude, label: '예습', color: 'bg-blue-50 border-blue-200 text-blue-800' },
                      { key: 'note' as keyof LearningAttitude, label: '필기', color: 'bg-green-50 border-green-200 text-green-800' },
                      { key: 'review' as keyof LearningAttitude, label: '복습', color: 'bg-purple-50 border-purple-200 text-purple-800' },
                      { key: 'understand' as keyof LearningAttitude, label: '이해', color: 'bg-yellow-50 border-yellow-200 text-yellow-800' },
                      { key: 'remember' as keyof LearningAttitude, label: '기억', color: 'bg-pink-50 border-pink-200 text-pink-800' },
                      { key: 'media' as keyof LearningAttitude, label: '미디어', color: 'bg-indigo-50 border-indigo-200 text-indigo-800' },
                    ].map(({ key, label, color }) => (
                      <div key={key} className={`p-4 rounded-lg border-2 ${color} transition-all duration-200 hover:shadow-md`}>
                        {/* 시작 시간 */}
                        <div className="mb-3">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setSelectedTimeField({ attitude: key, type: 'startTime' });
                              setIsTimeModalOpen(true);
                            }}
                            className="w-full h-8 text-xs bg-white/50 hover:bg-white"
                          >
                            <Clock className="h-3 w-3 mr-1" />
                            {learningAttitude[key].startTime || '시작시간'}
                          </Button>
                        </div>

                        {/* 체크박스와 라벨 */}
                        <div className="flex items-center justify-center mb-3">
                          <input
                            type="checkbox"
                            id={key}
                            checked={learningAttitude[key].checked}
                            onChange={(e) => setLearningAttitude(prev => ({
                              ...prev,
                              [key]: { ...prev[key], checked: e.target.checked }
                            }))}
                            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded mr-2"
                          />
                          <label htmlFor={key} className="text-sm font-semibold">
                            {label}
                          </label>
                        </div>

                        {/* 종료 시간 */}
                        <div>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setSelectedTimeField({ attitude: key, type: 'endTime' });
                              setIsTimeModalOpen(true);
                            }}
                            className="w-full h-8 text-xs bg-white/50 hover:bg-white"
                          >
                            <Clock className="h-3 w-3 mr-1" />
                            {learningAttitude[key].endTime || '종료시간'}
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 과목별 학습 내용 */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <Label className="text-base font-semibold">과목별 학습 내용</Label>
                    <Button
                      type="button"
                      onClick={() => setSubjectContents(prev => [
                        ...prev,
                        { id: `subject-${Date.now()}-${Math.random()}`, subject: '', content: '' }
                      ])}
                      variant="outline"
                      size="sm"
                    >
                      과목 추가
                    </Button>
                  </div>
                  
                  <div className="space-y-3">
                    {subjectContents.map((item, index) => (
                      <div key={item.id} className="grid grid-cols-3 gap-3 p-3 bg-gray-50 rounded-lg">
                        <div>
                          <Label className="text-xs text-gray-600">과목</Label>
                          <Input
                            value={item.subject}
                            onChange={(e) => setSubjectContents(prev => 
                              prev.map(sub => sub.id === item.id ? { ...sub, subject: e.target.value } : sub)
                            )}
                            placeholder="과목명"
                            className="mt-1"
                          />
                        </div>
                        <div className="col-span-2">
                          <div className="flex items-center justify-between">
                            <Label className="text-xs text-gray-600">내용</Label>
                            {subjectContents.length > 1 && (
                              <Button
                                type="button"
                                onClick={() => setSubjectContents(prev => 
                                  prev.filter(sub => sub.id !== item.id)
                                )}
                                variant="ghost"
                                size="sm"
                                className="text-red-600 hover:text-red-700 p-1 h-6"
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            )}
                          </div>
                          <Input
                            value={item.content}
                            onChange={(e) => setSubjectContents(prev => 
                              prev.map(sub => sub.id === item.id ? { ...sub, content: e.target.value } : sub)
                            )}
                            placeholder="학습 내용"
                            className="mt-1"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 소감 및 다짐 */}
                <div>
                  <Label htmlFor="meta-info" className="text-base font-semibold">소감 및 다짐</Label>
                  <Textarea
                    id="meta-info"
                    value={metaInfo}
                    onChange={(e) => setMetaInfo(e.target.value)}
                    placeholder="공부 후 마무리하면서 느낀 다짐, 각오, 소감 등을 기록하세요"
                    className="mt-2"
                    rows={3}
                  />
                </div>
              </div>
            )}


            {/* 주차별 계획 편집 시 완료/미완료 점검 */}
            {isCheckMode && (selectedEvent?.id.startsWith('table-event-') || selectedEvent?.id.startsWith('weekly-plan-')) && (
              <div>
                <Label>완료 상태 점검</Label>
                <div className="mt-2 p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">이 계획을 완료했나요?</span>
                    {(() => {
                      // 기간 계획의 경우 이벤트 자체에 완료 상태 저장
                      const isCompleted = selectedEvent?.backgroundColor === '#22c55e'; // 완료된 경우 초록색
                      
                      return (
                        <Button
                          onClick={() => {
                            // 완료 상태 토글 - 그룹 전체에 적용
                            const planGroup = selectedEvent?.extendedProps?.planGroup;
                            
                            setData(prev => {
                              const currentEvents = Array.isArray(prev.events) ? prev.events : [];
                              return {
                                ...prev,
                                events: currentEvents.map(event => {
                                  // 주차별 계획 그룹인 경우 전체 그룹에 적용
                                  if (planGroup && event.extendedProps?.planGroup === planGroup) {
                                    return {
                                      ...event,
                                      backgroundColor: isCompleted ? '#06b6d4' : '#22c55e',
                                      borderColor: isCompleted ? '#0891b2' : '#16a34a',
                                      extendedProps: {
                                        ...event.extendedProps,
                                        completed: !isCompleted
                                      }
                                    };
                                  }
                                  // 개별 이벤트인 경우 해당 이벤트만
                                  else if (event.id === selectedEvent?.id) {
                                    return {
                                      ...event,
                                      backgroundColor: isCompleted ? '#06b6d4' : '#22c55e',
                                      borderColor: isCompleted ? '#0891b2' : '#16a34a',
                                      extendedProps: {
                                        ...event.extendedProps,
                                        completed: !isCompleted
                                      }
                                    };
                                  }
                                  return event;
                                })
                              };
                            });
                            
                            // 선택된 이벤트 상태도 업데이트
                            if (selectedEvent) {
                              setSelectedEvent({
                                ...selectedEvent,
                                backgroundColor: isCompleted ? '#06b6d4' : '#22c55e',
                                borderColor: isCompleted ? '#0891b2' : '#16a34a'
                              });
                            }
                            
                            // 그룹 전체 완료 시 메시지
                            if (planGroup) {
                              toast.success(isCompleted ? '연결된 주차별 계획을 미완료로 변경했습니다.' : '연결된 주차별 계획을 모두 완료로 표시했습니다.');
                            }
                          }}
                          variant="ghost"
                          size="sm"
                          className={`p-2 ${
                            isCompleted 
                              ? 'text-green-600 hover:text-green-700' 
                              : 'text-gray-400 hover:text-green-600'
                          }`}
                        >
                          <CheckCircle className={`h-6 w-6 ${isCompleted ? 'fill-current' : ''}`} />
                          <span className="ml-2 text-sm">
                            {isCompleted ? '완료됨' : '미완료'}
                          </span>
                        </Button>
                      );
                    })()}
                  </div>
                </div>
              </div>
            )}

            {/* 계획 내용 입력 (주차별 계획일 때만) */}
            {(planType === 'weekly' || selectedEvent?.id.startsWith('weekly-plan-')) && (
              <div>
                <Label htmlFor="event-title">계획 내용</Label>
                <Input
                  id="event-title"
                  value={eventTitle}
                  onChange={(e) => setEventTitle(e.target.value)}
                  placeholder="주차별 계획 내용을 입력하세요"
                  className="mt-1"
                />
              </div>
            )}

            {/* 계획 유형 안내 */}
            <div className="p-3 bg-gray-50 rounded-lg text-sm">
              <div className="flex items-center space-x-2 mb-2">
                <span className="inline-block w-3 h-3 bg-emerald-300 rounded" />
                <span className="font-medium text-emerald-700">주차별 계획</span>
                <span className="text-gray-600">: 날짜 범위를 주차별로 나누어 관리하는 계획</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="inline-block w-3 h-3 bg-blue-500 rounded" />
                <span className="font-medium text-blue-700">일일 학습 계획</span>
                <span className="text-gray-600">: 학습태도, 과목별 내용, 소감 및 다짐을 포함한 상세 계획</span>
              </div>
            </div>

            <div className="flex justify-between space-x-2">
              {selectedEvent && (
                <Button
                  onClick={handleDeleteEvent}
                  variant="destructive"
                  className="flex items-center space-x-2"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>삭제</span>
                </Button>
              )}
              <div className="flex space-x-2 ml-auto">
                <Button
                  onClick={() => setIsEventModalOpen(false)}
                  variant="outline"
                >
                  취소
                </Button>
                <Button
                  onClick={handleSaveEvent}
                  className={
                    selectedEvent?.id.startsWith('table-event-') || selectedEvent?.id.startsWith('weekly-plan-') || planType === 'weekly'
                      ? "bg-emerald-500 hover:bg-emerald-600"
                      : "bg-blue-600 hover:bg-blue-700"
                  }
                >
                  저장
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* 시간 선택 모달 */}
      <TimeSelectionModal
        isOpen={isTimeModalOpen}
        onClose={() => {
          setIsTimeModalOpen(false);
          setSelectedTimeField(null);
        }}
        onSave={(time: string) => {
          if (selectedTimeField) {
            setLearningAttitude(prev => ({
              ...prev,
              [selectedTimeField.attitude]: {
                ...prev[selectedTimeField.attitude],
                [selectedTimeField.type]: time
              }
            }));
          }
        }}
        currentTime={selectedTimeField ? learningAttitude[selectedTimeField.attitude][selectedTimeField.type] : ''}
      />

      {/* 상세보기 모달 */}
      <Dialog open={isDetailModalOpen} onOpenChange={setIsDetailModalOpen}>
        <DialogContent className="sm:max-w-[500px] max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              {detailEvent?.id.startsWith('weekly-plan-') ? (
                <>
                  <div className="w-4 h-4 rounded bg-emerald-500"></div>
                  <span>주차별 계획</span>
                </>
              ) : detailEvent?.id.startsWith('daily-plan-') ? (
                <>
                  <div className="w-4 h-4 rounded bg-blue-500"></div>
                  <span>일일 학습 계획</span>
                </>
              ) : (
                <span>계획 상세 정보</span>
              )}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {/* 제목 */}
            <div>
              <h3 className="font-semibold text-gray-800 mb-2">계획 제목</h3>
              <p className="text-gray-600">
                {detailEvent?.extendedProps?.originalTitle || detailEvent?.title || '제목 없음'}
              </p>
            </div>

            {/* 날짜 */}
            <div>
              <h3 className="font-semibold text-gray-800 mb-2">날짜</h3>
              <p className="text-gray-600">{detailEvent?.date}</p>
            </div>

            {/* 주차별 계획 상세 정보 */}
            {detailEvent?.id.startsWith('weekly-plan-') && (
              <div>
                <h3 className="font-semibold text-gray-800 mb-2">기간</h3>
                <p className="text-gray-600">
                  {detailEvent?.extendedProps?.startDate && detailEvent?.extendedProps?.endDate
                    ? `${new Date(detailEvent.extendedProps.startDate).toLocaleDateString()} - ${new Date(detailEvent.extendedProps.endDate).toLocaleDateString()}`
                    : '기간 정보 없음'
                  }
                </p>
                <div className="mt-2">
                  <span className={`inline-block px-2 py-1 rounded text-xs font-medium ${
                    detailEvent?.extendedProps?.completed 
                      ? 'bg-purple-100 text-purple-800' 
                      : 'bg-emerald-100 text-emerald-800'
                  }`}>
                    {detailEvent?.extendedProps?.completed ? '완료됨' : '진행중'}
                  </span>
                </div>
              </div>
            )}

            {/* 일일 학습 계획 상세 정보 */}
            {detailEvent?.id.startsWith('daily-plan-') && detailEvent?.dailyPlan && (
              <div className="space-y-4">
                {/* 학습 태도별 시간 */}
                <div>
                  <h3 className="font-semibold text-gray-800 mb-2">학습 태도별 계획</h3>
                  <div className="grid grid-cols-2 gap-2">
                    {Object.entries(detailEvent.dailyPlan.attitude).map(([key, value]) => {
                      const labels = {
                        preview: '예습',
                        note: '필기',
                        review: '복습',
                        understand: '이해',
                        remember: '기억',
                        media: '미디어'
                      };
                      
                      if (!value.checked) return null;
                      
                      return (
                        <div key={key} className="bg-blue-50 p-2 rounded">
                          <div className="text-sm font-medium text-blue-800">
                            {labels[key as keyof typeof labels]}
                          </div>
                          <div className="text-xs text-blue-600">
                            {value.startTime && value.endTime 
                              ? `${value.startTime} - ${value.endTime}`
                              : '시간 미설정'
                            }
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 과목별 내용 */}
                {detailEvent.dailyPlan.subjects && detailEvent.dailyPlan.subjects.length > 0 && (
                  <div>
                    <h3 className="font-semibold text-gray-800 mb-2">과목별 내용</h3>
                    <div className="space-y-2">
                      {detailEvent.dailyPlan.subjects.map((subject, index) => (
                        <div key={index} className="bg-gray-50 p-3 rounded">
                          <div className="font-medium text-gray-800">{subject.subject}</div>
                          <div className="text-sm text-gray-600 mt-1">{subject.content}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 소감 및 다짐 */}
                {detailEvent.dailyPlan.meta && (
                  <div>
                    <h3 className="font-semibold text-gray-800 mb-2">소감 및 다짐</h3>
                    <p className="text-gray-600 bg-gray-50 p-3 rounded">{detailEvent.dailyPlan.meta}</p>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex justify-end space-x-2 pt-4 border-t">
            <Button variant="outline" onClick={() => setIsDetailModalOpen(false)}>
              닫기
            </Button>
            {isEditMode && (
              <Button 
                onClick={() => {
                  setIsDetailModalOpen(false);
                  if (detailEvent) {
                    if (detailEvent.id.startsWith('weekly-plan-')) {
                      // 주차별 계획 편집
                      setSelectedEvent(detailEvent);
                      setEventTitle(detailEvent.extendedProps?.originalTitle || detailEvent.title);
                      setEventDescription(detailEvent.description || '');
                      setEventDate(detailEvent.date);
                      setPlanType('weekly');
                      setIsCheckMode(true);
                      
                      const groupStartDate = detailEvent.extendedProps?.startDate;
                      const groupEndDate = detailEvent.extendedProps?.endDate;
                      if (groupStartDate) {
                        setStartDate(new Date(groupStartDate));
                      }
                      if (groupEndDate) {
                        setEndDate(new Date(groupEndDate));
                      }
                    } else if (detailEvent.id.startsWith('daily-plan-')) {
                      // 일일 학습 계획 편집
                      setSelectedEvent(detailEvent);
                      setEventTitle('');
                      setEventDescription('');
                      setEventDate(detailEvent.date);
                      setPlanType('daily');
                      
                      if (detailEvent.dailyPlan) {
                        console.log('일일 학습 계획 편집 데이터 로드:', detailEvent.dailyPlan);
                        setLearningAttitude(detailEvent.dailyPlan.attitude);
                        setSubjectContents(detailEvent.dailyPlan.subjects || []);
                        setMetaInfo(detailEvent.dailyPlan.meta || '');
                        console.log('데이터 로드 완료');
                      } else {
                        console.log('일일 학습 계획 데이터가 없음:', detailEvent);
                      }
                    }
                    setIsEventModalOpen(true);
                  }
                }}
                className="bg-blue-600 hover:bg-blue-700"
              >
                편집
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* 페이지 하단 네비게이션 버튼들 */}
      <div className="flex justify-between items-center mt-8">
        {/* 이전 버튼 */}
        <Button 
          onClick={() => router.push('/learning-roadmap')}
          variant="outline"
          className="flex items-center space-x-2 px-6 py-3 text-base font-medium"
        >
          <ArrowLeft className="h-5 w-5" />
          <span>학습 로드맵</span>
        </Button>

        {/* 저장 및 다음 버튼 */}
        <div className="flex items-center space-x-4">
          {isEditMode ? (
            <Button 
              onClick={handleSave}
              className="flex items-center space-x-2 bg-purple-600 hover:bg-purple-700 px-8 py-3 text-base font-medium"
            >
              <Save className="h-5 w-5" />
              <span>월간 계획 저장하기</span>
            </Button>
          ) : (
            <Button 
              onClick={() => toast.info('다음 단계는 준비 중입니다.')}
              className="flex items-center space-x-2 bg-green-600 hover:bg-green-700 px-8 py-3 text-base font-medium"
            >
              <span>다음 단계</span>
              <ArrowRight className="h-5 w-5" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}