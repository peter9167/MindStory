/**
 * SelfObservation (자기 관찰 분석) 관련 타입 정의
 */

import { Prisma } from '@prisma/client';

// 프론트엔드 전용 SelfObservation 타입
export interface SelfObservation {
  id: string;
  sessionId: string;
  userId: string;
  observationDate: string;  // YYYY-MM-DD 형식
  observationStartDate: string | null;  // YYYY-MM-DD 형식
  observationEndDate: string | null;  // YYYY-MM-DD 형식
  createdAt: Date;
  updatedAt: Date;
  selfObservationRecords?: SelfObservationRecord[];
}

// 프론트엔드 전용 SelfObservationRecord 타입
export interface SelfObservationRecord {
  id: string;
  selfObservationId: string;
  activity: string;
  startTime: number; // 분 단위 (0-1439)
  endTime: number;   // 분 단위 (0-1439)
  satisfactionLevel: number; // 1-5
  obstacleFactors: string | null;
  conversionMethod: string | null;
  isAutoLoaded: boolean;
  sourceTimeSlotId: string | null;
  isFixed: boolean;        // 고정 시간 여부
  isNetStudy: boolean;     // 순공시간 여부
  isOvernight: boolean;    // 자정 넘김 여부 (다음날까지 이어지는 활동)
  activityDate: string | null;  // YYYY-MM-DD 형식
  createdAt: Date;
  updatedAt: Date;
}

// Prisma DB 타입
export type SelfObservationDB = Prisma.SelfObservationGetPayload<{
  include: {
    selfObservationRecords: true;
  };
}>;

export type SelfObservationRecordDB = Prisma.SelfObservationRecordGetPayload<Record<string, never>>;

// API 응답 타입
export interface SelfObservationResponse {
  success: boolean;
  data?: SelfObservation;
  message?: string;
}

export interface SelfObservationRecordResponse {
  success: boolean;
  data?: SelfObservationRecord;
  message?: string;
}

export interface SelfObservationRecordListResponse {
  success: boolean;
  data?: SelfObservationRecord[];
  message?: string;
}
