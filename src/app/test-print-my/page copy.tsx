'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { dailyPlanApi } from '@/lib/api/daily-plans';
import { weeklyPlanApi } from '@/lib/api/weekly-plans';
import { DailyPlan, WeeklyPlan } from '@/types/monthly-plan';

function TestPrintMyPageCopyContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get('sessionId') || '';
  const weekStartDateParam = searchParams.get('weekStartDate') || '2025-11-03';

  const [dailyData, setDailyData] = React.useState<DailyPlan[]>([]);
  const [weeklyData, setWeeklyData] = React.useState<WeeklyPlan[]>([]);

  // 주차 계산 및 종료일 계산
  const { weekTitle, weekEndDate } = React.useMemo(() => {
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

  // 분을 HH:MM 형식으로 변환
  const minutesToTime = (minutes: number | null | undefined): string => {
    if (minutes === null || minutes === undefined) return '';
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
  };

  // 첫 번째 날짜의 데이터 가져오기
  React.useEffect(() => {
    async function fetchData() {
      if (!sessionId || !weekEndDate) return;

      try {
        // 일일 계획 데이터 (첫 번째 날짜)
        const daily = await dailyPlanApi.getAll(sessionId, weekStartDateParam);
        console.log('✅ 일일 데이터:', daily);
        setDailyData(daily);

        // 주간 계획 데이터
        const weekly = await weeklyPlanApi.getAll(sessionId, weekStartDateParam, weekEndDate);
        console.log('✅ 주간 데이터 원본:', weekly);
        console.log('✅ 필터링할 날짜:', weekStartDateParam);
        setWeeklyData(weekly);
      } catch (error) {
        console.error('데이터 로딩 실패:', error);
      }
    }

    fetchData();
  }, [sessionId, weekStartDateParam, weekEndDate]);

  // 첫 번째 날짜의 주간 데이터만 필터링
  const firstDayWeeklyData = React.useMemo(() => {
    const filtered = weeklyData.filter(item => {
      // ISO 형식을 YYYY-MM-DD로 변환해서 비교
      const itemDate = item.date.split('T')[0];
      return itemDate === weekStartDateParam;
    });

    console.log('✅ 필터링된 주간 데이터:', filtered);
    return filtered;
  }, [weeklyData, weekStartDateParam]);

  // 주간 데이터와 일일 데이터를 합친 데이터 (과목 기준 매칭)
  const mergedData = React.useMemo(() => {
    const merged = firstDayWeeklyData.map((weekly, index) => {
      // 같은 과목의 일일 데이터 찾기
      const daily = dailyData.find(d => d.subject === weekly.subject);

      return {
        order: index + 1,
        subject: weekly.subject,
        startTime: daily?.startTime || null,
        endTime: daily?.endTime || null,
        // 학습태도 점수
        previewScore: daily?.previewScore || null,
        noteScore: daily?.noteScore || null,
        reviewScore: daily?.reviewScore || null,
        understandingScore: daily?.understandingScore || null,
        memoryScore: daily?.memoryScore || null,
        mediaScore: daily?.mediaScore || null,
      };
    });

    console.log('✅ 최종 표시 데이터:', merged);
    return merged;
  }, [firstDayWeeklyData, dailyData]);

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
        margin-bottom: 5px;
      }
      .time-split {
        display: flex;
        flex-direction: row;
        align-items: stretch;
        justify-content: center;
      }
      .time-start, .time-end {
        font-size: 7px;
        text-align: center;
        flex: 1;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .time-divider {
        width: 1px;
        background-color: #000;
      }
      `}</style>

      <div className="print-title">{weekTitle} 주간 계획</div>

      {/* 표 A: 예습~미디어 */}

      <div className='yaho'>
        <div>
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
                  <td>-</td>
                  <td>-</td>
                  <td>-</td>
                  <td>-</td>
                  <td>-</td>
                  <td>-</td>
                </tr>
              )}
            </tbody>
          </table>
          {/* 표 B: 순서/과목/내용/시간 */}
          <table className="print-table plan-table">
            <tbody>
              <tr>
                <td className="subject-col-number">순서</td>
                <td className="subject-col-subject">과목</td>
                <td className="subject-col-section" colSpan={1}>단원</td>
                <td className="subject-col-page" colSpan={1}>쪽</td>
                <td className="subject-col-time">시간</td>
              </tr>
              {mergedData.length > 0 ? (
                mergedData.map((item, index) => (
                  <tr key={index}>
                    <td className="subject-col-number">{item.order}</td>
                    <td className="subject-col-subject">{item.subject}</td>
                    <td className="subject-col-section" colSpan={1}> </td>
                    <td className="subject-col-page" colSpan={1}> </td>
                    <td className="subject-col-time">
                      {item.startTime !== null && item.endTime !== null ? (
                        <div className="time-split">
                          <div className="time-start">{minutesToTime(item.startTime)}</div>
                          <div className="time-divider" />
                          <div className="time-end">{minutesToTime(item.endTime)}</div>
                        </div>
                      ) : null}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td className="subject-col-number">1</td>
                  <td className="subject-col-subject">-</td>
                  <td className="subject-col-section" colSpan={1}>-</td>
                  <td className="subject-col-page" colSpan={1}>-</td>
                  <td className="subject-col-time">-</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div>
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
              <tr>
                <td>1</td>
                <td>2</td>
                <td>3</td>
                <td>4</td>
                <td>5</td>
                <td>1</td>
              </tr>
            </tbody>
          </table>
          {/* 표 B: 순서/과목/내용/시간 */}
          <table className="print-table plan-table">
            <tbody>
              <tr>
                <td className="subject-col-number">순서</td>
                <td className="subject-col-subject">과목</td>
                <td className="subject-col-section" colSpan={1}>단원</td>
                <td className="subject-col-page" colSpan={1}>쪽</td>
                <td className="subject-col-time">시간</td>
              </tr>
              <tr>
                <td className="subject-col-number">1</td>
                <td className="subject-col-subject">국어</td>
                <td className="subject-col-section" colSpan={1}>1 단원</td>
                <td className="subject-col-page" colSpan={1}>16쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">09:00</div>
                    <div className="time-divider" />
                    <div className="time-end">10:30</div>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="subject-col-number">2</td>
                <td className="subject-col-subject">수학</td>
                <td className="subject-col-section" colSpan={1}>미적분 2단원</td>
                <td className="subject-col-page" colSpan={1}>25쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">10:30</div>
                    <div className="time-divider" />
                    <div className="time-end">12:00</div>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="subject-col-number">3</td>
                <td className="subject-col-subject">영어</td>
                <td className="subject-col-section" colSpan={1}>Lesson 5</td>
                <td className="subject-col-page" colSpan={1}>42쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">13:00</div>
                    <div className="time-divider" />
                    <div className="time-end">14:00</div>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="subject-col-number">4</td>
                <td className="subject-col-subject">생명과학</td>
                <td className="subject-col-section" colSpan={1}>3단원 세포</td>
                <td className="subject-col-page" colSpan={1}>58쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">14:00</div>
                    <div className="time-divider" />
                    <div className="time-end">15:30</div>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="subject-col-number">5</td>
                <td className="subject-col-subject">한국사</td>
                <td className="subject-col-section" colSpan={1}>조선시대</td>
                <td className="subject-col-page" colSpan={1}>120쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">15:30</div>
                    <div className="time-divider" />
                    <div className="time-end">16:30</div>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="subject-col-number">6</td>
                <td className="subject-col-subject">화학</td>
                <td className="subject-col-section" colSpan={1}>산과 염기</td>
                <td className="subject-col-page" colSpan={1}>85쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">16:30</div>
                    <div className="time-divider" />
                    <div className="time-end">18:00</div>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="subject-col-number">7</td>
                <td className="subject-col-subject">물리</td>
                <td className="subject-col-section" colSpan={1}>운동과 에너지</td>
                <td className="subject-col-page" colSpan={1}>72쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">19:00</div>
                    <div className="time-divider" />
                    <div className="time-end">20:30</div>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div>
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
              <tr>
                <td>1</td>
                <td>2</td>
                <td>3</td>
                <td>4</td>
                <td>5</td>
                <td>1</td>
              </tr>
            </tbody>
          </table>
          {/* 표 B: 순서/과목/내용/시간 */}
          <table className="print-table plan-table">
            <tbody>
              <tr>
                <td className="subject-col-number">순서</td>
                <td className="subject-col-subject">과목</td>
                <td className="subject-col-section" colSpan={1}>단원</td>
                <td className="subject-col-page" colSpan={1}>쪽</td>
                <td className="subject-col-time">시간</td>
              </tr>
              <tr>
                <td className="subject-col-number">1</td>
                <td className="subject-col-subject">국어</td>
                <td className="subject-col-section" colSpan={1}>1 단원</td>
                <td className="subject-col-page" colSpan={1}>16쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">09:00</div>
                    <div className="time-divider" />
                    <div className="time-end">10:30</div>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="subject-col-number">2</td>
                <td className="subject-col-subject">수학</td>
                <td className="subject-col-section" colSpan={1}>미적분 2단원</td>
                <td className="subject-col-page" colSpan={1}>25쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">10:30</div>
                    <div className="time-divider" />
                    <div className="time-end">12:00</div>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="subject-col-number">3</td>
                <td className="subject-col-subject">영어</td>
                <td className="subject-col-section" colSpan={1}>Lesson 5</td>
                <td className="subject-col-page" colSpan={1}>42쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">13:00</div>
                    <div className="time-divider" />
                    <div className="time-end">14:00</div>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="subject-col-number">4</td>
                <td className="subject-col-subject">생명과학</td>
                <td className="subject-col-section" colSpan={1}>3단원 세포</td>
                <td className="subject-col-page" colSpan={1}>58쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">14:00</div>
                    <div className="time-divider" />
                    <div className="time-end">15:30</div>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="subject-col-number">5</td>
                <td className="subject-col-subject">한국사</td>
                <td className="subject-col-section" colSpan={1}>조선시대</td>
                <td className="subject-col-page" colSpan={1}>120쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">15:30</div>
                    <div className="time-divider" />
                    <div className="time-end">16:30</div>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="subject-col-number">6</td>
                <td className="subject-col-subject">화학</td>
                <td className="subject-col-section" colSpan={1}>산과 염기</td>
                <td className="subject-col-page" colSpan={1}>85쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">16:30</div>
                    <div className="time-divider" />
                    <div className="time-end">18:00</div>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="subject-col-number">7</td>
                <td className="subject-col-subject">물리</td>
                <td className="subject-col-section" colSpan={1}>운동과 에너지</td>
                <td className="subject-col-page" colSpan={1}>72쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">19:00</div>
                    <div className="time-divider" />
                    <div className="time-end">20:30</div>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div>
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
              <tr>
                <td>1</td>
                <td>2</td>
                <td>3</td>
                <td>4</td>
                <td>5</td>
                <td>1</td>
              </tr>
            </tbody>
          </table>
          {/* 표 B: 순서/과목/내용/시간 */}
          <table className="print-table plan-table">
            <tbody>
              <tr>
                <td className="subject-col-number">순서</td>
                <td className="subject-col-subject">과목</td>
                <td className="subject-col-section" colSpan={1}>단원</td>
                <td className="subject-col-page" colSpan={1}>쪽</td>
                <td className="subject-col-time">시간</td>
              </tr>
              <tr>
                <td className="subject-col-number">1</td>
                <td className="subject-col-subject">국어</td>
                <td className="subject-col-section" colSpan={1}>1 단원</td>
                <td className="subject-col-page" colSpan={1}>16쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">09:00</div>
                    <div className="time-divider" />
                    <div className="time-end">10:30</div>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="subject-col-number">2</td>
                <td className="subject-col-subject">수학</td>
                <td className="subject-col-section" colSpan={1}>미적분 2단원</td>
                <td className="subject-col-page" colSpan={1}>25쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">10:30</div>
                    <div className="time-divider" />
                    <div className="time-end">12:00</div>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="subject-col-number">3</td>
                <td className="subject-col-subject">영어</td>
                <td className="subject-col-section" colSpan={1}>Lesson 5</td>
                <td className="subject-col-page" colSpan={1}>42쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">13:00</div>
                    <div className="time-divider" />
                    <div className="time-end">14:00</div>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="subject-col-number">4</td>
                <td className="subject-col-subject">생명과학</td>
                <td className="subject-col-section" colSpan={1}>3단원 세포</td>
                <td className="subject-col-page" colSpan={1}>58쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">14:00</div>
                    <div className="time-divider" />
                    <div className="time-end">15:30</div>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="subject-col-number">5</td>
                <td className="subject-col-subject">한국사</td>
                <td className="subject-col-section" colSpan={1}>조선시대</td>
                <td className="subject-col-page" colSpan={1}>120쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">15:30</div>
                    <div className="time-divider" />
                    <div className="time-end">16:30</div>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="subject-col-number">6</td>
                <td className="subject-col-subject">화학</td>
                <td className="subject-col-section" colSpan={1}>산과 염기</td>
                <td className="subject-col-page" colSpan={1}>85쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">16:30</div>
                    <div className="time-divider" />
                    <div className="time-end">18:00</div>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="subject-col-number">7</td>
                <td className="subject-col-subject">물리</td>
                <td className="subject-col-section" colSpan={1}>운동과 에너지</td>
                <td className="subject-col-page" colSpan={1}>72쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">19:00</div>
                    <div className="time-divider" />
                    <div className="time-end">20:30</div>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      <div className='yaho'>
        <div>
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
              <tr>
                <td>1</td>
                <td>2</td>
                <td>3</td>
                <td>4</td>
                <td>5</td>
                <td>1</td>
              </tr>
            </tbody>
          </table>
          {/* 표 B: 순서/과목/내용/시간 */}
          <table className="print-table plan-table">
            <tbody>
              <tr>
                <td className="subject-col-number">순서</td>
                <td className="subject-col-subject">과목</td>
                <td className="subject-col-section" colSpan={1}>단원</td>
                <td className="subject-col-page" colSpan={1}>쪽</td>
                <td className="subject-col-time">시간</td>
              </tr>
              <tr>
                <td className="subject-col-number">1</td>
                <td className="subject-col-subject">국어</td>
                <td className="subject-col-section" colSpan={1}>1 단원</td>
                <td className="subject-col-page" colSpan={1}>16쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">09:00</div>
                    <div className="time-divider" />
                    <div className="time-end">10:30</div>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="subject-col-number">2</td>
                <td className="subject-col-subject">수학</td>
                <td className="subject-col-section" colSpan={1}>미적분 2단원</td>
                <td className="subject-col-page" colSpan={1}>25쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">10:30</div>
                    <div className="time-divider" />
                    <div className="time-end">12:00</div>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="subject-col-number">3</td>
                <td className="subject-col-subject">영어</td>
                <td className="subject-col-section" colSpan={1}>Lesson 5</td>
                <td className="subject-col-page" colSpan={1}>42쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">13:00</div>
                    <div className="time-divider" />
                    <div className="time-end">14:00</div>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="subject-col-number">4</td>
                <td className="subject-col-subject">생명과학</td>
                <td className="subject-col-section" colSpan={1}>3단원 세포</td>
                <td className="subject-col-page" colSpan={1}>58쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">14:00</div>
                    <div className="time-divider" />
                    <div className="time-end">15:30</div>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="subject-col-number">5</td>
                <td className="subject-col-subject">한국사</td>
                <td className="subject-col-section" colSpan={1}>조선시대</td>
                <td className="subject-col-page" colSpan={1}>120쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">15:30</div>
                    <div className="time-divider" />
                    <div className="time-end">16:30</div>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="subject-col-number">6</td>
                <td className="subject-col-subject">화학</td>
                <td className="subject-col-section" colSpan={1}>산과 염기</td>
                <td className="subject-col-page" colSpan={1}>85쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">16:30</div>
                    <div className="time-divider" />
                    <div className="time-end">18:00</div>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="subject-col-number">7</td>
                <td className="subject-col-subject">물리</td>
                <td className="subject-col-section" colSpan={1}>운동과 에너지</td>
                <td className="subject-col-page" colSpan={1}>72쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">19:00</div>
                    <div className="time-divider" />
                    <div className="time-end">20:30</div>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div>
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
              <tr>
                <td>1</td>
                <td>2</td>
                <td>3</td>
                <td>4</td>
                <td>5</td>
                <td>1</td>
              </tr>
            </tbody>
          </table>
          {/* 표 B: 순서/과목/내용/시간 */}
          <table className="print-table plan-table">
            <tbody>
              <tr>
                <td className="subject-col-number">순서</td>
                <td className="subject-col-subject">과목</td>
                <td className="subject-col-section" colSpan={1}>단원</td>
                <td className="subject-col-page" colSpan={1}>쪽</td>
                <td className="subject-col-time">시간</td>
              </tr>
              <tr>
                <td className="subject-col-number">1</td>
                <td className="subject-col-subject">국어</td>
                <td className="subject-col-section" colSpan={1}>1 단원</td>
                <td className="subject-col-page" colSpan={1}>16쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">09:00</div>
                    <div className="time-divider" />
                    <div className="time-end">10:30</div>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="subject-col-number">2</td>
                <td className="subject-col-subject">수학</td>
                <td className="subject-col-section" colSpan={1}>미적분 2단원</td>
                <td className="subject-col-page" colSpan={1}>25쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">10:30</div>
                    <div className="time-divider" />
                    <div className="time-end">12:00</div>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="subject-col-number">3</td>
                <td className="subject-col-subject">영어</td>
                <td className="subject-col-section" colSpan={1}>Lesson 5</td>
                <td className="subject-col-page" colSpan={1}>42쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">13:00</div>
                    <div className="time-divider" />
                    <div className="time-end">14:00</div>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="subject-col-number">4</td>
                <td className="subject-col-subject">생명과학</td>
                <td className="subject-col-section" colSpan={1}>3단원 세포</td>
                <td className="subject-col-page" colSpan={1}>58쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">14:00</div>
                    <div className="time-divider" />
                    <div className="time-end">15:30</div>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="subject-col-number">5</td>
                <td className="subject-col-subject">한국사</td>
                <td className="subject-col-section" colSpan={1}>조선시대</td>
                <td className="subject-col-page" colSpan={1}>120쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">15:30</div>
                    <div className="time-divider" />
                    <div className="time-end">16:30</div>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="subject-col-number">6</td>
                <td className="subject-col-subject">화학</td>
                <td className="subject-col-section" colSpan={1}>산과 염기</td>
                <td className="subject-col-page" colSpan={1}>85쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">16:30</div>
                    <div className="time-divider" />
                    <div className="time-end">18:00</div>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="subject-col-number">7</td>
                <td className="subject-col-subject">물리</td>
                <td className="subject-col-section" colSpan={1}>운동과 에너지</td>
                <td className="subject-col-page" colSpan={1}>72쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">19:00</div>
                    <div className="time-divider" />
                    <div className="time-end">20:30</div>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div>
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
              <tr>
                <td>1</td>
                <td>2</td>
                <td>3</td>
                <td>4</td>
                <td>5</td>
                <td>1</td>
              </tr>
            </tbody>
          </table>
          {/* 표 B: 순서/과목/내용/시간 */}
          <table className="print-table plan-table">
            <tbody>
              <tr>
                <td className="subject-col-number">순서</td>
                <td className="subject-col-subject">과목</td>
                <td className="subject-col-section" colSpan={1}>단원</td>
                <td className="subject-col-page" colSpan={1}>쪽</td>
                <td className="subject-col-time">시간</td>
              </tr>
              <tr>
                <td className="subject-col-number">1</td>
                <td className="subject-col-subject">국어</td>
                <td className="subject-col-section" colSpan={1}>1 단원</td>
                <td className="subject-col-page" colSpan={1}>16쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">09:00</div>
                    <div className="time-divider" />
                    <div className="time-end">10:30</div>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="subject-col-number">2</td>
                <td className="subject-col-subject">수학</td>
                <td className="subject-col-section" colSpan={1}>미적분 2단원</td>
                <td className="subject-col-page" colSpan={1}>25쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">10:30</div>
                    <div className="time-divider" />
                    <div className="time-end">12:00</div>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="subject-col-number">3</td>
                <td className="subject-col-subject">영어</td>
                <td className="subject-col-section" colSpan={1}>Lesson 5</td>
                <td className="subject-col-page" colSpan={1}>42쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">13:00</div>
                    <div className="time-divider" />
                    <div className="time-end">14:00</div>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="subject-col-number">4</td>
                <td className="subject-col-subject">생명과학</td>
                <td className="subject-col-section" colSpan={1}>3단원 세포</td>
                <td className="subject-col-page" colSpan={1}>58쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">14:00</div>
                    <div className="time-divider" />
                    <div className="time-end">15:30</div>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="subject-col-number">5</td>
                <td className="subject-col-subject">한국사</td>
                <td className="subject-col-section" colSpan={1}>조선시대</td>
                <td className="subject-col-page" colSpan={1}>120쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">15:30</div>
                    <div className="time-divider" />
                    <div className="time-end">16:30</div>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="subject-col-number">6</td>
                <td className="subject-col-subject">화학</td>
                <td className="subject-col-section" colSpan={1}>산과 염기</td>
                <td className="subject-col-page" colSpan={1}>85쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">16:30</div>
                    <div className="time-divider" />
                    <div className="time-end">18:00</div>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="subject-col-number">7</td>
                <td className="subject-col-subject">물리</td>
                <td className="subject-col-section" colSpan={1}>운동과 에너지</td>
                <td className="subject-col-page" colSpan={1}>72쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">19:00</div>
                    <div className="time-divider" />
                    <div className="time-end">20:30</div>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div>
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
              <tr>
                <td>1</td>
                <td>2</td>
                <td>3</td>
                <td>4</td>
                <td>5</td>
                <td>1</td>
              </tr>
            </tbody>
          </table>
          {/* 표 B: 순서/과목/내용/시간 */}
          <table className="print-table plan-table">
            <tbody>
              <tr>
                <td className="subject-col-number">순서</td>
                <td className="subject-col-subject">과목</td>
                <td className="subject-col-section" colSpan={1}>단원</td>
                <td className="subject-col-page" colSpan={1}>쪽</td>
                <td className="subject-col-time">시간</td>
              </tr>
              <tr>
                <td className="subject-col-number">1</td>
                <td className="subject-col-subject">국어</td>
                <td className="subject-col-section" colSpan={1}>1 단원</td>
                <td className="subject-col-page" colSpan={1}>16쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">09:00</div>
                    <div className="time-divider" />
                    <div className="time-end">10:30</div>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="subject-col-number">2</td>
                <td className="subject-col-subject">수학</td>
                <td className="subject-col-section" colSpan={1}>미적분 2단원</td>
                <td className="subject-col-page" colSpan={1}>25쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">10:30</div>
                    <div className="time-divider" />
                    <div className="time-end">12:00</div>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="subject-col-number">3</td>
                <td className="subject-col-subject">영어</td>
                <td className="subject-col-section" colSpan={1}>Lesson 5</td>
                <td className="subject-col-page" colSpan={1}>42쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">13:00</div>
                    <div className="time-divider" />
                    <div className="time-end">14:00</div>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="subject-col-number">4</td>
                <td className="subject-col-subject">생명과학</td>
                <td className="subject-col-section" colSpan={1}>3단원 세포</td>
                <td className="subject-col-page" colSpan={1}>58쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">14:00</div>
                    <div className="time-divider" />
                    <div className="time-end">15:30</div>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="subject-col-number">5</td>
                <td className="subject-col-subject">한국사</td>
                <td className="subject-col-section" colSpan={1}>조선시대</td>
                <td className="subject-col-page" colSpan={1}>120쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">15:30</div>
                    <div className="time-divider" />
                    <div className="time-end">16:30</div>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="subject-col-number">6</td>
                <td className="subject-col-subject">화학</td>
                <td className="subject-col-section" colSpan={1}>산과 염기</td>
                <td className="subject-col-page" colSpan={1}>85쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">16:30</div>
                    <div className="time-divider" />
                    <div className="time-end">18:00</div>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="subject-col-number">7</td>
                <td className="subject-col-subject">물리</td>
                <td className="subject-col-section" colSpan={1}>운동과 에너지</td>
                <td className="subject-col-page" colSpan={1}>72쪽</td>
                <td className="subject-col-time">
                  <div className="time-split">
                    <div className="time-start">19:00</div>
                    <div className="time-divider" />
                    <div className="time-end">20:30</div>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>


    </div>
  );
}

export default function TestPrintMyPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <TestPrintMyPageCopyContent />
    </Suspense>
  );
}
