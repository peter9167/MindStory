'use client';

import React from 'react';

export default function TestPrintMyPage() {
	// 주차 계산
	const weekTitle = React.useMemo(() => {
		const weekStartDate = '2025-11-03';
		const start = new Date(weekStartDate);
		const month = start.getMonth() + 1;
		const startDay = start.getDate();
		const weekNumber = Math.floor((startDay - 1) / 7) + 1;
		return `${month}월 ${weekNumber}주차`;
	}, []);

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
          width: 83px;
        }
		.print-table td.subject-col-section {
          width: 121px;
        }
		.print-table td.subject-col-page {
          width: 60.5px;
        }
		.print-table th.subject-col-media {
          width: 84px;
        }
		.print-table th.subject-col-next {
          width: 61px;
        }
		.print-table th.subject-col-write {
          width: 60.39px;
        }
		  .yaho {
				display: flex;
				gap: 5px;
		  }
		  .yaho > div {
				margin-bottom: 5px;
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
								<td className="subject-col-time">09:00~10:30</td>
							</tr>
							<tr>
								<td className="subject-col-number">2</td>
								<td className="subject-col-subject">수학</td>
								<td className="subject-col-section" colSpan={1}>미적분 2단원</td>
								<td className="subject-col-page" colSpan={1}>25쪽</td>
								<td className="subject-col-time">10:30~12:00</td>
							</tr>
							<tr>
								<td className="subject-col-number">3</td>
								<td className="subject-col-subject">영어</td>
								<td className="subject-col-section" colSpan={1}>Lesson 5</td>
								<td className="subject-col-page" colSpan={1}>42쪽</td>
								<td className="subject-col-time">13:00~14:00</td>
							</tr>
							<tr>
								<td className="subject-col-number">4</td>
								<td className="subject-col-subject">생명과학</td>
								<td className="subject-col-section" colSpan={1}>3단원 세포</td>
								<td className="subject-col-page" colSpan={1}>58쪽</td>
								<td className="subject-col-time">14:00~15:30</td>
							</tr>
							<tr>
								<td className="subject-col-number">5</td>
								<td className="subject-col-subject">한국사</td>
								<td className="subject-col-section" colSpan={1}>조선시대</td>
								<td className="subject-col-page" colSpan={1}>120쪽</td>
								<td className="subject-col-time">15:30~16:30</td>
							</tr>
							<tr>
								<td className="subject-col-number">6</td>
								<td className="subject-col-subject">화학</td>
								<td className="subject-col-section" colSpan={1}>산과 염기</td>
								<td className="subject-col-page" colSpan={1}>85쪽</td>
								<td className="subject-col-time">16:30~18:00</td>
							</tr>
							<tr>
								<td className="subject-col-number">7</td>
								<td className="subject-col-subject">물리</td>
								<td className="subject-col-section" colSpan={1}>운동과 에너지</td>
								<td className="subject-col-page" colSpan={1}>72쪽</td>
								<td className="subject-col-time">19:00~20:30</td>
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
								<td className="subject-col-time">09:00~10:30</td>
							</tr>
							<tr>
								<td className="subject-col-number">2</td>
								<td className="subject-col-subject">수학</td>
								<td className="subject-col-section" colSpan={1}>미적분 2단원</td>
								<td className="subject-col-page" colSpan={1}>25쪽</td>
								<td className="subject-col-time">10:30~12:00</td>
							</tr>
							<tr>
								<td className="subject-col-number">3</td>
								<td className="subject-col-subject">영어</td>
								<td className="subject-col-section" colSpan={1}>Lesson 5</td>
								<td className="subject-col-page" colSpan={1}>42쪽</td>
								<td className="subject-col-time">13:00~14:00</td>
							</tr>
							<tr>
								<td className="subject-col-number">4</td>
								<td className="subject-col-subject">생명과학</td>
								<td className="subject-col-section" colSpan={1}>3단원 세포</td>
								<td className="subject-col-page" colSpan={1}>58쪽</td>
								<td className="subject-col-time">14:00~15:30</td>
							</tr>
							<tr>
								<td className="subject-col-number">5</td>
								<td className="subject-col-subject">한국사</td>
								<td className="subject-col-section" colSpan={1}>조선시대</td>
								<td className="subject-col-page" colSpan={1}>120쪽</td>
								<td className="subject-col-time">15:30~16:30</td>
							</tr>
							<tr>
								<td className="subject-col-number">6</td>
								<td className="subject-col-subject">화학</td>
								<td className="subject-col-section" colSpan={1}>산과 염기</td>
								<td className="subject-col-page" colSpan={1}>85쪽</td>
								<td className="subject-col-time">16:30~18:00</td>
							</tr>
							<tr>
								<td className="subject-col-number">7</td>
								<td className="subject-col-subject">물리</td>
								<td className="subject-col-section" colSpan={1}>운동과 에너지</td>
								<td className="subject-col-page" colSpan={1}>72쪽</td>
								<td className="subject-col-time">19:00~20:30</td>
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
								<td className="subject-col-time">09:00~10:30</td>
							</tr>
							<tr>
								<td className="subject-col-number">2</td>
								<td className="subject-col-subject">수학</td>
								<td className="subject-col-section" colSpan={1}>미적분 2단원</td>
								<td className="subject-col-page" colSpan={1}>25쪽</td>
								<td className="subject-col-time">10:30~12:00</td>
							</tr>
							<tr>
								<td className="subject-col-number">3</td>
								<td className="subject-col-subject">영어</td>
								<td className="subject-col-section" colSpan={1}>Lesson 5</td>
								<td className="subject-col-page" colSpan={1}>42쪽</td>
								<td className="subject-col-time">13:00~14:00</td>
							</tr>
							<tr>
								<td className="subject-col-number">4</td>
								<td className="subject-col-subject">생명과학</td>
								<td className="subject-col-section" colSpan={1}>3단원 세포</td>
								<td className="subject-col-page" colSpan={1}>58쪽</td>
								<td className="subject-col-time">14:00~15:30</td>
							</tr>
							<tr>
								<td className="subject-col-number">5</td>
								<td className="subject-col-subject">한국사</td>
								<td className="subject-col-section" colSpan={1}>조선시대</td>
								<td className="subject-col-page" colSpan={1}>120쪽</td>
								<td className="subject-col-time">15:30~16:30</td>
							</tr>
							<tr>
								<td className="subject-col-number">6</td>
								<td className="subject-col-subject">화학</td>
								<td className="subject-col-section" colSpan={1}>산과 염기</td>
								<td className="subject-col-page" colSpan={1}>85쪽</td>
								<td className="subject-col-time">16:30~18:00</td>
							</tr>
							<tr>
								<td className="subject-col-number">7</td>
								<td className="subject-col-subject">물리</td>
								<td className="subject-col-section" colSpan={1}>운동과 에너지</td>
								<td className="subject-col-page" colSpan={1}>72쪽</td>
								<td className="subject-col-time">19:00~20:30</td>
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
								<td className="subject-col-time">09:00~10:30</td>
							</tr>
							<tr>
								<td className="subject-col-number">2</td>
								<td className="subject-col-subject">수학</td>
								<td className="subject-col-section" colSpan={1}>미적분 2단원</td>
								<td className="subject-col-page" colSpan={1}>25쪽</td>
								<td className="subject-col-time">10:30~12:00</td>
							</tr>
							<tr>
								<td className="subject-col-number">3</td>
								<td className="subject-col-subject">영어</td>
								<td className="subject-col-section" colSpan={1}>Lesson 5</td>
								<td className="subject-col-page" colSpan={1}>42쪽</td>
								<td className="subject-col-time">13:00~14:00</td>
							</tr>
							<tr>
								<td className="subject-col-number">4</td>
								<td className="subject-col-subject">생명과학</td>
								<td className="subject-col-section" colSpan={1}>3단원 세포</td>
								<td className="subject-col-page" colSpan={1}>58쪽</td>
								<td className="subject-col-time">14:00~15:30</td>
							</tr>
							<tr>
								<td className="subject-col-number">5</td>
								<td className="subject-col-subject">한국사</td>
								<td className="subject-col-section" colSpan={1}>조선시대</td>
								<td className="subject-col-page" colSpan={1}>120쪽</td>
								<td className="subject-col-time">15:30~16:30</td>
							</tr>
							<tr>
								<td className="subject-col-number">6</td>
								<td className="subject-col-subject">화학</td>
								<td className="subject-col-section" colSpan={1}>산과 염기</td>
								<td className="subject-col-page" colSpan={1}>85쪽</td>
								<td className="subject-col-time">16:30~18:00</td>
							</tr>
							<tr>
								<td className="subject-col-number">7</td>
								<td className="subject-col-subject">물리</td>
								<td className="subject-col-section" colSpan={1}>운동과 에너지</td>
								<td className="subject-col-page" colSpan={1}>72쪽</td>
								<td className="subject-col-time">19:00~20:30</td>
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
								<td className="subject-col-time">09:00~10:30</td>
							</tr>
							<tr>
								<td className="subject-col-number">2</td>
								<td className="subject-col-subject">수학</td>
								<td className="subject-col-section" colSpan={1}>미적분 2단원</td>
								<td className="subject-col-page" colSpan={1}>25쪽</td>
								<td className="subject-col-time">10:30~12:00</td>
							</tr>
							<tr>
								<td className="subject-col-number">3</td>
								<td className="subject-col-subject">영어</td>
								<td className="subject-col-section" colSpan={1}>Lesson 5</td>
								<td className="subject-col-page" colSpan={1}>42쪽</td>
								<td className="subject-col-time">13:00~14:00</td>
							</tr>
							<tr>
								<td className="subject-col-number">4</td>
								<td className="subject-col-subject">생명과학</td>
								<td className="subject-col-section" colSpan={1}>3단원 세포</td>
								<td className="subject-col-page" colSpan={1}>58쪽</td>
								<td className="subject-col-time">14:00~15:30</td>
							</tr>
							<tr>
								<td className="subject-col-number">5</td>
								<td className="subject-col-subject">한국사</td>
								<td className="subject-col-section" colSpan={1}>조선시대</td>
								<td className="subject-col-page" colSpan={1}>120쪽</td>
								<td className="subject-col-time">15:30~16:30</td>
							</tr>
							<tr>
								<td className="subject-col-number">6</td>
								<td className="subject-col-subject">화학</td>
								<td className="subject-col-section" colSpan={1}>산과 염기</td>
								<td className="subject-col-page" colSpan={1}>85쪽</td>
								<td className="subject-col-time">16:30~18:00</td>
							</tr>
							<tr>
								<td className="subject-col-number">7</td>
								<td className="subject-col-subject">물리</td>
								<td className="subject-col-section" colSpan={1}>운동과 에너지</td>
								<td className="subject-col-page" colSpan={1}>72쪽</td>
								<td className="subject-col-time">19:00~20:30</td>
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
								<td className="subject-col-time">09:00~10:30</td>
							</tr>
							<tr>
								<td className="subject-col-number">2</td>
								<td className="subject-col-subject">수학</td>
								<td className="subject-col-section" colSpan={1}>미적분 2단원</td>
								<td className="subject-col-page" colSpan={1}>25쪽</td>
								<td className="subject-col-time">10:30~12:00</td>
							</tr>
							<tr>
								<td className="subject-col-number">3</td>
								<td className="subject-col-subject">영어</td>
								<td className="subject-col-section" colSpan={1}>Lesson 5</td>
								<td className="subject-col-page" colSpan={1}>42쪽</td>
								<td className="subject-col-time">13:00~14:00</td>
							</tr>
							<tr>
								<td className="subject-col-number">4</td>
								<td className="subject-col-subject">생명과학</td>
								<td className="subject-col-section" colSpan={1}>3단원 세포</td>
								<td className="subject-col-page" colSpan={1}>58쪽</td>
								<td className="subject-col-time">14:00~15:30</td>
							</tr>
							<tr>
								<td className="subject-col-number">5</td>
								<td className="subject-col-subject">한국사</td>
								<td className="subject-col-section" colSpan={1}>조선시대</td>
								<td className="subject-col-page" colSpan={1}>120쪽</td>
								<td className="subject-col-time">15:30~16:30</td>
							</tr>
							<tr>
								<td className="subject-col-number">6</td>
								<td className="subject-col-subject">화학</td>
								<td className="subject-col-section" colSpan={1}>산과 염기</td>
								<td className="subject-col-page" colSpan={1}>85쪽</td>
								<td className="subject-col-time">16:30~18:00</td>
							</tr>
							<tr>
								<td className="subject-col-number">7</td>
								<td className="subject-col-subject">물리</td>
								<td className="subject-col-section" colSpan={1}>운동과 에너지</td>
								<td className="subject-col-page" colSpan={1}>72쪽</td>
								<td className="subject-col-time">19:00~20:30</td>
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
								<td className="subject-col-time">09:00~10:30</td>
							</tr>
							<tr>
								<td className="subject-col-number">2</td>
								<td className="subject-col-subject">수학</td>
								<td className="subject-col-section" colSpan={1}>미적분 2단원</td>
								<td className="subject-col-page" colSpan={1}>25쪽</td>
								<td className="subject-col-time">10:30~12:00</td>
							</tr>
							<tr>
								<td className="subject-col-number">3</td>
								<td className="subject-col-subject">영어</td>
								<td className="subject-col-section" colSpan={1}>Lesson 5</td>
								<td className="subject-col-page" colSpan={1}>42쪽</td>
								<td className="subject-col-time">13:00~14:00</td>
							</tr>
							<tr>
								<td className="subject-col-number">4</td>
								<td className="subject-col-subject">생명과학</td>
								<td className="subject-col-section" colSpan={1}>3단원 세포</td>
								<td className="subject-col-page" colSpan={1}>58쪽</td>
								<td className="subject-col-time">14:00~15:30</td>
							</tr>
							<tr>
								<td className="subject-col-number">5</td>
								<td className="subject-col-subject">한국사</td>
								<td className="subject-col-section" colSpan={1}>조선시대</td>
								<td className="subject-col-page" colSpan={1}>120쪽</td>
								<td className="subject-col-time">15:30~16:30</td>
							</tr>
							<tr>
								<td className="subject-col-number">6</td>
								<td className="subject-col-subject">화학</td>
								<td className="subject-col-section" colSpan={1}>산과 염기</td>
								<td className="subject-col-page" colSpan={1}>85쪽</td>
								<td className="subject-col-time">16:30~18:00</td>
							</tr>
							<tr>
								<td className="subject-col-number">7</td>
								<td className="subject-col-subject">물리</td>
								<td className="subject-col-section" colSpan={1}>운동과 에너지</td>
								<td className="subject-col-page" colSpan={1}>72쪽</td>
								<td className="subject-col-time">19:00~20:30</td>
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
								<td className="subject-col-time">09:00~10:30</td>
							</tr>
							<tr>
								<td className="subject-col-number">2</td>
								<td className="subject-col-subject">수학</td>
								<td className="subject-col-section" colSpan={1}>미적분 2단원</td>
								<td className="subject-col-page" colSpan={1}>25쪽</td>
								<td className="subject-col-time">10:30~12:00</td>
							</tr>
							<tr>
								<td className="subject-col-number">3</td>
								<td className="subject-col-subject">영어</td>
								<td className="subject-col-section" colSpan={1}>Lesson 5</td>
								<td className="subject-col-page" colSpan={1}>42쪽</td>
								<td className="subject-col-time">13:00~14:00</td>
							</tr>
							<tr>
								<td className="subject-col-number">4</td>
								<td className="subject-col-subject">생명과학</td>
								<td className="subject-col-section" colSpan={1}>3단원 세포</td>
								<td className="subject-col-page" colSpan={1}>58쪽</td>
								<td className="subject-col-time">14:00~15:30</td>
							</tr>
							<tr>
								<td className="subject-col-number">5</td>
								<td className="subject-col-subject">한국사</td>
								<td className="subject-col-section" colSpan={1}>조선시대</td>
								<td className="subject-col-page" colSpan={1}>120쪽</td>
								<td className="subject-col-time">15:30~16:30</td>
							</tr>
							<tr>
								<td className="subject-col-number">6</td>
								<td className="subject-col-subject">화학</td>
								<td className="subject-col-section" colSpan={1}>산과 염기</td>
								<td className="subject-col-page" colSpan={1}>85쪽</td>
								<td className="subject-col-time">16:30~18:00</td>
							</tr>
							<tr>
								<td className="subject-col-number">7</td>
								<td className="subject-col-subject">물리</td>
								<td className="subject-col-section" colSpan={1}>운동과 에너지</td>
								<td className="subject-col-page" colSpan={1}>72쪽</td>
								<td className="subject-col-time">19:00~20:30</td>
							</tr>
						</tbody>
					</table>
				</div>
			</div>


		</div>
	);
}
