/**
 * 공통 데이터 변환 함수들
 */

// 문자열 정규화 (trim, 빈 문자열 처리)
export function normalizeString(value: any, defaultValue: string = ''): string {
  if (value === null || value === undefined) {
    return defaultValue;
  }
  return value.toString().trim();
}

// 숫자 정규화
export function normalizeNumber(value: any, defaultValue: number = 0): number {
  if (value === null || value === undefined || value === '') {
    return defaultValue;
  }
  const num = Number(value);
  return isNaN(num) ? defaultValue : num;
}

// 불린 정규화
export function normalizeBoolean(value: any, defaultValue: boolean = false): boolean {
  if (value === null || value === undefined) {
    return defaultValue;
  }

  if (typeof value === 'boolean') {
    return value;
  }

  if (typeof value === 'string') {
    const str = value.toLowerCase().trim();
    return str === 'true' || str === '1' || str === 'yes';
  }

  if (typeof value === 'number') {
    return value !== 0;
  }

  return defaultValue;
}

// 날짜 정규화
export function normalizeDate(value: any): Date | null {
  if (!value) {
    return null;
  }

  const date = new Date(value);
  return isNaN(date.getTime()) ? null : date;
}

// 선택적 날짜 정규화 (undefined 허용)
export function normalizeOptionalDate(value: any): Date | null | undefined {
  if (value === undefined) {
    return undefined;
  }
  return normalizeDate(value);
}

// 열거형 값 정규화
export function normalizeEnum<T extends string>(
  value: any,
  validValues: T[],
  defaultValue: T
): T {
  if (!value) {
    return defaultValue;
  }

  const str = value.toString().trim();
  return validValues.includes(str as T) ? (str as T) : defaultValue;
}

// 배열 정규화
export function normalizeArray<T>(
  value: any,
  itemTransformer?: (item: any) => T
): T[] {
  if (!Array.isArray(value)) {
    return [];
  }

  if (itemTransformer) {
    return value.map(itemTransformer);
  }

  return value;
}

// undefined 필드 제거 (업데이트 데이터 처리용)
export function removeUndefinedFields<T extends Record<string, any>>(obj: T): Partial<T> {
  const result: Partial<T> = {};

  Object.keys(obj).forEach(key => {
    if (obj[key] !== undefined) {
      result[key as keyof T] = obj[key];
    }
  });

  return result;
}

// 타입 안전한 객체 변환 헬퍼
export function createTransformer<TInput, TOutput>(
  transformer: (input: TInput) => TOutput
) {
  return transformer;
}

// 조건부 변환 헬퍼
export function conditionalTransform<T>(
  value: any,
  condition: (value: any) => boolean,
  transformer: (value: any) => T,
  defaultValue: T
): T {
  if (condition(value)) {
    return transformer(value);
  }
  return defaultValue;
}

// 체인 변환 헬퍼
export function chainTransformers<T>(...transformers: Array<(value: T) => T>) {
  return (initialValue: T): T => {
    return transformers.reduce((value, transformer) => transformer(value), initialValue);
  };
}

// 안전한 JSON 파싱
export function safeJsonParse<T>(value: any, defaultValue: T): T {
  if (typeof value === 'string') {
    try {
      return JSON.parse(value);
    } catch {
      return defaultValue;
    }
  }
  return typeof value === 'object' ? value : defaultValue;
}