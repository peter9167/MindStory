'use client';

import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { useCallback, useEffect, useState, useRef } from 'react';
import { toast } from 'sonner';
import type { DayOfWeek } from '@/types/time-management';

// FullCalendar 이벤트 인터페이스
interface CalendarEvent {
	id: string;
	title: string;
	start: string;
	end: string;
	allDay?: boolean;
	editable?: boolean;
	startEditable?: boolean;
	durationEditable?: boolean;
	backgroundColor: string;
	borderColor: string;
	textColor: string;
	extendedProps: {
		timeSlotId: string;
		isFixed: boolean;
		activity: string;
		dayOfWeek: string;
	};
}

// TimeSlot 타입 (간단한 버전)
interface TimeSlot {
	id: string;
	day: DayOfWeek;
	startTime: string;
	endTime: string;
	activity: string;
	isFixed: boolean;
}

// 색상 테마
const EVENT_COLORS = {
	fixed: {
		backgroundColor: '#fef2f2',
		borderColor: '#ef4444',
		textColor: '#991b1b'
	},
	available: {
		backgroundColor: '#eff6ff',
		borderColor: '#3b82f6',
		textColor: '#1e40af'
	}
};

interface TimeSlotCalendarProps {
	timeSlots: TimeSlot[];
	isEditMode: boolean;
	onUpdateTimeSlot: (id: string, updates: Partial<TimeSlot>) => void;
	onDeleteTimeSlot: (id: string) => void;
	onAddTimeSlot: (startTime: string, endTime: string, day: DayOfWeek, timeType: 'fixed' | 'available', activity: string) => void;
}

