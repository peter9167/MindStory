import { DayOfWeek, Priority } from '@prisma/client';
import { BatchConfig, Transaction } from './types';
import {
  validateTimeSlot,
  validateDay,
  validateWeeklyHours,
  validatePriority,
  validateRequiredString,
  validateDateRange,
  combineValidators
} from './validators';
import {
  normalizeString,
  normalizeNumber,
  normalizeBoolean,
  normalizeDate,
  normalizeEnum,
  removeUndefinedFields
} from './transformers';

// TimeSlot 관련 타입들
interface TimeSlotModel {
  id: string;
  weeklyScheduleId: string;
  day: DayOfWeek;
  startTime: string;
  endTime: string;
  activity: string;
  isFixed: boolean;
  studyHours: number | null;
}

interface TimeSlotCreateData {
  weeklyScheduleId: string;
  day: string;
  startTime: string;
  endTime: string;
  activity: string;
  isFixed: boolean;
  studyHours: number | null;
}

interface TimeSlotUpdateData {
  day?: string;
  startTime?: string;
  endTime?: string;
  activity?: string;
  isFixed?: boolean;
  studyHours?: number | null;
}

// StudySubject 관련 타입들
interface StudySubjectModel {
  id: string;
  userId: string;
  sessionId: string | null;
  subject: string;
  textbook: string;
  purpose: string;
  priority: Priority;
  weeklyHours: number;
  periodStartDate: Date | null;
  periodEndDate: Date | null;
  progressStatus: string;
  rolePerformance: string;
}

interface StudySubjectCreateData {
  subject: string;
  textbook: string;
  purpose: string;
  priority: Priority;
  weeklyHours: number;
  periodStartDate?: Date | null;
  periodEndDate?: Date | null;
  progressStatus: string;
  rolePerformance: string;
}

interface StudySubjectUpdateData {
  subject?: string;
  textbook?: string;
  purpose?: string;
  priority?: Priority;
  weeklyHours?: number;
  periodStartDate?: Date | null;
  periodEndDate?: Date | null;
  progressStatus?: string;
  rolePerformance?: string;
}

/**
 * TimeSlot 배치 처리 설정
 */
export function createTimeSlotBatchConfig(): BatchConfig<TimeSlotModel, TimeSlotCreateData, TimeSlotUpdateData> {
  return {
    modelName: 'TimeSlot',

    operations: {
      create: async (tx: Transaction, data: TimeSlotCreateData, userId: string) => {
        return await (tx as any).timeSlot.create({
          data: {
            weeklyScheduleId: data.weeklyScheduleId,
            day: data.day as DayOfWeek,
            startTime: data.startTime,
            endTime: data.endTime,
            activity: data.activity,
            isFixed: data.isFixed,
            studyHours: data.studyHours
          }
        });
      },

      update: async (tx: Transaction, id: string, data: Partial<TimeSlotUpdateData>, userId: string) => {
        const updateFields: Record<string, any> = {};

        if (data.day !== undefined) updateFields.day = data.day;
        if (data.startTime !== undefined) updateFields.startTime = data.startTime;
        if (data.endTime !== undefined) updateFields.endTime = data.endTime;
        if (data.activity !== undefined) updateFields.activity = data.activity;
        if (data.isFixed !== undefined) updateFields.isFixed = data.isFixed;
        if (data.studyHours !== undefined) updateFields.studyHours = data.studyHours;

        return await (tx as any).timeSlot.update({
          where: {
            id,
            weeklySchedule: { userId } // 보안: 자신의 데이터만 수정 가능
          },
          data: updateFields
        });
      },

      delete: async (tx: Transaction, ids: string[], userId: string) => {
        return await (tx as any).timeSlot.deleteMany({
          where: {
            id: { in: ids },
            weeklySchedule: { userId } // 보안: 자신의 데이터만 삭제 가능
          }
        });
      }
    },

    validators: {
      create: (data: TimeSlotCreateData, index: number) => {
        return combineValidators(
          () => validateTimeSlot(data.startTime, data.endTime),
          () => validateDay(data.day),
          () => validateRequiredString(data.activity, '활동명')
        );
      },

      update: (data: Partial<TimeSlotUpdateData>, id: string) => {
        return combineValidators(
          () => {
            if (data.startTime !== undefined || data.endTime !== undefined) {
              return validateTimeSlot(data.startTime, data.endTime);
            }
            return { isValid: true };
          },
          () => {
            if (data.day !== undefined) {
              return validateDay(data.day);
            }
            return { isValid: true };
          },
          () => {
            if (data.activity !== undefined) {
              return validateRequiredString(data.activity, '활동명');
            }
            return { isValid: true };
          }
        );
      }
    },

    transformers: {
      create: (rawData: any): TimeSlotCreateData => ({
        weeklyScheduleId: normalizeString(rawData.weeklyScheduleId),
        day: normalizeString(rawData.day),
        startTime: normalizeString(rawData.startTime),
        endTime: normalizeString(rawData.endTime),
        activity: normalizeString(rawData.activity),
        isFixed: normalizeBoolean(rawData.isFixed, false),
        studyHours: rawData.studyHours !== undefined ? normalizeNumber(rawData.studyHours, null) : null
      }),

      update: (rawData: any): Partial<TimeSlotUpdateData> => {
        const transformed: Partial<TimeSlotUpdateData> = {};

        if (rawData.day !== undefined) {
          transformed.day = normalizeString(rawData.day);
        }
        if (rawData.startTime !== undefined) {
          transformed.startTime = normalizeString(rawData.startTime);
        }
        if (rawData.endTime !== undefined) {
          transformed.endTime = normalizeString(rawData.endTime);
        }
        if (rawData.activity !== undefined) {
          transformed.activity = normalizeString(rawData.activity);
        }
        if (rawData.isFixed !== undefined) {
          transformed.isFixed = normalizeBoolean(rawData.isFixed);
        }
        if (rawData.studyHours !== undefined) {
          transformed.studyHours = rawData.studyHours !== null && rawData.studyHours !== undefined ? normalizeNumber(rawData.studyHours) : null;
        }

        return transformed;
      }
    },

    options: {
      useBulkDelete: true,
      rollbackOnError: false,
      enableDebugLogging: process.env.NODE_ENV === 'development'
    }
  };
}

