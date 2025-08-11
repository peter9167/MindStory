// 종합 프로파일 자동 생성 로직

/**
 * 6개 분석 필드를 바탕으로 구조화된 종합 프로파일 생성
 * @param analysisData 분석 데이터
 * @returns 생성된 종합 프로파일 텍스트
 */
export function generateComprehensiveProfile(
  analysisData: {
    majorField: string | null;
    majorDepartment: string | null;
    suitableJob: string | null;
    personalityTraits: string | null;
    workTraits: string | null;
    learningPreference: string | null;
  }
): string {
  // 모든 필드가 비어있으면 빈 문자열 반환
  if (!hasAnyData(analysisData)) {
    return '';
  }
  
  let profile = '';
  
  // 전공 관련 정보 통합
  if (analysisData.majorField || analysisData.majorDepartment) {
    profile += '【전공 적합도】\n';
    if (analysisData.majorField) {
      profile += `• 적합한 전공계열: ${analysisData.majorField}\n`;
    }
    if (analysisData.majorDepartment) {
      profile += `• 적합한 전공학과: ${analysisData.majorDepartment}\n`;
    }
    profile += '\n';
  }
  
  // 직업 정보
  if (analysisData.suitableJob) {
    profile += '【직업 적합도】\n';
    profile += `• 적합한 직업: ${analysisData.suitableJob}\n\n`;
  }
  
  // 성격 및 작업 특성
  if (analysisData.personalityTraits || analysisData.workTraits) {
    profile += '【개인 특성】\n';
    if (analysisData.personalityTraits) {
      profile += `• 성격특성: ${analysisData.personalityTraits}\n`;
    }
    if (analysisData.workTraits) {
      profile += `• 작업특성: ${analysisData.workTraits}\n`;
    }
    profile += '\n';
  }
  
  // 학습 선호도
  if (analysisData.learningPreference) {
    profile += '【학습 전략】\n';
    profile += `• 선호학습: ${analysisData.learningPreference}\n\n`;
  }
  
  // 종합 분석 추가 (항상 포함)
  profile += '【종합 분석】\n';
  profile += '위의 분석 결과를 바탕으로, 개인의 진로 선택 시 고려해야 할 핵심 요소들을 종합적으로 검토하여 ';
  profile += '자신에게 가장 적합한 진로 방향을 설정할 수 있습니다.';
  
  return profile;
}

/**
 * 분석 데이터에 의미 있는 내용이 하나라도 있는지 확인
 * @param analysisData 분석 데이터
 * @returns 데이터가 있으면 true
 */
function hasAnyData(analysisData: {
  majorField: string | null;
  majorDepartment: string | null;
  suitableJob: string | null;
  personalityTraits: string | null;
  workTraits: string | null;
  learningPreference: string | null;
}): boolean {
  const values = [
    analysisData.majorField,
    analysisData.majorDepartment,
    analysisData.suitableJob,
    analysisData.personalityTraits,
    analysisData.workTraits,
    analysisData.learningPreference
  ];
  
  return values.some(value => 
    value && 
    typeof value === 'string' && 
    value.trim().length > 0
  );
}

/**
 * 프로파일 생성을 위한 최소 데이터 확인
 * @param analysisData 분석 데이터
 * @returns 최소 데이터가 있으면 true
 */
export function hasMinimumDataForProfile(analysisData: {
  majorField: string | null;
  majorDepartment: string | null;
  suitableJob: string | null;
  personalityTraits: string | null;
  workTraits: string | null;
  learningPreference: string | null;
}): boolean {
  // 최소 2개 필드는 입력되어야 의미 있는 프로파일 생성 가능
  const filledFields = [
    analysisData.majorField,
    analysisData.majorDepartment,
    analysisData.suitableJob,
    analysisData.personalityTraits,
    analysisData.workTraits,
    analysisData.learningPreference
  ].filter(value => 
    value && 
    typeof value === 'string' && 
    value.trim().length > 0
  );
  
  return filledFields.length >= 2;
}

/**
 * 프로파일 텍스트의 길이와 품질 확인
 * @param profile 생성된 프로파일 텍스트
 * @returns 품질 정보 객체
 */
export function analyzeProfileQuality(profile: string): {
  length: number;
  sections: number;
  isEmpty: boolean;
  isMinimal: boolean;
  isComplete: boolean;
} {
  const length = profile.length;
  const sections = (profile.match(/【.*?】/g) || []).length;
  
  return {
    length,
    sections,
    isEmpty: length === 0,
    isMinimal: length < 200,
    isComplete: sections >= 4 && length >= 300
  };
}