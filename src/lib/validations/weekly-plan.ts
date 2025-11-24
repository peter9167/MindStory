/**
 * 주간 계획 Zod 검증 스키마
 * 프론트엔드와 백엔드에서 공유
 */

import { z } from 'zod';

/**
 * 개별 주간 계획 항목 스키마
 */
export const weeklyPlanSchema = z.object({
  id: z.string().uuid('유효한 UUID가 필요합니다'),
  userId: z.string().min(1, '사용자 ID가 필요합니다'),
  sessionId: z.string().nullable().optional(),
  weekStartDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD 형식이어야 합니다'),
  weekEndDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD 형식이어야 합니다'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD 형식이어야 합니다'),
  subject: z.string().min(1, '과목이 필요합니다').transform(val => val.trim()),
  textbook: z.string().nullable().optional(),
  publisher: z.string().nullable().optional(),
  learningContent: z.string().nullable().optional(),
  allocatedDuration: z.number().int().min(0).nullable().optional(),
  startTime: z.number().int().min(0).max(1439, '시작 시간은 0-1439 사이여야 합니다').nullable().optional(),
  endTime: z.number().int().min(0).max(1439, '끝 시간은 0-1439 사이여야 합니다').nullable().optional(),
  executionOrder: z.number().int().min(0).nullable().optional(),
  studyChapters: z.string().nullable().optional(),
  studyPages: z.string().nullable().optional(),
  sourceSubjectContentId: z.string().uuid().nullable().optional(),
  sourceDailyStudyId: z.string().uuid().nullable().optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional()
}).refine(
  (data) => {
    // 시작 시간이 끝 시간보다 이전이어야 함 (둘 다 있을 경우)
    if (data.startTime !== null && data.endTime !== null &&
        data.startTime !== undefined && data.endTime !== undefined) {
      return data.startTime < data.endTime;
    }
    return true;
  },
  {
    message: '시작 시간은 끝 시간보다 이전이어야 합니다',
    path: ['startTime']
  }
);

/**
 * 주간 계획 배열 스키마
 */
export const weeklyPlansArraySchema = z.array(weeklyPlanSchema).min(1, '최소 1개 이상의 주간 계획이 필요합니다');

/**
 * 주간 계획 검증 결과 타입
 */
export interface WeeklyPlanValidationResult {
  hasData: boolean;
  isValid: boolean;
  missingItems: string[];
}

/**
 * 주간 계획 검증 함수 (Zod 기반)
 * @param items - 검증할 주간 계획 배열
 * @returns 검증 결과 객체
 */
export function validateWeeklyPlans(items: unknown[]): WeeklyPlanValidationResult {
  const hasData = items.length > 0;
  const missingItems: string[] = [];

  if (!hasData) {
    missingItems.push('최소 1개 이상의 주간 계획이 필요합니다.');
    return { hasData: false, isValid: false, missingItems };
  }

  items.forEach((item, index) => {
    const result = weeklyPlanSchema.safeParse(item);

    if (!result.success) {
      // Zod 에러를 사용자 친화적인 메시지로 변환
      result.error.errors.forEach((err) => {
        const fieldPath = err.path.join('.');
        const fieldName = getFieldDisplayName(fieldPath);
        missingItems.push(`${index + 1}번째 항목: ${fieldName} - ${err.message}`);
      });
    }
  });

  return {
    hasData,
    isValid: missingItems.length === 0,
    missingItems
  };
}

/**
 * 필드 경로를 표시 이름으로 변환
 */
function getFieldDisplayName(fieldPath: string): string {
  const fieldNames: Record<string, string> = {
    'id': 'ID',
    'userId': '사용자 ID',
    'sessionId': '세션 ID',
    'weekStartDate': '주간 시작일',
    'weekEndDate': '주간 종료일',
    'date': '날짜',
    'subject': '과목',
    'textbook': '교재명',
    'publisher': '출판사',
    'learningContent': '학습내용',
    'allocatedDuration': '할당 시간',
    'startTime': '시작 시간',
    'endTime': '끝 시간',
    'executionOrder': '실행 순서',
    'studyChapters': '학습단원',
    'studyPages': '학습쪽',
    'sourceSubjectContentId': '월간 계획 출처',
    'sourceDailyStudyId': '학습 로드맵 출처'
  };

  return fieldNames[fieldPath] || fieldPath;
}