/**
 * StudySubject 배치 처리 설정
 */
export function createStudySubjectBatchConfig(): BatchConfig<StudySubjectModel, StudySubjectCreateData, StudySubjectUpdateData> {
  return {
    modelName: 'StudySubject',

    operations: {
      create: async (tx: Transaction, data: StudySubjectCreateData, userId: string, sessionId?: string) => {
        return await (tx as any).studySubject.create({
          data: {
            userId,
            sessionId: sessionId || null,
            subject: data.subject,
            textbook: data.textbook,
            purpose: data.purpose,
            priority: data.priority,
            weeklyHours: data.weeklyHours,
            periodStartDate: data.periodStartDate,
            periodEndDate: data.periodEndDate,
            progressStatus: data.progressStatus,
            rolePerformance: data.rolePerformance
          }
        });
      },

      update: async (tx: Transaction, id: string, data: Partial<StudySubjectUpdateData>, userId: string) => {
        const updateFields = removeUndefinedFields({
          subject: data.subject,
          textbook: data.textbook,
          purpose: data.purpose,
          priority: data.priority,
          weeklyHours: data.weeklyHours,
          periodStartDate: data.periodStartDate,
          periodEndDate: data.periodEndDate,
          progressStatus: data.progressStatus,
          rolePerformance: data.rolePerformance
        });

        return await (tx as any).studySubject.update({
          where: {
            id,
            userId // 보안: 자신의 데이터만 수정 가능
          },
          data: updateFields
        });
      },

      delete: async (tx: Transaction, ids: string[], userId: string) => {
        return await (tx as any).studySubject.deleteMany({
          where: {
            id: { in: ids },
            userId // 보안: 자신의 데이터만 삭제 가능
          }
        });
      }
    },

    validators: {
      create: (data: StudySubjectCreateData, index: number) => {
        return combineValidators(
          () => validateRequiredString(data.subject, '과목명'),
          () => validateWeeklyHours(data.weeklyHours),
          () => validatePriority(data.priority),
          () => {
            if (data.periodStartDate && data.periodEndDate) {
              return validateDateRange(data.periodStartDate, data.periodEndDate);
            }
            return { isValid: true };
          }
        );
      },

      update: (data: Partial<StudySubjectUpdateData>, id: string) => {
        return combineValidators(
          () => {
            if (data.subject !== undefined) {
              return validateRequiredString(data.subject, '과목명');
            }
            return { isValid: true };
          },
          () => {
            if (data.weeklyHours !== undefined) {
              return validateWeeklyHours(data.weeklyHours);
            }
            return { isValid: true };
          },
          () => {
            if (data.priority !== undefined) {
              return validatePriority(data.priority);
            }
            return { isValid: true };
          },
          () => {
            if (data.periodStartDate !== undefined && data.periodEndDate !== undefined) {
              return validateDateRange(data.periodStartDate, data.periodEndDate);
            }
            return { isValid: true };
          }
        );
      }
    },

    transformers: {
      create: (rawData: any): StudySubjectCreateData => ({
        subject: normalizeString(rawData.subject),
        textbook: normalizeString(rawData.textbook),
        purpose: normalizeString(rawData.purpose),
        priority: normalizeEnum(rawData.priority, ['높음', '보통', '낮음'], Priority.보통),
        weeklyHours: normalizeNumber(rawData.weeklyHours, 0),
        periodStartDate: normalizeDate(rawData.periodStartDate),
        periodEndDate: normalizeDate(rawData.periodEndDate),
        progressStatus: normalizeString(rawData.progressStatus, '현재까지'),
        rolePerformance: normalizeString(rawData.rolePerformance)
      }),

      update: (rawData: any): Partial<StudySubjectUpdateData> => {
        const transformed: Partial<StudySubjectUpdateData> = {};

        if (rawData.subject !== undefined) {
          transformed.subject = normalizeString(rawData.subject);
        }
        if (rawData.textbook !== undefined) {
          transformed.textbook = normalizeString(rawData.textbook);
        }
        if (rawData.purpose !== undefined) {
          transformed.purpose = normalizeString(rawData.purpose);
        }
        if (rawData.priority !== undefined) {
          transformed.priority = normalizeEnum(rawData.priority, ['높음', '보통', '낮음'], Priority.보통);
        }
        if (rawData.weeklyHours !== undefined) {
          transformed.weeklyHours = normalizeNumber(rawData.weeklyHours);
        }
        if (rawData.periodStartDate !== undefined) {
          transformed.periodStartDate = normalizeDate(rawData.periodStartDate);
        }
        if (rawData.periodEndDate !== undefined) {
          transformed.periodEndDate = normalizeDate(rawData.periodEndDate);
        }
        if (rawData.progressStatus !== undefined) {
          transformed.progressStatus = normalizeString(rawData.progressStatus);
        }
        if (rawData.rolePerformance !== undefined) {
          transformed.rolePerformance = normalizeString(rawData.rolePerformance);
        }

        return transformed;
      }
    },

    options: {
      useBulkDelete: true,
      rollbackOnError: false,
      enableDebugLogging: process.env.NODE_ENV === 'development'
    }
  };
}