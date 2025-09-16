// 공통 배치 처리 유틸리티 함수들
import { verifyTokenFromRequest } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';

// 공통 배치 에러 인터페이스
export interface BatchError {
  operation: 'create' | 'update' | 'delete';
  index?: number;
  id?: string;
  error: string;
}

// 공통 인증 처리 함수
export async function handleAuthForBatch(request: NextRequest) {
  const authResult = await verifyTokenFromRequest(request);

  if (!authResult.success || !authResult.user) {
    return {
      success: false,
      user: null,
      response: NextResponse.json(
        {
          success: false,
          message: '인증이 필요합니다.',
          results: { created: [], updated: [], deleted: [], errors: [] }
        },
        { status: 401 }
      )
    };
  }

  return {
    success: true,
    user: authResult.user,
    response: null
  };
}

// 공통 검증 함수들
export const batchValidators = {
  // 시간 형식 검증 (HH:MM)
  validateTimeFormat(time: unknown): { isValid: boolean; error?: string } {
    if (!time || typeof time !== 'string') return { isValid: true }; // 선택적 필드

    const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
    if (!timeRegex.test(time)) {
      return { isValid: false, error: '시간 형식은 HH:MM 형태여야 합니다.' };
    }
    return { isValid: true };
  },

  // 날짜 검증
  validateDate(date: unknown): { isValid: boolean; error?: string } {
    if (!date) return { isValid: true }; // 선택적 필드

    try {
      const parsedDate = new Date(date as string);
      if (isNaN(parsedDate.getTime())) {
        return { isValid: false, error: '올바른 날짜 형식이 아닙니다.' };
      }
      return { isValid: true };
    } catch {
      return { isValid: false, error: '날짜 파싱에 실패했습니다.' };
    }
  },

  // 날짜 범위 검증
  validateDateRange(startDate: unknown, endDate: unknown): { isValid: boolean; error?: string } {
    if (!startDate || !endDate) return { isValid: true };

    try {
      const start = new Date(startDate as string);
      const end = new Date(endDate as string);

      if (start >= end) {
        return { isValid: false, error: '종료일은 시작일보다 뒤여야 합니다.' };
      }
      return { isValid: true };
    } catch {
      return { isValid: false, error: '날짜 범위 검증 실패' };
    }
  },

  // 요일 검증
  validateDayOfWeek(day: unknown): { isValid: boolean; error?: string } {
    const validDays = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
    if (day && !validDays.includes(day as string)) {
      return { isValid: false, error: `올바른 요일을 입력해주세요. 가능한 값: ${validDays.join(', ')}` };
    }
    return { isValid: true };
  },

  // 세션 ID 검증
  validateSessionId(sessionId: unknown): { isValid: boolean; error?: string } {
    if (!sessionId || typeof sessionId !== 'string' || sessionId.trim() === '') {
      return { isValid: false, error: '세션 ID가 필요합니다.' };
    }
    return { isValid: true };
  }
};

// 공통 데이터 정규화 함수들
export const batchNormalizers = {
  // 문자열 정규화
  normalizeString(value: unknown, defaultValue = ''): string {
    return typeof value === 'string' ? value.trim() : String(value || defaultValue);
  },

  // 날짜 정규화
  normalizeDate(value: unknown): Date | null {
    if (!value) return null;
    try {
      return new Date(value as string);
    } catch {
      return null;
    }
  },

  // 숫자 정규화
  normalizeNumber(value: unknown, defaultValue = 0): number {
    const num = Number(value);
    return isNaN(num) ? defaultValue : num;
  }
};

// 공통 에러 처리 함수
export function createBatchError(
  operation: BatchError['operation'],
  error: unknown,
  context: { index?: number; id?: string } = {}
): BatchError {
  return {
    operation,
    ...context,
    error: error instanceof Error ? error.message : String(error)
  };
}

// 공통 트랜잭션 래퍼
export async function executeBatchTransaction<T>(
  batchOperation: (tx: typeof prisma) => Promise<T>
): Promise<T> {
  return await prisma.$transaction(batchOperation);
}

// 공통 응답 포맷터
export function formatBatchResponse<T>(
  success: boolean,
  results?: T,
  message?: string
) {
  return NextResponse.json({
    success,
    results: results || { created: [], updated: [], deleted: [], errors: [] },
    message
  });
}

// 공통 에러 응답 포맷터
export function formatBatchErrorResponse(
  error: unknown,
  message = '서버 오류가 발생했습니다.'
) {
  console.error('배치 처리 중 오류:', error);
  return NextResponse.json(
    {
      success: false,
      message,
      results: { created: [], updated: [], deleted: [], errors: [] }
    },
    { status: 500 }
  );
}