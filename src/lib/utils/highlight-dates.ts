/**
 * 달력 강조 기간 계산 유틸리티
 *
 * 시간관리 달력 컴포넌트에서 노란색으로 강조할 기간을 결정합니다.
 *
 * 우선순위:
 * 1. 고정 시간표 기간 (startDate, endDate가 모두 설정된 경우)
 * 2. 세션 기간 (고정 시간표가 없을 때)
 * 3. 강조 없음 (둘 다 없을 때)
 */

interface DateRange {
  startDate?: string | Date | null;
  endDate?: string | Date | null;
}

interface HighlightDates {
  highlightStartDate: Date | null;
  highlightEndDate: Date | null;
}

/**
 * 달력에서 강조할 기간 계산
 *
 * @param sessionData - 세션 데이터 (startDate, endDate)
 * @param fixedScheduleData - 고정 시간표 데이터 (startDate, endDate)
 * @returns highlightStartDate, highlightEndDate
 *
 * @example
 * ```tsx
 * const { highlightStartDate, highlightEndDate } = getHighlightDates(
 *   sessionData,
 *   fixedScheduleData
 * );
 *
 * <DatePicker
 *   highlightStartDate={highlightStartDate}
 *   highlightEndDate={highlightEndDate}
 * />
 * ```
 */
export function getHighlightDates(
  sessionData: DateRange | null | undefined,
  fixedScheduleData: DateRange | null | undefined
): HighlightDates {
  // 우선순위 1: 고정 시간표 기간
  if (fixedScheduleData?.startDate && fixedScheduleData?.endDate) {
    return {
      highlightStartDate: new Date(fixedScheduleData.startDate),
      highlightEndDate: new Date(fixedScheduleData.endDate)
    };
  }

  // 우선순위 2: 세션 기간
  if (sessionData?.startDate && sessionData?.endDate) {
    return {
      highlightStartDate: new Date(sessionData.startDate),
      highlightEndDate: new Date(sessionData.endDate)
    };
  }

  // 강조 없음
  return {
    highlightStartDate: null,
    highlightEndDate: null
  };
}
