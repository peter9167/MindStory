// 진로성격 관련 유틸리티 함수

import { CareerPersonalityResultDetail, CareerPersonalityQuestion } from '@/types/career-personality';

/**
 * Holland Code별 점수 계산 (단일 응답 방식 - 새로운 96문항 체계)
 * 각 RIASEC 유형별로 성격 8문항, 능력 8문항씩 총 96문항
 * 각 문항당 12.5점, 총점은 (능력 + 성격) / 2 평균
 */
export function calculateHollandScores(
  responses: Array<{
    personalityResponse: boolean;
    abilityResponse: boolean;
    question: CareerPersonalityQuestion;
  }>,
  _questions: CareerPersonalityQuestion[]
): CareerPersonalityResultDetail {
  const scores = {
    rPersonalityScore: 0,
    rAbilityScore: 0,
    rTotalScore: 0,
    iPersonalityScore: 0,
    iAbilityScore: 0,
    iTotalScore: 0,
    aPersonalityScore: 0,
    aAbilityScore: 0,
    aTotalScore: 0,
    sPersonalityScore: 0,
    sAbilityScore: 0,
    sTotalScore: 0,
    ePersonalityScore: 0,
    eAbilityScore: 0,
    eTotalScore: 0,
    cPersonalityScore: 0,
    cAbilityScore: 0,
    cTotalScore: 0,
  };

  // 각 응답에 대해 점수 계산 (새로운 단일 응답 시스템)
  responses.forEach(({ personalityResponse, abilityResponse: _, question }) => {
    // personalityResponse와 abilityResponse가 같은 값을 가짐 (단일 선택 결과)
    const response = personalityResponse; // agree(true) 또는 disagree(false)
    const score = response ? question.correctScore : question.incorrectScore; // 12.5점 또는 0점
    const hollandCode = question.hollandCode.toLowerCase();
    const questionType = question.questionType;

    // Holland Code별 점수 누적 (질문 타입에 따라 성격/능력 구분)
    if (hollandCode === 'r') {
      if (questionType === 'personality') {
        scores.rPersonalityScore += score;
      } else if (questionType === 'ability') {
        scores.rAbilityScore += score;
      }
    } else if (hollandCode === 'i') {
      if (questionType === 'personality') {
        scores.iPersonalityScore += score;
      } else if (questionType === 'ability') {
        scores.iAbilityScore += score;
      }
    } else if (hollandCode === 'a') {
      if (questionType === 'personality') {
        scores.aPersonalityScore += score;
      } else if (questionType === 'ability') {
        scores.aAbilityScore += score;
      }
    } else if (hollandCode === 's') {
      if (questionType === 'personality') {
        scores.sPersonalityScore += score;
      } else if (questionType === 'ability') {
        scores.sAbilityScore += score;
      }
    } else if (hollandCode === 'e') {
      if (questionType === 'personality') {
        scores.ePersonalityScore += score;
      } else if (questionType === 'ability') {
        scores.eAbilityScore += score;
      }
    } else if (hollandCode === 'c') {
      if (questionType === 'personality') {
        scores.cPersonalityScore += score;
      } else if (questionType === 'ability') {
        scores.cAbilityScore += score;
      }
    }
  });

  // 총점 계산: (능력 + 성격) / 2 평균
  scores.rTotalScore = Math.round((scores.rPersonalityScore + scores.rAbilityScore) / 2);
  scores.iTotalScore = Math.round((scores.iPersonalityScore + scores.iAbilityScore) / 2);
  scores.aTotalScore = Math.round((scores.aPersonalityScore + scores.aAbilityScore) / 2);
  scores.sTotalScore = Math.round((scores.sPersonalityScore + scores.sAbilityScore) / 2);
  scores.eTotalScore = Math.round((scores.ePersonalityScore + scores.eAbilityScore) / 2);
  scores.cTotalScore = Math.round((scores.cPersonalityScore + scores.cAbilityScore) / 2);

  return {
    id: BigInt(0), // 실제 저장 시 생성됨
    resultId: BigInt(0), // 실제 저장 시 설정됨
    ...scores,
  };
}

