'use client';

import type { TimeSlot } from '@/types/time-management';
import { ObservationRecord } from '@/components/time-management/sections/SelfObservationSection';
import React, { createContext, useContext, useCallback, useState } from 'react';

/**
 * TimeSlot 이벤트 타입 정의
 */
export type TimeSlotEvent =
  | { type: 'ADD'; timeSlot: TimeSlot }
  | { type: 'UPDATE'; id: string; timeSlot: Partial<TimeSlot> }
  | { type: 'DELETE'; id: string };

/**
 * SelfObservationRecord 이벤트 타입 정의
 */
export type SelfObservationEvent =
  | { type: 'DELETE'; id: string; sourceTimeSlotId?: string | null }
  | { type: 'UPDATE'; sourceTimeSlotId: string; activity?: string; startTimeMinutes?: number; endTimeMinutes?: number };

/**
 * 이벤트 리스너 타입
 */
type TimeSlotEventListener = (event: TimeSlotEvent) => void;
type SelfObservationEventListener = (event: SelfObservationEvent) => void;

interface TimeSlotSyncContextType {
  // TimeSlot 이벤트 발행 (주간 시간표 → 자기 관찰)
  emitTimeSlotEvent: (event: TimeSlotEvent) => void;
  subscribeToTimeSlotEvents: (listener: TimeSlotEventListener) => () => void;

  // SelfObservation 이벤트 발행 (자기 관찰 → 주간 시간표)
  emitSelfObservationEvent: (event: SelfObservationEvent) => void;
  subscribeToSelfObservationEvents: (listener: SelfObservationEventListener) => () => void;
}

const TimeSlotSyncContext = createContext<TimeSlotSyncContextType | undefined>(undefined);

/**
 * TimeSlot ↔ SelfObservation 실시간 동기화 Provider
 */
export function TimeSlotSyncProvider({ children }: { children: React.ReactNode }) {
  const [timeSlotListeners, setTimeSlotListeners] = useState<Set<TimeSlotEventListener>>(new Set());
  const [selfObservationListeners, setSelfObservationListeners] = useState<Set<SelfObservationEventListener>>(new Set());

  /**
   * TimeSlot 이벤트 발행 (주간 시간표 → 자기 관찰)
   */
  const emitTimeSlotEvent = useCallback((event: TimeSlotEvent) => {
    console.log('[TimeSlotSyncContext] emitTimeSlotEvent 호출:', {
      event,
      listenersCount: timeSlotListeners.size
    });

    timeSlotListeners.forEach(listener => {
      try {
        console.log('[TimeSlotSyncContext] 리스너 호출 중...');
        listener(event);
      } catch (error) {
        console.error('TimeSlot event listener error:', error);
      }
    });

    console.log('[TimeSlotSyncContext] emitTimeSlotEvent 완료');
  }, [timeSlotListeners]);

  /**
   * TimeSlot 이벤트 구독
   */
  const subscribeToTimeSlotEvents = useCallback((listener: TimeSlotEventListener) => {
    console.log('[TimeSlotSyncContext] subscribeToTimeSlotEvents 호출 - 새 리스너 등록');
    setTimeSlotListeners(prev => {
      const newSet = new Set(prev).add(listener);
      console.log('[TimeSlotSyncContext] 리스너 등록 완료 - 총 리스너 수:', newSet.size);
      return newSet;
    });

    // 구독 해제 함수 반환
    return () => {
      console.log('[TimeSlotSyncContext] 리스너 구독 해제');
      setTimeSlotListeners(prev => {
        const newSet = new Set(prev);
        newSet.delete(listener);
        console.log('[TimeSlotSyncContext] 구독 해제 완료 - 남은 리스너 수:', newSet.size);
        return newSet;
      });
    };
  }, []);

  /**
   * SelfObservation 이벤트 발행 (자기 관찰 → 주간 시간표)
   */
  const emitSelfObservationEvent = useCallback((event: SelfObservationEvent) => {
    selfObservationListeners.forEach(listener => {
      try {
        listener(event);
      } catch (error) {
        console.error('SelfObservation event listener error:', error);
      }
    });
  }, [selfObservationListeners]);

  /**
   * SelfObservation 이벤트 구독
   */
  const subscribeToSelfObservationEvents = useCallback((listener: SelfObservationEventListener) => {
    setSelfObservationListeners(prev => new Set(prev).add(listener));

    // 구독 해제 함수 반환
    return () => {
      setSelfObservationListeners(prev => {
        const newSet = new Set(prev);
        newSet.delete(listener);
        return newSet;
      });
    };
  }, []);

  const value: TimeSlotSyncContextType = {
    emitTimeSlotEvent,
    subscribeToTimeSlotEvents,
    emitSelfObservationEvent,
    subscribeToSelfObservationEvents,
  };

  return (
    <TimeSlotSyncContext.Provider value={value}>
      {children}
    </TimeSlotSyncContext.Provider>
  );
}

/**
 * TimeSlot 동기화 Hook
 */
export function useTimeSlotSync() {
  const context = useContext(TimeSlotSyncContext);
  if (!context) {
    throw new Error('useTimeSlotSync must be used within TimeSlotSyncProvider');
  }
  return context;
}
