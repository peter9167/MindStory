'use client';

import { weeklyPlanApi } from '@/lib/api/weekly-plans';
import { monthlyPlansApi } from '@/lib/api/monthly-plans';
import { WeeklyPlan, SubjectContent } from '@/types/monthly-plan';
import { useSearchParams } from 'next/navigation';
import React, { Suspense } from 'react';

function WeeklySectionPrintPageContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get('sessionId') || '';
  const weekStartDateParam = searchParams.get('weekStartDate') || '2025-11-03';
  const weekEndDateParam = searchParams.get('weekEndDate') || '2025-11-09';
  const autoPrint = searchParams.get('autoPrint') === 'true';
  const mode = searchParams.get('mode') || 'report'; // 'report' 또는 'worksheet'

  const [weeklyData, setWeeklyData] = React.useState<WeeklyPlan[]>([]);
  const [monthlyTodos, setMonthlyTodos] = React.useState<Array<{ date: string; content: string }>>([]);
  const [isDataLoaded, setIsDataLoaded] = React.useState(false);

  // 주차 계산 (YYYY-MM-DD 문자열에서 직접 파싱, 타임존 안전)
  const weekTitle = React.useMemo(() => {
    const [, monthStr, dayStr] = weekStartDateParam.split('-');
    const month = parseInt(monthStr, 10);
    const startDay = parseInt(dayStr, 10);
    const weekNumber = Math.floor((startDay - 1) / 7) + 1;
    return `${month}월 ${weekNumber}주차`;
  }, [weekStartDateParam]);

  // 분을 HH:MM 형식으로 변환
  const minutesToTime = (minutes: number | null | undefined): string => {
    if (minutes === null || minutes === undefined) return '';
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
  };

  // 7일치 날짜 배열 생성 (타임존 안전: 문자열 기반 계산)
  const weekDates: Array<{ dateStr: string; day: number; year: number; month: number; dayOfWeek: string; label: string }> = React.useMemo(() => {
    const dates: Array<{ dateStr: string; day: number; year: number; month: number; dayOfWeek: string; label: string }> = [];

    // YYYY-MM-DD 문자열에서 시작 날짜 파싱
    const [startYear, startMonth, startDay] = weekStartDateParam.split('-').map(Number);

    // 시작일의 요일 계산 (로컬 자정 Date 사용)
    const startDate = new Date(startYear, startMonth - 1, startDay);
    const startDayOfWeek = startDate.getDay();

    for (let i = 0; i < 7; i++) {
      // 날짜 계산 (문자열 기반)
      const tempDate = new Date(startYear, startMonth - 1, startDay + i);
      const year = tempDate.getFullYear();
      const month = tempDate.getMonth() + 1;
      const day = tempDate.getDate();
      const shortYear = year % 100;

      // YYYY-MM-DD 문자열 생성
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

      // 요일 계산
      const dayOfWeek = ['일', '월', '화', '수', '목', '금', '토'][(startDayOfWeek + i) % 7];

      dates.push({ dateStr, day, year, month, dayOfWeek, label: `${shortYear}년  ${month}월  ${day}일  (${dayOfWeek})` });
    }

    return dates;
  }, [weekStartDateParam]);

  // 주간 계획 및 할일 데이터 가져오기
  React.useEffect(() => {
    async function fetchData() {
      if (!sessionId || !weekEndDateParam || !weekStartDateParam) return;

      try {
        // WeeklyPlan 조회
        const weekly = await weeklyPlanApi.getAll(sessionId, weekStartDateParam, weekEndDateParam);
        setWeeklyData(weekly);

        // MonthlyPlan에서 할일(displayColor='orange') 조회
        const allMonthlyPlans = await monthlyPlansApi.getAll(sessionId);

        // 주간 범위에 해당하는 날짜의 할일만 추출
        const todos: Array<{ date: string; content: string }> = [];
        allMonthlyPlans.forEach(plan => {
          if (!plan.date) return;
          const planDate = plan.date.split('T')[0]; // YYYY-MM-DD
          // 주간 범위 확인
          if (planDate && planDate >= weekStartDateParam && planDate <= weekEndDateParam) {
            // subjectContents에서 displayColor='orange'인 할일만 추출
            if (plan.subjectContents) {
              plan.subjectContents.forEach(sc => {
                if (sc.displayColor === 'orange' && sc.planContent && sc.planContent.trim() !== '') {
                  todos.push({
                    date: planDate,
                    content: sc.planContent
                  });
                }
              });
            }
          }
        });

        // 날짜순 정렬
        todos.sort((a, b) => a.date.localeCompare(b.date));
        setMonthlyTodos(todos);

        // 데이터 로드 완료
        setIsDataLoaded(true);
      } catch (error) {
        console.error('데이터 로딩 실패:', error);
      }
    }

    fetchData();
  }, [sessionId, weekStartDateParam, weekEndDateParam, autoPrint]);

  // 텍스트 길이에 따라 폰트 크기 자동 조정 + 자동 프린트
  React.useEffect(() => {
    if (!isDataLoaded) return;

    const adjustFontSize = () => {
      const cells = document.querySelectorAll('.auto-resize-cell');
      cells.forEach((cell) => {
        const element = cell as HTMLElement;
        const text = element.textContent || '';

        // 기본 8px
        element.style.fontSize = '8px';

        // 18글자 이상이면 6px로 축소
        if (text.length >= 18) {
          element.style.fontSize = '6px';
        }
      });
    };

    // 폰트 크기 조정
    setTimeout(() => {
      adjustFontSize();

      // autoPrint가 true면 폰트 조정 후 자동 프린트
      if (autoPrint) {
        setTimeout(() => {
          window.print();
        }, 500);
      }
    }, 200);
  }, [isDataLoaded, autoPrint]);

  // 프린트 버튼 핸들러
  const handlePrint = () => {
    window.print();
  };

  // Primary 색상 기반 통일된 색상 클래스 반환 함수
  const getDayColorClasses = () => {
    return {
      label: 'bg-primary-600 text-white',
      body: 'bg-white',
      border: 'border-gray-400'
    };
  };

  // 특정 날짜의 주간 계획 데이터 생성 함수 (항상 8개 행)
  const getMergedDataForDate = React.useCallback((dateStr: string) => {
    // 해당 날짜의 주간 데이터 필터링
    const dayWeeklyData = weeklyData.filter(item => {
      const itemDate = item.date.split('T')[0];
      return itemDate === dateStr;
    });

    // 항상 8개의 행을 생성
    const result: Array<{
      order: number;
      subject: string;
      learningContent: string | null;
      studyChapters: string | null;
      studyPages: string | null;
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
        result.push({
          order: mode === 'worksheet' ? 0 : i + 1,  // 활동지는 순서 빈 칸, 보고서는 번호 표시
          subject: weekly.subject,
          learningContent: weekly.learningContent || null,
          studyChapters: weekly.studyChapters || null,
          studyPages: weekly.studyPages || null,
          startTime: weekly.startTime ?? null,
          endTime: weekly.endTime ?? null,
          previewScore: null,  // 학습태도 점수는 빈 칸
          noteScore: null,
          reviewScore: null,
          understandingScore: null,
          memoryScore: null,
          mediaScore: null,
        });
      } else {
        // 빈 행
        result.push({
          order: mode === 'worksheet' ? 0 : i + 1,  // 활동지는 순서 빈 칸, 보고서는 번호 표시
          subject: '',
          learningContent: null,
          studyChapters: null,
          studyPages: null,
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
  }, [weeklyData, mode]);

  return (
    <div id="weekly-plan-print-area" className="print-container">
      <div className="content-wrapper">
      <img src="/logo.jpeg" alt="" className="watermark-logo" />
      <style jsx global>{`
        @media print {
          @page {
            size: A4 landscape;
            margin: 0;
          }

          * {
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }

          html, body {
            margin: 0 !important;
            padding: 0 !important;
            width: 100%;
            height: 100%;
          }

          body * {
            visibility: hidden;
          }

          #weekly-plan-print-area,
          #weekly-plan-print-area * {
            visibility: visible;
          }

          #weekly-plan-print-area {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
          }

          .print-title {
            display: none;
          }

          .print-container {
            padding: 5mm;
            display: block;
            align-items: flex-start;
            background: white !important;
          }

          .content-wrapper {
            border: none !important;
            padding: 0 !important;
          }

          .print-title {
            font-size: 8px !important;
            color: #000 !important;
            margin-bottom: 8px !important;
          }

          .print-button {
            display: none !important;
          }

          .yaho {
            gap: 5px !important;
            margin-bottom: 0 !important;
            justify-content: flex-start !important;
          }

          .day-label {
            font-size: 8px !important;
            font-weight: bold !important;
            padding: 2px !important;
          }

          .yaho-second {
            margin-top: 10px !important;
          }
        }

        .print-container {
          background: #fafafa;
          padding: 40px 20px;
          display: flex;
          flex-direction: column;
          align-items: center;
          min-height: 100vh;
        }

        .content-wrapper {
          background: white;
          border: 1px solid #e5e5e5;
          padding: 40px;
          max-width: 1400px;
          width: 100%;
        }

        .watermark-logo {
          display: none;
        }

        @media print {
          .watermark-logo {
            display: block;
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%) rotate(-45deg);
            width: 600px;
            height: 600px;
            opacity: 0.04;
            pointer-events: none;
            z-index: 0;
          }
        }


        .print-title {
          text-align: center;
          font-size: 24px;
          font-weight: 600;
          margin-bottom: 32px;
          color: #171717;
          letter-spacing: -0.02em;
        }

        .print-table {
          border-collapse: collapse;
      table-layout: fixed;
        }

        .plan-table {
          margin-top: -1px;
        }
      .yaho {
        display: flex;
        gap: 10px;
        align-items: flex-start;
        justify-content: center;
        margin-bottom: 24px;
      }
      .yaho > div {
        display: inline-block;
        width: fit-content;
      }
      .yaho-second {
        margin-top: 24px;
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
        font-size: 11px;
        font-weight: 500;
        text-align: center;
        color: #525252;
        padding: 6px;
        background: #fafafa;
        border-right: 1px solid #9ca3af;
        border-top: 1px solid #9ca3af;
        border-left: 1px solid #9ca3af;
      }
      .print-button {
      text-align: center;
      margin-bottom: 32px;
      }
      .print-button button {
      padding: 10px 24px;
      font-size: 14px;
      font-weight: 500;
      background: #16a34a;
      color: white;
      border: 1px solid #16a34a;
      cursor: pointer;
      transition: all 0.15s ease;
      }
      .print-button button:hover {
      background: #15803d;
      border-color: #15803d;
      }
      .auto-resize-cell {
      font-size: 8px;
      transition: font-size 0.1s ease;
      }
      `}</style>

      <div className="print-title">{weekTitle} 주간 계획</div>

      {/* 프린트 버튼 */}
      <div className="print-button">
        <button onClick={handlePrint}>
          🖨️ PDF로 출력하기
        </button>
      </div>



      {/* 첫 번째 줄: 1-3일 */}
      <div className='yaho'>
        <div>
          <table className="print-table">
            <thead>
              <tr>
                <th className="w-[277.5px] border border-gray-400 p-1 text-center bg-primary-600 text-white font-semibold text-[9px]">주간행사계획</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="w-[277.5px] h-[70px] border-r border-l border-gray-400 p-1 text-[7px] bg-white text-gray-800">
                  <div className="flex flex-wrap gap-x-2 gap-y-1 text-left leading-relaxed">
                    {mode === 'worksheet' ? (
                      <span className="text-gray-400 w-full text-center block">&nbsp;</span>
                    ) : monthlyTodos.length > 0 ? (
                      monthlyTodos.map((todo, index) => {
                        // YYYY-MM-DD 문자열에서 직접 파싱 (타임존 안전)
                        const [, monthStr, dayStr] = todo.date.split('-');
                        const dateLabel = `${parseInt(monthStr, 10)}/${parseInt(dayStr, 10)}`;
                        return (
                          <span key={`${todo.date}-${index}`} className="whitespace-nowrap">
                            {dateLabel} {todo.content}
                          </span>
                        );
                      })
                    ) : (
                      <span className="text-gray-400 w-full text-center block">&nbsp;</span>
                    )}
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
          <table className="print-table">
            <thead>
              <tr>
                <th className="w-[277.5px] border border-gray-400 p-1 text-center bg-primary-600 text-white font-semibold text-[9px]">주간학습메모</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="w-[277.5px] h-[74px] border-r border-l border-gray-400 p-1 text-center text-[7px] bg-white text-gray-800" />
              </tr>
            </tbody>
          </table>
          <table className="print-table">
            <thead>
              <tr>
                <th className="w-[277.5px] border border-gray-400 p-1 text-center bg-primary-600 text-white font-semibold text-[9px]">이번주 미션 활동</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="w-[277.5px] h-[73px] border-r border-l border-gray-400 p-1 text-center text-[7px] bg-white text-gray-800" />
              </tr>
            </tbody>
          </table>

          <table className="print-table">
            <thead>
              <tr>
                <th className="w-[20.5px] h-[34px] border-r border-l border-t border-gray-400 p-1 text-center bg-primary-600 text-white font-semibold text-[9px]" rowSpan={2}>계획</th>
                <td className="w-[257px] h-[17px] border border-gray-400 text-center text-[7px] bg-white text-gray-800" colSpan={7} />
              </tr>
              <tr>
                <td className="w-[36.7px] h-[17px] border-gray-400 text-center text-[7px] bg-white text-gray-800">1</td>
                <td className="w-[36.7px] h-[17px] border-gray-400 text-center text-[7px] bg-white text-gray-800">2</td>
                <td className="w-[36.7px] h-[17px] border-gray-400 text-center text-[7px] bg-white text-gray-800">3</td>
                <td className="w-[36.7px] h-[17px] border-gray-400 text-center text-[7px] bg-white text-gray-800">4</td>
                <td className="w-[36.7px] h-[17px] border-gray-400 text-center text-[7px] bg-white text-gray-800">5</td>
                <td className="w-[36.7px] h-[17px] border-gray-400 text-center text-[7px] bg-white text-gray-800">6</td>
                <td className="w-[36.7px] h-[17px] border-r border-gray-400 text-center text-[7px] bg-white text-gray-800">7</td>
              </tr>
            </thead>
          </table>
          <table className="print-table">
            <thead>
              <tr>
                <th className="w-[20.5px] h-[27px] border border-gray-400 p-1 text-center bg-primary-600 text-white font-semibold text-[9px]" rowSpan={2}>점검</th>
                <td className="w-[257px] h-[17px] border border-gray-400 text-center text-[7px] bg-white text-gray-800" colSpan={7} />
              </tr>
              <tr>
                <td className="w-[36.7px] h-[17px] border-b border-gray-400 text-center text-[7px] bg-white text-gray-800">1</td>
                <td className="w-[36.7px] h-[17px] border-b border-gray-400 text-center text-[7px] bg-white text-gray-800">2</td>
                <td className="w-[36.7px] h-[17px] border-b border-gray-400 text-center text-[7px] bg-white text-gray-800">3</td>
                <td className="w-[36.7px] h-[17px] border-b border-gray-400 text-center text-[7px] bg-white text-gray-800">4</td>
                <td className="w-[36.7px] h-[17px] border-b border-gray-400 text-center text-[7px] bg-white text-gray-800">5</td>
                <td className="w-[36.7px] h-[17px] border-b border-gray-400 text-center text-[7px] bg-white text-gray-800">6</td>
                <td className="w-[36.7px] h-[17px] border-b border-r border-gray-400 text-center text-[7px] bg-white text-gray-800">7</td>
              </tr>
            </thead>
          </table>
        </div>

        {weekDates.slice(0, 3).map(({ dateStr, label, dayOfWeek }) => {
          const mergedData = getMergedDataForDate(dateStr);
          const dayColors = getDayColorClasses();
          return (
            <div key={dateStr}>
              <div className={`day-label border-r border-l border-t border-gray-400 ${dayColors.label}`}>{label}</div>
              <table className="print-table">
                <thead>
                  <tr>
                    <th className="w-[46.2px] border border-gray-400 p-1 text-center bg-primary-600 text-white font-semibold text-[9px]">예습</th>
                    <th className="w-[46.2px] border border-gray-400 p-1 text-center bg-primary-600 text-white font-semibold text-[9px]">필기</th>
                    <th className="w-[46.2px] border border-gray-400 p-1 text-center bg-primary-600 text-white font-semibold text-[9px]">복습</th>
                    <th className="w-[46.2px] border border-gray-400 p-1 text-center bg-primary-600 text-white font-semibold text-[9px]">이해</th>
                    <th className="w-[46.2px] border border-gray-400 p-1 text-center bg-primary-600 text-white font-semibold text-[9px]">기억</th>
                    <th className="w-[49.5px] border border-gray-400 p-1 text-center bg-primary-600 text-white font-semibold text-[9px]">미디어</th>
                  </tr>
                </thead>
                <tbody>
                  {mergedData.length > 0 && mergedData[0] ? (
                    <tr>
                      <td className={`auto-resize-cell border-r border-l border-gray-400 p-1 text-center h-5 overflow-hidden break-all leading-tight ${dayColors.body} text-gray-800`}>{mergedData[0].previewScore || ''}</td>
                      <td className={`auto-resize-cell border-r border-gray-400 p-1 text-center h-5 overflow-hidden break-all leading-tight ${dayColors.body} text-gray-800`}>{mergedData[0].noteScore || ''}</td>
                      <td className={`auto-resize-cell border-r border-gray-400 p-1 text-center h-5 overflow-hidden break-all leading-tight ${dayColors.body} text-gray-800`}>{mergedData[0].reviewScore || ''}</td>
                      <td className={`auto-resize-cell border-r border-gray-400 p-1 text-center h-5 overflow-hidden break-all leading-tight ${dayColors.body} text-gray-800`}>{mergedData[0].understandingScore || ''}</td>
                      <td className={`auto-resize-cell border-r border-gray-400 p-1 text-center h-5 overflow-hidden break-all leading-tight ${dayColors.body} text-gray-800`}>{mergedData[0].memoryScore || ''}</td>
                      <td className={`auto-resize-cell border-r border-gray-400 p-1 text-center h-5 overflow-hidden break-all leading-tight ${dayColors.body} text-gray-800`}>{mergedData[0].mediaScore || ''}</td>
                    </tr>
                  ) : (
                    <tr>
                      <td className={`auto-resize-cell border border-gray-400 p-1 text-center h-5 overflow-hidden break-all leading-tight ${dayColors.body} text-gray-800`}>&nbsp;</td>
                      <td className={`auto-resize-cell border border-gray-400 p-1 text-center h-5 overflow-hidden break-all leading-tight ${dayColors.body} text-gray-800`}>&nbsp;</td>
                      <td className={`auto-resize-cell border border-gray-400 p-1 text-center h-5 overflow-hidden break-all leading-tight ${dayColors.body} text-gray-800`}>&nbsp;</td>
                      <td className={`auto-resize-cell border border-gray-400 p-1 text-center h-5 overflow-hidden break-all leading-tight ${dayColors.body} text-gray-800`}>&nbsp;</td>
                      <td className={`auto-resize-cell border border-gray-400 p-1 text-center h-5 overflow-hidden break-all leading-tight ${dayColors.body} text-gray-800`}>&nbsp;</td>
                      <td className={`auto-resize-cell border border-gray-400 p-1 text-center h-5 overflow-hidden break-all leading-tight ${dayColors.body} text-gray-800`}>&nbsp;</td>
                    </tr>
                  )}
                </tbody>
              </table>
              <table className="print-table border border-gray-400">
                <tbody>
                  <tr>
                    <td className="w-[25px] border border-gray-400 text-center text-[7px] bg-primary-200 text-gray-800 font-semibold" rowSpan={2}>순서</td>
                    <td className="w-8 border border-gray-400 text-center text-[7px] bg-primary-200 text-gray-800 font-semibold" rowSpan={2}>과목</td>
                    <td className="w-[135.5px] border border-gray-400 text-center text-[7px] bg-primary-200 text-gray-800 font-semibold" rowSpan={2}>학습내용</td>
                    <td className="w-[42px] border border-gray-400 text-center text-[7px] bg-primary-200 text-gray-800 font-semibold h-0">단원</td>
                    <td className="w-[42px] border border-gray-400 text-center text-[7px] bg-primary-200 text-gray-800 font-semibold h-0">시작 시간</td>
                  </tr>
                  <tr>
                    <td className="w-[42px] border border-gray-400 text-center text-[7px] bg-primary-200 text-gray-800 font-semibold h-0">쪽</td>
                    <td className="w-[42px] border border-gray-400 text-center text-[7px] bg-primary-200 text-gray-800 font-semibold h-0">끝 시간</td>
                  </tr>
                  {mergedData.map((item, index) => (
                    <React.Fragment key={index}>
                      <tr>
                        <td className={`auto-resize-cell w-[25px] border border-gray-400 p-1 text-center overflow-hidden break-all leading-tight ${dayColors.body} text-gray-800`} rowSpan={2}>{item.order || ' '}</td>
                        <td className={`auto-resize-cell w-8 border border-gray-400 p-1 text-center overflow-hidden break-all leading-tight ${dayColors.body} text-gray-800`} rowSpan={2}>{item.subject || ' '}</td>
                        <td className={`auto-resize-cell w-[135.5px] border border-gray-400 p-1 text-center overflow-hidden break-all leading-tight ${dayColors.body} text-gray-800`} rowSpan={2}>{item.learningContent || ' '}</td>
                        <td className={`auto-resize-cell w-[42px] border border-gray-400 text-center overflow-hidden break-all leading-tight ${dayColors.body} text-gray-800 h-[17.5px]`}>{item.studyChapters || ' '}</td>
                        <td className={`auto-resize-cell w-[42px] border border-gray-400 text-center overflow-hidden break-all leading-tight ${dayColors.body} text-gray-800 h-[17.5px]`}>{minutesToTime(item.startTime)}</td>
                      </tr>
                      <tr>
                        <td className={`auto-resize-cell w-[42px] border border-gray-400 text-center overflow-hidden break-all leading-tight ${dayColors.body} text-gray-800 h-[17.5px]`}>{item.studyPages || ' '}</td>
                        <td className={`auto-resize-cell w-[42px] border border-gray-400 text-center overflow-hidden break-all leading-tight ${dayColors.body} text-gray-800 h-[17.5px]`}>{minutesToTime(item.endTime)}</td>
                      </tr>
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          );
        })}
      </div>

      {/* 두 번째 줄: 4-7일 */}
      <div className='yaho yaho-second'>
        {weekDates.slice(3, 7).map(({ dateStr, label, dayOfWeek }) => {
          const mergedData = getMergedDataForDate(dateStr);
          const dayColors = getDayColorClasses();
          return (
            <div key={dateStr}>
              <div className={`day-label border-r border-l border-t border-gray-400 ${dayColors.label}`}>{label}</div>
              <table className="print-table">
                <thead>
                  <tr>
                    <th className="w-[46.2px] border border-gray-400 p-1 text-center bg-primary-600 text-white font-semibold text-[9px]">예습</th>
                    <th className="w-[46.2px] border border-gray-400 p-1 text-center bg-primary-600 text-white font-semibold text-[9px]">필기</th>
                    <th className="w-[46.2px] border border-gray-400 p-1 text-center bg-primary-600 text-white font-semibold text-[9px]">복습</th>
                    <th className="w-[46.2px] border border-gray-400 p-1 text-center bg-primary-600 text-white font-semibold text-[9px]">이해</th>
                    <th className="w-[46.2px] border border-gray-400 p-1 text-center bg-primary-600 text-white font-semibold text-[9px]">기억</th>
                    <th className="w-[49.5px] border border-gray-400 p-1 text-center bg-primary-600 text-white font-semibold text-[9px]">미디어</th>
                  </tr>
                </thead>
                <tbody>
                  {mergedData.length > 0 && mergedData[0] ? (
                    <tr>
                      <td className={`auto-resize-cell border-r border-l border-gray-400 p-1 text-center h-5 overflow-hidden break-all leading-tight ${dayColors.body} text-gray-800`}>{mergedData[0].previewScore || ''}</td>
                      <td className={`auto-resize-cell border-r border-gray-400 p-1 text-center h-5 overflow-hidden break-all leading-tight ${dayColors.body} text-gray-800`}>{mergedData[0].noteScore || ''}</td>
                      <td className={`auto-resize-cell border-r border-gray-400 p-1 text-center h-5 overflow-hidden break-all leading-tight ${dayColors.body} text-gray-800`}>{mergedData[0].reviewScore || ''}</td>
                      <td className={`auto-resize-cell border-r border-gray-400 p-1 text-center h-5 overflow-hidden break-all leading-tight ${dayColors.body} text-gray-800`}>{mergedData[0].understandingScore || ''}</td>
                      <td className={`auto-resize-cell border-r border-gray-400 p-1 text-center h-5 overflow-hidden break-all leading-tight ${dayColors.body} text-gray-800`}>{mergedData[0].memoryScore || ''}</td>
                      <td className={`auto-resize-cell border-r border-gray-400 p-1 text-center h-5 overflow-hidden break-all leading-tight ${dayColors.body} text-gray-800`}>{mergedData[0].mediaScore || ''}</td>
                    </tr>
                  ) : (
                    <tr>
                      <td className={`auto-resize-cell border border-gray-400 p-1 text-center h-5 overflow-hidden break-all leading-tight ${dayColors.body} text-gray-800`}>&nbsp;</td>
                      <td className={`auto-resize-cell border border-gray-400 p-1 text-center h-5 overflow-hidden break-all leading-tight ${dayColors.body} text-gray-800`}>&nbsp;</td>
                      <td className={`auto-resize-cell border border-gray-400 p-1 text-center h-5 overflow-hidden break-all leading-tight ${dayColors.body} text-gray-800`}>&nbsp;</td>
                      <td className={`auto-resize-cell border border-gray-400 p-1 text-center h-5 overflow-hidden break-all leading-tight ${dayColors.body} text-gray-800`}>&nbsp;</td>
                      <td className={`auto-resize-cell border border-gray-400 p-1 text-center h-5 overflow-hidden break-all leading-tight ${dayColors.body} text-gray-800`}>&nbsp;</td>
                      <td className={`auto-resize-cell border border-gray-400 p-1 text-center h-5 overflow-hidden break-all leading-tight ${dayColors.body} text-gray-800`}>&nbsp;</td>
                    </tr>
                  )}
                </tbody>
              </table>
              <table className="print-table border border-gray-400">
                <tbody>
                  <tr>
                    <td className="w-[25px] border border-gray-400 text-center text-[7px] bg-primary-200 text-gray-800 font-semibold" rowSpan={2}>순서</td>
                    <td className="w-8 border border-gray-400 text-center text-[7px] bg-primary-200 text-gray-800 font-semibold" rowSpan={2}>과목</td>
                    <td className="w-[135.5px] border border-gray-400 text-center text-[7px] bg-primary-200 text-gray-800 font-semibold" rowSpan={2}>학습내용</td>
                    <td className="w-[42px] border border-gray-400 text-center text-[7px] bg-primary-200 text-gray-800 font-semibold h-0">단원</td>
                    <td className="w-[42px] border border-gray-400 text-center text-[7px] bg-primary-200 text-gray-800 font-semibold h-0">시작 시간</td>
                  </tr>
                  <tr>
                    <td className="w-[42px] border border-gray-400 text-center text-[7px] bg-primary-200 text-gray-800 font-semibold h-0">쪽</td>
                    <td className="w-[42px] border border-gray-400 text-center text-[7px] bg-primary-200 text-gray-800 font-semibold h-0">끝 시간</td>
                  </tr>
                  {mergedData.map((item, index) => (
                    <React.Fragment key={index}>
                      <tr>
                        <td className={`auto-resize-cell w-[25px] border border-gray-400 p-1 text-center overflow-hidden break-all leading-tight ${dayColors.body} text-gray-800`} rowSpan={2}>{item.order || ' '}</td>
                        <td className={`auto-resize-cell w-8 border border-gray-400 p-1 text-center overflow-hidden break-all leading-tight ${dayColors.body} text-gray-800`} rowSpan={2}>{item.subject || ' '}</td>
                        <td className={`auto-resize-cell w-[135.5px] border border-gray-400 p-1 text-center overflow-hidden break-all leading-tight ${dayColors.body} text-gray-800`} rowSpan={2}>{item.learningContent || ' '}</td>
                        <td className={`auto-resize-cell w-[42px] border border-gray-400 text-center overflow-hidden break-all leading-tight ${dayColors.body} text-gray-800 h-[17.5px]`}>{item.studyChapters || ' '}</td>
                        <td className={`auto-resize-cell w-[42px] border border-gray-400 text-center overflow-hidden break-all leading-tight ${dayColors.body} text-gray-800 h-[17.5px]`}>{minutesToTime(item.startTime)}</td>
                      </tr>
                      <tr>
                        <td className={`auto-resize-cell w-[42px] border border-gray-400 text-center overflow-hidden break-all leading-tight ${dayColors.body} text-gray-800 h-[17.5px]`}>{item.studyPages || ' '}</td>
                        <td className={`auto-resize-cell w-[42px] border border-gray-400 text-center overflow-hidden break-all leading-tight ${dayColors.body} text-gray-800 h-[17.5px]`}>{minutesToTime(item.endTime)}</td>
                      </tr>
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          );
        })}
      </div>
      </div>
    </div>
  );
}

export default function WeeklySectionPrintPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <WeeklySectionPrintPageContent />
    </Suspense>
  );
}
