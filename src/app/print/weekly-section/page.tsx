'use client';

import { dailyPlanApi } from '@/lib/api/daily-plans';
import { weeklyPlanApi } from '@/lib/api/weekly-plans';
import { DailyPlan, WeeklyPlan } from '@/types/monthly-plan';
import { useSearchParams } from 'next/navigation';
import React, { Suspense } from 'react';

function WeeklySectionPrintPageContent() {
	const searchParams = useSearchParams();
	const sessionId = searchParams.get('sessionId') || '';
	const weekStartDateParam = searchParams.get('weekStartDate') || '2025-11-03';
	const autoPrint = searchParams.get('autoPrint') === 'true';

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

	// 자동 프린트
	React.useEffect(() => {
		if (autoPrint && dailyData.length > 0 && weeklyData.length > 0) {
			// 데이터 로드 후 약간의 지연을 두고 print 다이얼로그 열기
			const timer = setTimeout(() => {
				window.print();
			}, 500);
			return () => clearTimeout(timer);
		}
	}, [autoPrint, dailyData, weeklyData]);

	// 프린트 버튼 핸들러
	const handlePrint = () => {
		window.print();
	};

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
          }

          .print-button {
            display: none !important;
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
		  table-layout: auto;
        }

        .plan-table {
          margin-top: -1px;
        }
		  .yaho {
				display: flex;
				gap: 5px;
				align-items: flex-start; /* ← stretch 방지 */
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
		  .print-button button:hover {
			background-color: #15803d;
		  }

		
      `}</style>

			<div className="print-title">{weekTitle} 주간 계획</div>

			{/* 프린트 버튼 */}
			<div className="print-button" style={{ textAlign: 'center', marginBottom: '20px' }}>
				<button
					onClick={handlePrint}
					style={{
						padding: '10px 20px',
						fontSize: '14px',
						fontWeight: 'bold',
						backgroundColor: '#16a34a',
						color: 'white',
						border: 'none',
						borderRadius: '6px',
						cursor: 'pointer',
					}}
				>
					🖨️ PDF로 출력하기
				</button>
				<div style={{
					marginTop: '12px',
					fontSize: '13px',
					color: '#666',
					lineHeight: '1.6'
				}}>
					📌 깔끔한 PDF 출력을 위해:<br />
					인쇄 화면에서 <strong>"머리글 및 바닥글"</strong> 또는 <strong>"헤더 및 푸터"</strong> 옵션을 <strong>끄기</strong>로 설정해주세요.
				</div>
			</div>



			{/* 첫 번째 줄: 4개 */}
			<div className='yaho'>

				<div>
					<div className="day-label">&nbsp;</div>
					<table className="print-table">
						<thead>
							<tr>
								<th className="w-[277.5px] border border-black p-1 text-center bg-gray-100 font-semibold text-[7px]">예습</th>
							</tr>
						</thead>
						<tbody>
							<tr>
								<td className="w-[277.5px] h-[80px] border-r border-l border-black p-1 text-center text-[7px]">예습2</td>
							</tr>
						</tbody>
					</table>
					<table className="print-table">
						<thead>
							<tr>
								<th className="w-[277.5px] border border-black p-1 text-center bg-gray-100 font-semibold text-[7px]">예습</th>
							</tr>
						</thead>
						<tbody>
							<tr>
								<td className="w-[277.5px] h-[96px] border-r border-l border-black p-1 text-center text-[7px]">예습2</td>
							</tr>
						</tbody>
					</table>
					<table className="print-table">
						<thead>
							<tr>
								<th className="w-[277.5px] border border-black p-1 text-center bg-gray-100 font-semibold text-[7px]">예습</th>
							</tr>
						</thead>
						<tbody>
							<tr>
								<td className="w-[277.5px] h-[80px] border-r border-l border-black p-1 text-center text-[7px]">예습2</td>
							</tr>
						</tbody>
					</table>

					<table className="print-table">
						<thead>
							<tr>
								<th className="w-[20.5px] h-[41px] border-r border-l border-t border-black p-1 text-center bg-gray-100 font-semibold text-[7px]" rowSpan={2}>계획</th>
								<td className="w-[257px] h-[20.5px] border border-black p-1 text-center text-[7px]" colSpan={7} />
							</tr>
							<tr>
								<td className="w-[36.7px] h-[20.5px] border-black p-1 text-center text-[7px]">1</td>
								<td className="w-[36.7px] h-[20.5px] border-black p-1 text-center text-[7px]">2</td>
								<td className="w-[36.7px] h-[20.5px] border-black p-1 text-center text-[7px]">3</td>
								<td className="w-[36.7px] h-[20.5px] border-black p-1 text-center text-[7px]">4</td>
								<td className="w-[36.7px] h-[20.5px] border-black p-1 text-center text-[7px]">5</td>
								<td className="w-[36.7px] h-[20.5px] border-black p-1 text-center text-[7px]">6</td>
								<td className="w-[36.7px] h-[20.5px] border-r border-black p-1 text-center text-[7px]">7</td>
							</tr>
						</thead>
					</table>
					<table className="print-table">
						<thead>
							<tr>
								<th className="w-[20.5px] h-[41px] border border-black p-1 text-center bg-gray-100 font-semibold text-[7px]" rowSpan={2}>점검</th>
								<td className="w-[257px] h-[20.5px] border border-black p-1 text-center text-[7px]" colSpan={7} />
							</tr>
							<tr>
								<td className="w-[36.7px] h-[20.5px] border-b border-black p-1 text-center text-[7px]">1</td>
								<td className="w-[36.7px] h-[20.5px] border-b border-black p-1 text-center text-[7px]">2</td>
								<td className="w-[36.7px] h-[20.5px] border-b border-black p-1 text-center text-[7px]">3</td>
								<td className="w-[36.7px] h-[20.5px] border-b border-black p-1 text-center text-[7px]">4</td>
								<td className="w-[36.7px] h-[20.5px] border-b border-black p-1 text-center text-[7px]">5</td>
								<td className="w-[36.7px] h-[20.5px] border-b border-black p-1 text-center text-[7px]">6</td>
								<td className="w-[36.7px] h-[20.5px] border-r border-b border-black p-1 text-center text-[7px]">7</td>
							</tr>
						</thead>
					</table>
				</div>

				{weekDates.slice(0, 3).map(({ dateStr, label }) => {
					const mergedData = getMergedDataForDate(dateStr);
					return (
						<div key={dateStr}>
							<div className="day-label">{label}</div>
							<table className="print-table">
								<thead>
									<tr>
										<th className="w-[46.2px] border border-black p-1 text-center bg-gray-100 font-semibold text-[7px]">예습</th>
										<th className="w-[46.2px] border border-black p-1 text-center bg-gray-100 font-semibold text-[7px]">필기</th>
										<th className="w-[46.2px] border border-black p-1 text-center bg-gray-100 font-semibold text-[7px]">복습</th>
										<th className="w-[46.2px] border border-black p-1 text-center bg-gray-100 font-semibold text-[7px]">이해</th>
										<th className="w-[46.2px] border border-black p-1 text-center bg-gray-100 font-semibold text-[7px]">기억</th>
										<th className="w-[49.5px] border border-black p-1 text-center bg-gray-100 font-semibold text-[7px]">미디어</th>
									</tr>
								</thead>
								<tbody>
									{mergedData.length > 0 && mergedData[0] ? (
										<tr>
											<td className="border-r border-l border-black p-1 text-center text-[7px] h-5 min-h-[13px]">{mergedData[0].previewScore || ''}</td>
											<td className="border-r border-black p-1 text-center text-[7px] h-5 min-h-[13px]">{mergedData[0].noteScore || ''}</td>
											<td className="border-r border-black p-1 text-center text-[7px] h-5 min-h-[13px]">{mergedData[0].reviewScore || ''}</td>
											<td className="border-r border-black p-1 text-center text-[7px] h-5 min-h-[13px]">{mergedData[0].understandingScore || ''}</td>
											<td className="border-r border-black p-1 text-center text-[7px] h-5 min-h-[13px]">{mergedData[0].memoryScore || ''}</td>
											<td className="border-r border-black p-1 text-center text-[7px] h-5 min-h-[13px]">{mergedData[0].mediaScore || ''}</td>
										</tr>
									) : (
										<tr>
											<td className="border border-black p-1 text-center text-[7px] h-5 min-h-[13px]">{' '}</td>
											<td className="border border-black p-1 text-center text-[7px] h-5 min-h-[13px]">{' '}</td>
											<td className="border border-black p-1 text-center text-[7px] h-5 min-h-[13px]">{' '}</td>
											<td className="border border-black p-1 text-center text-[7px] h-5 min-h-[13px]">{' '}</td>
											<td className="border border-black p-1 text-center text-[7px] h-5 min-h-[13px]">{' '}</td>
											<td className="border border-black p-1 text-center text-[7px] h-5 min-h-[13px]">{' '}</td>
										</tr>
									)}
								</tbody>
							</table>
							<table className="print-table border border-black">
								<tbody>
									<tr>
										<td className="w-[25px] border border-black p-1 text-center text-[7px] h-5 min-h-[13px]" rowSpan={2}>순서</td>
										<td className="w-8 border border-black p-1 text-center text-[7px] h-5 min-h-[13px]" rowSpan={2}>과목</td>
										<td className="w-[135.5px] border border-black p-1 text-center text-[7px] h-5 min-h-[13px]" rowSpan={2}>학습내용</td>
										<td className="w-[42px] border border-black p-1 text-center text-[7px] h-5 min-h-[13px]">단원</td>
										<td className="w-[42px] border border-black p-1 text-center text-[7px] h-5 min-h-[13px]">시작 시간</td>
									</tr>
									<tr>
										<td className="w-[42px] border border-black p-1 text-center text-[7px] h-5 min-h-[13px]">쪽</td>
										<td className="w-[42px] border border-black p-1 text-center text-[7px] h-5 min-h-[13px]">끝 시간</td>
									</tr>
									{mergedData.map((item, index) => (
										<React.Fragment key={index}>
											<tr>
												<td className="w-[25px] border border-black p-1 text-center text-[7px] h-5 min-h-[13px]" rowSpan={2}>{item.order}</td>
												<td className="w-8 border border-black p-1 text-center text-[7px] h-5 min-h-[13px]" rowSpan={2}>{item.subject || ' '}</td>
												<td className="w-[135.5px] border border-black p-1 text-center text-[7px] h-5 min-h-[13px]" rowSpan={2}>{' '}</td>
												<td className="w-[42px] border border-black p-1 text-center text-[7px] h-5 min-h-[13px]">{' '}</td>
												<td className="w-[42px] border border-black p-1 text-center text-[7px] h-5 min-h-[13px]">{minutesToTime(item.startTime)}</td>
											</tr>
											<tr>
												<td className="w-[42px] border border-black p-1 text-center text-[7px] h-5 min-h-[13px]">{' '}</td>
												<td className="w-[42px] border border-black p-1 text-center text-[7px] h-5 min-h-[13px]">{minutesToTime(item.endTime)}</td>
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
	);
}

export default function WeeklySectionPrintPage() {
	return (
		<Suspense fallback={<div>Loading...</div>}>
			<WeeklySectionPrintPageContent />
		</Suspense>
	);
}
