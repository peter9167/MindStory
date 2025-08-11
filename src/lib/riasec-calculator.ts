// RIASEC 점수 계산 및 진로코드 생성 유틸리티

import { RiasecScores } from '@/types/career-personality-camp';

// RIASEC 순서 (동점 시 우선순위)
const RIASEC_ORDER = ['R', 'I', 'A', 'S', 'E', 'C'] as const;

/**
 * 두 RIASEC 점수의 평균을 계산
 * @param personality 성격적성 점수
 * @param ability 능력적성 점수
 * @returns 평균 점수 (소수점 1자리)
 */
export function calculateTotalScores(
  personality: RiasecScores,
  ability: RiasecScores
): RiasecScores {
  const total: RiasecScores = {
    R: Number(((personality.R + ability.R) / 2).toFixed(1)),
    I: Number(((personality.I + ability.I) / 2).toFixed(1)),
    A: Number(((personality.A + ability.A) / 2).toFixed(1)),
    S: Number(((personality.S + ability.S) / 2).toFixed(1)),
    E: Number(((personality.E + ability.E) / 2).toFixed(1)),
    C: Number(((personality.C + ability.C) / 2).toFixed(1))
  };
  
  return total;
}

/**
 * 평균 점수를 바탕으로 진로코드 계산
 * 상위 2개 유형을 선정하며, 동점인 경우 RIASEC 순서로 우선순위 결정
 * 
 * @param totalScores 평균 점수
 * @returns 2자리 진로코드 (예: 'SR', 'RI')
 */
export function calculateCareerCode(totalScores: RiasecScores): string {
  // 점수와 유형을 함께 저장
  const scoreEntries = RIASEC_ORDER.map(type => ({
    type,
    score: totalScores[type]
  }));
  
  // 점수 내림차순 정렬, 동점 시 RIASEC 순서로 정렬
  scoreEntries.sort((a, b) => {
    if (b.score === a.score) {
      // 동점인 경우 RIASEC 순서로 우선순위 결정
      return RIASEC_ORDER.indexOf(a.type) - RIASEC_ORDER.indexOf(b.type);
    }
    return b.score - a.score;
  });
  
  // 상위 2개 유형의 진로코드 반환
  const topTwo = scoreEntries.slice(0, 2);
  return topTwo.map(entry => entry.type).join('');
}

/**
 * 특정 행(성격적성 or 능력적성)에서 상위 2개 유형 찾기
 * @param rowScores 행별 점수
 * @returns 상위 2개 유형 배열
 */
export function getTopTwoInRow(rowScores: RiasecScores): string[] {
  const maxScore = Math.max(...Object.values(rowScores));
  if (maxScore === 0) return [];
  
  // 최고점과 같은 점수를 가진 모든 유형들을 찾고, RIASEC 순서로 정렬
  const topScores = RIASEC_ORDER.filter(key => rowScores[key] === maxScore);
  
  // 최고점이 2개 이상이면 상위 2개만, 1개면 2등도 찾기
  if (topScores.length >= 2) {
    return topScores.slice(0, 2);
  } else {
    // 2등 찾기
    const remainingScores = RIASEC_ORDER.filter(key => {
      const score = rowScores[key];
      return score < maxScore && score > 0;
    });
    
    if (remainingScores.length === 0) return topScores;
    
    const secondMaxScore = Math.max(...remainingScores.map(key => rowScores[key]));
    const secondScores = RIASEC_ORDER.filter(key => rowScores[key] === secondMaxScore);
    
    return [...topScores, ...secondScores.slice(0, 1)]; // 1등 + 2등 1개
  }
}

/**
 * RIASEC 유형 코드를 한글명으로 변환
 * @param code RIASEC 코드 (R, I, A, S, E, C)
 * @returns 한글명
 */
export function getRiasecKoreanName(code: string): string {
  const nameMap: Record<string, string> = {
    R: '현실형',
    I: '탐구형',
    A: '예술형',
    S: '사회형',
    E: '진취형',
    C: '관습형'
  };
  
  return nameMap[code] || code;
}

/**
 * 진로코드를 한글명으로 변환
 * @param careerCode 진로코드 (예: 'SR')
 * @returns 한글명 (예: '사회형-현실형')
 */
export function getCareerCodeKoreanName(careerCode: string): string {
  if (!careerCode || careerCode.length !== 2) return '';
  
  const [first, second] = careerCode.split('');
  return `${getRiasecKoreanName(first || '')}-${getRiasecKoreanName(second || '')}`;
}