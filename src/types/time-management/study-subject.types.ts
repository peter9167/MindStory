/**
 * StudySubject (학습 현황) 관련 타입 정의
 */

import { Prisma } from '@prisma/client';
import { Priority } from './common.types';

// 학습 기간 타입
export type LearningPeriod = '1주' | '2주' | '3주' | '1개월' | '2개월' | '3개월이상' | '6개월이상';

// 프론트엔드 전용 StudySubject 타입 (DB 관련 필드 제외)
export interface StudySubject {
  id: string;
  subject: string;
  textbookName: string;
  publisher: string | null;
  purpose: string;
  priority: '높음' | '보통' | '낮음' | null;
  weeklyHours: number | null; // 분 단위
  learningPeriod: LearningPeriod | null;
  rolePerformance: string | null;
  sortOrder?: number; // 드래그 앤 드롭 순서
}

// Prisma DB 타입 (백엔드 API에서 필요시 사용)
export type StudySubjectDB = Prisma.StudySubjectGetPayload<Record<string, never>>;

// 생성/업데이트용 타입들
export type StudySubjectCreateInput = Prisma.StudySubjectCreateInput;
export type StudySubjectUpdateInput = Prisma.StudySubjectUpdateInput;

// API 응답 타입들
export interface StudySubjectResponse {
  success: boolean;
  data?: StudySubject;
  message?: string;
}

export interface StudySubjectListResponse {
  success: boolean;
  data?: StudySubject[];
  message?: string;
}

/**
 * 프론트엔드에서 사용하는 변환된 타입 (기존 컴포넌트와의 호환성을 위해)
 * progressStatus, periodStartDate, periodEndDate 필드 제거됨
 * learningPeriod 필드 추가 - 학습 기간 표시
 */
export interface StudyStatus {
  id: string;
  subject: string;
  textbookName: string;
  publisher: string | null;
  purpose: string;
  priority: '높음' | '보통' | '낮음' | null;
  weeklyHours: number | null;
  rolePerformance: string | null;
  learningPeriod: '1주' | '2주' | '3주' | '1개월' | '2개월' | '3개월이상' | '6개월이상' | null;
}

// 통계 정보를 위한 타입
export interface StudySubjectStats {
  totalSubjects: number;
  totalWeeklyHours: number;
  priorityDistribution: {
    high: number;
    medium: number;
    low: number;
  };
  avgHoursPerSubject: number;
}

// 검색 및 필터링을 위한 타입
export interface StudySubjectFilter {
  priority?: Priority;
  subject?: string;
  minWeeklyHours?: number;
  maxWeeklyHours?: number;
}

/**
 * 임시 ID를 포함한 StudySubject (프론트엔드 전용)
 */
export interface StudySubjectWithTempId extends Omit<StudySubject, 'id'> {
  id: string; // 'temp-{timestamp}' 또는 실제 UUID
  isTemporary?: boolean; // 임시 항목 여부
}
