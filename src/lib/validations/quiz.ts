import { z } from 'zod';

/**
 * 퀴즈 난이도
 */
export const quizDifficultySchema = z.enum(['easy', 'medium', 'hard']);

/**
 * 퀴즈 문제 유형
 */
export const quizQuestionTypeSchema = z.enum(['multiple-choice', 'ox']);

/**
 * 퀴즈 문제
 */
export const quizQuestionSchema = z.object({
  id: z.string().uuid(),
  type: quizQuestionTypeSchema,
  title: z.string().optional(),
  question: z.string().min(1, '문제 내용이 비어있습니다'),
  options: z.array(z.string()).optional(),
  correctAnswer: z.string().min(1, '정답이 비어있습니다'),
  explanation: z.string().optional(),
});

/**
 * 생성된 퀴즈 (AI가 생성한 전체 퀴즈 데이터)
 */
export const generatedQuizSchema = z.object({
  title: z.string().min(1, '퀴즈 제목이 비어있습니다'),
  questions: z.array(quizQuestionSchema).min(1, '문제가 하나 이상 있어야 합니다'),
  metadata: z.object({
    subject: z.string().min(1),
    textbook: z.string().optional(),
    difficulty: z.string(),
    questionCount: z.number().int().positive(),
    generatedAt: z.string().datetime(),
  }),
});

/**
 * 사용자 답변 (questionId -> answer)
 */
export const userAnswersSchema = z.record(z.string(), z.string());

/**
 * 퀴즈 결과 (클라이언트 -> 서버로 전송하는 데이터)
 */
export const saveQuizResultSchema = z.object({
  id: z.string().uuid(),
  planId: z.string().uuid(),
  sessionId: z.string().uuid(),
  subject: z.string().min(1, '과목이 비어있습니다'),
  textbook: z.string().optional(),
  title: z.string().optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD 형식이어야 합니다'),
  quiz: generatedQuizSchema,
  userAnswers: userAnswersSchema,
  score: z.number().int().min(0).max(100),
  correctCount: z.number().int().min(0),
  totalCount: z.number().int().positive(),
  solvedAt: z.string().datetime(),
});

/**
 * 퀴즈 결과 조회 쿼리 파라미터
 */
export const getQuizResultsQuerySchema = z.object({
  sessionId: z.string().uuid().optional(),
  planId: z.string().uuid().optional(),
  userId: z.string().uuid().optional(),
});

/**
 * DB에 저장할 퀴즈 결과 (서버에서 처리)
 */
export const quizResultDbSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  sessionId: z.string().uuid(),
  planId: z.string().uuid(),
  subject: z.string(),
  textbook: z.string().nullable(),
  title: z.string().nullable(),
  date: z.date(),
  difficulty: quizDifficultySchema,
  questionCount: z.number().int().positive(),
  score: z.number().int().min(0).max(100),
  correctCount: z.number().int().min(0),
  totalCount: z.number().int().positive(),
  generatedAt: z.date(),
  solvedAt: z.date(),
});

/**
 * DB에 저장할 퀴즈 문제
 */
export const quizQuestionDbSchema = z.object({
  id: z.string().uuid(),
  quizResultId: z.string().uuid(),
  questionType: quizQuestionTypeSchema,
  question: z.string(),
  options: z.array(z.string()).nullable(),
  correctAnswer: z.string(),
  explanation: z.string().nullable(),
  displayOrder: z.number().int().min(0),
});

/**
 * DB에 저장할 사용자 답변
 */
export const userAnswerDbSchema = z.object({
  id: z.string().uuid(),
  quizResultId: z.string().uuid(),
  questionId: z.string().uuid(),
  answer: z.string(),
  isCorrect: z.boolean(),
  answeredAt: z.date(),
});

/**
 * 타입 추론
 */
export type QuizDifficulty = z.infer<typeof quizDifficultySchema>;
export type QuizQuestionType = z.infer<typeof quizQuestionTypeSchema>;
export type QuizQuestion = z.infer<typeof quizQuestionSchema>;
export type GeneratedQuiz = z.infer<typeof generatedQuizSchema>;
export type UserAnswers = z.infer<typeof userAnswersSchema>;
export type SaveQuizResult = z.infer<typeof saveQuizResultSchema>;
export type GetQuizResultsQuery = z.infer<typeof getQuizResultsQuerySchema>;
export type QuizResultDb = z.infer<typeof quizResultDbSchema>;
export type QuizQuestionDb = z.infer<typeof quizQuestionDbSchema>;
export type UserAnswerDb = z.infer<typeof userAnswerDbSchema>;
