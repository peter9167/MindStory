import dayjs from '@/utils/dayjs';

/**
 * 시간 필드를 Integer (분) 형식으로 변환하는 유틸리티
 *
 * Time 필드는 이제 INTEGER로 저장되며, 자정(00:00)부터의 경과 분을 나타냅니다.
 * - 00:00 → 0
 * - 01:30 → 90
 * - 23:59 → 1439
 *
 * @example
 * // 프론트에서 받은 Date 문자열
 * const input = "1970-01-01T01:30:00.000Z";
 * const minutes = convertToMinutes(input);
 * // → 90 (1시간 30분 = 90분)
 */

/**
 * "HH:MM" 형식 문자열을 분(minutes)으로 변환
 *
 * @param timeString - "09:30" 형식의 시간 문자열 또는 null/undefined
 * @returns 자정부터의 경과 분 (0~1439) 또는 null
 *
 * @example
 * parseTimeStringToMinutes("09:30") // → 570 (9*60 + 30)
 * parseTimeStringToMinutes("00:00") // → 0
 * parseTimeStringToMinutes("23:59") // → 1439
 */
export function parseTimeStringToMinutes(
  timeString: string | null | undefined
): number | null {
  if (!timeString || !timeString.trim()) return null;

  // "HH:MM" 형식인지 확인
  if (timeString.includes(':')) {
    const [hours, minutes] = timeString.split(':').map(s => parseInt(s, 10));
    if (!isNaN(hours) && !isNaN(minutes)) {
      return hours * 60 + minutes;
    }
  }

  return null;
}

/**
 * 분(minutes)을 "HH:MM" 형식 문자열로 변환
 *
 * @param minutes - 자정부터의 경과 분 (0~1439) 또는 null/undefined
 * @returns "HH:MM" 형식의 시간 문자열 또는 빈 문자열
 *
 * @example
 * formatMinutesToTimeString(570) // → "09:30"
 * formatMinutesToTimeString(0) // → "00:00"
 * formatMinutesToTimeString(1439) // → "23:59"
 */
