/**
 * 날짜 유효성 검증 유틸리티 함수들
 */

export interface DateValidationResult {
  isValid: boolean;
  errors: string[];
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
  
  const start = new Date(startDate);
  const end = new Date(endDate);
  
  // 유효한 날짜인지 확인
  if (isNaN(start.getTime())) {
    errors.push('시작일이 올바른 날짜 형식이 아닙니다.');
  }
  
  if (isNaN(end.getTime())) {
    errors.push('종료일이 올바른 날짜 형식이 아닙니다.');
  }
  
  // 유효하지 않은 날짜가 있으면 더 이상 검증하지 않음
  if (errors.length > 0) {
    return { isValid: false, errors };
  }
  
  // 시작일과 종료일 비교
  if (options?.allowSameDate) {
    if (start > end) {
      errors.push('시작일은 종료일보다 늦을 수 없습니다.');
    }
  } else {
    if (start >= end) {
      errors.push('종료일은 시작일보다 늦어야 합니다.');
    }
  }
  
  // 최소 날짜 확인
  if (options?.minDate && start < options.minDate) {
    errors.push(`시작일은 ${options.minDate.toLocaleDateString()}보다 늦어야 합니다.`);
  }
  
  // 최대 날짜 확인
  if (options?.maxDate && end > options.maxDate) {
    errors.push(`종료일은 ${options.maxDate.toLocaleDateString()}보다 이전이어야 합니다.`);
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
    minDate: new Date(), // 오늘 이후만 허용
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