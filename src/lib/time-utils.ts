import dayjs from '@/utils/dayjs';

/**
 * PostgreSQL Time 타입 변환 유틸리티
 *
 * Time 필드는 시간 정보만 저장하므로, 타임존을 무시하고
 * 로컬 시간 값만 추출하여 UTC 기준 1970-01-01로 저장합니다.
 *
 * 문제:
 * - 프론트엔드에서 01:00를 입력하면 Date 객체가 "2025-10-08T01:00:00+09:00" (KST)
 * - 이를 그대로 DB에 저장하면 UTC로 변환되어 "16:00:00"로 저장됨 (01 - 9 = -8 → 16)
 *
 * 해결:
 * - 로컬 시간 값(01:00)만 추출
 * - UTC 기준 1970-01-01 01:00:00로 변환
 * - DB에 정확히 01:00:00으로 저장
 *
 * @example
 * // 프론트에서 받은 Date 문자열
 * const input = "2025-10-08T01:30:00.000Z";
 * const timeValue = convertToTimeType(input);
 * // → DB에 01:30:00로 저장됨
 */

/**
 * Date 문자열/객체를 PostgreSQL Time 타입으로 변환
 *
 * formatTimeForApi()로 변환된 "1970-01-01T01:00:00.000Z" 형태의 값을
 * PostgreSQL Time 타입으로 저장합니다.
 *
 * @param dateString - ISO 문자열, Date 객체, 또는 null/undefined
 * @returns PostgreSQL Time 타입으로 사용할 Date 객체 (1970-01-01 기준) 또는 null
 */
export function convertToTimeType(
  dateString: string | Date | null | undefined
): Date | null {
  if (!dateString) return null;

  // UTC 시간 추출 (서버 환경과 무관하게 동작)
  const date = new Date(dateString);
  const hours = date.getUTCHours();
  const minutes = date.getUTCMinutes();
  const seconds = date.getUTCSeconds();

  // UTC 기준 1970-01-01로 Time 생성
  // PostgreSQL Time 타입은 시간만 저장하므로 날짜는 1970-01-01 고정
  return dayjs
    .utc(`1970-01-01 ${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`)
    .toDate();
}

/**
 * DB에서 읽은 PostgreSQL Time 타입을 로컬 시간 Date로 변환
 *
 * DB에서 Time 값을 읽으면 "1970-01-01T01:00:00.000Z" (UTC) 형태로 반환됩니다.
 * 이를 그대로 new Date()로 파싱하면 로컬 타임존으로 변환되어 잘못된 시간이 표시됩니다.
 *
 * 문제:
 * - DB: 01:00:00 (UTC)
 * - API 응답: "1970-01-01T01:00:00.000Z"
 * - new Date() 파싱: 로컬 시간으로 변환 (한국: 10:00)
 * - date.getHours(): 10 ❌
 *
 * 해결:
 * - UTC 시간에서 시/분/초만 추출
 * - 현재 날짜의 로컬 시간으로 Date 생성
 * - date.getHours(): 1 ✅
 *
 * @param timeValue - DB에서 받은 Time 값 (ISO 문자열 또는 Date)
 * @returns 로컬 시간 기준 Date 객체 (오늘 날짜) 또는 undefined
 *
 * @example
 * // DB에서 받은 값: "1970-01-01T01:00:00.000Z"
 * const date = parseTimeType("1970-01-01T01:00:00.000Z");
 * console.log(date.getHours()); // 1 (정상)
 *
 * // time-picker에서 사용
 * <HoursTimePicker
 *   date={parseTimeType(plan.expectedHours)}
 *   setDate={(newDate) => onUpdate({ expectedHours: newDate })}
 * />
 */
export function parseTimeType(
  timeValue: string | Date | null | undefined
): Date | undefined {
  if (!timeValue) return undefined;

  // Date 객체를 ISO 문자열로 변환
  const timeString = typeof timeValue === 'string'
    ? timeValue
    : timeValue.toISOString();

  // UTC 시간에서 HH:mm:ss 추출
  // "1970-01-01T01:30:45.000Z" → ["01", "30", "45"]
  const utcDate = new Date(timeString);
  const hours = utcDate.getUTCHours();
  const minutes = utcDate.getUTCMinutes();
  const seconds = utcDate.getUTCSeconds();

  // 오늘 날짜의 로컬 시간으로 Date 생성
  const today = new Date();
  today.setHours(hours, minutes, seconds, 0);

  return today;
}

/**
 * 로컬 시간 Date를 API 전송용으로 변환
 *
 * time-picker에서 생성된 로컬 시간 Date를 UTC 1970-01-01 기준으로 변환합니다.
 * 이렇게 하면 JSON 직렬화 시 타임존 변환 문제를 방지할 수 있습니다.
 *
 * 문제:
 * - time-picker: 로컬 01:00 Date 생성
 * - JSON.stringify: UTC로 변환 → "2025-10-08T16:00:00.000Z" (01 - 9 = 16)
 * - 서버: getUTCHours() = 16 → DB에 16:00:00 저장 ❌
 *
 * 해결:
 * - 로컬 시간에서 시/분/초만 추출
 * - UTC 1970-01-01 기준 Date 생성
 * - JSON.stringify: "1970-01-01T01:00:00.000Z"
 * - 서버: getUTCHours() = 1 → DB에 01:00:00 저장 ✅
 *
 * @param date - time-picker에서 생성된 로컬 시간 Date 또는 null/undefined
 * @returns API 전송용 UTC 1970-01-01 기준 Date 또는 null
 *
 * @example
 * // time-picker 콜백에서 사용
 * <HoursTimePicker
 *   date={parseTimeType(plan.expectedHours)}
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
 * 여러 Time 필드를 한 번에 변환
 *
 * @param data - 변환할 데이터 객체
 * @param fields - 변환할 필드명 배열
 * @returns 변환된 데이터 객체
 *
 * @example
 * const data = { startTime: "2025-10-08T09:00:00Z", endTime: "2025-10-08T17:00:00Z" };
 * const converted = convertTimeFields(data, ['startTime', 'endTime']);
 * // → { startTime: Date(1970-01-01 09:00:00), endTime: Date(1970-01-01 17:00:00) }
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
