'use client';

// DayOfWeek import 제거됨 - 날짜 기반으로 변경
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';
import FullCalendar from '@fullcalendar/react';
import timeGridPlugin from '@fullcalendar/timegrid';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import dayjs from '@/utils/dayjs';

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
		originalStartDateTime: string; // 원본 시간 정보 보존 (ISO string)
		originalEndDateTime: string;   // 원본 시간 정보 보존 (ISO string)
	};
}

// TimeSlot 타입 (실제 DB 스키마 반영)
interface TimeSlot {
	id: string;
	fixedScheduleId: string;
	startDateTime: Date;
	endDateTime: Date;
	activity: string;
	isFixed: boolean;
	netStudyTimeId?: string | null; // NetStudyTime 관계
	netStudyTime?: {
		date: Date;
		duration: number;
	} | null;
}

// 요일 매핑 상수들 (사용하지 않음 - 날짜 기반으로 변경됨)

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
	onAddTimeSlot: (startDateTime: Date, endDateTime: Date, timeType: 'fixed' | 'available', activity: string) => void;
	onDateSelect?: (date: Date) => void;
	// 순공시간 관련
	netStudyTimes?: Record<string, number>; // 날짜(YYYY-MM-DD) -> 분 단위 순공시간
	onUpdateNetStudyTime?: (date: string, duration: number) => void;
}

