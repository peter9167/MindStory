import { z } from 'zod';

export const assessmentAnswersSchema = z
  .array(z.number().int().min(1).max(4))
  .length(30, '30개의 답변이 필요합니다');

export const saveAssessmentSchema = z.object({
  userName: z.string().min(1, '이름을 입력해주세요'),
  userGrade: z.string().min(1, '학년을 선택해주세요'),
  answers: assessmentAnswersSchema,
});

export const categoryScoresSchema = z.object({
  timeAwareness: z.number().int().min(0).max(20),
  timeAllocation: z.number().int().min(0).max(20),
  gapTime: z.number().int().min(0).max(20),
  planDesign: z.number().int().min(0).max(20),
  selfCheck: z.number().int().min(0).max(20),
  executionControl: z.number().int().min(0).max(20),
});

export const assessmentResultSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  userName: z.string(),
  userGrade: z.string(),
  categoryScores: categoryScoresSchema,
  totalScore: z.number().int().min(0).max(120),
  answers: z.array(z.number()),
  createdAt: z.string().datetime(),
});

export type SaveAssessmentInput = z.infer<typeof saveAssessmentSchema>;
export type CategoryScores = z.infer<typeof categoryScoresSchema>;
export type AssessmentResult = z.infer<typeof assessmentResultSchema>;
