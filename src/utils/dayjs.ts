import dayjs from "dayjs";
import timezone from "dayjs/plugin/timezone";
import utc from "dayjs/plugin/utc";
import "dayjs/locale/ko";

dayjs.extend(utc);
dayjs.extend(timezone);

dayjs.locale("ko");
dayjs.tz.setDefault("Asia/Seoul");

/**
 * YYYY-MM-DD 형식의 문자열을 Date 객체로 파싱 (timezone-safe)
 *
 * PostgreSQL의 @db.Date는 UTC 날짜를 저장하므로,
 * UTC 정오(12:00)를 사용하여 timezone shift를 방지합니다.
 *
 * @param dateStr - "2025-10-28" 형식의 날짜 문자열
 * @returns UTC 정오를 가리키는 Date 객체
 *
 * @example
 * parseDateString("2025-10-08") // → 2025-10-08T12:00:00.000Z
 * // PostgreSQL에 저장 시 → 2025-10-08 (어떤 timezone에서도 동일)
 */
export function parseDateString(dateStr: string): Date {
  const [year, month, day] = dateStr.split('-').map(Number);
  // UTC 정오(12:00)를 사용하여 모든 timezone에서 동일한 날짜 보장
  return new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
}

/**
 * Date 객체를 YYYY-MM-DD 형식의 문자열로 변환
 *
 * UTC 날짜를 기준으로 변환하여 timezone shift 방지
 *
 * @param date - Date 객체 (UTC 정오로 생성된 Date)
 * @returns "YYYY-MM-DD" 형식의 날짜 문자열
 *
 * @example
 * formatDateString(new Date("2025-10-08T12:00:00.000Z")) // → "2025-10-08"
 */
export function formatDateString(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * 로컬 timezone Date 객체를 YYYY-MM-DD 형식의 문자열로 변환
 *
 * UI 컴포넌트(Calendar 등)에서 사용. 로컬 날짜를 기준으로 변환.
 *
 * @param date - 로컬 timezone Date 객체
 * @returns "YYYY-MM-DD" 형식의 날짜 문자열
 *
 * @example
 * // 사용자가 Calendar에서 10월 8일 선택
 * // → date = 2025-10-08 00:00:00 KST
 * formatDateFromLocal(date) // → "2025-10-08"
 */
export function formatDateFromLocal(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * YYYY-MM-DD 문자열을 로컬 timezone Date 객체로 변환
 *
 * UI 컴포넌트(Calendar 등)에서 사용. 로컬 자정 Date 생성.
 *
 * @param dateStr - "2025-10-08" 형식의 날짜 문자열
 * @returns 로컬 timezone 자정 Date 객체
 *
 * @example
 * parseDateToLocal("2025-10-08") // → 2025-10-08 00:00:00 KST
 */
export function parseDateToLocal(dateStr: string): Date {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/**
 * YYYY-MM-DD 형식의 날짜 문자열 배열을 Date 객체 배열로 변환 (UTC 정오)
 *
 * DB 저장용. UTC 정오 Date 생성.
 *
 * @param dateStrings - 날짜 문자열 배열
 * @returns UTC 정오 Date 객체 배열
 *
 * @example
 * parseDateStrings(["2025-10-28", "2025-10-29"]) // → [Date, Date] (UTC 정오)
 */
export function parseDateStrings(dateStrings: string[]): Date[] {
  return dateStrings.map(dateStr => parseDateString(dateStr));
}

/**
 * YYYY-MM-DD 형식의 날짜 문자열 배열을 로컬 Date 객체 배열로 변환
 *
 * UI 컴포넌트용. 로컬 자정 Date 생성.
 *
 * @param dateStrings - 날짜 문자열 배열
 * @returns 로컬 timezone 자정 Date 객체 배열
 *
 * @example
 * parseDateStringsLocal(["2025-10-28", "2025-10-29"]) // → [Date, Date] (로컬 자정)
 */
export function parseDateStringsLocal(dateStrings: string[]): Date[] {
  return dateStrings.map(dateStr => parseDateToLocal(dateStr));
}

/**
 * Date 객체 배열을 YYYY-MM-DD 형식의 문자열 배열로 변환
 *
 * @param dates - Date 객체 배열
 * @returns 날짜 문자열 배열
 *
 * @example
 * formatDateStrings([new Date(), new Date()]) // → ["2025-10-28", "2025-10-29"]
 */
export function formatDateStrings(dates: Date[]): string[] {
  return dates.map(date => formatDateString(date));
}

export default dayjs;