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
	end?: string;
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
		originalStartTime: string;
		originalEndTime: string;
	};
}

// TimeSlot 타입 (실제 DB 스키마 반영)
interface TimeSlot {
	id: string;
	fixedScheduleId: string;
	day: DayOfWeek;
	startTime: string;
	endTime: string;
	activity: string;
	isFixed: boolean;
	netStudyDuration?: number; // 순공 시간 (분 단위)
	scheduleStartDate: Date;
	scheduleEndDate: Date;
	fixedScheduleSettings?: {
		startDate: Date;
		endDate: Date;
	};
}

// 요일 매핑 상수들
const DAY_OF_WEEK_MAPPING: DayOfWeek[] = [
	'SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY',
	'THURSDAY', 'FRIDAY', 'SATURDAY'
];

const DAY_TO_NUMBER_MAPPING: { [key in DayOfWeek]: number } = {
	'SUNDAY': 0,
	'MONDAY': 1,
	'TUESDAY': 2,
	'WEDNESDAY': 3,
	'THURSDAY': 4,
	'FRIDAY': 5,
	'SATURDAY': 6,
};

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
	onAddTimeSlot: (startTime: string, endTime: string, day: DayOfWeek, timeType: 'fixed' | 'available', activity: string, selectedDate?: Date) => void;
	onDateSelect?: (date: Date) => void;
}

