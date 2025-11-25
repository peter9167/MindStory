'use client';

import type { TimeSlot } from '@/types/time-management';
import { ObservationRecord } from '@/components/time-management/sections/SelfObservationSection';
import React, { createContext, useContext, useCallback, useRef } from 'react';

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
  // useRef로 동기적 리스너 관리 (setState 비동기 문제 해결)
  const timeSlotListenersRef = useRef<Set<TimeSlotEventListener>>(new Set());
  const selfObservationListenersRef = useRef<Set<SelfObservationEventListener>>(new Set());

  /**
   * TimeSlot 이벤트 발행 (주간 시간표 → 자기 관찰)
   * useRef를 사용하여 동기적으로 리스너 호출
   */
  const emitTimeSlotEvent = useCallback((event: TimeSlotEvent) => {
    timeSlotListenersRef.current.forEach(listener => {
      try {
        listener(event);
      } catch (error) {
        console.error('TimeSlot event listener error:', error);
      }
    });
  }, []);

  /**
   * TimeSlot 이벤트 구독
   * useRef를 사용하여 동기적으로 리스너 등록/해제
   */
  const subscribeToTimeSlotEvents = useCallback((listener: TimeSlotEventListener) => {
    timeSlotListenersRef.current.add(listener);

    // 구독 해제 함수 반환
    return () => {
      timeSlotListenersRef.current.delete(listener);
    };
  }, []);

  /**
   * SelfObservation 이벤트 발행 (자기 관찰 → 주간 시간표)
   * useRef를 사용하여 동기적으로 리스너 호출
   */
  const emitSelfObservationEvent = useCallback((event: SelfObservationEvent) => {
    selfObservationListenersRef.current.forEach(listener => {
      try {
        listener(event);
      } catch (error) {
        console.error('SelfObservation event listener error:', error);
      }
    });
  }, []);

  /**
   * SelfObservation 이벤트 구독
   * useRef를 사용하여 동기적으로 리스너 등록/해제
   */
  const subscribeToSelfObservationEvents = useCallback((listener: SelfObservationEventListener) => {
    selfObservationListenersRef.current.add(listener);

    // 구독 해제 함수 반환
    return () => {
      selfObservationListenersRef.current.delete(listener);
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
