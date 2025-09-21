import { verifyTokenFromRequest } from '@/lib/auth';
import { createBatchHandler, createStudySubjectBatchConfig } from '@/lib/batch-handler';

/**
 * POST /api/time-management/study-subjects/batch
 * 학습 현황 배치 처리 (새로운 템플릿 사용)
 */
export const POST = createBatchHandler(
  createStudySubjectBatchConfig(),
  verifyTokenFromRequest
);