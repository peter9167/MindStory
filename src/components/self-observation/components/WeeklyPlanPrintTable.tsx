'use client';

import type { WeeklyPlan } from '@/types/monthly-plan';
import React from 'react';

interface WeeklyPlanPrintTableProps {
  weeklyPlans: WeeklyPlan[];
  weekStartDate: string;
  weekEndDate: string;
}

export default function WeeklyPlanPrintTable({
  weeklyPlans,
  weekStartDate,
  weekEndDate,
}: WeeklyPlanPrintTableProps) {
  // 주차 계산
  const weekTitle = React.useMemo(() => {
    const start = new Date(weekStartDate);
    const month = start.getMonth() + 1;
    const startDay = start.getDate();
    const weekNumber = Math.floor((startDay - 1) / 7) + 1;
    return `${month}월 ${weekNumber}주차`;
  }, [weekStartDate]);

  return (
    <div id="weekly-plan-print-area" className="print-container">
      <style jsx>{`
        @media print {
          @page {
            size: A4 landscape;
            margin: 10mm;
          }

          .print-container {
            width: 100%;
            height: 100%;
          }

          body {
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
        }

        .print-container {
          background: white;
          padding: 20px;
        }

        .print-title {
          text-align: center;
          font-size: 20px;
          font-weight: bold;
          margin-bottom: 20px;
          color: #000;
        }

        .print-table {
          width: 100%;
          border-collapse: collapse;
          border: 2px solid #000;
        }

        .print-table th,
        .print-table td {
          border: 1px solid #000;
          padding: 8px;
          text-align: center;
        }

        .print-table th {
          background-color: #f3f4f6;
          font-weight: 600;
          font-size: 14px;
        }

        .print-table td {
          font-size: 13px;
        }

        .print-table td.subject-col-number {
          width: 40px;
        }
    .print-table td.subject-col-time {
          width: 84px;
        }
    .print-table td.subject-col-subject {
          width: 81px;
        }
    .print-table td.subject-col-section {
          width: 121px;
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
      `}</style>

      <div className="print-title">{weekTitle} 주간 계획</div>

      {/* 표 A: 예습~미디어 */}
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
            <td className="subject-col-write" colSpan={1}>쪽</td>
            <td className="subject-col-time">시간</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