export default function TimeSlotCalendar({
	timeSlots,
	isEditMode,
	onUpdateTimeSlot,
	onDeleteTimeSlot,
	onAddTimeSlot,
	onDateSelect
}: TimeSlotCalendarProps) {
	const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([]);
	const calendarRef = useRef<FullCalendar>(null);

	// 현재 뷰 날짜 기준으로 해당 주의 일요일 날짜를 구하는 함수 (시간대 문제 수정)
	const getViewWeekSunday = useCallback((viewDate: Date) => {
		// 시간대 문제를 피하기 위해 로컬 날짜 기준으로 계산
		const year = viewDate.getFullYear();
		const month = viewDate.getMonth();
		const date = viewDate.getDate();

		// 로컬 시간대로 새 Date 객체 생성
		const baseDate = new Date(year, month, date);
		const dayOfWeek = baseDate.getDay();
		const sundayOffset = -dayOfWeek;
		const sunday = new Date(baseDate);
		sunday.setDate(baseDate.getDate() + sundayOffset);

		return sunday;
	}, []);

	const [currentViewDate, setCurrentViewDate] = useState(new Date());

	// TimeSlot 데이터를 CalendarEvent로 변환하는 함수
	const convertTimeSlotsToCalendarEvents = useCallback((timeSlots: TimeSlot[], currentView?: string): CalendarEvent[] => {
		const events: CalendarEvent[] = [];
		const sundayDate = getViewWeekSunday(currentViewDate);

		// dayMapping을 상수로 사용
		const dayMapping = DAY_TO_NUMBER_MAPPING;

		const isMonthView = currentView === 'dayGridMonth';

		timeSlots.forEach((slot) => {
			// 본문 빈 값 체크.
			if (!slot.activity || slot.activity.trim() === '') return;
			console.log(slot)
			const scheduleStart = new Date(slot.scheduleStartDate);
			const scheduleEnd = new Date(slot.scheduleEndDate);
			const currentWeekStart = sundayDate;
			const currentWeekEnd = new Date(sundayDate);
			currentWeekEnd.setDate(sundayDate.getDate() + 6); // 토요일까지
			console.log(scheduleStart, scheduleEnd)

			// 현재 주가 스케줄 범위를 벗어나면 스킵
			if (currentWeekEnd < scheduleStart || currentWeekStart > scheduleEnd) {
				return; // 이 TimeSlot은 현재 주에 표시하지 않음
			}
			

			const dayOffset = dayMapping[slot.day];
			const eventDate = new Date(sundayDate);
			eventDate.setDate(sundayDate.getDate() + dayOffset);

			const year = eventDate.getFullYear();
			const month = String(eventDate.getMonth() + 1).padStart(2, '0'); // getMonth()는 0부터 시작하므로 +1
			const day = String(eventDate.getDate()).padStart(2, '0');
			const dateStr = `${year}-${month}-${day}`;
			const colorTheme = slot.isFixed ? EVENT_COLORS.fixed : EVENT_COLORS.available;

			let event: CalendarEvent;

			if (isMonthView) {
				// 월간 뷰에서는 allDay 이벤트로 생성 (리사이징 최적화)
				event = {
					id: `${slot.id}-${slot.day}`,
					title: `${slot.activity} (${slot.startTime}-${slot.endTime})`,
					start: dateStr,
					end: dateStr,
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
						dayOfWeek: slot.day,
						originalStartTime: slot.startTime,
						originalEndTime: slot.endTime
					}
				};
			}

			events.push(event);
		});

		return events;
	}, [getViewWeekSunday, currentViewDate]);

	// 현재 뷰 상태 추가
	const [currentView, setCurrentView] = useState('timeGridWeek');

	// TimeSlot 데이터가 변경될 때마다 calendarEvents 업데이트
	useEffect(() => {
		console.log(currentView)
		const newCalendarEvents = convertTimeSlotsToCalendarEvents(timeSlots, currentView);
		setCalendarEvents(newCalendarEvents);
	}, [timeSlots, currentView, currentViewDate, convertTimeSlotsToCalendarEvents]);

	// 시간 합계 계산 함수
	const calculateDayTotals = useCallback((day: DayOfWeek) => {
		const dayTimeSlots = timeSlots.filter(slot => slot.day === day);

		let fixedMinutes = 0;
		let availableMinutes = 0;
		let netStudyMinutes = 0;

		dayTimeSlots.forEach(slot => {
			// 기본 시간 계산 (startTime에서 endTime까지)
			const startTimeParts = slot.startTime.split(':').map(Number);
			const endTimeParts = slot.endTime.split(':').map(Number);

			if (startTimeParts.length !== 2 || endTimeParts.length !== 2 ||
				startTimeParts.some(isNaN) || endTimeParts.some(isNaN)) return;

			const [startHour, startMin] = startTimeParts as [number, number];
			const [endHour, endMin] = endTimeParts as [number, number];
			const duration = (endHour * 60 + endMin) - (startHour * 60 + startMin);

			if (slot.isFixed) {
				fixedMinutes += duration;
			} else {
				availableMinutes += duration;
			}

			// 순공 시간 합계 (netStudyDuration이 있는 경우만)
			if (slot.netStudyDuration) {
				netStudyMinutes += slot.netStudyDuration;
			}
		});

		return {
			fixed: Math.round(fixedMinutes),
			available: Math.round(availableMinutes),
			netStudy: Math.round(netStudyMinutes)
		};
	}, [timeSlots]);

	// FullCalendar 그리드에 Summary 행들을 추가하는 함수
	const addSummaryRowsToCalendar = useCallback(() => {
		if (!calendarRef.current || currentView === 'dayGridMonth') return;

		const calendarApi = calendarRef.current.getApi();
		const calendarEl = (calendarApi as any).el;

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
		['고정', '가용', '순공'].forEach((label, index) => {
			const labelDiv = document.createElement('div');
			labelDiv.textContent = label;
			labelDiv.style.cssText = `
				height: 40px;
				display: flex;
				align-items: center;
				justify-content: center;
				font-size: 14px;
				font-weight: 600;
				border-bottom: ${index < 2 ? '1px solid #e5e7eb' : 'none'};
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
		['fixed', 'available', 'netStudy'].forEach((type, rowIndex) => {
			const rowDiv = document.createElement('div');
			rowDiv.style.cssText = `
				display: grid;
				grid-template-columns: repeat(7, 1fr);
				border-bottom: ${rowIndex < 2 ? '1px solid #e5e7eb' : 'none'};
			`;

			// 요일별 셀 생성 (7개)
			DAY_OF_WEEK_MAPPING.forEach((dayOfWeek, dayIndex) => {
				const totals = calculateDayTotals(dayOfWeek);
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

				const minutes = type === 'fixed' ? totals.fixed : type === 'available' ? totals.available : totals.netStudy;
				const hours = Math.floor(minutes / 60);
				const mins = minutes % 60;

				if (hours > 0) {
					cellDiv.textContent = `${hours}h${mins > 0 ? ` ${mins}m` : ''}`;
				} else {
					cellDiv.textContent = `${mins}m`;
				}

				rowDiv.appendChild(cellDiv);
			});

			dataContainer.appendChild(rowDiv);
		});

		summaryContainer.appendChild(timeLabelsContainer);
		summaryContainer.appendChild(dataContainer);

		// 시간 그리드 하단에 추가
		timeGridContainer.appendChild(summaryContainer);
	}, [currentView, calculateDayTotals]);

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
				slotMaxTime="25:00:00"
				allDaySlot={false}
				selectable={true}
				editable={isEditMode}
				events={calendarEvents}
				viewDidMount={(info) => {
					setCurrentView(info.view.type);
					setCurrentViewDate(info.view.currentStart);
					setTimeout(() => addSummaryRowsToCalendar(), 100);
				}}
				datesSet={(dateInfo) => {
					setCurrentViewDate(dateInfo.start);
				}}
				eventResize={(info) => {
					if (isEditMode) {
						if (!info.event.start || !info.event.end) return;

						const { timeSlotId, activity, isFixed } = info.event.extendedProps;
						const newStartDate = new Date(info.event.start);
						const newEndDate = new Date(info.event.end);

						// 월간 뷰에서 multi-day resize 처리
						const currentView = calendarRef.current?.getApi().view.type;
						if (currentView === 'dayGridMonth') {
							// 날짜 범위 계산
							const dayOfWeekMapping = DAY_OF_WEEK_MAPPING;

							// 월간 뷰에서는 extendedProps에서 원본 시간 정보 가져오기
							const { originalStartTime, originalEndTime } = info.event.extendedProps;
							const startTime = originalStartTime;
							const endTime = originalEndTime;

							// 기존 이벤트는 수정하고, 추가 날짜에는 새 이벤트 생성
							const currentDate = new Date(newStartDate);
							let isFirstDay = true;

							while (currentDate < newEndDate) {
								const dayOfWeek = dayOfWeekMapping[currentDate.getDay()];

								if (isFirstDay && dayOfWeek) {
									// 첫 번째 날은 기존 이벤트 수정
									onUpdateTimeSlot(timeSlotId, {
										day: dayOfWeek,
										startTime,
										endTime
									});
									isFirstDay = false;
								} else if (dayOfWeek) {
									// 추가 날짜에는 새 이벤트 생성
									onAddTimeSlot(
										startTime,
										endTime,
										dayOfWeek,
										isFixed ? 'fixed' : 'available',
										activity,
										currentDate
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
							const dayOfWeekMapping = DAY_OF_WEEK_MAPPING;
							const dayOfWeek = dayOfWeekMapping[newStartDate.getDay()];

							if (dayOfWeek) {
								onUpdateTimeSlot(timeSlotId, {
									day: dayOfWeek,
									startTime,
									endTime
								});

								toast.success('시간이 변경되었습니다.');
							}
						}
					}
				}}
				eventDrop={(info) => {
					if (isEditMode) {
						if (!info.event.start || !info.event.end) return;

						const { timeSlotId } = info.event.extendedProps;
						const newStartDate = new Date(info.event.start);
						const newEndDate = new Date(info.event.end);

						// 새로운 요일 계산
						const dayOfWeekMapping = DAY_OF_WEEK_MAPPING;
						const dayOfWeek = dayOfWeekMapping[newStartDate.getDay()];

						// 시간 계산
						const startTime = newStartDate.toTimeString().substring(0, 5);
						const endTime = newEndDate.toTimeString().substring(0, 5);

						if (dayOfWeek) {
							onUpdateTimeSlot(timeSlotId, {
								day: dayOfWeek,
								startTime,
								endTime
							});

							toast.success('시간 슬롯이 이동되었습니다.');
						}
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
				dateClick={(info) => {
					// 날짜 선택 시 부모 컴포넌트에 알림
					if (onDateSelect) {
						onDateSelect(new Date(info.date));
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
						const dayOfWeekMapping = DAY_OF_WEEK_MAPPING;
						const dayOfWeek = dayOfWeekMapping[dayOfWeekNum];

						// dayOfWeek 유효성 검증
						if (!dayOfWeek) {
							toast.error('잘못된 요일입니다.');
							return;
						}

						// 시간 문자열 생성
						const startTime = startDate.toTimeString().substring(0, 5);
						const endTime = endDate.toTimeString().substring(0, 5);

						// 활동 내용 입력받기
						const activity = prompt('새로운 활동 내용을 입력하세요:');

						if (activity && activity.trim() !== '') {
							const isFixed = confirm('고정 시간으로 설정하시겠습니까?\n(취소하면 가용 시간으로 설정됩니다)');

							try {
								onAddTimeSlot(
									startTime,
									endTime,
									dayOfWeek,
									isFixed ? 'fixed' : 'available',
									activity.trim(),
									startDate
								);
							} catch {
								toast.error('시간 슬롯 추가 중 오류가 발생했습니다.');
							}
						}
					}
				}}
			/>
		</div>
	);
}