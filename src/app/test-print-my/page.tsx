'use client';

import { dailyPlanApi } from '@/lib/api/daily-plans';
import { weeklyPlanApi } from '@/lib/api/weekly-plans';
import { DailyPlan, WeeklyPlan } from '@/types/monthly-plan';
import { useSearchParams } from 'next/navigation';
import React, { Suspense } from 'react';

function TestPrintMyPageContent() {
    const searchParams = useSearchParams();
    const sessionId = searchParams.get('sessionId') || '';
    const weekStartDateParam = searchParams.get('weekStartDate') || '2025-11-03';

    const [dailyData, setDailyData] = React.useState<DailyPlan[]>([]);
    const [weeklyData, setWeeklyData] = React.useState<WeeklyPlan[]>([]);

    // 주차 계산 및 종료일 계산
    const weekInfo = React.useMemo(() => {
        const start = new Date(weekStartDateParam);
        const month = start.getMonth() + 1;
        const startDay = start.getDate();
        const weekNumber = Math.floor((startDay - 1) / 7) + 1;

        // 종료일 계산 (시작일 + 6일)
        const end = new Date(start);
        end.setDate(end.getDate() + 6);
        const endDateStr = end.toISOString().split('T')[0];

        return {
            weekTitle: `${month}월 ${weekNumber}주차`,
            weekEndDate: endDateStr
        };
    }, [weekStartDateParam]);

    const weekTitle = weekInfo.weekTitle;
    const weekEndDate = weekInfo.weekEndDate;

    // 분을 HH:MM 형식으로 변환
    const minutesToTime = (minutes: number | null | undefined): string => {
        if (minutes === null || minutes === undefined) return '';
        const hours = Math.floor(minutes / 60);
        const mins = minutes % 60;
        return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
    };

    // 7일치 날짜 배열 생성
    const weekDates: Array<{ dateStr: string; day: number; label: string }> = React.useMemo(() => {
        const dates: Array<{ dateStr: string; day: number; label: string }> = [];
        const startDate = new Date(weekStartDateParam);

        for (let i = 0; i < 7; i++) {
            const currentDate = new Date(startDate);
            currentDate.setDate(startDate.getDate() + i);
            const dateStr = currentDate.toISOString().split('T')[0];
            const day = currentDate.getDate();
            dates.push({ dateStr, day, label: `${day}일` });
        }

        return dates;
    }, [weekStartDateParam]);

    // 7일치 데이터 모두 가져오기
    React.useEffect(() => {
        async function fetchData() {
            if (!sessionId || !weekEndDate) return;

            try {
                // 7일치 일일 계획 데이터 가져오기
                const allDailyData: DailyPlan[] = [];
                const startDate = new Date(weekStartDateParam);

                for (let i = 0; i < 7; i++) {
                    const currentDate = new Date(startDate);
                    currentDate.setDate(startDate.getDate() + i);
                    const dateStr = currentDate.toISOString().split('T')[0];

                    const daily = await dailyPlanApi.getAll(sessionId, dateStr);
                    allDailyData.push(...daily);
                }

                setDailyData(allDailyData);

                // 주간 계획 데이터
                const weekly = await weeklyPlanApi.getAll(sessionId, weekStartDateParam, weekEndDate);
                setWeeklyData(weekly);
            } catch (error) {
                console.error('데이터 로딩 실패:', error);
            }
        }

        fetchData();
    }, [sessionId, weekStartDateParam, weekEndDate]);

    // 특정 날짜의 통합 데이터 생성 함수 (항상 7개 행)
    const getMergedDataForDate = React.useCallback((dateStr: string) => {
        // 해당 날짜의 주간 데이터 필터링
        const dayWeeklyData = weeklyData.filter(item => {
            const itemDate = item.date.split('T')[0];
            return itemDate === dateStr;
        });

        // 해당 날짜의 일일 데이터 필터링
        const dayDailyData = dailyData.filter(item => {
            const itemDate = item.date.split('T')[0];
            return itemDate === dateStr;
        });

        // 항상 7개의 행을 생성
        const result: Array<{
            order: number;
            subject: string;
            startTime: number | null;
            endTime: number | null;
            previewScore: number | null;
            noteScore: number | null;
            reviewScore: number | null;
            understandingScore: number | null;
            memoryScore: number | null;
            mediaScore: number | null;
        }> = [];
        for (let i = 0; i < 7; i++) {
            const weekly = dayWeeklyData[i];
            if (weekly) {
                const daily = dayDailyData.find(d => d.subject === weekly.subject);
                result.push({
                    order: i + 1,
                    subject: weekly.subject,
                    startTime: daily?.startTime || null,
                    endTime: daily?.endTime || null,
                    previewScore: daily?.previewScore || null,
                    noteScore: daily?.noteScore || null,
                    reviewScore: daily?.reviewScore || null,
                    understandingScore: daily?.understandingScore || null,
                    memoryScore: daily?.memoryScore || null,
                    mediaScore: daily?.mediaScore || null,
                });
            } else {
                // 빈 행
                result.push({
                    order: i + 1,
                    subject: '',
                    startTime: null,
                    endTime: null,
                    previewScore: null,
                    noteScore: null,
                    reviewScore: null,
                    understandingScore: null,
                    memoryScore: null,
                    mediaScore: null,
                });
            }
        }

        return result;
    }, [weeklyData, dailyData]);

    return (
        <div id="weekly-plan-print-area" className="print-container">
            <style jsx>{`
        @media print {
          @page {
            size: A4 landscape;
            margin: 0;
          }

          body {
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
            margin: 0;
            padding: 0;
          }

          .print-title {
            display: none;
          }

          .print-container {
            padding: 5mm;
          }
        }

        .print-container {
          background: white;
          padding: 10px;
        }

        .print-title {
          text-align: center;
          font-size: 8px;
          font-weight: bold;
          margin-bottom: 8px;
          color: #000;
        }

        .print-table {
          border-collapse: collapse;
          border: 1px solid #000;
        }

        .plan-table {
          margin-top: -1px;
        }

        .print-table th,
        .print-table td {
          border: 1px solid #000;
          padding: 3px;
          text-align: center;
        }

        .print-table th {
          background-color: #f3f4f6;
          font-weight: 600;
          font-size: 7px;
        }

        .print-table td {
          font-size: 7px;
          height: 20px;
          min-height: 15px;
        }

        .print-table td.subject-col-number {
          width: 40px;
        }
    .print-table td.subject-col-time {
          width: 84px;
        }
    .print-table td.subject-col-subject {
          width: 32px;
        }
    .print-table td.subject-col-section {
          width: 90px;
        }
    .print-table td.subject-col-page {
          width: 60.5px;
        }
    .print-table th.subject-col-media {
          width: 69.9px;
        }
    .print-table th.subject-col-next {
          width: 44.9px;
        }
    .print-table th.subject-col-write {
          width: 47.9px;
        }
      .yaho {
        display: flex;
        gap: 5px;
      }
      .yaho > div {
        display: inline-block;
        width: fit-content;
      }
      .time-split {
        display: flex;
        flex-direction: row;
        align-items: stretch;
        justify-content: center;
        min-height: 15px;
      }
      .time-start, .time-end {
        font-size: 7px;
        text-align: center;
        flex: 1;
        display: flex;
        align-items: center;
        justify-content: center;
        min-height: 15px;
      }
      .time-divider {
        width: 1px;
        background-color: #000;
        align-self: stretch;
      }
      .day-label {
        font-size: 8px;
        font-weight: bold;
        text-align: center;
        margin-bottom: 2px;
        color: #000;
      }
      `}</style>

            <div className="print-title">{weekTitle} 주간 계획</div>

            {/* 첫 번째 줄: 4개 */}
            <div className='yaho'>
                {weekDates.slice(0, 4).map(({ dateStr, label }) => {
                    const mergedData = getMergedDataForDate(dateStr);
                    return (
                        <div key={dateStr}>
                            <div className="day-label">{label}</div>
                            <table className="print-table">
                                <thead>
                                    <tr>
                                        <th className="subject-col-next">예습</th>
                                        <th className="subject-col-write">필기</th>
                                        <th className="subject-col-write">복습</th>
                                        <th className="subject-col-write">이해</th>
                                        <th className="subject-col-write">기억</th>
                                        <th className='subject-col-media'>미디어</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {mergedData.length > 0 && mergedData[0] ? (
                                        <tr>
                                            <td>{mergedData[0].previewScore || ''}</td>
                                            <td>{mergedData[0].noteScore || ''}</td>
                                            <td>{mergedData[0].reviewScore || ''}</td>
                                            <td>{mergedData[0].understandingScore || ''}</td>
                                            <td>{mergedData[0].memoryScore || ''}</td>
                                            <td>{mergedData[0].mediaScore || ''}</td>
                                        </tr>
                                    ) : (
                                        <tr>
                                            <td>{' '}</td>
                                            <td>{' '}</td>
                                            <td>{' '}</td>
                                            <td>{' '}</td>
                                            <td>{' '}</td>
                                            <td>{' '}</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                            <table className="print-table plan-table">
                                <tbody>
                                    <tr>
                                        <td className="subject-col-number">순서</td>
                                        <td className="subject-col-subject">과목</td>
                                        <td className="subject-col-section" colSpan={1}>단원</td>
                                        <td className="subject-col-page" colSpan={1}>쪽</td>
                                        <td className="subject-col-time">시간</td>
                                    </tr>
                                    {mergedData.map((item, index) => (
                                        <tr key={index}>
                                            <td className="subject-col-number">{item.order}</td>
                                            <td className="subject-col-subject">{item.subject || ' '}</td>
                                            <td className="subject-col-section" colSpan={1}> </td>
                                            <td className="subject-col-page" colSpan={1}> </td>
                                            <td className="subject-col-time">
                                                <div className="time-split">
                                                    <div className="time-start">{item.startTime !== null ? minutesToTime(item.startTime) : ''}</div>
                                                    <div className="time-divider" />
                                                    <div className="time-end">{item.endTime !== null ? minutesToTime(item.endTime) : ''}</div>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    );
                })}
            </div>

            {/* 두 번째 줄: 3개 */}
            <div className='yaho'>
                {weekDates.slice(4, 7).map(({ dateStr, label }) => {
                    const mergedData = getMergedDataForDate(dateStr);
                    return (
                        <div key={dateStr}>
                            <div className="day-label">{label}</div>
                            <table className="print-table">
                                <thead>
                                    <tr>
                                        <th className="subject-col-next">예습</th>
                                        <th className="subject-col-write">필기</th>
                                        <th className="subject-col-write">복습</th>
                                        <th className="subject-col-write">이해</th>
                                        <th className="subject-col-write">기억</th>
                                        <th className='subject-col-media'>미디어</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {mergedData.length > 0 && mergedData[0] ? (
                                        <tr>
                                            <td>{mergedData[0].previewScore || ''}</td>
                                            <td>{mergedData[0].noteScore || ''}</td>
                                            <td>{mergedData[0].reviewScore || ''}</td>
                                            <td>{mergedData[0].understandingScore || ''}</td>
                                            <td>{mergedData[0].memoryScore || ''}</td>
                                            <td>{mergedData[0].mediaScore || ''}</td>
                                        </tr>
                                    ) : (
                                        <tr>
                                            <td>{' '}</td>
                                            <td>{' '}</td>
                                            <td>{' '}</td>
                                            <td>{' '}</td>
                                            <td>{' '}</td>
                                            <td>{' '}</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                            <table className="print-table plan-table">
                                <tbody>
                                    <tr>
                                        <td className="subject-col-number">순서</td>
                                        <td className="subject-col-subject">과목</td>
                                        <td className="subject-col-section" colSpan={1}>단원</td>
                                        <td className="subject-col-page" colSpan={1}>쪽</td>
                                        <td className="subject-col-time">시간</td>
                                    </tr>
                                    {mergedData.map((item, index) => (
                                        <tr key={index}>
                                            <td className="subject-col-number">{item.order}</td>
                                            <td className="subject-col-subject">{item.subject || ' '}</td>
                                            <td className="subject-col-section" colSpan={1}> </td>
                                            <td className="subject-col-page" colSpan={1}> </td>
                                            <td className="subject-col-time">
                                                <div className="time-split">
                                                    <div className="time-start">{item.startTime !== null ? minutesToTime(item.startTime) : ''}</div>
                                                    <div className="time-divider" />
                                                    <div className="time-end">{item.endTime !== null ? minutesToTime(item.endTime) : ''}</div>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

export default function TestPrintMyPage() {
    return (
        <Suspense fallback={<div>Loading...</div>}>
            <TestPrintMyPageContent />
        </Suspense>
    );
}