export function formatMinutesToTimeString(
  minutes: number | null | undefined
): string {
  if (minutes === null || minutes === undefined) return '';

  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;

  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

/**
 * 분(minutes)을 한국어 시간 표현으로 변환
 *
 * @param minutes - 분 단위 숫자 또는 null/undefined
 * @returns "N시간" 또는 "N시간 M분" 형식의 문자열 또는 빈 문자열
 *
 * @example
 * formatMinutesToDuration(120) // → "2시간"
 * formatMinutesToDuration(90) // → "1시간 30분"
 * formatMinutesToDuration(45) // → "45분"
 * formatMinutesToDuration(0) // → "0분"
 */
export function formatMinutesToDuration(
  minutes: number | null | undefined
): string {
  if (minutes === null || minutes === undefined) return '';
  if (minutes === 0) return '0분';

  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;

  if (hours > 0 && mins > 0) {
    return `${hours}시간 ${mins}분`;
  } else if (hours > 0) {
    return `${hours}시간`;
  } else {
    return `${mins}분`;
  }
}

/**
 * Date 문자열/객체를 분(minutes) 형식으로 변환
 *
 * formatTimeForApi()로 변환된 "1970-01-01T01:00:00.000Z" 형태의 값을
 * 분 단위 정수로 변환하여 DB에 저장합니다.
 *
 * @param dateString - ISO 문자열, Date 객체, 또는 null/undefined
 * @returns 자정부터의 경과 분 (0~1439) 또는 null
 */
export function convertToMinutes(
  dateString: string | Date | null | undefined
): number | null {
  if (!dateString) return null;

  // UTC 시간 추출 (서버 환경과 무관하게 동작)
  const date = new Date(dateString);
  const hours = date.getUTCHours();
  const minutes = date.getUTCMinutes();

  // 시간을 분으로 변환
  return hours * 60 + minutes;
}

/**
 * DB에서 읽은 분(minutes) 값을 로컬 시간 Date로 변환
 *
 * DB에서 INTEGER 값을 읽어서 시:분 형태의 Date 객체로 변환합니다.
 * 프론트엔드의 time-picker 컴포넌트에서 사용할 수 있도록 오늘 날짜 기준으로 생성합니다.
 *
 * @param minutes - DB에서 받은 분 값 (0~1439)
 * @returns 로컬 시간 기준 Date 객체 (오늘 날짜) 또는 undefined
 *
 * @example
 * // DB에서 받은 값: 90 (1시간 30분)
 * const date = parseMinutesToDate(90);
 * console.log(date.getHours()); // 1
 * console.log(date.getMinutes()); // 30
 *
 * // time-picker에서 사용
 * <HoursTimePicker
 *   date={parseMinutesToDate(plan.expectedHours)}
 *   setDate={(newDate) => onUpdate({ expectedHours: newDate })}
 * />
 */
export function parseMinutesToDate(
  minutes: number | null | undefined
): Date | undefined {
  if (minutes === null || minutes === undefined) return undefined;

  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;

  // 오늘 날짜의 로컬 시간으로 Date 생성
  const today = new Date();
  today.setHours(hours, mins, 0, 0);

  return today;
}

/**
 * 로컬 시간 Date를 API 전송용으로 변환
 *
 * time-picker에서 생성된 로컬 시간 Date를 UTC 1970-01-01 기준으로 변환합니다.
 * 이렇게 하면 JSON 직렬화 시 타임존 변환 문제를 방지할 수 있습니다.
 *
 * @param date - time-picker에서 생성된 로컬 시간 Date 또는 null/undefined
 * @returns API 전송용 UTC 1970-01-01 기준 Date 또는 null
 *
 * @example
 * // time-picker 콜백에서 사용
 * <HoursTimePicker
 *   date={parseMinutesToDate(plan.expectedHours)}
 *   setDate={(newDate) => onUpdate({
 *     expectedHours: formatTimeForApi(newDate)
 *   })}
 * />
 */
export function formatTimeForApi(
  date: Date | null | undefined
): Date | null {
  if (!date) return null;

  // 로컬 시간에서 시/분/초 추출
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const seconds = date.getSeconds();

  // UTC 기준 1970-01-01 Date 생성
  // JSON.stringify 시 "1970-01-01T01:00:00.000Z" 형태로 전송됨
  return new Date(Date.UTC(1970, 0, 1, hours, minutes, seconds));
}

/**
 * 로컬 시간 Date 객체를 분(minutes)으로 변환
 *
 * Time picker에서 선택한 Date 객체를 자정부터의 경과 분으로 변환합니다.
 * convertToMinutes와 달리 로컬 시간 기준으로 변환합니다.
 *
 * @param date - Time picker의 Date 객체 또는 null/undefined
 * @returns 자정부터의 경과 분 (0~1439) 또는 null
 *
 * @example
 * const date = new Date();
 * date.setHours(9, 30, 0, 0);  // 09:30
 * dateToMinutes(date);  // → 570
 */
export function dateToMinutes(
  date: Date | undefined | null
): number | null {
  if (!date) return null;

  const hours = date.getHours();
  const minutes = date.getMinutes();

  return hours * 60 + minutes;
}

// ========== DEPRECATED - 하위 호환성을 위해 유지 ==========
// TODO: 모든 사용처를 convertToMinutes로 변경 후 제거

/**
 * @deprecated Use convertToMinutes instead
 */
export function convertToTimeType(
  dateString: string | Date | null | undefined
): Date | null {
  if (!dateString) return null;

  const date = new Date(dateString);
  const hours = date.getUTCHours();
  const minutes = date.getUTCMinutes();
  const seconds = date.getUTCSeconds();

  return dayjs
    .utc(`1970-01-01 ${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`)
    .toDate();
}

/**
 * @deprecated Use parseMinutesToDate instead
 */
export function parseTimeType(
  timeValue: string | Date | null | undefined
): Date | undefined {
  if (!timeValue) return undefined;

  const timeString = typeof timeValue === 'string'
    ? timeValue
    : timeValue.toISOString();

  const utcDate = new Date(timeString);
  const hours = utcDate.getUTCHours();
  const minutes = utcDate.getUTCMinutes();
  const seconds = utcDate.getUTCSeconds();

  const today = new Date();
  today.setHours(hours, minutes, seconds, 0);

  return today;
}

/**
 * @deprecated No longer needed with INT storage
 */
export function convertTimeFields<T extends Record<string, any>>(
  data: T,
  fields: (keyof T)[]
): T {
  const result = { ...data };

  for (const field of fields) {
    if (field in data) {
      result[field] = convertToTimeType(data[field] as any) as any;
    }
  }

  return result;
}
