import { z } from 'zod';

/**
 * StudySubject 검증 스키마
 */
export const studySubjectSchema = z.object({
  id: z.string(),
  subject: z.string()
    .min(1, '과목이 비어있습니다')
    .transform(val => val.trim()),
  textbookName: z.string()
    .min(1, '교재명이 비어있습니다')
    .transform(val => val.trim()),
  publisher: z.union([
    z.string().transform(val => val.trim() || null),
    z.null()
  ]).optional(),
  purpose: z.string()
    .min(1, '목적이 비어있습니다')
    .transform(val => val.trim()),
  priority: z.union([
    z.enum(['높음', '보통', '낮음']),
    z.null()
  ]).refine(val => val !== null, {
    message: '우선순위가 선택되지 않았습니다'
  }),
  weeklyHours: z.union([
    z.number().positive('주간 평균시간은 0보다 커야 합니다'),
    z.null()
  ]).refine(val => val !== null && val !== undefined && val > 0, {
    message: '주간 평균시간이 비어있습니다'
  }),
  learningPeriod: z.union([
    z.enum(['1주', '2주', '3주', '1개월', '2개월', '3개월이상', '6개월이상']),
    z.null()
  ]).refine(val => val !== null, {
    message: '학습기간이 선택되지 않았습니다'
  }),
  rolePerformance: z.union([
    z.string().min(1),
    z.null()
  ]).refine(val => val !== null && val !== undefined && val.trim() !== '', {
    message: '역할 수행이 선택되지 않았습니다'
  }),
  sortOrder: z.number().optional()
});

/**
 * 생성용 스키마 (id 제외)
 */
export const studySubjectCreateSchema = studySubjectSchema.omit({ id: true });

/**
 * 업데이트용 스키마 (모든 필드 optional, id 필수)
 */
export const studySubjectUpdateSchema = studySubjectSchema.partial().required({ id: true });

/**
 * 배열 검증 스키마
 */
export const studySubjectArraySchema = z.array(studySubjectSchema)
  .min(1, '최소 1개 이상의 과목을 추가해주세요');

/**
 * 검증 헬퍼 함수
 *
 * @param items - 검증할 StudySubject 배열
 * @returns 검증 결과 객체
 */
export function validateStudySubjects(items: unknown[]) {
  const result = studySubjectArraySchema.safeParse(items);

  if (!result.success) {
    const missingItems: string[] = [];

    // Zod 에러를 사용자 친화적 형식으로 변환
    // Zod는 errors 대신 issues 속성을 사용
    if (result.error?.issues && Array.isArray(result.error.issues)) {
      result.error.issues.forEach((error) => {
        const path = error.path.join('.');

        // 배열 인덱스 추출 (예: "0.subject" → "1번째 항목")
        const match = path.match(/^(\d+)\.(.+)$/);

        if (match) {
          const [, index] = match;
          const itemNumber = parseInt(index || '0') + 1;
          missingItems.push(`${itemNumber}번째 항목: ${error.message}`);
        } else if (path === '') {
          // 빈 path는 배열 자체 에러 (예: 최소 1개 이상)
          missingItems.push(error.message);
        } else {
          // 기타 에러
          missingItems.push(`${path}: ${error.message}`);
        }
      });
    }

    // 에러가 비어있으면 기본 메시지 추가
    if (missingItems.length === 0) {
      missingItems.push('검증 중 오류가 발생했습니다.');
    }

    return {
      hasData: items.length > 0,
      isValid: false,
      missingItems
    };
  }

  return {
    hasData: true,
    isValid: true,
    missingItems: []
  };
}

/**
 * 타입 추론
 */
export type StudySubjectInput = z.infer<typeof studySubjectSchema>;
export type StudySubjectCreate = z.infer<typeof studySubjectCreateSchema>;
export type StudySubjectUpdate = z.infer<typeof studySubjectUpdateSchema>;