export default function TimeSlotCalendar({
	timeSlots,
	isEditMode,
	onUpdateTimeSlot,
	onDeleteTimeSlot,
	onAddTimeSlot,
	onDateSelect,
	netStudyTimes = {},
	onUpdateNetStudyTime
}: TimeSlotCalendarProps) {
	const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([]);
	const [currentView, setCurrentView] = useState<'timeGridWeek' | 'dayGridMonth'>('timeGridWeek');
	const calendarRef = useRef<FullCalendar>(null);

	// TimeSlot 데이터를 CalendarEvent로 변환하는 함수
	const convertTimeSlotsToCalendarEvents = useCallback((timeSlots: TimeSlot[], viewType: 'timeGridWeek' | 'dayGridMonth'): CalendarEvent[] => {
		const events: CalendarEvent[] = [];

		timeSlots.forEach((slot) => {
			// 본문 빈 값 체크.
			if (!slot.activity || slot.activity.trim() === '') return;

			// fullcalendar timeZone="local"이므로 그대로 사용
			const startDateTime = dayjs(slot.startDateTime);
			const endDateTime = dayjs(slot.endDateTime);

			const colorTheme = slot.isFixed ? EVENT_COLORS.fixed : EVENT_COLORS.available;

			// FullCalendar에 ISO string으로 전달 (timeZone 설정과 함께 사용)
			const event: CalendarEvent = {
				id: `${slot.id}`,
				title: `${slot.activity} (${startDateTime.format('HH:mm')}-${endDateTime.format('HH:mm')})`,
				start: startDateTime.toISOString(),
				end: endDateTime.toISOString(),
				allDay: viewType === 'dayGridMonth', // Month 뷰에서만 allDay로 설정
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
					originalStartDateTime: startDateTime.toISOString(), // 원본 시간 보존
					originalEndDateTime: endDateTime.toISOString()      // 원본 시간 보존
				}
			};

			events.push(event);
		});
		return events;
	}, []);

	// TimeSlot 데이터가 변경될 때마다 calendarEvents 업데이트
	useEffect(() => {
		const newCalendarEvents = convertTimeSlotsToCalendarEvents(timeSlots, currentView);
		setCalendarEvents(newCalendarEvents);
	}, [timeSlots, currentView, convertTimeSlotsToCalendarEvents]);

	// 특정 날짜의 시간 합계 계산 함수
	const calculateDateTotals = useCallback((date: Date) => {
		const dateStr = dayjs(date).format('YYYY-MM-DD');

		// 해당 날짜의 TimeSlot들 필터링
		const dateTimeSlots = timeSlots.filter(slot => {
			const slotDate = dayjs(slot.startDateTime).format('YYYY-MM-DD');
			return slotDate === dateStr;
		});

		let fixedMinutes = 0;
		let availableMinutes = 0;

		dateTimeSlots.forEach(slot => {
			const startDT = dayjs(slot.startDateTime);
			const endDT = dayjs(slot.endDateTime);
			const duration = endDT.diff(startDT, 'minute');

			if (slot.isFixed) {
				fixedMinutes += duration;
			} else {
				availableMinutes += duration;
			}
		});

		// 순공시간은 netStudyTimes에서 가져옴
		const netStudyMinutes = netStudyTimes[dateStr] || 0;

		return {
			fixed: Math.round(fixedMinutes),
			available: Math.round(availableMinutes),
			netStudy: Math.round(netStudyMinutes)
		};
	}, [timeSlots, netStudyTimes]);

	// FullCalendar 그리드에 Summary 행들을 추가하는 함수
	const addSummaryRowsToCalendar = useCallback(() => {
		if (!calendarRef.current) return;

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

		// 현재 보이는 주의 날짜들 가져오기
		const view = calendarApi.view;
		const startDate = dayjs(view.currentStart);
		const endDate = dayjs(view.currentEnd);
		const weekDates: Date[] = [];
		let currentDate = startDate;
		while (currentDate.isBefore(endDate, 'day')) {
			weekDates.push(currentDate.toDate());
			currentDate = currentDate.add(1, 'day');
		}

		// Summary 행들을 담을 컨테이너 생성
		const summaryContainer = document.createElement('div');
		summaryContainer.className = 'custom-summary-rows';
		summaryContainer.style.cssText = `
			display: grid;
			grid-template-columns: auto 1fr;
			border-top: 1px solid #e5e7eb;
			background: white;
			position: relative;
			z-index: 10;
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

			// 날짜별 셀 생성 (7개)
			weekDates.forEach((date, dayIndex) => {
				const totals = calculateDateTotals(date);
				const dateStr = dayjs(date).format('YYYY-MM-DD');
				const cellDiv = document.createElement('div');
				cellDiv.style.cssText = `
					display: flex;
					align-items: center;
					justify-content: center;
					font-size: 12px;
					border-right: ${dayIndex < 6 ? '1px solid #e5e7eb' : 'none'};
					color: ${type === 'fixed' ? '#dc2626' : type === 'available' ? '#2563eb' : '#16a34a'};
					background: ${type === 'fixed' ? '#fef2f2' : type === 'available' ? '#eff6ff' : '#f0fdf4'};
					padding: 4px;
					position: relative;
					z-index: ${type === 'netStudy' ? '20' : '10'};
				`;

				const minutes = type === 'fixed' ? totals.fixed : type === 'available' ? totals.available : totals.netStudy;

				// 순공시간 행에는 편집 모드일 때 입력 필드 추가
				console.log('[NetStudyTime] Cell creation:', {
					type,
					isEditMode,
					hasCallback: !!onUpdateNetStudyTime,
					dateStr,
					minutes,
					totals
				});

				if (type === 'netStudy' && isEditMode && onUpdateNetStudyTime) {
					console.log('[NetStudyTime] Creating input field for:', dateStr);
					const input = document.createElement('input');
					input.type = 'number';
					input.min = '0';
					input.step = '1';
					input.value = String(minutes);
					input.placeholder = '분';
					input.style.cssText = `
						width: 100%;
						padding: 2px 4px;
						border: 1px solid #d1d5db;
						border-radius: 4px;
						font-size: 12px;
						text-align: center;
						background: white;
						cursor: pointer;
						position: relative;
						z-index: 30;
						pointer-events: auto;
					`;
					input.addEventListener('click', (e) => {
						console.log('[NetStudyTime] Input clicked:', dateStr);
						e.stopPropagation();
					});
					input.addEventListener('focus', () => {
						console.log('[NetStudyTime] Input focused:', dateStr);
					});
					input.addEventListener('change', (e) => {
						const newValue = parseInt((e.target as HTMLInputElement).value) || 0;
						console.log('[NetStudyTime] Value changed:', { dateStr, oldValue: minutes, newValue });
						onUpdateNetStudyTime(dateStr, newValue);
					});
					cellDiv.appendChild(input);
					console.log('[NetStudyTime] Input appended to cell');
				} else {
					// 읽기 모드 또는 고정/가용 시간 행
					const hours = Math.floor(minutes / 60);
					const mins = minutes % 60;

					if (hours > 0) {
						cellDiv.textContent = `${hours}h${mins > 0 ? ` ${mins}m` : ''}`;
					} else {
						cellDiv.textContent = `${mins}m`;
					}
				}

				rowDiv.appendChild(cellDiv);
			});

			dataContainer.appendChild(rowDiv);
		});

		summaryContainer.appendChild(timeLabelsContainer);
		summaryContainer.appendChild(dataContainer);

		// 시간 그리드 하단에 추가
		timeGridContainer.appendChild(summaryContainer);
	}, [calculateDateTotals, isEditMode, onUpdateNetStudyTime]);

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
				timeZone="local"
				headerToolbar={{
					left: 'prev,next today',
					center: 'title',
					right: 'dayGridMonth,timeGridWeek'
				}}
				height="auto"
				allDaySlot={currentView === 'dayGridMonth'}
				selectable={true}
				editable={isEditMode}
				events={calendarEvents}
				datesSet={(arg) => {
					const newView = arg.view.type as 'timeGridWeek' | 'dayGridMonth';
					setCurrentView(newView);
				}}
				eventResize={(info) => {
					if (isEditMode) {
						if (!info.event.start || !info.event.end) return;

						const { timeSlotId, activity, isFixed, originalStartDateTime, originalEndDateTime } = info.event.extendedProps;
						const newStartDate = new Date(info.event.start);
						const newEndDate = new Date(info.event.end);

						// 월간 뷰에서 multi-day resize 처리
						const currentView = calendarRef.current?.getApi().view.type;
						if (currentView === 'dayGridMonth') {
							// extendedProps에서 원본 시간 정보 가져오기
							const originalStart = dayjs(originalStartDateTime);
							const originalEnd = dayjs(originalEndDateTime);

							// 원본 이벤트의 시간(HH:mm:ss)만 추출
							const startHour = originalStart.hour();
							const startMinute = originalStart.minute();
							const startSecond = originalStart.second();
							const endHour = originalEnd.hour();
							const endMinute = originalEnd.minute();
							const endSecond = originalEnd.second();

							// 첫 날은 이미 존재하므로 다음 날부터 시작
							const currentDate = dayjs(newStartDate).add(1, 'day');
							const endDate = dayjs(newEndDate);
							let addedCount = 0;

							// 추가 날짜에 새 이벤트 생성
							let iterDate = currentDate;
							while (iterDate.isBefore(endDate, 'day')) {
								// 해당 날짜에 원본 시간을 조합
								const newStartDateTime = iterDate
									.hour(startHour)
									.minute(startMinute)
									.second(startSecond);
								const newEndDateTime = iterDate
									.hour(endHour)
									.minute(endMinute)
									.second(endSecond);

								// 새 이벤트 생성
								onAddTimeSlot(
									newStartDateTime.toDate(),
									newEndDateTime.toDate(),
									isFixed ? 'fixed' : 'available',
									activity
								);

								addedCount++;
								iterDate = iterDate.add(1, 'day');
							}

							toast.success(`이벤트가 ${addedCount}일 추가되었습니다.`);
						} else {
							// 주간 뷰에서는 시간 변경
							const startDateTime = dayjs(newStartDate);
							const endDateTime = dayjs(newEndDate);

							onUpdateTimeSlot(timeSlotId, {
								startDateTime: startDateTime.toDate(),
								endDateTime: endDateTime.toDate()
							});

							toast.success('시간이 변경되었습니다.');
						}
					}
				}}
				eventDrop={(info) => {
					if (isEditMode) {
						if (!info.event.start || !info.event.end) return;

						const { timeSlotId } = info.event.extendedProps;

						// fullcalendar timeZone="local"이므로 그대로 사용
						const newStartDate = dayjs(info.event.start);
						const newEndDate = dayjs(info.event.end);

						onUpdateTimeSlot(timeSlotId, {
							startDateTime: newStartDate.toDate(),
							endDateTime: newEndDate.toDate()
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

						// fullcalendar timeZone="local"이므로 그대로 사용
						const startDate = dayjs(info.start);
						const endDate = dayjs(info.end);

						// 활동 내용 입력받기
						const activity = prompt('새로운 활동 내용을 입력하세요:');

						if (activity && activity.trim() !== '') {
							const isFixed = confirm('고정 시간으로 설정하시겠습니까?\n(취소하면 가용 시간으로 설정됩니다)');

							try {
								onAddTimeSlot(
									startDate.toDate(),
									endDate.toDate(),
									isFixed ? 'fixed' : 'available',
									activity.trim()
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