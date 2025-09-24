'use client';

import type { DayOfWeek } from '@/types/time-management';

interface TimeSlot {
	id: string;
	day: DayOfWeek;
	startTime: string;
	endTime: string;
	activity: string;
	isFixed: boolean;
}

interface WeeklyTimeSummaryProps {
	timeSlots: TimeSlot[];
	currentView?: string;
}

export default function WeeklyTimeSummary({ timeSlots, currentView }: WeeklyTimeSummaryProps) {
	// 주간 뷰가 아니면 숨김
	if (currentView === 'dayGridMonth') {
		return null;
	}

	const days: DayOfWeek[] = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
	const dayLabels = ['월', '화', '수', '목', '금', '토', '일'];

	// TODO: 시간 계산 로직 구현 예정
	const getSummaryForDay = (day: DayOfWeek) => {
		return {
			fixed: 0,      // 고정시간 (분)
			available: 0,  // 가용시간 (분)
			net: 0         // 순공시간 (분)
		};
	};

	return (
		<div className="mt-2 border-t border-gray-200">
			{/* 헤더 행 */}
			<div className="grid grid-cols-7 gap-px bg-gray-200 text-xs font-medium text-gray-600">
				{dayLabels.map((label, index) => (
					<div key={index} className="bg-white p-2 text-center">
						{label}
					</div>
				))}
			</div>

			{/* 고정시간 행 */}
			<div className="grid grid-cols-7 gap-px bg-gray-200">
				{days.map((day) => {
					const summary = getSummaryForDay(day);
					return (
						<div key={`fixed-${day}`} className="bg-red-50 p-2 text-center text-xs">
							<div className="text-red-700 font-medium">고정</div>
							<div className="text-red-600">{summary.fixed}분</div>
						</div>
					);
				})}
			</div>

			{/* 가용시간 행 */}
			<div className="grid grid-cols-7 gap-px bg-gray-200">
				{days.map((day) => {
					const summary = getSummaryForDay(day);
					return (
						<div key={`available-${day}`} className="bg-blue-50 p-2 text-center text-xs">
							<div className="text-blue-700 font-medium">가용</div>
							<div className="text-blue-600">{summary.available}분</div>
						</div>
					);
				})}
			</div>

			{/* 순공시간 행 */}
			<div className="grid grid-cols-7 gap-px bg-gray-200">
				{days.map((day) => {
					const summary = getSummaryForDay(day);
					return (
						<div key={`net-${day}`} className="bg-green-50 p-2 text-center text-xs">
							<div className="text-green-700 font-medium">순공</div>
							<div className="text-green-600">{summary.net}분</div>
						</div>
					);
				})}
			</div>
		</div>
	);
}