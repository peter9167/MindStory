'use client';

import dayjs from 'dayjs';
import { v4 as uuidv4 } from 'uuid';

// UI 컴포넌트
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import DatePicker from '@/components/ui/date-picker';
import { DebouncedInput } from '@/components/ui/debounced-input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

// 고정 스케줄 설정 관리 API
import {
  createDefaultFixedScheduleSettings,
  fixedScheduleSettingsApi,
  validateFixedScheduleSettings
} from '@/lib/api/time-management/fixedScheduleSettings';

// 시간 슬롯 관리 API
import {
  createDefaultTimeSlot,
  timeSlotsApi,
  validateTimeSlots
} from '@/lib/api/time-management/timeSlots';

// 순공시간 관리 API
import {
  netStudyTimesApi
} from '@/lib/api/time-management/netStudyTimes';

// Time utils
import { formatMinutesToDuration } from '@/lib/time-utils';
import { getHighlightDates } from '@/lib/utils/highlight-dates';

import { AutoSaveIndicator } from '@/components/ui/auto-save-indicator';
import { Button } from '@/components/ui/button';
import { SectionLoading } from '@/components/ui/section-loading';
import { CustomActivityManager } from '@/components/time-management/CustomActivityManager';
import { useTimeSlotSync } from '@/contexts/TimeSlotSyncContext';
import { useAutoSave } from '@/hooks/useAutoSave';
import type { TimeManagementSessionData } from '@/lib/api/sessions';
import type { TimeSlotUpdateFields } from '@/types/time-management';
import { FixedScheduleSettings } from '@/types/time-management';
import {
  Calendar,
  Grid3x3,
  Settings
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import TimeSlotCalendar, { TimeSlotCalendarRef } from '../../schedule/TimeSlotCalendar';
import { AITutorGuide } from '../AITutorGuide';
import BatchTimeSlotModal, { BatchTimeSlotData } from '../BatchTimeSlotModal';

// 주간 시간 통계 테이블 컬럼 너비
const WEEKLY_STATS_COLUMN_WIDTHS = {
  date: 'w-[150px]',
  fixedTime: 'w-[100px]',
  availableTime: 'w-[100px]',
  netStudyTime: 'w-[100px]',
};

interface FixedScheduleSectionProps {
  isEditMode: boolean;
  sessionId: string;
  sessionData: TimeManagementSessionData | null;
  isCompleted?: boolean;
  onHandlerReady?: (handler: any) => void;
}

export default function FixedScheduleSection({
  isEditMode,
  sessionId,
  sessionData,
  isCompleted = false,
  onHandlerReady
}: FixedScheduleSectionProps) {
  // TimeSlot 동기화 Context
  const { emitTimeSlotEvent, subscribeToSelfObservationEvents } = useTimeSlotSync();

  // TimeSlotCalendar ref (loadCustomActivities 호출용)
  const timeSlotCalendarRef = useRef<TimeSlotCalendarRef>(null);

  // 일괄 입력 모달 상태
  const [isBatchModalOpen, setIsBatchModalOpen] = useState(false);

  // 커스텀 활동 관리 모달 상태
  const [isCustomActivityManagerOpen, setIsCustomActivityManagerOpen] = useState(false);
  const [customActivities, setCustomActivities] = useState<Array<{ name: string; isFixed: boolean; isNetStudy: boolean; usageCount: number }>>([]);

  // 이전 시작일 추적 (불필요한 gotoDate 방지) - 문자열로 저장
  const previousStartDateRef = useRef<string | null>(null);

  // Auto-save 핸들러로 고정 스케줄 설정 관리
  const settingsHandler = useAutoSave({
    sessionId,
    defaultItem: createDefaultFixedScheduleSettings,
    validate: validateFixedScheduleSettings,
    loadData: fixedScheduleSettingsApi.getAll,
    saveData: fixedScheduleSettingsApi.saveAll,
    onLoad: (settings) => {
      // 초기 로드 시 시작일이 있으면 달력 이동
      const rawStartDate = settings[0]?.startDate;
      if (rawStartDate && timeSlotCalendarRef.current) {
        // Date 객체면 ISO 문자열로 변환, 문자열이면 그대로 사용
        const startDateStr = rawStartDate instanceof Date
          ? rawStartDate.toISOString().split('T')[0]
          : (rawStartDate ?? null);
        previousStartDateRef.current = startDateStr;
        timeSlotCalendarRef.current.gotoDate(new Date(rawStartDate));
      }
    },
    onChange: (settings) => {
      // 시작일이 실제로 변경되었을 때만 달력 이동
      const rawStartDate = settings[0]?.startDate;

      // Date 객체면 ISO 문자열로 변환, 문자열이면 그대로 사용, undefined/null은 null로
      const startDateStr: string | null = rawStartDate
        ? (rawStartDate instanceof Date
            ? rawStartDate.toISOString().split('T')[0]
            : rawStartDate)
        : null;

      if (startDateStr !== previousStartDateRef.current) {
        previousStartDateRef.current = startDateStr;

        if (rawStartDate && timeSlotCalendarRef.current) {
          timeSlotCalendarRef.current.gotoDate(new Date(rawStartDate));
        }
      }
    }
  });

  // Auto-save 핸들러로 TimeSlot 관리
  const timeSlotsHandler = useAutoSave({
    sessionId,
    defaultItem: createDefaultTimeSlot,
    validate: validateTimeSlots,
    loadData: timeSlotsApi.getAll,
    saveData: timeSlotsApi.saveAll
  });

  // timeSlotsHandler를 ref로 관리 (무한 루프 방지)
  const timeSlotsHandlerRef = useRef(timeSlotsHandler);
  useEffect(() => {
    timeSlotsHandlerRef.current = timeSlotsHandler;
  }, [timeSlotsHandler]);

  // 고정 스케줄 설정 정보만 별도 관리 (DailyTimeSummary 로딩용)
  const [fixedScheduleSettings, setFixedScheduleSettings] = useState<FixedScheduleSettings | null>(null);

  // 순공시간 변경사항을 추적 (저장하지 않은 변경사항) - 날짜별로 관리
  const [pendingNetTimeChanges, setPendingNetTimeChanges] = useState<Record<string, Date | null>>({});

  // 캘린더 뷰 및 날짜 범위 추적
  const [currentView, setCurrentView] = useState<'timeGridWeek' | 'dayGridMonth' | null>(null);
  const [currentDateRange, setCurrentDateRange] = useState<{ start: Date; end: Date } | null>(null);

  // currentDateRange를 ref로 관리하여 loadData에서 최신 값 참조
  const currentDateRangeRef = useRef<{ start: Date; end: Date } | null>(null);
  currentDateRangeRef.current = currentDateRange;

  // NetStudyTime 로드 및 상태 관리 (날짜 범위에 따라 동적 로드)
  const [netStudyTimes, setNetStudyTimes] = useState<any[]>([]);
  const [isLoadingNetStudyTimes, setIsLoadingNetStudyTimes] = useState(false);

  // AI 가이드 초기 펼침 상태 계산
  const hasData = timeSlotsHandler.data.length > 0;
  const alreadyShown = typeof window !== 'undefined' && localStorage.getItem('ai-teacher-shown-fixedSchedule');
  const shouldBeExpanded = !hasData && !isCompleted && !alreadyShown;

  // NetStudyTime 로드 함수
  const loadNetStudyTimes = useCallback(async () => {
    if (!currentDateRangeRef.current) return;

    try {
      setIsLoadingNetStudyTimes(true);
      const result = await netStudyTimesApi.getByDateRange(
        currentDateRangeRef.current.start,
        currentDateRangeRef.current.end
      );
      setNetStudyTimes(result);
    } catch (error) {
    } finally {
      setIsLoadingNetStudyTimes(false);
    }
  }, []);

  // 통합 handler (checkSaveStatus만 - Auto-save 방식이므로 saveAll 불필요)
  const unifiedHandler = useMemo(() => ({
    checkSaveStatus: async () => {
      const settingsValidation = await settingsHandler.checkSaveStatus();
      const timeSlotsValidation = await timeSlotsHandler.checkSaveStatus();
      // netStudyTimes는 선택사항이므로 검증에서 제외

      const missingItems: string[] = [];

      // 설정 데이터 확인
      if (!settingsValidation.hasData) {
        missingItems.push('고정 시간표 설정을 추가해주세요');
      } else {
        // 세부 항목 확인
        const settings = settingsHandler.data[0];
        if (!settings?.name?.trim()) missingItems.push('스케줄 이름이 비어있습니다');
        if (!settings?.startDate) missingItems.push('시작일이 비어있습니다');
        if (!settings?.endDate) missingItems.push('종료일이 비어있습니다');
      }

      // 시간 슬롯 확인
      if (!timeSlotsValidation.hasData) {
        missingItems.push('주간 시간표를 추가해주세요 (최소 1개 이상의 시간 슬롯)');
      }

      missingItems.push(...settingsValidation.missingItems);
      missingItems.push(...timeSlotsValidation.missingItems);

      const hasData = settingsValidation.hasData && timeSlotsValidation.hasData;
      const isValid = settingsValidation.isValid && timeSlotsValidation.isValid;

      return {
        hasData,
        isValid,
        missingItems
      };
    }
  }), [settingsHandler, timeSlotsHandler]);

  // 고정 스케줄 설정 정보 로드를 위한 설정 확인
  const loadFixedScheduleInfo = useCallback(async (): Promise<FixedScheduleSettings | null> => {
    try {
      const settingsData = await fixedScheduleSettingsApi.getAll(sessionId);
      if (settingsData.length > 0) {
        const setting = settingsData[0];
        if (setting?.id) {
          const scheduleSettings: FixedScheduleSettings = {
            id: setting.id,
            userId: setting.userId,
            sessionId: setting.sessionId,
            name: setting.name,
            startDate: setting.startDate,
            endDate: setting.endDate,
            createdAt: setting.createdAt,
            updatedAt: setting.updatedAt,
            timeSlots: []
          };
          setFixedScheduleSettings(scheduleSettings);
          return scheduleSettings;
        }
      }
      return null;
    } catch (error) {
      return null;
    }
  }, [sessionId]);

  // 데이터 초기화 - 세션 기간으로 자동 채우기
  useEffect(() => {
    if (settingsHandler.data.length === 0 && !settingsHandler.isLoading) {
      // 세션 기간이 있으면 자동으로 채우기
      if (sessionData?.startDate && sessionData?.endDate) {
        settingsHandler.addItem({
          startDate: new Date(sessionData.startDate),
          endDate: new Date(sessionData.endDate)
        });
      } else {
        // 세션 기간이 없으면 빈 데이터 추가
        settingsHandler.addItem();
      }
    }
  }, [settingsHandler.data.length, settingsHandler.isLoading, settingsHandler.addItem, sessionData?.startDate, sessionData?.endDate]);

  // 고정 스케줄 설정 정보 로딩
  useEffect(() => {
    loadFixedScheduleInfo();
  }, [loadFixedScheduleInfo]);

  // currentDateRange 변경 시 NetStudyTime 리로드
  useEffect(() => {
    if (currentDateRange) {
      loadNetStudyTimes();
    }
  }, [currentDateRange, loadNetStudyTimes]);

  // 통합 handler를 상위 컴포넌트에 전달
  useEffect(() => {
    if (onHandlerReady) {
      onHandlerReady(unifiedHandler);
    }
  }, [onHandlerReady, unifiedHandler]);

  // 역방향 동기화: 자기 관찰 → 주간 시간표
  useEffect(() => {
    const unsubscribe = subscribeToSelfObservationEvents((event) => {
      switch (event.type) {
        case 'UPDATE': {
          // sourceTimeSlotId로 해당 TimeSlot 찾기 (ref 사용)
          const timeSlot = timeSlotsHandlerRef.current.data.find(ts => ts.id === event.sourceTimeSlotId);
          if (!timeSlot) return;

          const updates: any = {};

          if (event.activity !== undefined) {
            updates.activity = event.activity;
          }

          // 분 단위 시간을 받아서 원본 날짜를 유지하며 시간만 변경
          if (event.startTimeMinutes !== undefined) {
            const hours = Math.floor(event.startTimeMinutes / 60);
            const minutes = event.startTimeMinutes % 60;
            const originalDate = dayjs(timeSlot.startDateTime);
            updates.startDateTime = originalDate.hour(hours).minute(minutes).second(0).millisecond(0).toDate();
          }

          if (event.endTimeMinutes !== undefined) {
            const hours = Math.floor(event.endTimeMinutes / 60);
            const minutes = event.endTimeMinutes % 60;
            const originalDate = dayjs(timeSlot.endDateTime);
            updates.endDateTime = originalDate.hour(hours).minute(minutes).second(0).millisecond(0).toDate();
          }

          // studyHours 재계산 (시간 변경 시)
          if (event.startTimeMinutes !== undefined || event.endTimeMinutes !== undefined) {
            const start = updates.startDateTime || timeSlot.startDateTime;
            const end = updates.endDateTime || timeSlot.endDateTime;
            updates.studyHours = (new Date(end).getTime() - new Date(start).getTime()) / (1000 * 60);
          }

          if (Object.keys(updates).length > 0) {
            timeSlotsHandlerRef.current.updateItem(timeSlot.id, updates);
            toast.success('자기 관찰 변경사항이 주간 시간표에 반영되었습니다.');
          }
          break;
        }
        case 'DELETE': {
          // sourceTimeSlotId로 해당 TimeSlot 찾아서 삭제
          if (event.sourceTimeSlotId) {
            const timeSlot = timeSlotsHandlerRef.current.data.find(ts => ts.id === event.sourceTimeSlotId);
            if (timeSlot) {
              timeSlotsHandlerRef.current.deleteItem(timeSlot.id);
              toast.success('자기 관찰에서 삭제한 시간 슬롯이 주간 시간표에서도 삭제되었습니다.');
            }
          }
          break;
        }
      }
    });

    return () => unsubscribe();
  }, [subscribeToSelfObservationEvents]);

  /**
   * 달력에서 특정 요일에 새로운 시간 슬롯 추가
   */
  const handleAddTimeSlotToCalendar = async (startDateTime: Date, endDateTime: Date, timeType: 'fixed' | 'available' | 'net', activity: string) => {
    // 스케줄 이름 검증 (fixedScheduleSettings 존재 여부와 무관)
    if (!settingsHandler.data[0]?.name?.trim()) {
      toast.error('먼저 스케줄 이름을 입력해주세요.');
      throw new Error('스케줄 이름이 필요합니다');
    }

    let currentScheduleSettings = fixedScheduleSettings;

    // fixedScheduleSettings가 없으면 먼저 settings를 저장하고 로드
    if (!currentScheduleSettings) {
      try {
        // 1. settingsHandler를 즉시 저장
        await settingsHandler.saveNow();
        // 2. DB에서 저장된 settings를 다시 로드하고 반환값 사용
        currentScheduleSettings = await loadFixedScheduleInfo();

        if (!currentScheduleSettings) {
          toast.error('스케줄 설정을 저장하는 중 오류가 발생했습니다.');
          throw new Error('스케줄 설정 저장 실패');
        }
      } catch (error) {
        toast.error('스케줄 설정을 저장하는 중 오류가 발생했습니다.');
        throw error;
      }
    }

    // fixedScheduleId 설정 (currentScheduleSettings 사용)
    const fixedScheduleId = currentScheduleSettings.id;

    if (!fixedScheduleId) {
      toast.error('스케줄 설정을 먼저 저장해주세요.');
      throw new Error('스케줄 ID가 없습니다');
    }

    // duration 계산
    const durationMinutes = (endDateTime.getTime() - startDateTime.getTime()) / (1000 * 60);

    // 새로운 시간 슬롯 추가
    const uniqueId = uuidv4();
    const newTimeSlot = {
      id: uniqueId,
      fixedScheduleId,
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

    timeSlotsHandler.addItem(newTimeSlot as any);

    // 자기 관찰 섹션에 이벤트 발행
    emitTimeSlotEvent({
      type: 'ADD',
      timeSlot: newTimeSlot
    });
  };


  /**
   * 커스텀 활동 로드
   */
  const loadCustomActivities = useCallback(async () => {
    try {
      const response = await fetch(`/api/time-management/custom-activities?sessionId=${sessionId}`);
      if (!response.ok) throw new Error('Failed to fetch custom activities');
      const data = await response.json();
      setCustomActivities(data);
    } catch (error) {
      console.error('Failed to load custom activities:', error);
    }
  }, [sessionId]);

  /**
   * 커스텀 활동 관리 모달 열기
   */
  const handleOpenCustomActivityManager = () => {
    loadCustomActivities();
    setIsCustomActivityManagerOpen(true);
  };

  /**
   * 커스텀 활동 새로고침 (삭제/변경 후)
   */
  const handleRefreshCustomActivities = async () => {
    await loadCustomActivities();
    // TimeSlotCalendar의 커스텀 활동과 전체 데이터 새로고침
    await timeSlotCalendarRef.current?.loadCustomActivities();
    await timeSlotsHandler.reload();
  };

  /**
   * 순공시간 변경 핸들러
   */
  const handleNetStudyTimeChange = (dateStr: string, date: Date | null) => {
    setPendingNetTimeChanges(prev => {
      const updated = {
        ...prev,
        [dateStr]: date
      };
      return updated;
    });
  };

  /**
   * 일괄 입력 처리 핸들러
   */
  const handleBatchCreate = useCallback(async (data: BatchTimeSlotData) => {
    // 스케줄 이름 검증
    if (!settingsHandler.data[0]?.name?.trim()) {
      toast.error('먼저 스케줄 이름을 입력해주세요.');
      return;
    }

    // 기존에 같은 활동명이 있는 경우, 타입 일괄 변경 (기본 활동 포함)
    // 같은 이름의 활동은 하나의 타입만 가져야 하므로, 타입 무관하게 모두 변경
    const affectedSlots = timeSlotsHandler.data.filter(slot => {
      return slot.activity.trim() === data.activity.trim();
    });

    if (affectedSlots.length > 0) {
      // 타입이 실제로 변경될 슬롯 수 카운트 (메시지용)
      const changedCount = affectedSlots.filter(slot => {
        const slotType = slot.isNetStudy ? 'net' : slot.isFixed ? 'fixed' : 'available';
        const newType = data.isNetStudy ? 'net' : data.isFixed ? 'fixed' : 'available';
        return slotType !== newType;
      }).length;

      // 모든 영향받는 타임슬롯 자동 업데이트 (동기적으로 처리)
      affectedSlots.forEach(slot => {
        timeSlotsHandler.updateItem(slot.id, {
          isFixed: data.isFixed,
          isNetStudy: data.isNetStudy
        });
      });

      // 업데이트를 즉시 저장하여 안정성 보장
      await timeSlotsHandler.saveNow();

      // 실제로 타입이 변경된 슬롯이 있는 경우만 메시지 표시
      if (changedCount > 0) {
        const newTypeName = data.isNetStudy ? '순공시간' : data.isFixed ? '고정시간' : '가용시간';
        toast.info(`기존 '${data.activity}' 타임슬롯 ${changedCount}개가 ${newTypeName}(으)로 변경되었습니다.`);
      }
    }

    // 현재 캘린더가 보고 있는 주의 시작일 사용
    let baseDate: Date;
    if (currentDateRange) {
      // 현재 보고 있는 주의 시작일 (일요일)
      baseDate = currentDateRange.start;
    } else {
      // currentDateRange가 없으면 고정 스케줄 시작일 사용 (fallback)
      const startDate = settingsHandler.data[0]?.startDate;
      if (!startDate) {
        toast.error('먼저 시작일을 선택해주세요.');
        return;
      }
      baseDate = new Date(startDate);
    }

    let currentScheduleSettings = fixedScheduleSettings;

    // fixedScheduleSettings가 없으면 먼저 settings를 저장하고 로드
    if (!currentScheduleSettings) {
      try {
        await settingsHandler.saveNow();
        currentScheduleSettings = await loadFixedScheduleInfo();

        if (!currentScheduleSettings) {
          toast.error('스케줄 설정을 저장하는 중 오류가 발생했습니다.');
          return;
        }
      } catch (error) {
        toast.error('스케줄 설정을 저장하는 중 오류가 발생했습니다.');
        return;
      }
    }

    const fixedScheduleId = currentScheduleSettings.id;

    if (!fixedScheduleId) {
      toast.error('스케줄 설정을 먼저 저장해주세요.');
      return;
    }

    // 선택된 요일별로 TimeSlot 생성
    const baseDayOfWeek = baseDate.getDay(); // 0=일요일, 1=월요일, ..., 6=토요일

    // 충돌할 TimeSlot ID 목록
    const conflictingIds: string[] = [];

    // 새로 생성할 TimeSlot 목록
    const newTimeSlots: any[] = [];

    data.selectedDays.forEach(targetDayOfWeek => {
      // 해당 요일의 날짜 계산
      let dayOffset = targetDayOfWeek - baseDayOfWeek;
      if (dayOffset < 0) dayOffset += 7; // 다음 주로 넘어가는 경우

      const targetDate = new Date(baseDate);
      targetDate.setDate(baseDate.getDate() + dayOffset);

      // 시작 시간과 끝 시간 DateTime 생성
      const startHours = Math.floor(data.startTime / 60);
      const startMinutes = data.startTime % 60;
      const endHours = Math.floor(data.endTime / 60);
      const endMinutes = data.endTime % 60;

      const startDateTime = new Date(targetDate);
      startDateTime.setHours(startHours, startMinutes, 0, 0);

      const endDateTime = new Date(targetDate);
      endDateTime.setHours(endHours, endMinutes, 0, 0);

      // 자정을 넘어가는 경우 처리 (endTime < startTime이면 다음 날)
      if (data.endTime < data.startTime) {
        endDateTime.setDate(endDateTime.getDate() + 1);
      }

      // 충돌 검사: 같은 요일, 시간 범위 겹침
      timeSlotsHandler.data.forEach(existingSlot => {
        const existingDate = new Date(existingSlot.startDateTime);
        const existingDayOfWeek = existingDate.getDay();

        if (existingDayOfWeek === targetDayOfWeek) {
          const existingStart = new Date(existingSlot.startDateTime);
          const existingEnd = new Date(existingSlot.endDateTime);

          // 시간 범위 겹침 체크
          if (startDateTime < existingEnd && endDateTime > existingStart) {
            conflictingIds.push(existingSlot.id);
          }
        }
      });

      // duration 계산
      const durationMinutes = (endDateTime.getTime() - startDateTime.getTime()) / (1000 * 60);

      // 새 TimeSlot 생성
      const uniqueId = uuidv4();
      newTimeSlots.push({
        id: uniqueId,
        fixedScheduleId,
        startDateTime,
        endDateTime,
        activity: data.activity,
        isFixed: data.isFixed,
        isNetStudy: data.isNetStudy,
        studyHours: durationMinutes,
        netStudyTimeId: null,
        netStudyTime: null,
        createdAt: new Date(),
        updatedAt: new Date()
      });
    });

    // 충돌하는 TimeSlot 삭제 (덮어쓰기)
    conflictingIds.forEach(id => {
      timeSlotsHandler.deleteItem(id);
      // 자기 관찰 섹션에 삭제 이벤트 발행
      emitTimeSlotEvent({
        type: 'DELETE',
        id
      });
    });

    // 한 번에 모든 TimeSlot 추가 (React 배칭 문제 해결)
    timeSlotsHandler.addItems(newTimeSlots);

    // 자기 관찰 섹션에 이벤트 발행
    newTimeSlots.forEach(timeSlot => {
      emitTimeSlotEvent({
        type: 'ADD',
        timeSlot
      });
    });

    // 캘린더를 첫 번째 생성된 날짜로 이동
    if (newTimeSlots.length > 0 && timeSlotCalendarRef.current) {
      const firstSlotDate = new Date(newTimeSlots[0].startDateTime);
      timeSlotCalendarRef.current.gotoDate(firstSlotDate);
    }

    toast.success(`${newTimeSlots.length}개의 시간 슬롯이 일괄 추가되었습니다.`);

    // 커스텀 활동 목록은 각 컴포넌트가 열릴 때 자동으로 로드됨
  }, [settingsHandler, fixedScheduleSettings, loadFixedScheduleInfo, timeSlotsHandler, emitTimeSlotEvent, currentDateRange]);

  /**
   * 순공시간 Auto-save (pendingNetTimeChanges 변경 시 자동 저장)
   */
  const saveNetStudyTimesDebounced = useCallback(async () => {
    if (Object.keys(pendingNetTimeChanges).length === 0) return;

    try {
      const dataToSave = Object.entries(pendingNetTimeChanges).map(([dateStr, date]) => {
        const duration = date ? (date.getHours() * 60 + date.getMinutes()) : 0;
        const existingItem = netStudyTimes.find(
          item => dayjs.utc(item.date).format('YYYY-MM-DD') === dateStr
        );

        return {
          id: existingItem?.id || uuidv4(),
          date: dayjs.utc(dateStr).toDate(),
          duration,
          createdAt: existingItem?.createdAt || new Date(),
          updatedAt: new Date()
        };
      });

      await netStudyTimesApi.saveAll(dataToSave);
      setPendingNetTimeChanges({});
      await loadNetStudyTimes();
    } catch (error) {
    }
  }, [pendingNetTimeChanges, netStudyTimes, loadNetStudyTimes]);

  // pendingNetTimeChanges 변경 시 1초 후 자동 저장
  useEffect(() => {
    if (Object.keys(pendingNetTimeChanges).length === 0) return;

    const timer = setTimeout(() => {
      saveNetStudyTimesDebounced();
    }, 1000);

    // 클린업: 페이지를 벗어날 때 즉시 저장
    return () => {
      clearTimeout(timer);
      // 미저장 변경사항이 있다면 즉시 저장
      if (Object.keys(pendingNetTimeChanges).length > 0) {
        saveNetStudyTimesDebounced();
      }
    };
  }, [pendingNetTimeChanges, saveNetStudyTimesDebounced]);

  // 날짜별 시간 통계 (Week 뷰용)
  const dailyTimeStats = useMemo(() => {
    if (!currentDateRange || currentView !== 'timeGridWeek') {
      return [];
    }

    const stats: Array<{
      date: Date;
      dayOfWeek: string;
      fixedMinutes: number;
      availableMinutes: number;
      netStudyMinutes: number;
    }> = [];

    const currentDate = new Date(currentDateRange.start);

    // 7일간 순회 (일~토)
    for (let i = 0; i < 7; i++) {
      const dateStr = dayjs(currentDate).format('YYYY-MM-DD');

      // 해당 날짜의 TimeSlot 필터링 및 합계
      let fixedMinutes = 0;
      let availableMinutes = 0;
      let netStudyMinutes = 0;

      timeSlotsHandler.data.forEach(slot => {
        const slotDate = dayjs(slot.startDateTime).format('YYYY-MM-DD');
        if (slotDate === dateStr) {
          const duration = (new Date(slot.endDateTime).getTime() - new Date(slot.startDateTime).getTime()) / (1000 * 60);
          if (slot.isNetStudy) {
            netStudyMinutes += duration;
          } else if (slot.isFixed) {
            fixedMinutes += duration;
          } else {
            availableMinutes += duration;
          }
        }
      });

      // 요일 이름 배열
      const dayNames = ['일', '월', '화', '수', '목', '금', '토'] as const;

      stats.push({
        date: new Date(currentDate),
        dayOfWeek: dayNames[currentDate.getDay()] as string,
        fixedMinutes: Math.round(fixedMinutes),
        availableMinutes: Math.round(availableMinutes),
        netStudyMinutes: Math.round(netStudyMinutes)
      });

      currentDate.setDate(currentDate.getDate() + 1);
    }

    return stats;
  }, [currentDateRange, currentView, timeSlotsHandler.data]);

  return (
    <div className="space-y-6">
      <AITutorGuide
        title="AI 학습 가이드"
        objectives={[
          "① 주간 고정 스케줄을 체계적으로 관리하고 시간대별 활동을 계획하여 규칙적인 생활 패턴을 구축할 수 있다.",
          "② 반복되는 일정들을 미리 설정하여 효율적인 시간 배분을 실현하고 학습 시간을 확보할 수 있다."
        ]}
        method="시작일과 종료일을 설정하고, 주간 시간표에 고정적으로 반복되는 활동들(수업, 식사, 수면 등)을 배치하여 체계적인 일정 관리 기반을 마련한다."
        requiredFields={[
          "스케줄 이름, 시작일, 종료일",
          "시간표 편집: 일반 클릭으로 활동 내용 수정",
          "복사 단축키: Ctrl/Cmd + 드래그"
        ]}
        enhanced={shouldBeExpanded}
        initiallyExpanded={shouldBeExpanded}
      />

      {/* 기간 설정 */}
      <Card className="bg-white gap-1">
        <CardHeader>
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2 flex-wrap">
              <CardTitle className="text-lg md:text-xl font-semibold text-gray-800 m-0 whitespace-nowrap">
                고정 시간표 설정
              </CardTitle>
              <AutoSaveIndicator isSaving={settingsHandler.isSaving} />
            </div>
            <p className="text-sm text-gray-500">스케줄 기간과 이름을 설정합니다</p>
          </div>
        </CardHeader>
        <CardContent className="bg-white">
          {settingsHandler.isLoading ? (
            <SectionLoading />
          ) : (
            <>
          {/* 스케줄 이름(50%), 시작일(25%), 종료일(25%) - 한 줄 배치 */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* 스케줄 이름 - 50% (2칸) */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                스케줄 이름 <span className="text-red-500">*</span>
              </label>
              {isEditMode ? (
                <DebouncedInput
                  value={settingsHandler.data[0]?.name || ''}
                  onChange={(value) => {
                    const firstItem = settingsHandler.data[0];
                    if (firstItem) {
                      settingsHandler.updateItem(firstItem.id, { name: value });
                    }
                  }}
                  placeholder="나의 고정 시간 관리"
                  className="text-left placeholder:text-gray-500 w-full"
                />
              ) : (
                <div className="p-3 bg-gray-50 rounded-md text-gray-900 border">
                  {settingsHandler.data[0]?.name || '스케줄 이름이 설정되지 않았습니다'}
                </div>
              )}
            </div>

            {/* 시작일 - 25% (1칸) */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                시작일 <span className="text-red-500">*</span>
              </label>
              {isEditMode ? (
                <DatePicker
                  value={settingsHandler.data[0]?.startDate ? dayjs(settingsHandler.data[0].startDate).format('YYYY-MM-DD') : undefined}
                  onChange={(date) => {
                    const firstItem = settingsHandler.data[0];
                    if (firstItem && date) {
                      settingsHandler.updateItem(firstItem.id, { startDate: new Date(date) });
                    }
                  }}
                  placeholder="시작일 선택"
                  className="w-full justify-start text-left"
                  {...getHighlightDates(sessionData, settingsHandler.data[0])}
                />
              ) : (
                <div className="p-3 bg-gray-50 rounded-md text-gray-900 border">
                  {settingsHandler.data[0]?.startDate ? new Date(settingsHandler.data[0].startDate).toLocaleDateString() : '시작일이 설정되지 않았습니다'}
                </div>
              )}
            </div>

            {/* 종료일 - 25% (1칸) */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                종료일 <span className="text-red-500">*</span>
              </label>
              {isEditMode ? (
                <DatePicker
                  value={settingsHandler.data[0]?.endDate ? dayjs(settingsHandler.data[0].endDate).format('YYYY-MM-DD') : undefined}
                  onChange={(date) => {
                    const firstItem = settingsHandler.data[0];
                    if (firstItem && date) {
                      settingsHandler.updateItem(firstItem.id, { endDate: new Date(date) });
                    }
                  }}
                  placeholder="종료일 선택"
                  minDate={settingsHandler.data[0]?.startDate ?? undefined}
                  className="w-full justify-start text-left"
                  {...getHighlightDates(sessionData, settingsHandler.data[0])}
                />
              ) : (
                <div className="p-3 bg-gray-50 rounded-md text-gray-900 border">
                  {settingsHandler.data[0]?.endDate ? new Date(settingsHandler.data[0].endDate).toLocaleDateString() : '종료일이 설정되지 않았습니다'}
                </div>
              )}
            </div>
          </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* 주간 시간표 */}
      <Card className="bg-white gap-1">
        <CardHeader>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap w-full md:w-auto">
              <Calendar className="h-5 w-5 text-gray-600" />
              <CardTitle className="text-lg md:text-xl font-semibold text-gray-800 m-0 whitespace-nowrap">
                주간 시간표
              </CardTitle>
              <AutoSaveIndicator isSaving={timeSlotsHandler.isSaving} />
            </div>

            {/* 일괄 입력 및 커스텀 활동 관리 버튼 (데스크톱만) */}
            {isEditMode && (
              <div className="hidden md:flex items-center gap-2">
                <Button
                  onClick={() => setIsBatchModalOpen(true)}
                  className="flex items-center gap-1.5"
                  size="sm"
                >
                  <Grid3x3 className="h-4 w-4" />
                  <span className="text-sm">일괄 입력</span>
                </Button>
                <Button
                  onClick={handleOpenCustomActivityManager}
                  variant="outline"
                  className="flex items-center gap-1.5"
                  size="sm"
                >
                  <Settings className="h-4 w-4" />
                  <span className="text-sm">커스텀 활동 관리</span>
                </Button>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent className="bg-white px-6">
          {(settingsHandler.isLoading || timeSlotsHandler.isLoading) ? (
            <SectionLoading />
          ) : (
          <TimeSlotCalendar
            ref={timeSlotCalendarRef}
            timeSlots={timeSlotsHandler.data}
            isEditMode={isEditMode}
            sessionId={sessionId}
            onUpdateTimeSlot={(id, updates: TimeSlotUpdateFields) => {
              // 로컬 상태 업데이트
              timeSlotsHandler.updateItem(id, updates);

              // 자기 관찰 섹션에 업데이트 이벤트 발행
              emitTimeSlotEvent({
                type: 'UPDATE',
                id,
                timeSlot: updates
              });
            }}
            onDeleteTimeSlot={(id) => {
              // 로컬 상태에서 삭제
              timeSlotsHandler.deleteItem(id);

              // 자기 관찰 섹션에 삭제 이벤트 발행
              emitTimeSlotEvent({
                type: 'DELETE',
                id
              });
            }}
            onAddTimeSlot={handleAddTimeSlotToCalendar}
            onViewChange={setCurrentView}
            onDateRangeChange={(start, end) => setCurrentDateRange({ start, end })}
            initialDate={settingsHandler.data[0]?.startDate ? new Date(settingsHandler.data[0].startDate) : undefined}
            onBatchInput={() => setIsBatchModalOpen(true)}
            sessionStartDate={sessionData?.startDate ?? undefined}
            sessionEndDate={sessionData?.endDate ?? undefined}
            fixedScheduleStartDate={settingsHandler.data[0]?.startDate ?? null}
            fixedScheduleEndDate={settingsHandler.data[0]?.endDate ?? null}
          />
          )}

          {/* 주간 시간 통계 (Week 뷰에서만 표시) */}
          {currentView === 'timeGridWeek' && dailyTimeStats.length > 0 && (
            <div className="mt-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">📊 주간 시간 통계</h3>

              {/* 데스크톱: 테이블 형태 */}
              <div className="hidden md:block">
                <Table className="border border-gray-300 rounded-md table-fixed">
                  <TableHeader>
                    <TableRow>
                      <TableHead className={WEEKLY_STATS_COLUMN_WIDTHS.date}>날짜</TableHead>
                      <TableHead className={`text-center ${WEEKLY_STATS_COLUMN_WIDTHS.fixedTime}`}>고정시간</TableHead>
                      <TableHead className={`text-center ${WEEKLY_STATS_COLUMN_WIDTHS.availableTime}`}>가용시간</TableHead>
                      <TableHead className={`text-center ${WEEKLY_STATS_COLUMN_WIDTHS.netStudyTime}`}>순공시간</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {dailyTimeStats.map((stat, idx) => {
                      return (
                        <TableRow key={idx} className="last:border-b-0">
                          <TableCell className={`font-medium ${WEEKLY_STATS_COLUMN_WIDTHS.date}`}>
                            {stat.dayOfWeek} {stat.date.getMonth() + 1}/{stat.date.getDate()}
                          </TableCell>
                          <TableCell className={`text-center ${WEEKLY_STATS_COLUMN_WIDTHS.fixedTime}`}>{formatMinutesToDuration(stat.fixedMinutes)}</TableCell>
                          <TableCell className={`text-center ${WEEKLY_STATS_COLUMN_WIDTHS.availableTime}`}>{formatMinutesToDuration(stat.availableMinutes)}</TableCell>
                          <TableCell className={`text-center ${WEEKLY_STATS_COLUMN_WIDTHS.netStudyTime}`}>
                            {formatMinutesToDuration(stat.netStudyMinutes)}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              {/* 모바일: 카드 형태 */}
              <div className="md:hidden max-h-[500px] overflow-y-auto space-y-3 sm:space-y-4">
                {dailyTimeStats.map((stat, idx) => {
                  return (
                    <div key={idx} className="rounded-lg p-3 sm:p-4 space-y-2 sm:space-y-3 bg-white shadow-sm border border-gray-300">
                      <div className="font-semibold text-gray-900 mb-2">
                        {stat.dayOfWeek} {stat.date.getMonth() + 1}/{stat.date.getDate()}
                      </div>
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-gray-600">고정시간</span>
                          <span className="text-sm font-medium text-gray-900">{formatMinutesToDuration(stat.fixedMinutes)}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-gray-600">가용시간</span>
                          <span className="text-sm font-medium text-gray-900">{formatMinutesToDuration(stat.availableMinutes)}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-gray-600">순공시간</span>
                          <span className="text-sm font-medium text-gray-900">{formatMinutesToDuration(stat.netStudyMinutes)}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 일괄 입력 모달 */}
      <BatchTimeSlotModal
        open={isBatchModalOpen}
        onOpenChange={setIsBatchModalOpen}
        onBatchCreate={handleBatchCreate}
        sessionId={sessionId}
      />

      {/* 커스텀 활동 관리 모달 */}
      <CustomActivityManager
        isOpen={isCustomActivityManagerOpen}
        onClose={() => setIsCustomActivityManagerOpen(false)}
        sessionId={sessionId}
        activities={customActivities}
        onRefresh={handleRefreshCustomActivities}
      />
    </div>
  );
}

