import { z } from 'zod';

// 42개 답변 (각 1-4점)
export const cognitiveAnswersSchema = z
  .array(z.number().int().min(1).max(4))
  .length(42, '42개의 답변이 필요합니다');

// 검사 저장 스키마
export const saveCognitiveAssessmentSchema = z.object({
  userName: z.string().min(1, '이름을 입력해주세요'),
  userSchool: z.string().min(1, '학교를 입력해주세요'),
  answers: cognitiveAnswersSchema,
});

// 인지능력 점수 스키마
export const abilityScoresSchema = z.object({
  vocabulary: z.number().int().min(0).max(72),               // 어휘력
  comprehension: z.number().int().min(0).max(72),            // 이해력
  perceptualRepresentation: z.number().int().min(0).max(72), // 지각표상
  numeracy: z.number().int().min(0).max(72),                 // 수리력
  spatialPerception: z.number().int().min(0).max(72),        // 공간지각
  spatialReasoning: z.number().int().min(0).max(72),         // 공간추리
  academicAttitude: z.number().int().min(0).max(72),         // 학업태도
});

// 검사 결과 스키마
export const cognitiveAssessmentResultSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  userName: z.string(),
  userSchool: z.string(),
  abilityScores: abilityScoresSchema,
  learningStyle: z.string(),
  answers: z.array(z.number()),
  createdAt: z.string().datetime(),
});

export type SaveCognitiveAssessmentInput = z.infer<typeof saveCognitiveAssessmentSchema>;
export type AbilityScores = z.infer<typeof abilityScoresSchema>;
export type CognitiveAssessmentResult = z.infer<typeof cognitiveAssessmentResultSchema>;