export default function TimeSlotCalendar({
	timeSlots,
	isEditMode,
	onUpdateTimeSlot,
	onDeleteTimeSlot,
	onAddTimeSlot
}: TimeSlotCalendarProps) {
	const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([]);
	const calendarRef = useRef<any>(null);

	// 이번 주의 월요일 날짜를 구하는 함수
	const getThisWeekMonday = useCallback(() => {
		const today = new Date();
		const dayOfWeek = today.getDay();
		const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
		const monday = new Date(today);
		monday.setDate(today.getDate() + mondayOffset);
		return monday;
	}, []);

	// TimeSlot 데이터를 CalendarEvent로 변환하는 함수
	const convertTimeSlotsToCalendarEvents = useCallback((timeSlots: TimeSlot[], currentView?: string): CalendarEvent[] => {
		const events: CalendarEvent[] = [];
		const mondayDate = getThisWeekMonday();

		const dayMapping: { [key in DayOfWeek]: number } = {
			'MONDAY': 0,
			'TUESDAY': 1,
			'WEDNESDAY': 2,
			'THURSDAY': 3,
			'FRIDAY': 4,
			'SATURDAY': 5,
			'SUNDAY': 6
		};

		const isMonthView = currentView === 'dayGridMonth';

		timeSlots.forEach(slot => {
			if (!slot.activity || slot.activity.trim() === '') return;

			const dayOffset = dayMapping[slot.day];
			const eventDate = new Date(mondayDate);
			eventDate.setDate(mondayDate.getDate() + dayOffset);

			const dateStr = eventDate.toISOString().split('T')[0];
			const colorTheme = slot.isFixed ? EVENT_COLORS.fixed : EVENT_COLORS.available;

			let event: CalendarEvent;

			if (isMonthView) {
				// 월간 뷰에서는 allDay 이벤트로 생성 (리사이징 최적화)
				event = {
					id: `${slot.id}-${slot.day}`,
					title: `${slot.activity} (${slot.startTime}-${slot.endTime})`,
					start: dateStr,
					allDay: true,
					editable: true,
					startEditable: true,
					durationEditable: true,
					backgroundColor: colorTheme.backgroundColor,
					borderColor: colorTheme.borderColor,
					textColor: colorTheme.textColor,
					extendedProps: {
						timeSlotId: slot.id,
						isFixed: slot.isFixed,
						activity: slot.activity,
						dayOfWeek: slot.day,
						originalStartTime: slot.startTime,
						originalEndTime: slot.endTime
					}
				};
			} else {
				// 주간 뷰에서는 시간 기반 이벤트
				const startDateTime = `${dateStr}T${slot.startTime}:00`;
				const endDateTime = `${dateStr}T${slot.endTime}:00`;

				event = {
					id: `${slot.id}-${slot.day}`,
					title: slot.activity,
					start: startDateTime,
					end: endDateTime,
					editable: true,
					startEditable: true,
					durationEditable: true,
					backgroundColor: colorTheme.backgroundColor,
					borderColor: colorTheme.borderColor,
					textColor: colorTheme.textColor,
					extendedProps: {
						timeSlotId: slot.id,
						isFixed: slot.isFixed,
						activity: slot.activity,
						dayOfWeek: slot.day
					}
				};
			}

			events.push(event);
		});

		return events;
	}, [getThisWeekMonday]);

	// 현재 뷰 상태 추가
	const [currentView, setCurrentView] = useState('timeGridWeek');

	// TimeSlot 데이터가 변경될 때마다 calendarEvents 업데이트
	useEffect(() => {
		const newCalendarEvents = convertTimeSlotsToCalendarEvents(timeSlots, currentView);
		setCalendarEvents(newCalendarEvents);
	}, [timeSlots, currentView, convertTimeSlotsToCalendarEvents]);

	// FullCalendar 그리드에 Summary 행들을 추가하는 함수
	const addSummaryRowsToCalendar = useCallback(() => {
		if (!calendarRef.current || currentView === 'dayGridMonth') return;

		const calendarApi = calendarRef.current.getApi();
		const calendarEl = calendarApi.el;

		// 기존 summary 행들 제거
		const existingSummary = calendarEl.querySelector('.custom-summary-rows');
		if (existingSummary) {
			existingSummary.remove();
		}

		// 시간 그리드 컨테이너 찾기
		const timeGridContainer = calendarEl.querySelector('.fc-timegrid-body');
		if (!timeGridContainer) return;

		// Summary 행들을 담을 컨테이너 생성
		const summaryContainer = document.createElement('div');
		summaryContainer.className = 'custom-summary-rows';
		summaryContainer.style.cssText = `
			display: grid;
			grid-template-columns: auto 1fr;
			border-top: 1px solid #e5e7eb;
			background: white;
		`;

		// 시간 라벨 컬럼 (왼쪽)
		const timeLabelsContainer = document.createElement('div');
		timeLabelsContainer.className = 'summary-time-labels';
		timeLabelsContainer.style.cssText = `
			display: flex;
			flex-direction: column;
			width: 50px;
			border-right: 1px solid #e5e7eb;
		`;

		// 각 행의 라벨 생성
		['고정시간', '가용시간', '순공시간'].forEach((label, index) => {
			const labelDiv = document.createElement('div');
			labelDiv.textContent = label;
			labelDiv.style.cssText = `
				height: 40px;
				display: flex;
				align-items: center;
				justify-content: center;
				font-size: 12px;
				font-weight: 600;
				color: #374151;
				border-bottom: ${index < 2 ? '1px solid #e5e7eb' : 'none'};
				background: #f9fafb;
			`;
			timeLabelsContainer.appendChild(labelDiv);
		});

		// 요일 데이터 컨테이너 (오른쪽)
		const dataContainer = document.createElement('div');
		dataContainer.className = 'summary-data-container';
		dataContainer.style.cssText = `
			display: grid;
			grid-template-rows: repeat(3, 40px);
		`;

		// 각 행 생성
		['fixed', 'available', 'net'].forEach((type, rowIndex) => {
			const rowDiv = document.createElement('div');
			rowDiv.style.cssText = `
				display: grid;
				grid-template-columns: repeat(7, 1fr);
				border-bottom: ${rowIndex < 2 ? '1px solid #e5e7eb' : 'none'};
			`;

			// 요일별 셀 생성
			const days: DayOfWeek[] = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
			days.forEach((day, dayIndex) => {
				const cellDiv = document.createElement('div');
				cellDiv.style.cssText = `
					display: flex;
					align-items: center;
					justify-content: center;
					font-size: 12px;
					border-right: ${dayIndex < 6 ? '1px solid #e5e7eb' : 'none'};
					color: ${type === 'fixed' ? '#dc2626' : type === 'available' ? '#2563eb' : '#16a34a'};
					background: ${type === 'fixed' ? '#fef2f2' : type === 'available' ? '#eff6ff' : '#f0fdf4'};
				`;
				cellDiv.textContent = '0분'; // TODO: 실제 계산 로직
				rowDiv.appendChild(cellDiv);
			});

			dataContainer.appendChild(rowDiv);
		});

		summaryContainer.appendChild(timeLabelsContainer);
		summaryContainer.appendChild(dataContainer);

		// 시간 그리드 하단에 추가
		timeGridContainer.appendChild(summaryContainer);
	}, [currentView, timeSlots]);

	// Summary 행들을 업데이트
	useEffect(() => {
		const timer = setTimeout(() => addSummaryRowsToCalendar(), 100);
		return () => clearTimeout(timer);
	}, [addSummaryRowsToCalendar]);

	return (
		<div className="time-calendar-wrapper">
			<FullCalendar
				ref={calendarRef}
				plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
				initialView="timeGridWeek"
				headerToolbar={{
					left: 'prev,next today',
					center: 'title',
					right: 'dayGridMonth,timeGridWeek'
				}}
				height="auto"
				slotMinTime="06:00:00"
				slotMaxTime="24:00:00"
				allDaySlot={false}
				selectable={true}
				editable={isEditMode}
				events={calendarEvents}
				viewDidMount={(info) => {
					setCurrentView(info.view.type);
					// 뷰가 마운트된 후 Summary 행들 추가
					setTimeout(() => addSummaryRowsToCalendar(), 100);
				}}
				eventResize={(info) => {
					if (isEditMode) {
						const { timeSlotId, activity, isFixed, originalStartTime, originalEndTime } = info.event.extendedProps;
						const newStartDate = new Date(info.event.start);
						const newEndDate = new Date(info.event.end);

						// 월간 뷰에서 multi-day resize 처리
						const currentView = calendarRef.current?.getApi().view.type;
						if (currentView === 'dayGridMonth') {
							// 날짜 범위 계산
							const dayOfWeekMapping: DayOfWeek[] = [
								'SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY',
								'THURSDAY', 'FRIDAY', 'SATURDAY'
							];

							// 원본 시간 정보 사용
							const startTime = originalStartTime || '09:00';
							const endTime = originalEndTime || '18:00';

							// 기존 이벤트는 수정하고, 추가 날짜에는 새 이벤트 생성
							const currentDate = new Date(newStartDate);
							let isFirstDay = true;

							while (currentDate < newEndDate) {
								const dayOfWeek = dayOfWeekMapping[currentDate.getDay()];

								if (isFirstDay) {
									// 첫 번째 날은 기존 이벤트 수정
									onUpdateTimeSlot(timeSlotId, {
										day: dayOfWeek,
										startTime,
										endTime
									});
									isFirstDay = false;
								} else {
									// 추가 날짜에는 새 이벤트 생성
									onAddTimeSlot(
										startTime,
										endTime,
										dayOfWeek,
										isFixed ? 'fixed' : 'available',
										activity
									);
								}

								currentDate.setDate(currentDate.getDate() + 1);
							}

							const dayCount = Math.ceil((newEndDate.getTime() - newStartDate.getTime()) / (1000 * 60 * 60 * 24));
							toast.success(`이벤트가 ${dayCount}일로 확장되었습니다.`);
						} else {
							// 주간 뷰에서는 시간 변경
							const startTime = newStartDate.toTimeString().substring(0, 5);
							const endTime = newEndDate.toTimeString().substring(0, 5);
							const dayOfWeekMapping: DayOfWeek[] = [
								'SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY',
								'THURSDAY', 'FRIDAY', 'SATURDAY'
							];
							const dayOfWeek = dayOfWeekMapping[newStartDate.getDay()];

							onUpdateTimeSlot(timeSlotId, {
								day: dayOfWeek,
								startTime,
								endTime
							});

							toast.success('시간이 변경되었습니다.');
						}
					}
				}}
				eventDrop={(info) => {
					if (isEditMode) {
						const { timeSlotId } = info.event.extendedProps;
						const newStartDate = new Date(info.event.start);
						const newEndDate = new Date(info.event.end);

						// 새로운 요일 계산
						const dayOfWeekMapping: DayOfWeek[] = [
							'SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY',
							'THURSDAY', 'FRIDAY', 'SATURDAY'
						];
						const dayOfWeek = dayOfWeekMapping[newStartDate.getDay()];

						// 시간 계산
						const startTime = newStartDate.toTimeString().substring(0, 5);
						const endTime = newEndDate.toTimeString().substring(0, 5);

						onUpdateTimeSlot(timeSlotId, {
							day: dayOfWeek,
							startTime,
							endTime
						});

						toast.success('시간 슬롯이 이동되었습니다.');
					}
				}}
				eventClick={(info) => {
					if (isEditMode) {
						const { timeSlotId, activity } = info.event.extendedProps;

						// Shift + 클릭이면 바로 삭제
						if (info.jsEvent.shiftKey) {
							if (confirm('이 시간 슬롯을 삭제하시겠습니까?')) {
								onDeleteTimeSlot(timeSlotId);
								toast.success('시간 슬롯이 삭제되었습니다.');
							}
							return;
						}

						// 일반 클릭이면 수정
						const newActivity = prompt('활동 내용을 수정하세요:\n\n💡 팁: 빈 문자열로 입력하면 삭제됩니다.\n💡 팁: Shift + 클릭으로 바로 삭제할 수 있습니다.', activity);

						if (newActivity !== null) {
							if (newActivity.trim() === '') {
								onDeleteTimeSlot(timeSlotId);
								toast.success('시간 슬롯이 삭제되었습니다.');
							} else {
								onUpdateTimeSlot(timeSlotId, { activity: newActivity.trim() });
								toast.success('시간 슬롯이 수정되었습니다.');
							}
						}
					}
				}}
				select={(info) => {
					if (isEditMode) {
						// 월간 뷰에서는 주간 뷰로 이동
						const currentView = calendarRef.current?.getApi().view.type;
						if (currentView === 'dayGridMonth') {
							toast.info('시간 추가는 주간 뷰에서만 가능합니다. 주간 뷰로 이동합니다.');
							calendarRef.current?.getApi().changeView('timeGridWeek', info.start);
							return;
						}

						const startDate = new Date(info.start);
						const endDate = new Date(info.end);

						// 날짜를 DayOfWeek enum으로 변환
						const dayOfWeekNum = startDate.getDay();
						const dayOfWeekMapping: DayOfWeek[] = [
							'SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY',
							'THURSDAY', 'FRIDAY', 'SATURDAY'
						];
						const dayOfWeek = dayOfWeekMapping[dayOfWeekNum];

						// 시간 문자열 생성
						const startTime = startDate.toTimeString().substring(0, 5);
						const endTime = endDate.toTimeString().substring(0, 5);

						// 활동 내용 입력받기
						const activity = prompt('새로운 활동 내용을 입력하세요:');

						if (activity && activity.trim() !== '') {
							const isFixed = confirm('고정 시간으로 설정하시겠습니까?\n(취소하면 가용 시간으로 설정됩니다)');

							onAddTimeSlot(
								startTime,
								endTime,
								dayOfWeek,
								isFixed ? 'fixed' : 'available',
								activity.trim()
							);
						}
					}
				}}
			/>
		</div>
	);
}