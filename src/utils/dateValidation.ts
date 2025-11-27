/**
 * 날짜 유효성 검증 유틸리티 함수들
 */

import dayjs from '@/utils/dayjs';

export interface DateValidationResult {
  isValid: boolean;
  errors: string[];
}

/**
 * Date 또는 문자열을 YYYY-MM-DD 문자열로 정규화
 * 타임존 안전: 문자열은 그대로 사용, Date는 로컬 기준으로 변환
 */
function normalizeToDateString(date: string | Date): string | null {
  if (!date) return null;

  if (typeof date === 'string') {
    // YYYY-MM-DD 형식 검증
    if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return date;
    }
    // ISO 형식이면 T 기준으로 분리
    if (date.includes('T')) {
      return date.split('T')[0];
    }
    return null; // 잘못된 형식
  }

  // Date 객체면 로컬 날짜로 변환
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * 시작일과 종료일의 유효성을 검증합니다.
 */
export function validateDateRange(
  startDate: string | Date,
  endDate: string | Date,
  options?: {
    allowSameDate?: boolean;
    minDate?: Date;
    maxDate?: Date;
  }
): DateValidationResult {
  const errors: string[] = [];

  // 날짜 값 확인
  if (!startDate) {
    errors.push('시작일을 입력해주세요.');
  }

  if (!endDate) {
    errors.push('종료일을 입력해주세요.');
  }

  // 빈 값이 있으면 더 이상 검증하지 않음
  if (errors.length > 0) {
    return { isValid: false, errors };
  }

  // 문자열로 정규화 (타임존 안전)
  const startStr = normalizeToDateString(startDate);
  const endStr = normalizeToDateString(endDate);

  // 유효한 날짜인지 확인
  if (!startStr) {
    errors.push('시작일이 올바른 날짜 형식이 아닙니다.');
  }

  if (!endStr) {
    errors.push('종료일이 올바른 날짜 형식이 아닙니다.');
  }

  // 유효하지 않은 날짜가 있으면 더 이상 검증하지 않음
  if (errors.length > 0) {
    return { isValid: false, errors };
  }

  // 시작일과 종료일 비교 (YYYY-MM-DD 문자열은 사전순 = 날짜순)
  if (options?.allowSameDate) {
    if (startStr! > endStr!) {
      errors.push('시작일은 종료일보다 늦을 수 없습니다.');
    }
  } else {
    if (startStr! >= endStr!) {
      errors.push('종료일은 시작일보다 늦어야 합니다.');
    }
  }

  // 최소 날짜 확인
  if (options?.minDate) {
    const minDateStr = normalizeToDateString(options.minDate);
    if (minDateStr && startStr! < minDateStr) {
      errors.push(`시작일은 ${minDateStr.replace(/-/g, '.')}보다 늦어야 합니다.`);
    }
  }

  // 최대 날짜 확인
  if (options?.maxDate) {
    const maxDateStr = normalizeToDateString(options.maxDate);
    if (maxDateStr && endStr! > maxDateStr) {
      errors.push(`종료일은 ${maxDateStr.replace(/-/g, '.')}보다 이전이어야 합니다.`);
    }
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * 고정 시간표용 날짜 검증
 */
export function validateScheduleDateRange(startDate: string, endDate: string): DateValidationResult {
  return validateDateRange(startDate, endDate, {
    allowSameDate: false,
    minDate: dayjs.tz(undefined, 'Asia/Seoul').startOf('day').toDate(), // 오늘(KST) 이후만 허용
  });
}

/**
 * 프로젝트 계획용 날짜 검증
 */
export function validateProjectDateRange(startDate: string, endDate: string): DateValidationResult {
  return validateDateRange(startDate, endDate, {
    allowSameDate: true, // 프로젝트는 하루짜리도 허용
  });
}