/**
 * 추천 진로 코드 생성 (상위 3개 Holland Code)
 */
export function generateRecommendedCareerCode(details: CareerPersonalityResultDetail): string {
  const totalScores = [
    { code: 'R', score: details.rTotalScore },
    { code: 'I', score: details.iTotalScore },
    { code: 'A', score: details.aTotalScore },
    { code: 'S', score: details.sTotalScore },
    { code: 'E', score: details.eTotalScore },
    { code: 'C', score: details.cTotalScore },
  ];

  // 점수 순으로 정렬
  totalScores.sort((a, b) => b.score - a.score);

  // 상위 3개 코드 조합
  return totalScores.slice(0, 3).map(item => item.code).join('');
}

/**
 * 진로성격 결과 요약 생성
 */
export function generateCareerPersonalitySummary(
  careerCode: string,
  _details: CareerPersonalityResultDetail
): string {
  const codeDescriptions = {
    R: '현실형(Realistic) - 실용적이고 현실적인 성향',
    I: '탐구형(Investigative) - 논리적이고 분석적인 성향',
    A: '예술형(Artistic) - 창의적이고 예술적인 성향',
    S: '사회형(Social) - 소통과 배려를 중시하는 성향',
    E: '진취형(Enterprising) - 리더십과 도전정신이 강한 성향',
    C: '관습형(Conventional) - 체계적이고 조직적인 성향',
  };

  const primaryCode = careerCode[0] as keyof typeof codeDescriptions;
  const secondaryCode = careerCode[1] as keyof typeof codeDescriptions;
  const tertiaryCode = careerCode[2] as keyof typeof codeDescriptions;

  const summary = `
    귀하의 진로성격 유형은 ${careerCode}형입니다.
    
    주요 특성:
    1. ${codeDescriptions[primaryCode]}
    2. ${codeDescriptions[secondaryCode]}
    3. ${codeDescriptions[tertiaryCode]}
    
    이러한 특성을 바탕으로 실무 중심의 창의적 업무나 체계적인 분석이 필요한 분야에서 강점을 발휘할 수 있습니다.
  `.trim();

  return summary;
}

/**
 * 질문 응답 완료율 계산
 */
export function calculateCompletionRate(
  totalQuestions: number,
  completedResponses: number
): number {
  if (totalQuestions === 0) return 0;
  return Math.round((completedResponses / totalQuestions) * 100);
}

/**
 * Holland Code 유효성 검사
 */
export function isValidHollandCode(code: string): code is 'R' | 'I' | 'A' | 'S' | 'E' | 'C' {
  return ['R', 'I', 'A', 'S', 'E', 'C'].includes(code);
}

/**
 * 질문 타입 유효성 검사
 */
export function isValidQuestionType(type: string): type is 'personality' | 'ability' {
  return ['personality', 'ability'].includes(type);
}

/**
 * 응답 완료 여부 확인
 */
export function isResponseComplete(
  totalQuestions: number,
  responseCount: number
): boolean {
  return responseCount >= totalQuestions;
}

/**
 * Holland Code별 질문 개수 계산
 */
export function countQuestionsByHollandCode(questions: CareerPersonalityQuestion[]): {
  R: number;
  I: number;
  A: number;
  S: number;
  E: number;
  C: number;
} {
  const counts = { R: 0, I: 0, A: 0, S: 0, E: 0, C: 0 };
  
  questions.forEach(question => {
    counts[question.hollandCode]++;
  });

  return counts;
}

/**
 * 질문 타입별 질문 개수 계산
 */
export function countQuestionsByType(questions: CareerPersonalityQuestion[]): {
  personality: number;
  ability: number;
} {
  const counts = { personality: 0, ability: 0 };
  
  questions.forEach(question => {
    counts[question.questionType]++;
  });

  return counts;
}

/**
 * BigInt를 number로 변환 (API 응답용)
 */
export function bigIntToNumber(value: bigint | number): number {
  return typeof value === 'bigint' ? Number(value) : value;
}