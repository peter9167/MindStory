// RIASEC 점수 유효성 검사 함수

import { RiasecScores, RiasecScoresInput, ValidationResult } from '@/types/career-personality-camp';

/**
 * 개별 RIASEC 점수 객체 유효성 검사
 * @param scores RIASEC 점수 객체
 * @param fieldName 필드명 (에러 메시지용)
 * @returns 유효성 검사 결과
 */
export function validateRiasecScores(scores: RiasecScores, fieldName: string): ValidationResult {
  const errors: string[] = [];
  
  // RIASEC 모든 유형 확인
  const requiredTypes = ['R', 'I', 'A', 'S', 'E', 'C'] as const;
  
  for (const type of requiredTypes) {
    const score = scores[type];
    
    // 필드 존재 확인
    if (score === undefined || score === null) {
      errors.push(`${fieldName}.${type} 필드가 누락되었습니다.`);
      continue;
    }
    
    // 숫자 타입 확인
    if (typeof score !== 'number') {
      errors.push(`${fieldName}.${type}는 숫자여야 합니다.`);
      continue;
    }
    
    // 정수 확인
    if (!Number.isInteger(score)) {
      errors.push(`${fieldName}.${type}는 정수여야 합니다.`);
      continue;
    }
    
    // 범위 확인 (0-100)
    if (score < 0 || score > 100) {
      errors.push(`${fieldName}.${type}는 0-100 범위의 값이어야 합니다. (입력값: ${score})`);
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * RIASEC 점수 입력 데이터 전체 유효성 검사
 * @param input RIASEC 점수 입력 데이터
 * @returns 유효성 검사 결과
 */
export function validateRiasecScoresInput(input: RiasecScoresInput): ValidationResult {
  const errors: string[] = [];
  
  // personality 필드 확인
  if (!input.personality) {
    errors.push('personality 필드가 누락되었습니다.');
  } else {
    const personalityValidation = validateRiasecScores(input.personality, 'personality');
    errors.push(...personalityValidation.errors);
  }
  
  // ability 필드 확인
  if (!input.ability) {
    errors.push('ability 필드가 누락되었습니다.');
  } else {
    const abilityValidation = validateRiasecScores(input.ability, 'ability');
    errors.push(...abilityValidation.errors);
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * RIASEC 점수 객체의 모든 값이 0인지 확인
 * @param scores RIASEC 점수 객체
 * @returns 모든 값이 0이면 true
 */
export function isAllZeroScores(scores: RiasecScores): boolean {
  return Object.values(scores).every(score => score === 0);
}

/**
 * RIASEC 점수 입력 데이터가 의미 있는 값인지 확인
 * @param input RIASEC 점수 입력 데이터
 * @returns 의미 있는 데이터이면 true
 */
export function hasMeaningfulData(input: RiasecScoresInput): boolean {
  return !isAllZeroScores(input.personality) || !isAllZeroScores(input.ability);
}