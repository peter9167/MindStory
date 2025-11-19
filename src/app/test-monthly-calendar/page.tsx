'use client';

import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';

export default function TestMonthlyCalendar() {
  // 테스트용 이벤트 데이터 - 토요일에 여러 개 추가
  const events = [
    // 11월 1일 (금요일) - 3개
    { id: '1', title: '국어', date: '2025-11-01', backgroundColor: '#16a34a', borderColor: '#15803d' },
    { id: '2', title: '수학', date: '2025-11-01', backgroundColor: '#16a34a', borderColor: '#15803d' },
    { id: '3', title: '영어', date: '2025-11-01', backgroundColor: '#16a34a', borderColor: '#15803d' },

    // 11월 8일 (토요일) - 5개 (토요일 테스트)
    { id: '4', title: '국어', date: '2025-11-08', backgroundColor: '#16a34a', borderColor: '#15803d' },
    { id: '5', title: '수학', date: '2025-11-08', backgroundColor: '#16a34a', borderColor: '#15803d' },
    { id: '6', title: '영어', date: '2025-11-08', backgroundColor: '#16a34a', borderColor: '#15803d' },
    { id: '7', title: '사회', date: '2025-11-08', backgroundColor: '#16a34a', borderColor: '#15803d' },
    { id: '8', title: '과학', date: '2025-11-08', backgroundColor: '#16a34a', borderColor: '#15803d' },

    // 11월 15일 (토요일) - 4개
    { id: '9', title: '국어', date: '2025-11-15', backgroundColor: '#16a34a', borderColor: '#15803d' },
    { id: '10', title: '수학', date: '2025-11-15', backgroundColor: '#16a34a', borderColor: '#15803d' },
    { id: '11', title: '영어', date: '2025-11-15', backgroundColor: '#16a34a', borderColor: '#15803d' },
    { id: '12', title: '사회', date: '2025-11-15', backgroundColor: '#16a34a', borderColor: '#15803d' },

    // 11월 22일 (토요일) - 6개
    { id: '13', title: '국어', date: '2025-11-22', backgroundColor: '#16a34a', borderColor: '#15803d' },
    { id: '14', title: '수학', date: '2025-11-22', backgroundColor: '#16a34a', borderColor: '#15803d' },
    { id: '15', title: '영어', date: '2025-11-22', backgroundColor: '#16a34a', borderColor: '#15803d' },
    { id: '16', title: '사회', date: '2025-11-22', backgroundColor: '#16a34a', borderColor: '#15803d' },
    { id: '17', title: '과학', date: '2025-11-22', backgroundColor: '#16a34a', borderColor: '#15803d' },
    { id: '18', title: '역사', date: '2025-11-22', backgroundColor: '#16a34a', borderColor: '#15803d' },
  ];

  return (
    <div className="container mx-auto p-8">
      <h1 className="text-2xl font-bold mb-4">월간 달력 토요일 테스트</h1>
      <p className="text-gray-600 mb-6">
        토요일(8일, 15일, 22일)에 많은 이벤트가 있을 때 셀 너비와 overflow가 제대로 작동하는지 확인
      </p>

      <div className="fullcalendar-container px-2 sm:px-4">
        <FullCalendar
          plugins={[dayGridPlugin, interactionPlugin]}
          initialView="dayGridMonth"
          initialDate="2025-11-01"
          events={events}
          locale="ko"
          firstDay={0}
          height="auto"
          contentHeight="auto"
          expandRows={true}
          headerToolbar={{
            left: 'prev,next',
            center: 'title',
            right: 'dayGridMonth',
          }}
          buttonText={{
            dayGridMonth: '월간',
          }}
          eventDisplay="block"
          dayMaxEvents={3}
          moreLinkText="개 더 보기"
          dayHeaderFormat={{ weekday: 'short' }}
          titleFormat={{ year: 'numeric', month: 'short' }}
          eventContent={(arg) => {
            return (
              <div className="px-1 py-0.5 text-xs">
                <div className="font-semibold truncate">{arg.event.title}</div>
              </div>
            );
          }}
        />
      </div>

      <div className="mt-8 p-4 bg-yellow-50 border border-yellow-200 rounded">
        <h2 className="font-bold mb-2">체크 포인트:</h2>
        <ul className="list-disc list-inside space-y-1 text-sm">
          <li>토요일(8일, 15일, 22일) 셀의 너비가 다른 요일과 동일한가?</li>
          <li>날짜 숫자(1일, 8일, 15일 등)가 셀에 딱 붙지 않고 여유 공간이 있는가?</li>
          <li>"개 더 보기" 링크가 셀 밖으로 넘어가는가? (overflow: visible 테스트)</li>
          <li>모든 요일의 컬럼 너비가 균등한가?</li>
        </ul>
      </div>
    </div>
  );
}
