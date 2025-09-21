import { ValidationResult } from './types';

/**
 * 공통 검증 함수들
 */

// 시간 형식 검증 (HH:MM)
export function validateTimeFormat(time: string | undefined | null): ValidationResult {
  if (!time) {
    return { isValid: false, error: '시간을 입력해주세요.' };
  }

  const timeStr = time.toString().trim();
  const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;

  if (!timeRegex.test(timeStr)) {
    return { isValid: false, error: '시간 형식이 올바르지 않습니다. (HH:MM 형식)' };
  }

  return { isValid: true };
}

// 시간 슬롯 검증 (시작시간 < 종료시간)
export function validateTimeSlot(
  startTime: string | undefined | null,
  endTime: string | undefined | null
): ValidationResult {
  // 개별 시간 형식 검증
  const startValidation = validateTimeFormat(startTime);
  if (!startValidation.isValid) {
    return { isValid: false, error: `시작시간 ${startValidation.error}` };
  }

  const endValidation = validateTimeFormat(endTime);
  if (!endValidation.isValid) {
    return { isValid: false, error: `종료시간 ${endValidation.error}` };
  }

  // 시간 순서 검증
  const start = startTime!.toString().trim();
  const end = endTime!.toString().trim();

  if (start >= end) {
    return { isValid: false, error: '시작시간은 종료시간보다 빨라야 합니다.' };
  }

  return { isValid: true };
}

// 요일 검증
export function validateDay(day: string | undefined | null): ValidationResult {
  if (!day) {
    return { isValid: false, error: '요일을 선택해주세요.' };
  }

  const validDays = ['월요일', '화요일', '수요일', '목요일', '금요일', '토요일', '일요일'];
  if (!validDays.includes(day.toString())) {
    return { isValid: false, error: '올바른 요일을 선택해주세요.' };
  }

  return { isValid: true };
}

// 주간 학습시간 검증
export function validateWeeklyHours(hours: number | undefined | null): ValidationResult {
  if (hours === undefined || hours === null) {
    return { isValid: false, error: '주간 학습시간을 입력해주세요.' };
  }

  const numHours = Number(hours);
  if (isNaN(numHours)) {
    return { isValid: false, error: '주간 학습시간은 숫자여야 합니다.' };
  }

  if (numHours < 0) {
    return { isValid: false, error: '주간 학습시간은 0 이상이어야 합니다.' };
  }

  if (numHours > 168) { // 1주일 = 168시간
    return { isValid: false, error: '주간 학습시간은 168시간을 초과할 수 없습니다.' };
  }

  return { isValid: true };
}

// 우선순위 검증
export function validatePriority(priority: string | undefined | null): ValidationResult {
  if (!priority) {
    return { isValid: false, error: '우선순위를 선택해주세요.' };
  }

  const validPriorities = ['높음', '보통', '낮음'];
  if (!validPriorities.includes(priority.toString())) {
    return { isValid: false, error: '올바른 우선순위를 선택해주세요.' };
  }

  return { isValid: true };
}

// 필수 문자열 필드 검증
export function validateRequiredString(
  value: string | undefined | null,
  fieldName: string,
  minLength: number = 1,
  maxLength: number = 255
): ValidationResult {
  if (!value) {
    return { isValid: false, error: `${fieldName}을(를) 입력해주세요.` };
  }

  const trimmed = value.toString().trim();
  if (trimmed.length < minLength) {
    return { isValid: false, error: `${fieldName}은(는) 최소 ${minLength}자 이상이어야 합니다.` };
  }

  if (trimmed.length > maxLength) {
    return { isValid: false, error: `${fieldName}은(는) 최대 ${maxLength}자까지 입력 가능합니다.` };
  }

  return { isValid: true };
}

// 날짜 검증
export function validateDate(date: string | Date | undefined | null, fieldName: string): ValidationResult {
  if (!date) {
    return { isValid: false, error: `${fieldName}을(를) 선택해주세요.` };
  }

  let dateObj: Date;

  if (typeof date === 'string') {
    dateObj = new Date(date);
  } else {
    dateObj = date;
  }

  if (isNaN(dateObj.getTime())) {
    return { isValid: false, error: `${fieldName}의 형식이 올바르지 않습니다.` };
  }

  return { isValid: true };
}

// 날짜 범위 검증 (시작일 <= 종료일)
export function validateDateRange(
  startDate: string | Date | undefined | null,
  endDate: string | Date | undefined | null
): ValidationResult {
  // 개별 날짜 검증
  const startValidation = validateDate(startDate, '시작일');
  if (!startValidation.isValid) {
    return startValidation;
  }

  const endValidation = validateDate(endDate, '종료일');
  if (!endValidation.isValid) {
    return endValidation;
  }

  // 날짜 순서 검증
  const start = new Date(startDate!);
  const end = new Date(endDate!);

  if (start > end) {
    return { isValid: false, error: '시작일은 종료일보다 빨라야 합니다.' };
  }

  return { isValid: true };
}

// 복합 검증 함수 생성 헬퍼
export function combineValidators(
  ...validators: (() => ValidationResult)[]
): ValidationResult {
  for (const validator of validators) {
    const result = validator();
    if (!result.isValid) {
      return result;
    }
  }
  return { isValid: true };
}

// 조건부 검증 헬퍼
export function conditionalValidation(
  condition: boolean,
  validator: () => ValidationResult
): ValidationResult {
  if (condition) {
    return validator();
  }
  return { isValid: true };
}