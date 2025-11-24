/**
 * 주간 계획 학습내용 파싱/빌드 유틸리티
 *
 * 학습내용은 "단원 > 과" 형식으로 구성됩니다.
 * 예: "I. 함수 > 1. 일차함수"
 */

/** 학습내용 구분자 (단원과 과를 구분) */
export const LEARNING_CONTENT_DELIMITER = ' > ';

/**
 * 파싱된 학습내용 타입
 */
export interface ParsedLearningContent {
  /** 단원 (예: "I. 함수") */
  unit?: string;
  /** 과 (예: "1. 일차함수") */
  lesson?: string;
}

/**
 * 단원과 과를 학습내용 문자열로 빌드
 *
 * @param unit - 단원 문자열
 * @param lesson - 과 문자열
 * @returns "단원 > 과" 형식의 문자열 또는 단원만 있으면 단원만 반환
 *
 * @example
 * buildLearningContentValue("I. 함수", "1. 일차함수") // "I. 함수 > 1. 일차함수"
 * buildLearningContentValue("I. 함수") // "I. 함수"
 * buildLearningContentValue() // ""
 */
export const buildLearningContentValue = (unit?: string, lesson?: string): string => {
  if (unit && lesson) return `${unit}${LEARNING_CONTENT_DELIMITER}${lesson}`;
  if (unit) return unit;
  return '';
};

/**
 * 학습내용 문자열을 단원과 과로 파싱
 *
 * @param value - 학습내용 문자열 (예: "I. 함수 > 1. 일차함수")
 * @param units - 교재의 단원/과 구조 (검증용)
 * @returns 파싱된 단원과 과 객체
 *
 * @example
 * const units = [{ name: "I. 함수", lessons: ["1. 일차함수", "2. 이차함수"] }];
 * parseLearningContentValue("I. 함수 > 1. 일차함수", units)
 * // { unit: "I. 함수", lesson: "1. 일차함수" }
 *
 * parseLearningContentValue("I. 함수", units)
 * // { unit: "I. 함수" }
 *
 * parseLearningContentValue("존재하지 않는 단원", units)
 * // {}
 */
export const parseLearningContentValue = (
  value: string | null | undefined,
  units: { name: string; lessons: string[] }[]
): ParsedLearningContent => {
  if (!value) return {};

  // " | " 구분자로 단원과 과 분리
  const [rawUnit, rawLesson] = value.split(LEARNING_CONTENT_DELIMITER).map(part => part.trim());

  // 단원이 units 배열에 존재하는지 확인
  const matchedUnit = units.find(unit => unit.name === rawUnit);
  if (!matchedUnit) {
    return {};
  }

  // 과가 있고 해당 단원의 lessons에 존재하는지 확인
  const matchedLesson = rawLesson && matchedUnit.lessons.includes(rawLesson) ? rawLesson : undefined;

  return {
    unit: matchedUnit.name,
    lesson: matchedLesson
  };
};
