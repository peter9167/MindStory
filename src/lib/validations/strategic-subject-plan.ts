import { z } from 'zod';

export const strategicSubjectPlanSchema = z.object({
  id: z.string(),
  strategicSubject: z.string(),
  subjectName: z.string(),
  rankOrder: z.number(),
  targetScore: z.number().nullable().optional(),
  gradeTarget: z.string(),
  studyMaterials: z.string().nullable().optional(),
  supportResources: z.string().nullable().optional(),
  isFromStudyPlan: z.boolean().default(false)
});

export type StrategicSubjectPlan = z.infer<typeof strategicSubjectPlanSchema>;

export interface ValidationResult {
  hasData: boolean;
  isValid: boolean;
  missingItems: string[];
}

export function validateStrategicSubjectPlans(data: StrategicSubjectPlan[]): ValidationResult {
  const missingItems: string[] = [];
  const hasData = data.length > 0;

  if (!hasData) {
    missingItems.push('전략과목 계획을 추가해주세요');
    return { hasData, isValid: false, missingItems };
  }

  data.forEach((item, index) => {
    if (!item.strategicSubject?.trim()) {
      missingItems.push(`${index + 1}번째 계획: 전략과목 구분이 비어있습니다`);
    }
    if (!item.subjectName?.trim()) {
      missingItems.push(`${index + 1}번째 계획: 과목명이 비어있습니다`);
    }
    if (!item.gradeTarget?.trim()) {
      missingItems.push(`${index + 1}번째 계획: 등급 목표가 비어있습니다`);
    }
  });

  return {
    hasData,
    isValid: missingItems.length === 0,
    missingItems
  };
}
