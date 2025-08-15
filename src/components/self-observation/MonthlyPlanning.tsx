'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { flushSync } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { 
  Calendar,
  RotateCcw,
  Sparkles,
  Save,
  CheckCircle
} from 'lucide-react';
import TimeSelectionModal from './components/TimeSelectionModal';
import EventEditModal from './components/EventEditModal';
import { toast } from 'sonner';
import { monthlyPlansApi, weeklyPlanRowsApi, aiApi } from '@/lib/api/time-management';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';
import { EventClickArg } from '@fullcalendar/core';
import type { DateClickArg } from '@fullcalendar/interaction';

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
  extendedProps?: {
    dailyPlan?: DailyStudyPlan;
    [key: string]: any;
  };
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

interface MonthlyPlanningProps {
  onDataChange?: (data: any) => void;
  sessionData?: any;
  sessionId?: string;
  onManualSave?: () => Promise<void>;
  hasPendingChanges?: boolean;
  isAutoSaving?: boolean;
}

export default function MonthlyPlanning({ 
  onDataChange,
  sessionData,
  sessionId,
  onManualSave,
  hasPendingChanges = false,
  isAutoSaving = false
}: MonthlyPlanningProps = {}) {
  // 항상 Edit 모드로 고정 (unified-time-management에서는 상위에서 Edit/View 관리)
  const isEditMode = true;
  
  // 전체 데이터 상태
  const [data, setData] = useState<MonthlyPlanningData>(DEFAULT_DATA);
  
  // 로딩 상태
  const [isLoading, setIsLoading] = useState(true);
  
  // 수동 저장 상태
  const [isSaving, setIsSaving] = useState(false);
  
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
  
  // 편집 모달 자동 열기를 위한 상태
  const [shouldOpenEditModal, setShouldOpenEditModal] = useState(false);

  // shouldOpenEditModal이 true가 되면 편집 모달 자동 열기
  useEffect(() => {
    if (shouldOpenEditModal) {
      setIsEventModalOpen(true);
      setShouldOpenEditModal(false);
    }
  }, [shouldOpenEditModal]);

  // 주차별 계획 클릭 핸들러를 전역으로 등록
  useEffect(() => {
    (window as any).handleWeeklyPlanClick = (eventId: string) => {
      const events = Array.isArray(data.events) ? data.events : [];
      const event = events.find(e => e.id === eventId);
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

  // 데이터베이스에서 데이터 로드
  useEffect(() => {
    loadDataFromAPI();
  }, []);

  // 데이터 변경 시 부모 컴포넌트에게 알림
  useEffect(() => {
    if (onDataChange && !isLoading) {
      const dataToSend = {
        selectedMonth: '', // 현재 사용하지 않음
        events: data.events || [],
        dailyPlans: data.weeklyPlans || []
      };
      onDataChange(dataToSend);
    }
  }, [data, onDataChange, isLoading]);

  /**
   * API에서 데이터 로드
   */
  const loadDataFromAPI = async () => {
    try {
      setIsLoading(true);
      
      // 월간 계획과 주간 계획 행을 병렬로 로드
      const [monthlyPlans, weeklyPlanRows] = await Promise.all([
        monthlyPlansApi.getAll({ sessionId }),
        weeklyPlanRowsApi.getAll(sessionId)
      ]);


      // API 데이터를 프론트엔드 형식으로 변환하고 주차별 계획 그룹 재구성
      const events: MonthlyPlanEvent[] = monthlyPlans.map(plan => {
        // description에서 extendedProps 복원 시도
        let extendedProps = {};
        let originalDescription = plan.description || '';
        
        try {
          const parsedDescription = JSON.parse(plan.description || '{}');
          if (parsedDescription.originalDescription !== undefined && parsedDescription.extendedProps) {
            originalDescription = parsedDescription.originalDescription;
            extendedProps = parsedDescription.extendedProps;
          }
        } catch (error) {
          // JSON 파싱 실패 시 원본 description 사용
          originalDescription = plan.description || '';
        }
        
        const baseEvent = {
          id: plan.id,
          title: plan.title,
          date: typeof plan.date === 'string' ? plan.date.split('T')[0] : plan.date.toISOString().split('T')[0], // ISO 날짜를 YYYY-MM-DD 형식으로
          description: originalDescription,
          backgroundColor: plan.backgroundColor || '#3b82f6',
          borderColor: plan.borderColor || '#2563eb',
          ...(Object.keys(extendedProps).length > 0 && { extendedProps }),
          dailyPlan: plan.dailyStudyPlan ? {
            attitude: {
              preview: { checked: false, startTime: '', endTime: '' },
              note: { checked: false, startTime: '', endTime: '' },
              review: { checked: false, startTime: '', endTime: '' },
              understand: { checked: false, startTime: '', endTime: '' },
              remember: { checked: false, startTime: '', endTime: '' },
              media: { checked: false, startTime: '', endTime: '' }
            },
            subjects: plan.dailyStudyPlan.subjectContents?.map(sc => ({
              id: sc.id,
              subject: sc.subject,
              content: sc.content
            })) || [],
            meta: plan.dailyStudyPlan.meta || ''
          } : undefined
        };

        return baseEvent;
      });

      // 주차별 계획 그룹 재구성
      const weeklyPlanGroups = new Map<string, { events: any[], startDate: string, endDate: string }>();
      
      events.forEach(event => {
        // 주차별 계획 ID 패턴: weekly-plan-{groupId}-{weekIndex}-{date}
        if (event.id.includes('weekly-plan-')) {
          const idParts = event.id.split('-');
          if (idParts.length >= 5) {
            const groupId = `${idParts[2]}-${idParts[3]}`;
            const planGroup = `weekly-group-${groupId}`;
            
            if (!weeklyPlanGroups.has(planGroup)) {
              weeklyPlanGroups.set(planGroup, { events: [], startDate: event.date, endDate: event.date });
            }
            
            const group = weeklyPlanGroups.get(planGroup)!;
            group.events.push(event);
            
            // 시작일과 종료일 업데이트
            if (event.date < group.startDate) group.startDate = event.date;
            if (event.date > group.endDate) group.endDate = event.date;
          }
        }
      });

      // extendedProps 추가
      events.forEach(event => {
        if (event.id.includes('weekly-plan-')) {
          const idParts = event.id.split('-');
          if (idParts.length >= 5) {
            const groupId = `${idParts[2]}-${idParts[3]}`;
            const planGroup = `weekly-group-${groupId}`;
            const weekIndex = parseInt(idParts[4]) || 1;
            
            const group = weeklyPlanGroups.get(planGroup);
            if (group) {
              (event as any).extendedProps = {
                weekIndex,
                isWeeklyPlan: true,
                planGroup,
                originalTitle: event.title,
                startDate: group.startDate,
                endDate: group.endDate
              };
            }
          }
        }
      });

      // 월간 계획 관련 데이터만 필터링 (다른 모듈의 데이터 제외)
      const filteredWeeklyPlanRows = weeklyPlanRows.filter(row => {
        // 다른 모듈의 weekLabel 제외
        const excludePrefixes = ['ROADMAP_', 'STRATEGY_', 'SO_', 'SELF_OBS_', 'FIX_'];
        const excludeExact = ['PROJECT_PLAN', 'TEST_POST', 'NEXT_TIME', 'NET_TIME'];
        const excludePatterns = ['TIME', 'TEST', 'PROJECT']; // 패턴 기반 제외
        
        return !excludePrefixes.some(prefix => row.weekLabel.startsWith(prefix)) &&
               !excludeExact.includes(row.weekLabel) &&
               !excludePatterns.some(pattern => row.weekLabel.includes(pattern));
      });


      const weeklyPlans: WeeklyPlanRow[] = filteredWeeklyPlanRows.length > 0 
        ? filteredWeeklyPlanRows.map(row => ({
            id: row.id,
            weekLabel: row.weekLabel,
            startDate: row.startDate ? new Date(row.startDate).toISOString().split('T')[0] : undefined,
            endDate: row.endDate ? new Date(row.endDate).toISOString().split('T')[0] : undefined,
            monday: row.monday || '',
            tuesday: row.tuesday || '',
            wednesday: row.wednesday || '',
            thursday: row.thursday || '',
            friday: row.friday || '',
            saturday: row.saturday || '',
            sunday: row.sunday || '',
            mondayCompleted: row.mondayCompleted || false,
            tuesdayCompleted: row.tuesdayCompleted || false,
            wednesdayCompleted: row.wednesdayCompleted || false,
            thursdayCompleted: row.thursdayCompleted || false,
            fridayCompleted: row.fridayCompleted || false,
            saturdayCompleted: row.saturdayCompleted || false,
            sundayCompleted: row.sundayCompleted || false
          }))
        : DEFAULT_DATA.weeklyPlans;

      setData({ events, weeklyPlans });
      
    } catch (error) {
      console.error('월간 계획 데이터 로드 실패:', error);
      toast.error('월간 계획을 불러오는데 실패했습니다.');
      // 실패 시 기본 데이터 사용
      setData(DEFAULT_DATA);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * 수동 저장 함수
   */
  const handleManualSave = async () => {
    if (!onManualSave) return;
    
    setIsSaving(true);
    try {
      await onManualSave();
      toast.success('월간 계획이 저장되었습니다!');
    } catch (error) {
      console.error('수동 저장 실패:', error);
      toast.error('저장에 실패했습니다.');
    } finally {
      setIsSaving(false);
    }
  };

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
    
    // 주차별 계획의 색상을 강제로 에메랄드로 변경
    const processedEvents = [...manualEvents, ...tableEvents].map(event => {
      if (event.id.includes('weekly-plan-') || event.id.includes('table-event-') || 
          event.description?.includes('주차 계획') || event.title?.includes('[') || 
          event.extendedProps?.isWeeklyPlan) {
        return {
          ...event,
          backgroundColor: '#10b981',
          borderColor: '#059669',
          color: 'white'
        };
      }
      return event;
    });
    
    return processedEvents;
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
      return; // 주차별 계획 클릭이면 날짜 클릭 이벤트 무시
    }
    
    const selectedDate = clickInfo.dateStr;
    
    // 기존 이벤트 확인 로직은 현재 사용되지 않지만 향후 확장을 위해 유지
    
    // 편집 모달이 열려있지 않을 때만 새 계획 추가 모드로 처리
    if (!isEventModalOpen) {
      setEventDate(selectedDate);
      setEventTitle('');
      setEventDescription('');
      setSelectedEvent(null);
      setPlanType('daily');
      // 주차별 계획 시작 날짜를 클릭한 날짜로 설정
      setStartDate(new Date(selectedDate));
      setEndDate(undefined);
      setIsCheckMode(false);
      
      // 새 계획 추가 모달 열기
      setIsEventModalOpen(true);
    }
  }, [isEditMode, isEventModalOpen]);

  /**
   * 이벤트 클릭 시 편집
   */
  const handleEventClick = useCallback(async (clickInfo: EventClickArg) => {
    const eventId = clickInfo.event.id;
    const allEventsData = Array.isArray(data.events) ? data.events : [];
    const clickedEvent = allEventsData.find(e => e.id === eventId);
    
    // FullCalendar 이벤트 객체의 속성들을 포함하여 detailEvent 생성
    const fullEventData = clickedEvent ? {
      ...clickedEvent,
      extendedProps: clickInfo.event.extendedProps,
      dailyPlan: (clickInfo.event as any).dailyPlan || clickedEvent.dailyPlan
    } : null;
    
    // 일일 학습 계획의 경우 data.events에서 dailyPlan 찾아서 추가
    if (fullEventData && fullEventData.description === '일일 학습 계획' && !fullEventData.dailyPlan) {
      // data.events에서 같은 ID를 가진 이벤트의 dailyPlan 사용
      const originalEvent = allEventsData.find(e => e.id === eventId);
      if (originalEvent && originalEvent.dailyPlan) {
        fullEventData.dailyPlan = originalEvent.dailyPlan;
      }
    }
    
    // 주차별 계획인 경우 편집을 위해 상태 설정
    if (clickedEvent && (clickedEvent.id.startsWith('weekly-plan-') || 
        clickedEvent.id.startsWith('table-event-') ||
        clickedEvent.extendedProps?.isWeeklyPlan ||
        clickedEvent.description?.includes('주차 계획'))) {
      setSelectedEvent(clickedEvent);
      setEventTitle(clickedEvent.extendedProps?.originalTitle || clickedEvent.title);
      setEventDescription(clickedEvent.extendedProps?.originalDescription || clickedEvent.description || '');
      setEventDate(clickedEvent.date);
      setIsCheckMode(true);
      setPlanType('weekly');
      
      // 그룹의 날짜 범위 로드
      let groupStartDate = clickedEvent.extendedProps?.startDate;
      let groupEndDate = clickedEvent.extendedProps?.endDate;
      
      // extendedProps에 날짜가 없으면 description에서 추출
      if (!groupStartDate || !groupEndDate) {
        const description = clickedEvent.description || '';
        // "1주차 계획 (2025-08-13 ~ 2025-08-23)" 형식에서 날짜 추출
        const dateMatch = description.match(/\((\d{4}-\d{2}-\d{2})\s*~\s*(\d{4}-\d{2}-\d{2})\)/);
        if (dateMatch) {
          groupStartDate = dateMatch[1];
          groupEndDate = dateMatch[2];
        }
      }
      
      if (groupStartDate) {
        setStartDate(new Date(groupStartDate));
      }
      if (groupEndDate) {
        setEndDate(new Date(groupEndDate));
      }
    }
    
    // Edit 모드일 때는 바로 편집 모달 열기, View 모드일 때는 상세보기 모달 열기
    if (fullEventData) {
      if (isEditMode) {
        // Edit 모드: 바로 편집 모달 열기
        if (fullEventData.id.startsWith('weekly-plan-') || 
            fullEventData.id.startsWith('table-event-') ||
            fullEventData.extendedProps?.isWeeklyPlan || 
            fullEventData.description?.includes('주차 계획') ||
            fullEventData.title?.includes('[')) {
          // 주차별 계획 편집
          flushSync(() => {
            setSelectedEvent(fullEventData);
            setEventTitle(fullEventData.extendedProps?.originalTitle || fullEventData.title);
            setEventDescription(fullEventData.extendedProps?.originalDescription || fullEventData.description || '');
            setEventDate(fullEventData.date);
            setPlanType('weekly');
            setIsCheckMode(false);
            
            // 시작일과 종료일 설정
            let groupStartDate = fullEventData.extendedProps?.startDate;
            let groupEndDate = fullEventData.extendedProps?.endDate;
            
            // extendedProps에 날짜가 없으면 description에서 추출
            if (!groupStartDate || !groupEndDate) {
              const description = fullEventData.description || '';
              const dateMatch = description.match(/\((\d{4}-\d{2}-\d{2})\s*~\s*(\d{4}-\d{2}-\d{2})\)/);
              if (dateMatch) {
                groupStartDate = dateMatch[1];
                groupEndDate = dateMatch[2];
              }
            }
            
            if (groupStartDate) {
              setStartDate(new Date(groupStartDate));
            } else {
              setStartDate(undefined);
            }
            if (groupEndDate) {
              setEndDate(new Date(groupEndDate));
            } else {
              setEndDate(undefined);
            }
            
            // 일일 학습 계획 상태 초기화
            setLearningAttitude({
              preview: { checked: false, startTime: '', endTime: '' },
              note: { checked: false, startTime: '', endTime: '' },
              review: { checked: false, startTime: '', endTime: '' },
              understand: { checked: false, startTime: '', endTime: '' },
              remember: { checked: false, startTime: '', endTime: '' },
              media: { checked: false, startTime: '', endTime: '' }
            });
            setSubjectContents([]);
            setMetaInfo('');
          });
          setIsEventModalOpen(true);
        } else if ((fullEventData.dailyPlan || fullEventData.description === '일일 학습 계획' || 
                   fullEventData.id.startsWith('daily-plan-')) && 
                   !fullEventData.id.startsWith('weekly-plan-') && 
                   !fullEventData.id.startsWith('table-event-')) {
          // 일일 학습 계획 편집
          flushSync(() => {
            setSelectedEvent(fullEventData);
            setEventTitle(fullEventData.title);
            setEventDescription(fullEventData.description || '');
            setEventDate(fullEventData.date);
            setPlanType('daily');
            setIsCheckMode(false);
            setStartDate(undefined);
            setEndDate(undefined);
            
            // 기존 일일 학습 계획 데이터 로드
            if (fullEventData.dailyPlan?.attitude) {
              setLearningAttitude(fullEventData.dailyPlan.attitude);
            }
            if (fullEventData.dailyPlan?.subjects) {
              setSubjectContents(fullEventData.dailyPlan.subjects);
            }
            if (fullEventData.dailyPlan?.meta) {
              setMetaInfo(fullEventData.dailyPlan.meta);
            }
          });
          setIsEventModalOpen(true);
        } else {
          // 기타 계획 편집
          flushSync(() => {
            setSelectedEvent(fullEventData);
            setEventTitle(fullEventData.title);
            setEventDescription(fullEventData.description || '');
            setEventDate(fullEventData.date);
            setPlanType('daily'); // 기타 계획은 daily로 설정
            setIsCheckMode(false);
            setStartDate(undefined);
            setEndDate(undefined);
            
            // 일일 학습 계획 상태 초기화
            setLearningAttitude({
              preview: { checked: false, startTime: '', endTime: '' },
              note: { checked: false, startTime: '', endTime: '' },
              review: { checked: false, startTime: '', endTime: '' },
              understand: { checked: false, startTime: '', endTime: '' },
              remember: { checked: false, startTime: '', endTime: '' },
              media: { checked: false, startTime: '', endTime: '' }
            });
            setSubjectContents([]);
            setMetaInfo('');
          });
          setIsEventModalOpen(true);
        }
      } else {
        // View 모드: 상세보기 모달 열기
        setDetailEvent(fullEventData);
        setIsDetailModalOpen(true);
      }
    }
    
    // 테이블에서 온 이벤트인지 확인 ([1주차] 수학 학습 같은 이벤트)
    if (eventId.startsWith('table-event-')) {
      // 테이블 이벤트도 편집 가능하게 수정
      const tableEvents = convertTableToCalendarEvents();
      const tableEvent = tableEvents.find(e => e.id === eventId);
      
      if (tableEvent) {
        // 테이블 이벤트의 경우 제목에서 실제 내용 추출
        const titleMatch = tableEvent.title.match(/\[.*?\] (.+)/);
        const actualTitle = titleMatch ? titleMatch[1] : tableEvent.title;
        
        flushSync(() => {
          setSelectedEvent(tableEvent);
          setEventTitle(actualTitle || tableEvent.title);
          setEventDescription(tableEvent.description || '');
          setEventDate(tableEvent.date);
          setPlanType('weekly'); // 테이블 이벤트는 주차별 계획으로 처리
          setIsCheckMode(false);
          setStartDate(undefined);
          setEndDate(undefined);
          
          // 일일 학습 계획 상태 초기화
          setLearningAttitude({
            preview: { checked: false, startTime: '', endTime: '' },
            note: { checked: false, startTime: '', endTime: '' },
            review: { checked: false, startTime: '', endTime: '' },
            understand: { checked: false, startTime: '', endTime: '' },
            remember: { checked: false, startTime: '', endTime: '' },
            media: { checked: false, startTime: '', endTime: '' }
          });
          setSubjectContents([]);
          setMetaInfo('');
        });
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
        
        // 그룹의 원본 제목과 내용 로드
        const originalTitle = event.extendedProps?.originalTitle;
        const originalDescription = event.extendedProps?.originalDescription;
        
        if (originalTitle) {
          setEventTitle(originalTitle);
        } else {
          setEventTitle(event.title);
        }
        
        if (originalDescription) {
          setEventDescription(originalDescription);
        } else {
          setEventDescription(event.description || '');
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
  const handleSaveEvent = useCallback(async () => {
    // 주차별 계획의 경우 eventTitle과 날짜 범위 필요
    if (planType === 'weekly' && (!eventTitle.trim() || !startDate || !endDate)) {
      toast.error('주차별 계획은 제목과 날짜 범위가 필요합니다.');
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
    } else if (selectedEvent?.extendedProps?.isWeeklyPlan || 
               selectedEvent?.id.startsWith('weekly-plan-') ||
               selectedEvent?.description?.includes('주차 계획')) {
      // 기존 주차별 계획 그룹 전체 수정
      const planGroup = selectedEvent.extendedProps?.planGroup;
      if (planGroup) {
        try {
          // 같은 그룹의 모든 이벤트를 찾아서 DB에서 업데이트
          const currentEvents = Array.isArray(data.events) ? data.events : [];
          const groupEvents = currentEvents.filter(event => 
            event.extendedProps?.planGroup === planGroup
          );
          
          // 각 이벤트를 DB에서 업데이트
          for (const event of groupEvents) {
            await monthlyPlansApi.update(event.id, {
              title: eventTitle.trim(),
              description: eventDescription.trim() || event.description
            });
          }
          
          // 로컬 상태 업데이트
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
                    description: eventDescription.trim() || event.description,
                    extendedProps: {
                      ...event.extendedProps,
                      originalTitle: eventTitle.trim(),
                      originalDescription: eventDescription.trim(),
                      isWeeklyPlan: true
                    }
                  };
                }
                return event;
              })
            };
          });
          
          toast.success('주차별 계획이 업데이트되었습니다.');
        } catch (error) {
          console.error('주차별 계획 업데이트 실패:', error);
          toast.error('주차별 계획 업데이트에 실패했습니다.');
          return;
        }
      }
    } else if (planType === 'weekly') {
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
      
      for (const [, dates] of weeklyGroups) {
        // 주차에 맞는 색깔 선택 (배열 범위를 벗어나면 순환)
        const colorIndex = (weekIndex - 1) % weekColors.length;
        const weekColor = weekColors[colorIndex] || { bg: '#a7f3d0', border: '#6ee7b7' };
        
        for (const date of dates) {
          const dateStr = formatDateToString(date);
          if (dateStr) {
            events.push({
              id: `weekly-plan-${groupId}-${weekIndex}-${dateStr}`,
              title: eventTitle.trim(),
              date: dateStr,
              description: eventDescription.trim() || `${weekIndex}주차 계획 (${formatDateToString(startDate)} ~ ${formatDateToString(endDate)})`,
              backgroundColor: weekColor.bg,
              borderColor: weekColor.border,
              extendedProps: {
                weekIndex,
                isWeeklyPlan: true,
                planGroup: groupId,
                totalWeeks: weeklyGroups.size,
                originalTitle: eventTitle.trim(),
                originalDescription: eventDescription.trim(),
                startDate: formatDateToString(startDate),
                endDate: formatDateToString(endDate)
              }
            });
          }
        }
        weekIndex++;
      }
      
      // 주차별 계획을 DB에 자동 저장
      try {
        const savedEvents: MonthlyPlanEvent[] = [];
        for (const event of events) {
          // extendedProps를 description에 JSON으로 저장
          const descriptionData = {
            originalDescription: event.description || '',
            extendedProps: event.extendedProps || {}
          };
          
          const eventData = {
            title: event.title,
            date: event.date,
            description: JSON.stringify(descriptionData),
            backgroundColor: event.backgroundColor,
            borderColor: event.borderColor
          };
          
          const savedEvent = await monthlyPlansApi.create(eventData);
          savedEvents.push({
            ...event,
            id: savedEvent.id,
            extendedProps: {
              ...event.extendedProps,
              isWeeklyPlan: true
            }
          });
        }
        
        // 기존 이벤트에 저장된 이벤트들 추가 (extendedProps 포함)
        setData(prev => {
          const currentEvents = Array.isArray(prev.events) ? prev.events : [];
          return {
            ...prev,
            events: [...currentEvents, ...savedEvents.map(e => ({
              ...e,
              extendedProps: {
                ...e.extendedProps,
                isWeeklyPlan: true
              }
            }))]
          };
        });
        
        toast.success('주차별 계획이 저장되었습니다.');
      } catch (error) {
        console.error('주차별 계획 저장 실패:', error);
        toast.error('주차별 계획 저장에 실패했습니다.');
        return;
      }
    } else if (planType === 'daily') {
      // 일일 학습 계획으로 저장 (주차별 계획이 아닌 경우)
      try {
        const dailyPlan: DailyStudyPlan = {
          attitude: learningAttitude,
          subjects: subjectContents.filter(s => s.subject.trim() || s.content.trim()),
          meta: metaInfo.trim()
        };

        const planData = {
          title: eventTitle.trim() || '일일 학습 계획',
          date: eventDate,
          description: '일일 학습 계획',
          backgroundColor: '#3b82f6',
          borderColor: '#2563eb',
          dailyStudyPlan: {
            subjectContents: subjectContents.filter(s => s.subject.trim() || s.content.trim()),
            meta: metaInfo.trim(),
            learningAttitudes: [{
              attitude: learningAttitude,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            }]
          }
        };

        let savedEvent;
        if (selectedEvent && !selectedEvent.id.includes('temp')) {
          // 기존 이벤트 업데이트
          savedEvent = await monthlyPlansApi.update(selectedEvent.id, planData);
        } else {
          // 새 이벤트 생성
          savedEvent = await monthlyPlansApi.create(planData);
        }

        const eventData: MonthlyPlanEvent = {
          id: savedEvent.id,
          title: savedEvent.title,
          date: savedEvent.date.split('T')[0],
          description: savedEvent.description || '',
          backgroundColor: savedEvent.backgroundColor || '#3b82f6',
          borderColor: savedEvent.borderColor || '#2563eb',
          dailyPlan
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

        toast.success('일일 학습 계획이 저장되었습니다.');
      } catch (error) {
        console.error('일일 학습 계획 저장 실패:', error);
        toast.error('일일 학습 계획 저장에 실패했습니다.');
        return;
      }
    }

    // 모달 닫기 및 상태 초기화
    setIsEventModalOpen(false);
    setSelectedEvent(null);
    setEventTitle('');
    setEventDescription('');
    setEventDate('');
    // planType은 초기화하지 않고 현재 타입 유지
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
  }, [eventTitle, eventDate, eventDescription, selectedEvent, planType, startDate, endDate, learningAttitude, subjectContents, metaInfo, updateTableDataFromEvent, data.events]);

  /**
   * 이벤트 삭제
   */
  const handleDeleteEvent = useCallback(async () => {
    if (!selectedEvent) return;

    try {
      // 테이블 이벤트인지 확인
      if (selectedEvent.id.startsWith('table-event-')) {
        // 테이블 데이터에서 해당 내용 삭제 (빈 문자열로 설정)
        updateTableDataFromEvent(selectedEvent.date, '');
      } else if (selectedEvent.extendedProps?.isWeeklyPlan || selectedEvent.id.startsWith('weekly-plan-') || selectedEvent.description?.includes('주차 계획')) {
        // 주차별 계획 그룹 전체 삭제 (DB와 로컬 모두)
        const planGroup = selectedEvent.extendedProps?.planGroup;
        const currentEvents = Array.isArray(data.events) ? data.events : [];
        let groupEvents: MonthlyPlanEvent[] = [];
        
        if (planGroup) {
          // planGroup이 있는 경우: planGroup으로 찾기
          groupEvents = currentEvents.filter(e => e.extendedProps?.planGroup === planGroup);
        } else if (selectedEvent.id.startsWith('weekly-plan-')) {
          // planGroup이 없는 경우: ID 패턴으로 그룹 찾기
          // weekly-plan-{groupId}-{weekIndex}-{date} 형태에서 groupId 추출
          const idParts = selectedEvent.id.split('-');
          if (idParts.length >= 5) {
            const groupId = `${idParts[2]}-${idParts[3]}`; // groupId 부분 추출
            groupEvents = currentEvents.filter(e => 
              e.id.startsWith('weekly-plan-') && e.id.includes(groupId)
            );
          }
        } else {
          // 다른 방법으로도 찾을 수 없다면 개별 삭제
          groupEvents = [selectedEvent];
        }
        
        if (groupEvents.length > 0) {
          // 1. 같은 그룹의 모든 이벤트를 찾아서 DB에서 삭제
          
          for (const event of groupEvents) {
            try {
              await monthlyPlansApi.delete(event.id);
            } catch (deleteError) {
              console.error(`주차별 계획 삭제 실패 (${event.id}):`, deleteError);
              // 개별 삭제 실패는 계속 진행
            }
          }
          
          // 2. 로컬 상태에서도 삭제
          const deletedEventIds = groupEvents.map(e => e.id);
          setData(prev => {
            const currentEvents = Array.isArray(prev.events) ? prev.events : [];
            return {
              ...prev,
              events: currentEvents.filter(e => !deletedEventIds.includes(e.id))
            };
          });
          
          toast.success(`연결된 주차별 계획이 모두 삭제되었습니다. (${groupEvents.length}개)`);
        }
      } else if (selectedEvent.dailyPlan && !selectedEvent.id.includes('temp')) {
        // 데이터베이스에서 일일 학습 계획 삭제
        await monthlyPlansApi.delete(selectedEvent.id);
        
        // 로컬 상태에서도 삭제
        setData(prev => {
          const currentEvents = Array.isArray(prev.events) ? prev.events : [];
          return {
            ...prev,
            events: currentEvents.filter(e => e.id !== selectedEvent.id)
          };
        });
        
        toast.success('일일 학습 계획이 삭제되었습니다.');
      } else {
        // 기타 계획 삭제 (DB와 로컬 모두)
        if (!selectedEvent.id.includes('temp') && !selectedEvent.id.startsWith('table-event-')) {
          // UUID 형식인지 확인하여 DB에 저장된 계획인지 판단
          const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(selectedEvent.id);
          
          if (isUUID) {
            // DB에서 삭제
            await monthlyPlansApi.delete(selectedEvent.id);
          }
        }
        
        // 로컬 상태에서 삭제
        setData(prev => {
          const currentEvents = Array.isArray(prev.events) ? prev.events : [];
          return {
            ...prev,
            events: currentEvents.filter(e => e.id !== selectedEvent.id)
          };
        });
        toast.success('계획이 삭제되었습니다.');
      }
    } catch (error) {
      console.error('이벤트 삭제 실패:', error);
      toast.error('삭제에 실패했습니다.');
      return;
    }

    setIsEventModalOpen(false);
    setSelectedEvent(null);
    setEventTitle('');
    setEventDescription('');
    setEventDate('');
  }, [selectedEvent, updateTableDataFromEvent]);


  /**
   * 전체 데이터 저장 - 사용하지 않는 함수
   */
  /*
  const handleSave = useCallback(async () => {
    try {
      setIsLoading(true);

      // 월간 계획 이벤트 저장 (일일 학습 계획만 저장, 주차별 계획은 로컬에서만 관리)
      const dailyPlanEvents = data.events.filter(event => event.id.startsWith('daily-plan-'));
      
      for (const event of dailyPlanEvents) {
        const eventData = {
          title: event.title,
          date: event.date,
          description: event.description || '',
          backgroundColor: event.backgroundColor || '#3b82f6',
          borderColor: event.borderColor || '#2563eb',
        };

        if (event.id.startsWith('daily-plan-') && !event.id.includes('temp')) {
          // 기존 이벤트 업데이트
          await monthlyPlansApi.update(event.id, eventData);
        }
        // 새 이벤트는 별도 로직에서 처리됨
      }

      // 주간 계획 행 저장
      for (const weekRow of data.weeklyPlans) {
        const rowData = {
          weekLabel: weekRow.weekLabel,
          startDate: weekRow.startDate || null,
          endDate: weekRow.endDate || null,
          monday: weekRow.monday || '',
          tuesday: weekRow.tuesday || '',
          wednesday: weekRow.wednesday || '',
          thursday: weekRow.thursday || '',
          friday: weekRow.friday || '',
          saturday: weekRow.saturday || '',
          sunday: weekRow.sunday || '',
          mondayCompleted: weekRow.mondayCompleted || false,
          tuesdayCompleted: weekRow.tuesdayCompleted || false,
          wednesdayCompleted: weekRow.wednesdayCompleted || false,
          thursdayCompleted: weekRow.thursdayCompleted || false,
          fridayCompleted: weekRow.fridayCompleted || false,
          saturdayCompleted: weekRow.saturdayCompleted || false,
          sundayCompleted: weekRow.sundayCompleted || false
        };

        // UUID 형식인지 확인 (UUID는 8-4-4-4-12 패턴)
        const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(weekRow.id);
        
        if (!isUUID) {
          // UUID가 아니면 새 주간 계획 행 생성
          const newRow = await weeklyPlanRowsApi.create(rowData);
          // ID 업데이트
          setData(prev => ({
            ...prev,
            weeklyPlans: prev.weeklyPlans.map(row => 
              row.id === weekRow.id ? { ...row, id: newRow.id } : row
            )
          }));
        } else {
          // UUID이면 기존 주간 계획 행 업데이트
          await weeklyPlanRowsApi.update(weekRow.id, rowData);
        }
      }

      toast.success('월간 계획이 저장되었습니다.');
    } catch (error) {
      console.error('월간 계획 저장 실패:', error);
      toast.error('저장에 실패했습니다.');
    } finally {
      setIsLoading(false);
    }
  }, [data]);
  */

  // 자동 저장 함수 - 사용하지 않는 함수
  /*
  const autoSave = useCallback(async (type: 'event' | 'weekly', data: any) => {
    try {
      if (type === 'event') {
        // 월간 계획 이벤트 자동 저장
        if (data.isNew) {
          const newEvent = await monthlyPlansApi.create(data.eventData);
          // 로컬 상태 업데이트
          setData(prev => ({
            ...prev,
            events: prev.events.map(event => 
              event.id === data.tempId ? { ...event, id: newEvent.id } : event
            )
          }));
        } else {
          await monthlyPlansApi.update(data.id, data.eventData);
        }
      } else if (type === 'weekly') {
        // 주간 계획 행 자동 저장
        const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(data.id);
        
        if (!isUUID) {
          const newRow = await weeklyPlanRowsApi.create(data.rowData);
          setData(prev => ({
            ...prev,
            weeklyPlans: prev.weeklyPlans.map(row => 
              row.id === data.id ? { ...row, id: newRow.id } : row
            )
          }));
        } else {
          await weeklyPlanRowsApi.update(data.id, data.rowData);
        }
      }
    } catch (error) {
      console.error('자동 저장 실패:', error);
      toast.error('자동 저장에 실패했습니다.');
    }
  }, []);
  */

  /**
   * AI를 통한 월간 계획 생성
   */
  const handleGenerateWithAI = useCallback(async () => {
    // 현재 날짜 확인 및 출력
    const currentDate = new Date();
    const currentYear = currentDate.getFullYear();
    const currentMonth = currentDate.getMonth() + 1; // 0-indexed를 1-indexed로 변환
    const currentDay = currentDate.getDate();
    
    console.log('=== 현재 날짜 정보 ===');
    console.log(`오늘 날짜: ${currentYear}년 ${currentMonth}월 ${currentDay}일`);
    console.log(`오늘은 ${currentDate.toLocaleDateString('ko-KR', { weekday: 'long' })}입니다.`);
    console.log(`현재 시간: ${currentDate.toLocaleTimeString('ko-KR')}`);
    
    // 화면에도 날짜 표시
    toast.info(`현재 날짜: ${currentYear}년 ${currentMonth}월 ${currentDay}일`);
    
    try {
      setIsLoading(true);
      toast.info('AI가 기존 데이터를 분석하여 월간 계획을 생성하고 있습니다... (최대 30초 소요)');
      
      // AI 생성 API 호출 (자동으로 모든 기존 데이터 수집)
      const generatedPlan = await aiApi.generateMonthlyPlan(`${currentYear}-${String(currentMonth).padStart(2, '0')}`);
      
      // 생성된 계획을 DB에 저장하고 로컬 상태에 반영
      if (generatedPlan.events && generatedPlan.events.length > 0) {
        const savedEvents = [];
        
        // 각 이벤트를 DB에 저장
        for (const event of generatedPlan.events) {
          try {
            // extendedProps를 description에 JSON으로 저장
            const descriptionData = {
              originalDescription: event.description || '',
              extendedProps: event.extendedProps || {}
            };
            
            const eventData = {
              title: event.title,
              date: event.date,
              description: JSON.stringify(descriptionData),
              backgroundColor: event.backgroundColor || '#3b82f6',
              borderColor: event.borderColor || '#2563eb',
            };
            
            const savedEvent = await monthlyPlansApi.create(eventData);
            savedEvents.push({
              ...event,
              id: savedEvent.id,
              extendedProps: event.extendedProps || {}
            });
          } catch (error) {
            console.error('이벤트 저장 실패:', error);
          }
        }
        
        // 주간 계획도 DB에 저장 (필요시)
        const savedWeeklyPlans = [];
        if (generatedPlan.weeklyPlans && generatedPlan.weeklyPlans.length > 0) {
          for (const plan of generatedPlan.weeklyPlans) {
            try {
              const planData = {
                weekLabel: plan.weekLabel,
                startDate: plan.startDate || null,
                endDate: plan.endDate || null,
                monday: plan.monday || '',
                tuesday: plan.tuesday || '',
                wednesday: plan.wednesday || '',
                thursday: plan.thursday || '',
                friday: plan.friday || '',
                saturday: plan.saturday || '',
                sunday: plan.sunday || ''
              };
              
              const savedPlan = await weeklyPlanRowsApi.create(planData);
              savedWeeklyPlans.push({
                ...plan,
                id: savedPlan.id
              });
            } catch (error) {
              console.error('주간 계획 저장 실패:', error);
            }
          }
        }
        
        // 로컬 상태 업데이트
        setData(prev => ({
          ...prev,
          events: [...prev.events, ...savedEvents],
          weeklyPlans: savedWeeklyPlans.length > 0 ? savedWeeklyPlans : prev.weeklyPlans
        }));
        
        toast.success(`AI가 ${savedEvents.length}개의 일정을 생성했습니다!`);
      } else {
        toast.warning('AI가 계획을 생성하지 못했습니다.');
      }
    } catch (error) {
      console.error('AI 계획 생성 오류:', error);
      toast.error('AI 계획 생성에 실패했습니다.');
    } finally {
      setIsLoading(false);
    }
  }, [data.weeklyPlans]);
  
  /**
   * 월간 계획 전체 초기화
   */
  const handleReset = useCallback(async () => {
    const confirmReset = window.confirm(
      '정말로 모든 월간 계획을 초기화하시겠습니까?\n\n' +
      '이 작업은 다음 데이터를 모두 삭제합니다:\n' +
      '• 모든 주차별 계획\n' +
      '• 모든 일일 학습 계획\n' +
      '• 추가로 생성한 계획들\n' +
      '• 주간 계획표 데이터\n\n' +
      '이 작업은 되돌릴 수 없습니다.'
    );

    if (!confirmReset) {
      return;
    }

    try {
      // 1. 모든 월간 계획 이벤트 삭제
      const currentEvents = Array.isArray(data.events) ? data.events : [];
      for (const event of currentEvents) {
        try {
          await monthlyPlansApi.delete(event.id);
        } catch (deleteError) {
          console.error(`월간 계획 삭제 실패 (${event.id}):`, deleteError);
          // 개별 삭제 실패는 계속 진행
        }
      }

      // 2. 모든 주간 계획 행 삭제
      const currentWeeklyPlans = Array.isArray(data.weeklyPlans) ? data.weeklyPlans : [];
      for (const weeklyPlan of currentWeeklyPlans) {
        try {
          // UUID 형식인지 확인 후 삭제
          const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(weeklyPlan.id);
          if (isUUID) {
            await weeklyPlanRowsApi.delete(weeklyPlan.id);
          }
        } catch (deleteError) {
          console.error(`주간 계획 삭제 실패 (${weeklyPlan.id}):`, deleteError);
          // 개별 삭제 실패는 계속 진행
        }
      }

      // 3. 로컬 상태 초기화
      setData(DEFAULT_DATA);
      
      // 4. 모달 및 입력 상태 초기화
      setIsEventModalOpen(false);
      setIsDetailModalOpen(false);
      setSelectedEvent(null);
      setDetailEvent(null);
      setEventTitle('');
      setEventDescription('');
      setEventDate('');
      setPlanType('weekly');
      setStartDate(undefined);
      setEndDate(undefined);
      setIsCheckMode(false);
      
      // 5. 일일 학습 계획 상태 초기화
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
      
      toast.success('모든 월간 계획이 초기화되었습니다.');
      
    } catch (error) {
      console.error('월간 계획 초기화 실패:', error);
      toast.error('월간 계획 초기화에 실패했습니다.');
    }
  }, [data.events, data.weeklyPlans]);

  return (
    <div className="mx-auto">{/* 타이틀과 Edit/View 토글 제거, padding 최적화 */}

      {/* 활동 목표 및 방법 안내 카드 */}
      <Card className="mb-6">
        <CardContent className="space-y-3">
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
      <Card className="mb-6">
        <CardHeader>
          <div className="flex items-center justify-between">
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
            <div className="flex items-center space-x-3">
              {/* 저장 상태 표시 */}
              {hasPendingChanges && (
                <div className="flex items-center gap-2 px-2 py-1 bg-yellow-50 border border-yellow-200 rounded text-xs text-yellow-700">
                  <div className="h-2 w-2 bg-yellow-500 rounded-full" />
                  <span>저장 대기 중</span>
                </div>
              )}
              
              {isAutoSaving && (
                <div className="flex items-center gap-2 px-2 py-1 bg-blue-50 border border-blue-200 rounded text-xs text-blue-700">
                  <div className="animate-spin rounded-full h-3 w-3 border border-blue-600 border-t-transparent" />
                  <span>자동 저장 중...</span>
                </div>
              )}
              
              {/* 수동 저장 버튼 - 항상 표시 */}
              {isEditMode && onManualSave && (
                <Button
                  onClick={handleManualSave}
                  disabled={isSaving || isAutoSaving}
                  variant="outline"
                  size="sm"
                  className="flex items-center space-x-2"
                >
                  {isSaving ? (
                    <div className="animate-spin rounded-full h-4 w-4 border border-blue-600 border-t-transparent" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  <span>{isSaving ? '저장 중...' : '저장'}</span>
                </Button>
              )}
              
              {isEditMode && (
                <div className="flex items-center space-x-2">
                  <Button
                    onClick={handleGenerateWithAI}
                    variant="outline"
                    size="sm"
                    className="flex items-center space-x-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white hover:from-purple-600 hover:to-pink-600 border-0"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>AI로 계획 생성</span>
                  </Button>
                  <Button
                    onClick={handleReset}
                    variant="outline"
                    size="sm"
                    className="flex items-center space-x-2 text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>전체 초기화</span>
                  </Button>
                </div>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center items-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600" />
              <span className="ml-2 text-gray-600">월간 계획을 불러오는 중...</span>
            </div>
          ) : (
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
              eventDidMount={(arg) => {
                // 주차별 계획 이벤트의 스타일을 직접 강제 적용
                if (arg.event.id.includes('weekly-plan-') || 
                    arg.event.id.includes('table-event-') || 
                    arg.event.extendedProps?.isWeeklyPlan || 
                    arg.event.title?.includes('[')) {
                  const element = arg.el;
                  element.style.setProperty('background-color', '#10b981', 'important');
                  element.style.setProperty('border-color', '#059669', 'important');
                  element.style.setProperty('border-left-color', '#059669', 'important');
                  element.classList.add('force-emerald-color');
                }
              }}
              dayCellDidMount={(arg) => {
                // 해당 날짜에 주차별 계획이 있는지 확인
                const dateStr = arg.date.toISOString().split('T')[0];
                const events = allEvents();
                const weeklyPlanEvent = events.find(event => 
                  event.date === dateStr && event.id.startsWith('weekly-plan-')
                );
                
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
                      weeklyPlanElement.addEventListener('click', (e) => {
                        e.preventDefault();
                        e.stopPropagation();

                        const weeklyEvents = Array.isArray(data.events) ? data.events : [];
                        const event = weeklyEvents.find(e => e.id === weeklyPlanEvent.id);
                        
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
          )}
        </CardContent>
      </Card>


      {/* 이벤트 편집 모달 - 분리된 컴포넌트 사용 */}
      <EventEditModal
        isOpen={isEventModalOpen}
        onClose={() => setIsEventModalOpen(false)}
        onSave={handleSaveEvent}
        onDelete={handleDeleteEvent}
        selectedEvent={selectedEvent}
        eventTitle={eventTitle}
        setEventTitle={setEventTitle}
        eventDescription={eventDescription}
        setEventDescription={setEventDescription}
        eventDate={eventDate}
        setEventDate={setEventDate}
        planType={planType}
        setPlanType={setPlanType}
        startDate={startDate}
        setStartDate={setStartDate}
        endDate={endDate}
        setEndDate={setEndDate}
        isCheckMode={isCheckMode}
        learningAttitude={learningAttitude}
        setLearningAttitude={setLearningAttitude}
        subjectContents={subjectContents}
        setSubjectContents={setSubjectContents}
        metaInfo={metaInfo}
        setMetaInfo={setMetaInfo}
        onOpenTimeModal={(attitude, type) => {
          setSelectedTimeField({ attitude, type });
          setIsTimeModalOpen(true);
        }}
      />

      {/* 시간 선택 모달 */}
      <TimeSelectionModal
        isOpen={isTimeModalOpen}
        onClose={() => {
          setIsTimeModalOpen(false);
          setSelectedTimeField(null);
        }}
        onTimeSelect={(time: string) => {
          if (selectedTimeField) {
            setLearningAttitude(prev => ({
              ...prev,
              [selectedTimeField.attitude]: {
                ...prev[selectedTimeField.attitude],
                [selectedTimeField.type]: time
              }
            }));
          }
          setIsTimeModalOpen(false);
          setSelectedTimeField(null);
        }}
      />

      {/* 상세보기 모달 */}
      <Dialog open={isDetailModalOpen} onOpenChange={setIsDetailModalOpen}>
        <DialogContent className="sm:max-w-[500px] max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              {detailEvent?.id.startsWith('weekly-plan-') ? (
                <>
                  <div className="w-4 h-4 rounded bg-emerald-500" />
                  <span>주차별 계획</span>
                </>
              ) : detailEvent?.id.startsWith('daily-plan-') ? (
                <>
                  <div className="w-4 h-4 rounded bg-blue-500" />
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

            {/* 주차별 계획 내용 */}
            {(detailEvent?.id.startsWith('weekly-plan-') || detailEvent?.extendedProps?.isWeeklyPlan) && (
              <div>
                <h3 className="font-semibold text-gray-800 mb-2">계획 내용</h3>
                <div className="p-3 bg-gray-50 border rounded-lg">
                  <p className="text-gray-700 whitespace-pre-wrap">
                    {detailEvent?.extendedProps?.originalDescription || detailEvent?.description || '내용이 입력되지 않았습니다.'}
                  </p>
                </div>
              </div>
            )}


            {/* 주차별 계획 상세 정보 */}
            {(detailEvent?.description?.includes('주차 계획') || detailEvent?.extendedProps?.isWeeklyPlan) && (
              <div>
                <h3 className="font-semibold text-gray-800 mb-2">기간</h3>
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg">
                  {detailEvent?.extendedProps?.startDate && detailEvent?.extendedProps?.endDate ? (
                    <div className="text-emerald-700">
                      <p className="font-medium">
                        📅 {new Date(detailEvent.extendedProps.startDate).toLocaleDateString('ko-KR', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })}
                        {' ~ '}
                        {new Date(detailEvent.extendedProps.endDate).toLocaleDateString('ko-KR', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })}
                      </p>
                      <p className="text-sm text-emerald-600 mt-1">
                        이 계획은 위 기간을 주차별로 나누어 관리됩니다.
                      </p>
                    </div>
                  ) : detailEvent?.description?.includes?.('(') && detailEvent?.description?.includes?.(')')  ? (
                    <p className="text-emerald-700">
                      {detailEvent.description.match(/\((.*?)\)/)?.[1] || '기간 정보 없음'}
                    </p>
                  ) : (
                    <p className="text-gray-500">기간 정보 없음</p>
                  )}
                </div>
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
            {detailEvent?.description === '일일 학습 계획' && detailEvent?.dailyPlan && (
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
                    if (detailEvent.extendedProps?.isWeeklyPlan || detailEvent.description?.includes('주차 계획')) {
                      // 주차별 계획 편집
                      
                      // flushSync로 상태를 동기적으로 설정
                      flushSync(() => {
                        setSelectedEvent({
                          ...detailEvent,
                          extendedProps: detailEvent.extendedProps,
                          dailyPlan: detailEvent.dailyPlan
                        });
                        setEventTitle(detailEvent.extendedProps?.originalTitle || detailEvent.title);
                        setEventDescription(detailEvent.description || '');
                        setEventDate(detailEvent.date);
                        setPlanType('weekly');
                        setIsCheckMode(false);
                        
                        // 시작일과 종료일 설정
                        let groupStartDate = detailEvent.extendedProps?.startDate;
                        let groupEndDate = detailEvent.extendedProps?.endDate;
                        
                        // extendedProps에 날짜가 없으면 description에서 추출
                        if (!groupStartDate || !groupEndDate) {
                          const description = detailEvent.description || '';
                          // "1주차 계획 (2025-08-13 ~ 2025-08-23)" 형식에서 날짜 추출
                          const dateMatch = description.match(/\((\d{4}-\d{2}-\d{2})\s*~\s*(\d{4}-\d{2}-\d{2})\)/);
                          if (dateMatch) {
                            groupStartDate = dateMatch[1];
                            groupEndDate = dateMatch[2];
                          }
                        }
                        
                        if (groupStartDate) {
                          const startDateObj = new Date(groupStartDate);
                          setStartDate(startDateObj);
                        } else {
                          setStartDate(undefined);
                        }
                        if (groupEndDate) {
                          const endDateObj = new Date(groupEndDate);
                          setEndDate(endDateObj);
                        } else {
                          setEndDate(undefined);
                        }
                        
                        // 일일 학습 계획 상태 초기화
                        setLearningAttitude({
                          preview: { checked: false, startTime: '', endTime: '' },
                          note: { checked: false, startTime: '', endTime: '' },
                          review: { checked: false, startTime: '', endTime: '' },
                          understand: { checked: false, startTime: '', endTime: '' },
                          remember: { checked: false, startTime: '', endTime: '' },
                          media: { checked: false, startTime: '', endTime: '' }
                        });
                        setSubjectContents([]);
                        setMetaInfo('');
                      });
                      
                      // 편집 모달 열기
                      setShouldOpenEditModal(true);
                      return;
                    } else if (detailEvent.dailyPlan || detailEvent.description === '일일 학습 계획') {
                      // 일일 학습 계획 편집
                      
                      
                      // flushSync로 상태를 동기적으로 설정
                      flushSync(() => {
                        setSelectedEvent({
                          ...detailEvent,
                          extendedProps: detailEvent.extendedProps,
                          dailyPlan: detailEvent.dailyPlan
                        });
                        setEventTitle('');
                        setEventDescription('');
                        setEventDate(detailEvent.date);
                        setPlanType('daily');
                        
                        if (detailEvent.dailyPlan) {
                          setLearningAttitude(detailEvent.dailyPlan.attitude);
                          setSubjectContents(detailEvent.dailyPlan.subjects || []);
                          setMetaInfo(detailEvent.dailyPlan.meta || '');
                        }
                      });
                      
                      // 편집 모달 열기
                      setShouldOpenEditModal(true);
                    } else {
                      
                      // 기타 계획 편집
                      flushSync(() => {
                        setSelectedEvent({
                          ...detailEvent,
                          extendedProps: detailEvent.extendedProps,
                          dailyPlan: detailEvent.dailyPlan
                        });
                        setEventTitle(detailEvent.title);
                        setEventDescription(detailEvent.description || '');
                        setEventDate(detailEvent.date);
                        setPlanType('daily');
                        setIsCheckMode(false);
                      });
                      setShouldOpenEditModal(true);
                    }
                    return;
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

    </div>
  );
}