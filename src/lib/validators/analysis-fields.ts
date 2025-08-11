// 진로 분석 필드 유효성 검사

import { CareerPersonalityAnalysisInput, ValidationResult } from '@/types/career-personality-camp';

/**
 * 진로 분석 필드 유효성 검사
 * @param input 분석 입력 데이터
 * @returns 유효성 검사 결과
 */
export function validateAnalysisFields(input: CareerPersonalityAnalysisInput): ValidationResult {
  const errors: string[] = [];
  
  // 각 필드의 최대 길이 제한 (2000자)
  const maxLength = 2000;
  const fields = [
    { key: 'majorField', name: '전공계열' },
    { key: 'majorDepartment', name: '전공학과' },
    { key: 'suitableJob', name: '적합직업' },
    { key: 'personalityTraits', name: '성격특성' },
    { key: 'workTraits', name: '작업특성' },
    { key: 'learningPreference', name: '선호학습' }
  ] as const;
  
  for (const field of fields) {
    const value = input[field.key];
    
    // null, undefined는 허용 (선택사항)
    if (value === null || value === undefined) {
      continue;
    }
    
    // 문자열 타입 확인
    if (typeof value !== 'string') {
      errors.push(`${field.name}은 문자열이어야 합니다.`);
      continue;
    }
    
    // 길이 제한 확인
    if (value.length > maxLength) {
      errors.push(`${field.name}은 ${maxLength}자를 초과할 수 없습니다. (현재: ${value.length}자)`);
    }
    
    // 빈 문자열을 null로 정규화 (선택사항)
    if (value.trim() === '') {
      (input as Record<string, string | null>)[field.key] = null;
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * 분석 데이터가 의미 있는지 확인 (최소 한 개 필드는 입력되어야 함)
 * @param input 분석 입력 데이터
 * @returns 의미 있는 데이터이면 true
 */
export function hasAnalysisData(input: CareerPersonalityAnalysisInput): boolean {
  const values = [
    input.majorField,
    input.majorDepartment,
    input.suitableJob,
    input.personalityTraits,
    input.workTraits,
    input.learningPreference
  ];
  
  // 최소 한 개 필드에 의미 있는 내용이 있는지 확인
  return values.some(value => 
    value && 
    typeof value === 'string' && 
    value.trim().length > 0
  );
}

/**
 * 종합 프로파일 생성에 필요한 최소 데이터 확인
 * @param input 분석 입력 데이터
 * @returns 프로파일 생성 가능하면 true
 */
export function hasMinimumProfileData(input: CareerPersonalityAnalysisInput): boolean {
  // 최소 3개 필드는 입력되어야 의미 있는 프로파일 생성 가능
  const filledFields = [
    input.majorField,
    input.majorDepartment,
    input.suitableJob,
    input.personalityTraits,
    input.workTraits,
    input.learningPreference
  ].filter(value => 
    value && 
    typeof value === 'string' && 
    value.trim().length > 0
  );
  
  return filledFields.length >= 3;
}