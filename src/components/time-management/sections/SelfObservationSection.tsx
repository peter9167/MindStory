'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import DatePicker from '@/components/ui/date-picker';
import ValidationModal from '@/components/ui/validation-modal';
import { AutoSaveIndicator } from '@/components/ui/auto-save-indicator';
import { SectionLoading } from '@/components/ui/section-loading';
import { useAutoSave } from '@/hooks/useAutoSave';
import {
  selfObservationsApi,
  loadAllSelfObservationData,
  createDefaultSelfObservation,
  validateSelfObservation
} from '@/lib/api/time-management/selfObservations';
import {
  selfObservationRecordsApi,
  createDefaultSelfObservationRecord,
  validateSelfObservationRecords
} from '@/lib/api/time-management/selfObservationRecords';
import { timeSlotsApi } from '@/lib/api/time-management/timeSlots';
import { fixedScheduleSettingsApi } from '@/lib/api/time-management/fixedScheduleSettings';
import { useTimeSlotSync } from '@/contexts/TimeSlotSyncContext';
import dayjs from '@/utils/dayjs';
import { v4 as uuidv4 } from 'uuid';
import {
  BarChart3,
  Download
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { DEFAULT_CATEGORIES } from '@/lib/constants/activity-categories';
import SelfObservationTable, { ObservationRow } from '../../self-observation/SelfObservationTable';
import type { SelfObservation, SelfObservationRecord, FixedScheduleSettings } from '@/types/time-management';
import type { TimeManagementSessionData } from '@/lib/api/sessions';
import { getHighlightDates } from '@/lib/utils/highlight-dates';

interface SelfObservationSectionProps {
  isEditMode: boolean;
  sessionId: string;
  sessionData: TimeManagementSessionData | null;
  fixedScheduleData: FixedScheduleSettings | null;
  isCompleted?: boolean;
  onHandlerReady?: (handler: any) => void;
}

export default function SelfObservationSection({
  isEditMode,
  sessionId,
  sessionData,
  fixedScheduleData,
  isCompleted = false,
  onHandlerReady
}: SelfObservationSectionProps) {
  // TimeSlot 동기화 Context
  const { subscribeToTimeSlotEvents, emitSelfObservationEvent } = useTimeSlotSync();

  // 초기 로딩 상태
  const [isInitializing, setIsInitializing] = useState(true);

  // 이전 날짜 추적 (불필요한 reload 방지)
  const previousDatesRef = React.useRef<{
    observationStartDate: string | null;
    observationEndDate: string | null;
  }>({ observationStartDate: null, observationEndDate: null });

  // useAutoSave 훅 사용 (skipInitialLoad: true - 통합 로드 사용)
  const settingsHandler = useAutoSave<SelfObservation>({
    sessionId,
    defaultItem: createDefaultSelfObservation,
    validate: validateSelfObservation,
    loadData: selfObservationsApi.getAll,
    saveData: selfObservationsApi.saveAll,
    skipInitialLoad: true,
    onChange: (settings) => {
      // 날짜가 실제로 변경되었을 때만 이전 값 업데이트
      // (TimeSlot 동기화는 useEffect에서 처리됨)
      const current = settings[0];
      if (!current) return;

      const currentStartDate = current.observationStartDate;
      const currentEndDate = current.observationEndDate;
      const prevStartDate = previousDatesRef.current.observationStartDate;
      const prevEndDate = previousDatesRef.current.observationEndDate;

      // 날짜가 실제로 변경되었는지 확인
      const datesChanged =
        currentStartDate !== prevStartDate ||
        currentEndDate !== prevEndDate;

      if (datesChanged) {
        // 이전 값 업데이트
        previousDatesRef.current = {
          observationStartDate: currentStartDate,
          observationEndDate: currentEndDate
        };
        // reload() 제거 - useEffect에서 loadTimeSlotsForDateRange 호출함
      }
    }
  });

  // settingsHandler를 ref에 저장 (recordsHandler에서 사용)
  const settingsHandlerRef = React.useRef(settingsHandler);
  React.useEffect(() => {
    settingsHandlerRef.current = settingsHandler;
  }, [settingsHandler]);

  const recordsHandler = useAutoSave<SelfObservationRecord>({
    sessionId,
    defaultItem: () => {
      const selfObservation = settingsHandler.data[0];
      if (!selfObservation) {
        throw new Error('자기 관찰 기본 설정을 먼저 생성해주세요');
      }
      return createDefaultSelfObservationRecord(selfObservation.id);
    },
    validate: validateSelfObservationRecords,
    loadData: selfObservationRecordsApi.getAll,
    saveData: async (sessionId: string, data: SelfObservationRecord[]) => {
      // Settings가 없으면 저장 스킵 (에러 던지지 않음)
      const currentSettings = settingsHandlerRef.current.data[0];
      if (!currentSettings) {
        return;
      }

      // Settings가 있으면 정상 저장
      await selfObservationRecordsApi.saveAll(sessionId, data);
    },
    skipInitialLoad: true
  });

  // recordsHandler를 ref에 저장 (무한 루프 방지)
  const recordsHandlerRef = React.useRef(recordsHandler);
  React.useEffect(() => {
    recordsHandlerRef.current = recordsHandler;
  }, [recordsHandler]);

  // 컴포넌트 마운트 시 모든 데이터를 한 번에 로드
  useEffect(() => {
    const loadAllData = async () => {
      console.log('[SelfObservationSection] 통합 데이터 로드 시작:', {
        sessionId,
        timestamp: new Date().toISOString()
      });

      try {
        setIsInitializing(true);

        // 한 번의 API 호출로 모든 데이터 로드
        const allData = await loadAllSelfObservationData(sessionId);
        console.log('[SelfObservationSection] 통합 데이터 로드 완료:', allData);

        // 각 handler에 데이터 주입
        if (allData.settings) {
          settingsHandler.setInitialData([allData.settings]);
          // 이전 날짜 값 설정
          previousDatesRef.current = {
            observationStartDate: allData.settings.observationStartDate as string | null,
            observationEndDate: allData.settings.observationEndDate as string | null
          };
        } else {
          settingsHandler.setInitialData([]);
        }
        recordsHandler.setInitialData(allData.records);

      } catch (error) {
        console.error('[SelfObservationSection] 데이터 로드 실패:', error);
        toast.error('자기 관찰 데이터를 불러오는데 실패했습니다.');
      } finally {
        setIsInitializing(false);
        console.log('[SelfObservationSection] 통합 데이터 로드 완료');
      }
    };

    loadAllData();
  }, [sessionId]);

  // ValidationModal 상태
  const [validationModal, setValidationModal] = React.useState<{
    isOpen: boolean;
    title: string;
    items: string[];
  }>({
    isOpen: false,
    title: '',
    items: []
  });

  // 현재 설정 데이터
  const currentSettings = settingsHandler.data[0];

  // ObservationRecord를 ObservationRow로 변환
  const convertToObservationRows = (records: SelfObservationRecord[]): ObservationRow[] => {
    return records.map((record) => {
      // 만족도 숫자를 문자열로 변환 (0은 미선택 상태 = 빈 문자열)
      const satisfactionMap: Record<number, string> = {
        5: 'very-satisfied',
        4: 'satisfied',
        3: 'normal',
        2: 'dissatisfied',
        1: 'very-dissatisfied'
      };

      return {
        id: record.id,
        obstacleFactors: record.obstacleFactors || '',
        startTime: record.startTime,
        endTime: record.endTime,
        interruption: record.satisfactionLevel > 0 ? (satisfactionMap[record.satisfactionLevel] || '') : '',
        content: record.activity,
        method: record.conversionMethod || '',
        isAutoLoaded: record.isAutoLoaded,
        isFixed: record.isFixed,
        isNetStudy: record.isNetStudy,
        activityDate: record.activityDate ? new Date(record.activityDate) : null
      };
    });
  };

  // TimeSlot → ObservationRecord 변환 (자동 로드용)
  const convertTimeSlotsToRecords = useCallback((timeSlots: any[]): SelfObservationRecord[] => {
    const selfObservation = settingsHandlerRef.current.data[0];
    if (!selfObservation) return [];

    console.log('🔄 [convertTimeSlotsToRecords] TimeSlot 변환 시작, 개수:', timeSlots.length);
    if (timeSlots.length > 0) {
      console.log('🔄 [convertTimeSlotsToRecords] 첫 번째 TimeSlot:', {
        id: timeSlots[0].id,
        activity: timeSlots[0].activity,
        startDateTime: timeSlots[0].startDateTime
      });
    }

    return timeSlots.map((slot) => {
      // startDateTime, endDateTime을 분 단위로 변환
      const startDateTime = dayjs(slot.startDateTime);
      const endDateTime = dayjs(slot.endDateTime);

      const startTimeMinutes = startDateTime.hour() * 60 + startDateTime.minute();
      const endTimeMinutes = endDateTime.hour() * 60 + endDateTime.minute();

      // 자정 넘김 감지: endDateTime의 날짜가 startDateTime보다 큼
      const isOvernight = !startDateTime.isSame(endDateTime, 'day');

      // 날짜 추출 (YYYY-MM-DD 문자열 형식)
      const activityDateStr = dayjs(slot.startDateTime).format('YYYY-MM-DD');

      console.log('🔄 [convertTimeSlotsToRecords] 날짜 변환:', {
        slotId: slot.id,
        startDateTime: slot.startDateTime,
        activityDateStr,
        isOvernight
      });

      return {
        id: uuidv4(), // 클라이언트 UUID 생성 (isAutoLoaded로 자동 로드 구분)
        selfObservationId: selfObservation.id,
        activity: slot.activity || '',
        startTime: startTimeMinutes,
        endTime: endTimeMinutes,
        satisfactionLevel: 0, // 기본값: 미선택
        obstacleFactors: null,
        conversionMethod: null,
        isAutoLoaded: true,
        sourceTimeSlotId: slot.id,
        isFixed: slot.isFixed || false,       // TimeSlot의 isFixed 복사
        isNetStudy: slot.isNetStudy || false, // TimeSlot의 isNetStudy 복사
        isOvernight,                           // 자정 넘김 여부
        activityDate: activityDateStr,         // 활동 날짜 저장 (YYYY-MM-DD)
        createdAt: new Date(),
        updatedAt: new Date()
      };
    });
  }, []);

  // 날짜 범위에 따라 TimeSlot 자동 로드
  const loadTimeSlotsForDateRange = useCallback(async (startDate: Date, endDate: Date) => {
    if (!startDate || !endDate) return;

    try {
      const timeSlots = await timeSlotsApi.getByDateRange(sessionId, startDate, endDate);

      // 현재 TimeSlot ID 목록
      const currentTimeSlotIds = new Set(timeSlots.map(slot => slot.id));

      // 1. 삭제된 TimeSlot에 연결된 레코드 삭제
      const recordsToDelete = recordsHandlerRef.current.data.filter(
        record => record.sourceTimeSlotId && !currentTimeSlotIds.has(record.sourceTimeSlotId)
      );

      recordsToDelete.forEach(record => {
        recordsHandlerRef.current.deleteItem(record.id);
      });

      if (timeSlots && timeSlots.length > 0) {
        const autoRecords = convertTimeSlotsToRecords(timeSlots);

        // 2. 기존 레코드 Map 생성 (sourceTimeSlotId → record)
        const existingRecordsMap = new Map(
          recordsHandlerRef.current.data
            .filter(r => r.sourceTimeSlotId)
            .map(r => [r.sourceTimeSlotId, r])
        );

        // 3. TimeSlot Map 생성 (id → slot)
        const timeSlotsMap = new Map(timeSlots.map(slot => [slot.id, slot]));

        let addedCount = 0;
        let updatedCount = 0;

        autoRecords.forEach(newRecord => {
          if (!newRecord.sourceTimeSlotId) return;

          const existingRecord = existingRecordsMap.get(newRecord.sourceTimeSlotId);
          const timeSlot = timeSlotsMap.get(newRecord.sourceTimeSlotId);

          if (!existingRecord) {
            // 새로운 레코드 추가
            recordsHandlerRef.current.addItem(newRecord);
            addedCount++;
          } else if (timeSlot) {
            // 기존 레코드 업데이트 (activity, startTime, endTime, isFixed, isNetStudy)
            const startDateTime = dayjs(timeSlot.startDateTime);
            const endDateTime = dayjs(timeSlot.endDateTime);
            const startTimeMinutes = startDateTime.hour() * 60 + startDateTime.minute();
            const endTimeMinutes = endDateTime.hour() * 60 + endDateTime.minute();

            // 변경사항 확인
            const hasChanges =
              existingRecord.activity !== timeSlot.activity ||
              existingRecord.startTime !== startTimeMinutes ||
              existingRecord.endTime !== endTimeMinutes ||
              existingRecord.isFixed !== (timeSlot.isFixed || false) ||
              existingRecord.isNetStudy !== (timeSlot.isNetStudy || false);

            if (hasChanges) {
              recordsHandlerRef.current.updateItem(existingRecord.id, {
                activity: timeSlot.activity,
                startTime: startTimeMinutes,
                endTime: endTimeMinutes,
                isFixed: timeSlot.isFixed || false,
                isNetStudy: timeSlot.isNetStudy || false
              });
              updatedCount++;
            }
          }
        });

        const totalChanges = recordsToDelete.length + addedCount + updatedCount;
        if (totalChanges > 0) {
          const messages = [];
          if (addedCount > 0) {
            messages.push(`${addedCount}개 추가`);
          }
          if (updatedCount > 0) {
            messages.push(`${updatedCount}개 업데이트`);
          }
          if (recordsToDelete.length > 0) {
            messages.push(`${recordsToDelete.length}개 삭제`);
          }
          toast.success(`고정 시간표 동기화: ${messages.join(', ')}`);
        }
      } else if (recordsToDelete.length > 0) {
        // TimeSlot이 없지만 삭제할 레코드가 있는 경우
        toast.success(`고정 시간표 동기화: ${recordsToDelete.length}개 삭제`);
      }
    } catch (error) {
      toast.error('고정 시간표 데이터를 불러오는데 실패했습니다.');
    }
  }, [sessionId, convertTimeSlotsToRecords]);

  // 자동 동기화가 이미 실행되었는지 추적 (sessionStorage 사용)
  const AUTO_SYNC_KEY = `selfObservation_autoSynced_${sessionId}`;
  const hasAutoSyncedRef = useRef(false);

  // 고정 시간표 기간을 자기 관찰 기간으로 자동 설정 (초기 마운트 시 한 번만)
  useEffect(() => {
    // sessionStorage에서 자동 동기화 상태 확인
    const alreadySynced = sessionStorage.getItem(AUTO_SYNC_KEY) === 'true';

    // 이미 동기화되었으면 건너뜀
    if (hasAutoSyncedRef.current || alreadySynced) {
      hasAutoSyncedRef.current = true;
      return;
    }

    // 초기 로딩 중이면 건너뜀
    if (settingsHandler.isLoading) {
      return;
    }

    const syncDatesFromFixedSchedule = async () => {
      try {
        // 날짜 소스 결정 (우선순위: 고정 시간표 > 세션)
        let startDate: string | null = null;
        let endDate: string | null = null;
        let source: string = '';

        // 1. 고정 시간표 날짜 확인
        const fixedScheduleSettings = await fixedScheduleSettingsApi.getAll(sessionId);
        if (fixedScheduleSettings.length > 0 && fixedScheduleSettings[0]) {
          const fixed = fixedScheduleSettings[0];
          if (fixed.startDate && fixed.endDate) {
            // Date를 YYYY-MM-DD 문자열로 변환
            startDate = fixed.startDate instanceof Date
              ? dayjs(fixed.startDate).format('YYYY-MM-DD')
              : String(fixed.startDate).split('T')[0] ?? '';
            endDate = fixed.endDate instanceof Date
              ? dayjs(fixed.endDate).format('YYYY-MM-DD')
              : String(fixed.endDate).split('T')[0] ?? '';
            source = '고정 시간표';
          }
        }

        // 2. 고정 시간표 날짜가 없으면 세션 날짜로 fallback
        if (!startDate || !endDate) {
          if (sessionData?.startDate && sessionData?.endDate) {
            startDate = sessionData.startDate;
            endDate = sessionData.endDate;
            source = '세션';
          }
        }

        // 3. 둘 다 없으면 종료 (sessionStorage는 설정하지 않음 - 나중에 날짜가 추가되면 다시 시도)
        if (!startDate || !endDate) {
          return;
        }

        // 현재 설정 확인 (ref 사용)
        const currentData = settingsHandlerRef.current.data[0];

        // ⚠️ 중요: 날짜가 비어있을 때만 자동 채우기
        // 이미 날짜가 설정되어 있으면 사용자가 수동으로 변경했을 수 있으므로 건드리지 않음
        const needsSync = !currentData?.observationStartDate || !currentData?.observationEndDate;

        if (!needsSync) {
          hasAutoSyncedRef.current = true;
          sessionStorage.setItem(AUTO_SYNC_KEY, 'true');
          return;
        }

        // 자기 관찰 설정이 없으면 생성, 있으면 업데이트
        if (!currentData) {
          settingsHandlerRef.current.addItem({
            sessionId,
            observationDate: startDate,
            observationStartDate: startDate,
            observationEndDate: endDate
          });
        } else {
          settingsHandlerRef.current.updateItem(currentData.id, {
            observationStartDate: startDate,
            observationEndDate: endDate
          });
        }

        toast.success(`${source} 기간과 동기화되었습니다.`);
        hasAutoSyncedRef.current = true;
        sessionStorage.setItem(AUTO_SYNC_KEY, 'true');
      } catch (error) {
        console.error('[SelfObservation] 기간 동기화 실패:', error);
        hasAutoSyncedRef.current = true;
        sessionStorage.setItem(AUTO_SYNC_KEY, 'true');
      }
    };

    syncDatesFromFixedSchedule();
  }, [sessionId, settingsHandler.isLoading, sessionData?.startDate, sessionData?.endDate]);

  // 날짜 범위 변경 시 TimeSlot 자동 로드
  // recordsHandler 로딩이 완료된 후에만 실행 (타이밍 문제 방지)
  useEffect(() => {
    // recordsHandler가 로딩 중이면 대기
    if (recordsHandler.isLoading) return;

    if (currentSettings?.observationStartDate && currentSettings?.observationEndDate) {
      const startDate = new Date(currentSettings.observationStartDate);
      const endDate = new Date(currentSettings.observationEndDate);
      loadTimeSlotsForDateRange(startDate, endDate);
    }
  }, [currentSettings?.observationStartDate, currentSettings?.observationEndDate, recordsHandler.isLoading, recordsHandler.data.length, loadTimeSlotsForDateRange]);

  // TimeSlot 이벤트 리스너 (주간 시간표 → 자기 관찰)
  useEffect(() => {
    const unsubscribe = subscribeToTimeSlotEvents((event) => {
      // 날짜 범위가 설정되지 않았으면 무시 (ref 사용)
      const settings = settingsHandlerRef.current.data[0];

      if (!settings?.observationStartDate || !settings?.observationEndDate) {
        return;
      }

      const startDateDay = dayjs(settings.observationStartDate).startOf('day');
      const endDateDay = dayjs(settings.observationEndDate).startOf('day');

      switch (event.type) {
        case 'ADD': {
          const timeSlot = event.timeSlot;
          const slotDateDay = dayjs(timeSlot.startDateTime).startOf('day');

          // 날짜 범위 내의 TimeSlot인지 확인 (시간 제외, 날짜만 비교)
          if ((slotDateDay.isAfter(startDateDay) || slotDateDay.isSame(startDateDay)) &&
              (slotDateDay.isBefore(endDateDay) || slotDateDay.isSame(endDateDay))) {
            // 중복 체크: 이미 동일한 sourceTimeSlotId가 있는지 확인
            const exists = recordsHandlerRef.current.data.some(r => r.sourceTimeSlotId === timeSlot.id);

            if (exists) {
              return;
            }

            // TimeSlot → ObservationRecord 변환
            const startDateTime = dayjs(timeSlot.startDateTime);
            const endDateTime = dayjs(timeSlot.endDateTime);

            const startTimeMinutes = startDateTime.hour() * 60 + startDateTime.minute();
            const endTimeMinutes = endDateTime.hour() * 60 + endDateTime.minute();

            // 자정 넘김 감지: endDateTime의 날짜가 startDateTime보다 큼
            const isOvernight = !startDateTime.isSame(endDateTime, 'day');

            // 날짜 추출 (YYYY-MM-DD 문자열 형식)
            const activityDateStr = dayjs(timeSlot.startDateTime).format('YYYY-MM-DD');

            const newRecord = {
              id: uuidv4(), // 클라이언트 UUID 생성
              selfObservationId: settings.id,
              activity: timeSlot.activity || '',
              startTime: startTimeMinutes,
              endTime: endTimeMinutes,
              satisfactionLevel: 0, // 기본값: 미선택
              obstacleFactors: null,
              conversionMethod: null,
              isAutoLoaded: true,
              sourceTimeSlotId: timeSlot.id,
              isFixed: timeSlot.isFixed || false,       // TimeSlot의 isFixed 복사
              isNetStudy: timeSlot.isNetStudy || false, // TimeSlot의 isNetStudy 복사
              isOvernight,                               // 자정 넘김 여부
              activityDate: activityDateStr              // 활동 날짜 저장 (YYYY-MM-DD)
            };

            recordsHandlerRef.current.addItem(newRecord);

            toast.success('주간 시간표에서 활동이 추가되었습니다.');
          }
          break;
        }
        case 'UPDATE': {
          // TimeSlot 업데이트 시 연결된 ObservationRecord도 업데이트
          const timeSlotId = event.id;
          const updates = event.timeSlot;

          const targetRecord = recordsHandlerRef.current.data.find(r => r.sourceTimeSlotId === timeSlotId);
          if (!targetRecord) return;

          const updateData: Partial<SelfObservationRecord> = {};

          // activity 업데이트
          if (updates.activity !== undefined) {
            updateData.activity = updates.activity;
          }

          // startDateTime 업데이트
          if (updates.startDateTime !== undefined) {
            const startDateTime = dayjs(updates.startDateTime);
            updateData.startTime = startDateTime.hour() * 60 + startDateTime.minute();
          }

          // endDateTime 업데이트
          if (updates.endDateTime !== undefined) {
            const endDateTime = dayjs(updates.endDateTime);
            updateData.endTime = endDateTime.hour() * 60 + endDateTime.minute();
          }

          // isOvernight 업데이트 (startDateTime과 endDateTime이 모두 있을 때)
          if (updates.startDateTime !== undefined && updates.endDateTime !== undefined) {
            const startDateTime = dayjs(updates.startDateTime);
            const endDateTime = dayjs(updates.endDateTime);
            updateData.isOvernight = !startDateTime.isSame(endDateTime, 'day');
          }

          // isFixed 업데이트
          if (updates.isFixed !== undefined) {
            updateData.isFixed = updates.isFixed;
          }

          // isNetStudy 업데이트
          if (updates.isNetStudy !== undefined) {
            updateData.isNetStudy = updates.isNetStudy;
          }

          recordsHandlerRef.current.updateItem(targetRecord.id, updateData);
          toast.success('주간 시간표 변경사항이 반영되었습니다.');
          break;
        }
        case 'DELETE': {
          // TimeSlot 삭제 시 연결된 ObservationRecord도 삭제
          const recordToDelete = recordsHandlerRef.current.data.find(record => record.sourceTimeSlotId === event.id);
          if (recordToDelete) {
            recordsHandlerRef.current.deleteItem(recordToDelete.id);
          }
          break;
        }
      }
    });

    return () => unsubscribe();
  }, [subscribeToTimeSlotEvents]);

  // 통합 handler 생성
  const unifiedHandler = useMemo(() => ({
    checkSaveStatus: async () => {
      const missingItems: string[] = [];

      // 1. 관찰 날짜 범위 체크 (ref 사용)
      const currentSettings = settingsHandlerRef.current.data[0];
      if (!currentSettings?.observationStartDate || !currentSettings?.observationEndDate) {
        missingItems.push('관찰 날짜 범위(시작일~종료일)를 설정해주세요');
      }

      // 2. 시간대별 기록 체크 - 제거됨 (기록 없어도 완료 가능)

      const hasData = (currentSettings?.observationStartDate && currentSettings?.observationEndDate) || recordsHandlerRef.current.data.length > 0;
      const isValid = missingItems.length === 0;

      return {
        hasData,
        isValid,
        missingItems
      };
    }
  }), []);

  // 통합 handler를 상위 컴포넌트에 전달
  useEffect(() => {
    if (onHandlerReady) {
      onHandlerReady(unifiedHandler);
    }
  }, [onHandlerReady, unifiedHandler]);

  /**
   * 관찰 데이터 행 업데이트
   */
  const handleUpdateRow = useCallback((id: string, updatedRow: Partial<ObservationRow>) => {
    const record = recordsHandlerRef.current.data.find(r => r.id === id);

    // ObservationRow를 ObservationRecord로 역변환
    const recordUpdate: Partial<SelfObservationRecord> = {};

    // 각 필드별로 안전하게 업데이트
    if (updatedRow.content !== undefined) {
      recordUpdate.activity = updatedRow.content;
    }
    if (updatedRow.startTime !== undefined && updatedRow.startTime !== null) {
      recordUpdate.startTime = updatedRow.startTime;
    }
    if (updatedRow.endTime !== undefined && updatedRow.endTime !== null) {
      recordUpdate.endTime = updatedRow.endTime;
    }
    if (updatedRow.interruption !== undefined) {
      // 만족도는 숫자로 변환 (빈 문자열은 0 = 미선택)
      const satisfactionMap: Record<string, number> = {
        'very-satisfied': 5,
        'satisfied': 4,
        'normal': 3,
        'dissatisfied': 2,
        'very-dissatisfied': 1
      };
      recordUpdate.satisfactionLevel = updatedRow.interruption ? (satisfactionMap[updatedRow.interruption] || 0) : 0;
    }
    if (updatedRow.obstacleFactors !== undefined) {
      recordUpdate.obstacleFactors = updatedRow.obstacleFactors || null;
    }
    if (updatedRow.method !== undefined) {
      recordUpdate.conversionMethod = updatedRow.method || null;
    }

    recordsHandlerRef.current.updateItem(id, recordUpdate);

    // 역방향 동기화: sourceTimeSlotId가 있으면 TimeSlot도 업데이트
    if (record?.sourceTimeSlotId) {
      const timeSlotUpdate: {
        sourceTimeSlotId: string;
        activity?: string;
        startTimeMinutes?: number;
        endTimeMinutes?: number;
      } = {
        sourceTimeSlotId: record.sourceTimeSlotId
      };

      if (recordUpdate.activity !== undefined) {
        timeSlotUpdate.activity = recordUpdate.activity;
      }

      // 시간 변경 시 분 단위로 전달 (날짜는 FixedScheduleSection에서 원본 유지)
      if (recordUpdate.startTime !== undefined) {
        timeSlotUpdate.startTimeMinutes = recordUpdate.startTime;
      }

      if (recordUpdate.endTime !== undefined) {
        timeSlotUpdate.endTimeMinutes = recordUpdate.endTime;
      }

      // activity, startTimeMinutes, endTimeMinutes 중 하나라도 변경되었으면 이벤트 발행
      if (timeSlotUpdate.activity !== undefined || timeSlotUpdate.startTimeMinutes !== undefined || timeSlotUpdate.endTimeMinutes !== undefined) {
        emitSelfObservationEvent({
          type: 'UPDATE',
          ...timeSlotUpdate
        });
      }
    }
  }, [emitSelfObservationEvent]);

  /**
   * 간단한 필드 업데이트 (변환 로직 없이 직접 updateItem 호출)
   * obstacleFactors, conversionMethod 등 단순 텍스트 필드용
   */
  const handleSimpleUpdate = useCallback((id: string, updates: Partial<SelfObservationRecord>) => {
    recordsHandlerRef.current.updateItem(id, updates);
  }, []);

  /**
   * 관찰 데이터 행 삭제
   */
  const handleDeleteRow = useCallback((id: string) => {
    const record = recordsHandlerRef.current.data.find(r => r.id === id);

    // 삭제 확인 메시지 (sourceTimeSlotId가 있으면 주간 시간표에서도 삭제됨을 안내)
    const confirmMessage = record?.sourceTimeSlotId
      ? '이 시간 슬롯을 삭제하면 주간 시간표에서도 삭제됩니다. 계속하시겠습니까?'
      : '이 관찰 기록을 삭제하시겠습니까?';

    if (window.confirm(confirmMessage)) {
      recordsHandlerRef.current.deleteItem(id);

      // 역방향 동기화: sourceTimeSlotId가 있으면 TimeSlot도 삭제
      if (record?.sourceTimeSlotId) {
        emitSelfObservationEvent({
          type: 'DELETE',
          id: id,
          sourceTimeSlotId: record.sourceTimeSlotId
        });
      }
    }
  }, [emitSelfObservationEvent]);

  // 날짜 변경 핸들러
  const handleDateChange = (field: 'observationStartDate' | 'observationEndDate', date: string) => {
    if (!currentSettings) {
      // 설정이 없으면 새로 생성
      settingsHandler.addItem({
        sessionId,
        observationDate: date ? date : new Date().toISOString().split('T')[0],
        observationStartDate: field === 'observationStartDate' ? date : null,
        observationEndDate: field === 'observationEndDate' ? date : null
      });
    } else {
      // 기존 설정 업데이트 - observationDate도 함께 업데이트
      settingsHandler.updateItem(currentSettings.id, {
        observationDate: currentSettings.observationDate || new Date().toISOString().split('T')[0],
        [field]: date || null
      });
    }
  };

  // 통합 로딩: 초기 데이터 로드 중이면 섹션 전체 로딩 표시
  if (isInitializing) {
    return <SectionLoading />;
  }

  return (
    <div className="space-y-6">
      {/* 1. 자기 관찰 기본 설정 카드 */}
      <Card className="bg-white gap-1">
        <CardHeader>
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2 flex-wrap">
              <CardTitle className="text-lg md:text-xl font-semibold text-gray-800 m-0">
                자기 관찰 기본 설정
              </CardTitle>
              <AutoSaveIndicator isSaving={settingsHandler.isSaving} />
            </div>
            <p className="text-sm text-gray-500">관찰 기간을 설정합니다</p>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <>
          {/* 관찰 날짜 범위 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* 시작일 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                관찰 시작일 <span className="text-red-500">*</span>
              </label>
              {isEditMode ? (
                <DatePicker
                  value={currentSettings?.observationStartDate || ''}
                  onChange={(date) => handleDateChange('observationStartDate', date)}
                  placeholder="시작일을 선택해주세요"
                  className="w-full justify-start text-left"
                  {...getHighlightDates(sessionData, fixedScheduleData)}
                />
              ) : (
                <div className="p-3 bg-gray-50 rounded-md text-gray-900 border">
                  {currentSettings?.observationStartDate
                    ? currentSettings.observationStartDate.replace(/-/g, '.')
                    : '시작일이 설정되지 않았습니다'}
                </div>
              )}
            </div>

            {/* 종료일 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                관찰 종료일 <span className="text-red-500">*</span>
              </label>
              {isEditMode ? (
                <DatePicker
                  value={currentSettings?.observationEndDate || ''}
                  onChange={(date) => handleDateChange('observationEndDate', date)}
                  placeholder="종료일을 선택해주세요"
                  minDate={currentSettings?.observationStartDate ? new Date(currentSettings.observationStartDate) : undefined}
                  className="w-full justify-start text-left"
                  {...getHighlightDates(sessionData, fixedScheduleData)}
                />
              ) : (
                <div className="p-3 bg-gray-50 rounded-md text-gray-900 border">
                  {currentSettings?.observationEndDate
                    ? currentSettings.observationEndDate.replace(/-/g, '.')
                    : '종료일이 설정되지 않았습니다'}
                </div>
              )}
            </div>
          </div>

          {/* 안내 메시지 */}
          {isEditMode && currentSettings?.observationStartDate && currentSettings?.observationEndDate && (
            <div className="bg-secondary-100 border-2 border-secondary-400 rounded-lg p-3 flex items-start gap-2">
              <div className="text-xl">📅</div>
              <div className="flex-1">
                <p className="text-sm font-bold text-secondary-900">
                  선택한 날짜 범위 ({currentSettings.observationStartDate.replace(/-/g, '.')} ~ {currentSettings.observationEndDate.replace(/-/g, '.')})의 고정 시간표 데이터를 불러옵니다.
                </p>
              </div>
            </div>
          )}
            </>
        </CardContent>
      </Card>

      {/* 2. 시간대별 자기 관찰 기록 카드 */}
      <Card className="bg-white gap-1">
        <CardHeader>
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2 flex-wrap">
                <BarChart3 className="h-5 w-5 text-gray-600 flex-shrink-0" />
                <CardTitle className="text-lg md:text-xl font-semibold text-gray-800 m-0">
                  시간대별 자기 관찰 기록
                </CardTitle>
                {isEditMode && (
                  <AutoSaveIndicator isSaving={recordsHandler.isSaving} />
                )}
              </div>
              <p className="text-sm text-gray-500">시간대별 활동과 만족도를 기록합니다</p>
            </div>

            {/* 가져오기 버튼 */}
            {isEditMode && currentSettings?.observationStartDate && currentSettings?.observationEndDate && (
              <Button
                onClick={() => {
                  const startDate = new Date(currentSettings.observationStartDate!);
                  const endDate = new Date(currentSettings.observationEndDate!);
                  loadTimeSlotsForDateRange(startDate, endDate);
                }}
                variant="outline"
                size="sm"
                className="flex items-center justify-center gap-1.5 bg-white border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400"
              >
                <Download className="h-4 w-4" />
                <span className="hidden sm:inline">고정 시간표에서 가져오기</span>
                <span className="sm:hidden">가져오기</span>
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <SelfObservationTable
            data={convertToObservationRows(recordsHandler.data)}
            sessionId={sessionId}
            isEditMode={isEditMode}
            onUpdate={handleUpdateRow}
            onSimpleUpdate={handleSimpleUpdate}
            onDelete={handleDeleteRow}
          />
        </CardContent>
      </Card>

      {/* ValidationModal */}
      <ValidationModal
        isOpen={validationModal.isOpen}
        onClose={() => setValidationModal(prev => ({ ...prev, isOpen: false }))}
        title={validationModal.title}
        items={validationModal.items}
      />
    </div>
  );
}
