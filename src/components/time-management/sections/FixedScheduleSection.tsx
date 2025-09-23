'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import DatePicker from '@/components/ui/date-picker';
import { Input } from '@/components/ui/input';
import {
	fixedScheduleSettingsApi,
	createDefaultFixedScheduleSettings,
	validateFixedScheduleSettings
} from '@/lib/api/time-management/fixedScheduleSettings';
import {
	createDefaultTimeSlot,
	validateTimeSlots,
	timeSlotsApi
} from '@/lib/api/time-management/timeSlots';
import { useBatchDataHandler } from '@/hooks/useBatchDataHandler';
import { FIXED_ROWS, TimeScheduleRow } from '@/types/schedule';
import type { TimeSlot as PrismaTimeSlot } from '@/types/time-management';
import { DayOfWeek, WeeklySchedule } from '@/types/time-management';
import {
	Calendar
} from 'lucide-react';
import { useCallback, useEffect, useState, useRef } from 'react';
import { toast } from 'sonner';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';

// 확장된 TimeSlot 타입 (isFixed와 studyHours 포함)
interface TimeSlot extends PrismaTimeSlot {
	isFixed: boolean;
	studyHours: number | null;
}

// FullCalendar 이벤트 인터페이스
interface CalendarEvent {
	id: string;
	title: string;
	start: string; // ISO 형식: "2023-12-25T09:00:00"
	end: string;   // ISO 형식: "2023-12-25T10:00:00"
	backgroundColor: string;
	borderColor: string;
	textColor: string;
	extendedProps: {
		timeSlotId: string;  // 원본 TimeSlot ID
		isFixed: boolean;    // 고정/가용 구분
		activity: string;    // 활동 내용
		dayOfWeek: string;   // MONDAY, TUESDAY, etc.
	};
}

// 색상 테마
const EVENT_COLORS = {
	fixed: {
		backgroundColor: '#fef2f2',  // 연한 빨강
		borderColor: '#ef4444',      // 빨강
		textColor: '#991b1b'         // 진한 빨강
	},
	available: {
		backgroundColor: '#eff6ff',  // 연한 파랑
		borderColor: '#3b82f6',      // 파랑
		textColor: '#1e40af'         // 진한 파랑
	}
};



interface FixedScheduleSectionProps {
	isEditMode: boolean;
	sessionId: string;
	onCheckSaveStatus?: React.RefObject<(() => Promise<{
		hasSettings: boolean;
		hasTimeSlots: boolean;
		missingItems: string[];
	}>) | null>;
}

export default function FixedScheduleSection({
	isEditMode,
	sessionId,
	onCheckSaveStatus
}: FixedScheduleSectionProps) {
	// 배치 데이터 핸들러로 고정 스케줄 설정 관리
	const settingsHandler = useBatchDataHandler({
		apiEndpoint: '/api/time-management/fixed-schedule-settings/batch',
		sessionId,
		defaultItem: createDefaultFixedScheduleSettings,
		modelName: 'FixedScheduleSettings',
		validate: validateFixedScheduleSettings,
		loadData: fixedScheduleSettingsApi.getAll
	});

	// 새로운 TimeSlot 배치 핸들러
	const timeSlotsHandler = useBatchDataHandler({
		apiEndpoint: '/api/time-management/time-slots/batch',
		sessionId,
		defaultItem: createDefaultTimeSlot,
		modelName: 'TimeSlot',
		validate: validateTimeSlots,
		loadData: async (sessionId: string) => {
			try {
				return await timeSlotsApi.getAll(sessionId);
			} catch (error) {
				console.error('TimeSlots 로드 실패:', error);
				return [];
			}
		}
	});

	// 주간 스케줄 정보만 별도 관리 (DailyTimeSummary 로딩용)
	const [weeklySchedule, setWeeklySchedule] = useState<WeeklySchedule | null>(null);

	// 새로운 FullCalendar 이벤트 상태 관리
	const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([]);

	// FullCalendar 인스턴스 참조
	const calendarRef = useRef<any>(null);

	// FixedScheduleTable용 데이터 변환 (레거시, 제거 예정)
	const [tableData, setTableData] = useState<TimeScheduleRow[]>([...FIXED_ROWS]);

	// 순공시간 데이터를 별도로 관리
	const [netTimeData, setNetTimeData] = useState<Partial<TimeScheduleRow>>({});
	// 순공시간 변경사항을 추적 (저장하지 않은 변경사항)
	const [pendingNetTimeChanges, setPendingNetTimeChanges] = useState<Partial<TimeScheduleRow>>({});

	/**
	 * 이번 주의 월요일 날짜를 구하는 함수
	 */
	const getThisWeekMonday = useCallback(() => {
		const today = new Date();
		const dayOfWeek = today.getDay(); // 0(일) ~ 6(토)
		const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek; // 일요일이면 -6, 아니면 1-dayOfWeek
		const monday = new Date(today);
		monday.setDate(today.getDate() + mondayOffset);
		return monday;
	}, []);

	/**
	 * TimeSlot 데이터를 CalendarEvent로 변환하는 함수
	 */
	const convertTimeSlotsToCalendarEvents = useCallback((timeSlots: TimeSlot[]): CalendarEvent[] => {
		const events: CalendarEvent[] = [];
		const mondayDate = getThisWeekMonday();

		// 요일 매핑
		const dayMapping: { [key in DayOfWeek]: number } = {
			'MONDAY': 0,
			'TUESDAY': 1,
			'WEDNESDAY': 2,
			'THURSDAY': 3,
			'FRIDAY': 4,
			'SATURDAY': 5,
			'SUNDAY': 6
		};

		timeSlots.forEach(slot => {
			// 빈 활동은 제외
			if (!slot.activity || slot.activity.trim() === '') return;

			const dayOffset = dayMapping[slot.day];
			const eventDate = new Date(mondayDate);
			eventDate.setDate(mondayDate.getDate() + dayOffset);

			// 날짜 문자열 생성 (YYYY-MM-DD)
			const dateStr = eventDate.toISOString().split('T')[0];

			// 시작/종료 시간 생성
			const startDateTime = `${dateStr}T${slot.startTime}:00`;
			const endDateTime = `${dateStr}T${slot.endTime}:00`;

			// 색상 테마 선택
			const colorTheme = slot.isFixed ? EVENT_COLORS.fixed : EVENT_COLORS.available;

			const event: CalendarEvent = {
				id: `${slot.id}-${slot.day}`,
				title: slot.activity,
				start: startDateTime,
				end: endDateTime,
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

			events.push(event);
		});

		return events;
	}, [getThisWeekMonday]);

	// 모달 상태 (더 이상 사용하지 않음 - 달력에서 직접 추가)

	// 저장 상태 체크 함수
	const checkSaveStatus = useCallback(async () => {
		try {
			const [settingsData, timeSlotsData] = await Promise.all([
				fixedScheduleSettingsApi.getAll(sessionId),
				fetch(`/api/time-management/weekly-time-table?sessionId=${sessionId}`).then(res => res.json())
			]);

			const status = {
				hasSettings: false,
				hasTimeSlots: false,
				missingItems: [] as string[]
			};

			// 고정 스케줄 설정 확인
			if (settingsData && settingsData.length > 0) {
				const settings = settingsData[0];
				if (settings && settings.name?.trim() && settings.startDate && settings.endDate) {
					status.hasSettings = true;
				} else {
					if (!settings?.name?.trim()) status.missingItems.push('스케줄 이름');
					if (!settings?.startDate) status.missingItems.push('시작일');
					if (!settings?.endDate) status.missingItems.push('종료일');
				}
			} else {
				status.missingItems.push('고정 시간표 설정 (스케줄 이름, 시작일, 종료일)');
			}

			// 주간 시간표 확인
			if (timeSlotsData.success && timeSlotsData.data && timeSlotsData.data.length > 0) {
				status.hasTimeSlots = true;
			} else {
				status.missingItems.push('주간 시간표 (최소 1개 이상의 시간 슬롯 추가)');
			}

			return status;
		} catch (error) {
			console.error('저장 상태 체크 실패:', error);
			return {
				hasSettings: false,
				hasTimeSlots: false,
				missingItems: ['저장 상태를 확인할 수 없습니다. 다시 시도해주세요.']
			};
		}
	}, [sessionId]);

	// DailyTimeSummary 로드 함수
	const loadDailyTimeSummary = async (weeklyScheduleId: string) => {
		try {
			const response = await fetch(`/api/time-management/daily-time-summary?weeklyScheduleId=${weeklyScheduleId}`);
			if (response.ok) {
				const result = await response.json();
				if (result.success) {
					// DailyTimeSummary 데이터를 tableData에 반영
					const summaries = result.data;
					const dayKeys = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
					const dayEnums = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];

					// 순공시간 데이터 업데이트
					const netTimeUpdate: Partial<TimeScheduleRow> = {};
					dayKeys.forEach((dayKey, index) => {
						const summary = summaries.find((s: { day: string; netStudyTimeMinutes: number }) => s.day === dayEnums[index]);
						if (summary) {
							netTimeUpdate[dayKey as keyof TimeScheduleRow] = summary.netStudyTimeMinutes;
						}
					});
					setNetTimeData(prev => ({ ...prev, ...netTimeUpdate }));

					// 서버에서 데이터를 새로 로드했으므로 pending changes 클리어
					setPendingNetTimeChanges({});

					setTableData(prev => prev.map(row => {
						if (row.id === 'net-time') {
							return { ...row, ...netTimeUpdate };
						}
						return row;
					}));
				}
			}
		} catch (error) {
			console.error('DailyTimeSummary 로드 실패:', error);
		}
	};

	// DailyTimeSummary 로드를 위한 설정 확인
	const loadWeeklyScheduleInfo = useCallback(async () => {
		try {
			const settingsData = await fixedScheduleSettingsApi.getAll(sessionId);
			if (settingsData.length > 0) {
				const setting = settingsData[0];
				if (setting?.id) {
					setWeeklySchedule({
						id: setting.id,
						userId: setting.userId,
						sessionId: setting.sessionId,
						name: setting.name,
						startDate: setting.startDate,
						endDate: setting.endDate,
						createdAt: setting.createdAt,
						updatedAt: setting.updatedAt,
						timeSlots: [],
						dailyTimeSummaries: []
					});

					// DailyTimeSummary 로드
					await loadDailyTimeSummary(setting.id);
				}
			}
		} catch (error) {
			console.error('주간 스케줄 정보 로드 실패:', error);
		}
	}, [sessionId]);

	// 데이터 초기화 - settingsHandler가 자동으로 처리
	useEffect(() => {
		if (settingsHandler.data.length === 0 && settingsHandler.isLoading == false) {
			settingsHandler.addItem(true); // 조용히 기본 데이터 추가
		}
	}, []);

	// 주간 스케줄 정보 로딩
	useEffect(() => {
		loadWeeklyScheduleInfo();
	}, [loadWeeklyScheduleInfo]);

	// 체크 함수를 상위 컴포넌트에 전달
	useEffect(() => {
		if (onCheckSaveStatus) {
			// checkSaveStatus 함수를 상위로 전달
			const wrappedCheckSaveStatus = async () => {
				return await checkSaveStatus();
			};

			// 상위 컴포넌트의 ref나 콜백에 함수 전달
			(onCheckSaveStatus as any).current = wrappedCheckSaveStatus;
		}
	}, [checkSaveStatus, onCheckSaveStatus]);










	/**
	 * TimeSlot을 TimeScheduleRow로 변환하는 함수
	 */
	const convertTimeSlotsToTableData = useCallback((timeSlots: TimeSlot[]) => {
		// 시간대별로 그룹화
		const timeSlotGroups = new Map<string, { [key: string]: TimeSlot }>();


		// timeSlots가 배열인지 확인 (방어적 코딩)
		if (!Array.isArray(timeSlots)) {
			console.warn('timeSlots is not an array:', timeSlots);
			return [];
		}

		timeSlots.forEach((slot, index) => {

			// undefined 값 체크
			if (!slot.startTime || !slot.endTime) {
				console.error(`❌ TimeSlot[${index}] has undefined startTime or endTime:`, slot);
				return; // 이 슬롯은 건너뜀
			}

			const timeKey = `${slot.startTime}-${slot.endTime}`;
			if (!timeSlotGroups.has(timeKey)) {
				timeSlotGroups.set(timeKey, {});
			}
			const dayKey = slot.day.toLowerCase();
			timeSlotGroups.get(timeKey)![dayKey] = slot;
		});

		// TimeScheduleRow 형태로 변환
		const rows: TimeScheduleRow[] = [];

		// 시간대별 행 생성
		Array.from(timeSlotGroups.entries())
			.sort(([a], [b]) => a.localeCompare(b))
			.forEach(([timeKey, slots]) => {
				const row: TimeScheduleRow = {
					id: `time-${timeKey.replace(':', '').replace('-', '_')}`,
					timeSlot: timeKey,
					isFixed: false,
					monday: slots.monday?.activity || '',
					tuesday: slots.tuesday?.activity || '',
					wednesday: slots.wednesday?.activity || '',
					thursday: slots.thursday?.activity || '',
					friday: slots.friday?.activity || '',
					saturday: slots.saturday?.activity || '',
					sunday: slots.sunday?.activity || '',
					mondayTimeType: slots.monday?.isFixed ? 'fixed' : 'available',
					tuesdayTimeType: slots.tuesday?.isFixed ? 'fixed' : 'available',
					wednesdayTimeType: slots.wednesday?.isFixed ? 'fixed' : 'available',
					thursdayTimeType: slots.thursday?.isFixed ? 'fixed' : 'available',
					fridayTimeType: slots.friday?.isFixed ? 'fixed' : 'available',
					saturdayTimeType: slots.saturday?.isFixed ? 'fixed' : 'available',
					sundayTimeType: slots.sunday?.isFixed ? 'fixed' : 'available',
				};
				rows.push(row);
			});

		// 고정 행들 추가 - 순공시간 데이터는 별도 상태에서 가져옴
		const finalFixedRows = FIXED_ROWS.map(fixedRow => {
			if (fixedRow.id === 'net-time') {
				// 별도로 관리되는 순공시간 데이터 적용
				return { ...fixedRow, ...netTimeData };
			}
			return { ...fixedRow };
		});

		return [...rows, ...finalFixedRows];
	}, [netTimeData]);

	// TimeSlot 데이터가 변경될 때마다 tableData 업데이트 (레거시)
	useEffect(() => {
		const newTableData = convertTimeSlotsToTableData(timeSlotsHandler.data);
		setTableData(newTableData);
	}, [timeSlotsHandler.data, convertTimeSlotsToTableData]);

	// TimeSlot 데이터가 변경될 때마다 calendarEvents 업데이트 (새로운 방식)
	useEffect(() => {
		const newCalendarEvents = convertTimeSlotsToCalendarEvents(timeSlotsHandler.data);
		setCalendarEvents(newCalendarEvents);
	}, [timeSlotsHandler.data, convertTimeSlotsToCalendarEvents]);




	/**
	 * 달력에서 특정 요일에 새로운 시간 슬롯 추가
	 */
	const handleAddTimeSlotToCalendar = (startTime: string, endTime: string, day: DayOfWeek, timeType: 'fixed' | 'available', activity: string) => {
		// 임시 스케줄이라도 시간 슬롯 추가를 허용
		if (!weeklySchedule && (!settingsHandler.data[0]?.name?.trim())) {
			toast.error('먼저 스케줄 이름을 입력해주세요.');
			return;
		}

		// 해당 시간대의 특정 요일 슬롯이 있는지 확인
		const existingSlot = timeSlotsHandler.data.find(slot =>
			slot.startTime === startTime && slot.endTime === endTime && slot.day === day
		);

		if (!existingSlot) {
			// 해당 요일의 시간 슬롯이 없으면 새로 생성 (해당 요일만)
			const uniqueId = `temp-${Date.now()}-${day}`;
			timeSlotsHandler.addItem({
				id: uniqueId,
				day,
				startTime,
				endTime,
				activity,
				isFixed: timeType === 'fixed',
				studyHours: null
			});

			toast.success(`${day} ${startTime}-${endTime} 시간 슬롯이 추가되었습니다.`);
		} else {
			// 시간 슬롯이 있으면 해당 요일만 업데이트
			timeSlotsHandler.updateItem(existingSlot.id, {
				activity,
				isFixed: timeType === 'fixed'
			});
			toast.success(`${day} ${startTime}-${endTime} 시간 슬롯이 업데이트되었습니다.`);
		}
	};

	/**
	 * 시간 슬롯의 실제 분 단위 시간 계산 함수
	 */
	const calculateSlotDuration = useCallback((timeSlot: string): number => {
		if (!timeSlot || !timeSlot.includes('-')) return 0;

		const [startTime, endTime] = timeSlot.split('-');
		if (!startTime || !endTime) return 0;

		const [startHour, startMinute] = startTime.split(':').map(Number);
		const [endHour, endMinute] = endTime.split(':').map(Number);

		const startTotalMinutes = (startHour || 0) * 60 + (startMinute || 0);
		const endTotalMinutes = (endHour || 0) * 60 + (endMinute || 0);

		return endTotalMinutes - startTotalMinutes;
	}, []);

	/**
	 * 고정시간 계산 함수 (고정 시간 유형인 시간 슬롯의 실제 시간 합계, 분 단위)
	 */
	const calculateFixedTime = useCallback((dayField: string) => {
		// 비고정 시간 슬롯들 가져오기
		const timeSlotRows = tableData.filter(row => !row.isFixed);

		// 해당 요일의 고정 시간 유형인 시간 슬롯들의 실제 시간 합계
		const timeTypeFieldName = `${dayField}TimeType` as keyof TimeScheduleRow;

		const fixedSlots = timeSlotRows.filter(row => row[timeTypeFieldName] === 'fixed');
		const totalMinutes = fixedSlots.reduce((total, row) => {
			return total + calculateSlotDuration(row.timeSlot);
		}, 0);


		return totalMinutes;
	}, [tableData, calculateSlotDuration]);

	/**
	 * 가용시간 계산 함수 (가용 시간 유형인 시간 슬롯의 실제 시간 합계, 분 단위)
	 */
	const calculateAvailableTime = useCallback((dayField: string) => {
		// 비고정 시간 슬롯들 가져오기
		const timeSlotRows = tableData.filter(row => !row.isFixed);

		if (timeSlotRows.length === 0) return 0;

		// 해당 요일의 가용 시간 유형인 시간 슬롯들의 실제 시간 합계
		const timeTypeFieldName = `${dayField}TimeType` as keyof TimeScheduleRow;

		const totalMinutes = timeSlotRows
			.filter(row => row[timeTypeFieldName] === 'available')
			.reduce((total, row) => {
				return total + calculateSlotDuration(row.timeSlot);
			}, 0);

		return totalMinutes;
	}, [tableData, calculateSlotDuration]);

	/**
	 * DailyTimeSummary 저장 함수
	 */
	const saveDailyTimeSummary = useCallback(async (summaryData: {
		day: string;
		fixedTimeMinutes: number;
		availableTimeMinutes: number;
		netStudyTimeMinutes: number;
	}[]) => {
		if (!weeklySchedule) return;

		try {
			const response = await fetch('/api/time-management/daily-time-summary', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify({
					weeklyScheduleId: weeklySchedule.id,
					summaries: summaryData
				}),
			});

			if (!response.ok) {
				throw new Error('Failed to save daily time summary');
			}

			return await response.json();
		} catch (error) {
			console.error('DailyTimeSummary 저장 실패:', error);
			throw error;
		}
	}, [weeklySchedule]);

	/**
	 * FixedScheduleTable용 행 업데이트 핸들러
	 */
	const handleUpdateRow = useCallback((id: string, updatedRow: Partial<TimeScheduleRow>) => {
		// 고정 행들은 그대로 업데이트
		if (id === 'fixed-time' || id === 'available-time' || id === 'net-time') {
			setTableData(prev => prev.map(row =>
				row.id === id ? { ...row, ...updatedRow } : row
			));

			// 순공시간 데이터를 별도로 저장
			if (id === 'net-time') {
				setNetTimeData(prev => ({ ...prev, ...updatedRow }));
			}

			// 순공시간 행인 경우 변경사항만 추적 (즉시 저장하지 않음)
			if (id === 'net-time') {
				// 변경된 필드들만 pendingNetTimeChanges에 추가
				const changedFields: Partial<TimeScheduleRow> = {};
				Object.keys(updatedRow).forEach(key => {
					if (updatedRow[key as keyof TimeScheduleRow] !== netTimeData[key as keyof TimeScheduleRow]) {
						(changedFields as any)[key] = updatedRow[key as keyof TimeScheduleRow];
					}
				});

				if (Object.keys(changedFields).length > 0) {
					setPendingNetTimeChanges(prev => ({ ...prev, ...changedFields }));
				}
			}

			return;
		}

		// 시간 슬롯 행의 경우 TimeSlot 데이터를 업데이트
		const row = tableData.find(r => r.id === id);
		if (!row) return;

		const timeKey = row.timeSlot;
		const [startTime, endTime] = timeKey.split('-');

		// 각 요일별로 업데이트
		const dayKeys = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
		const dayMapToEnum: { [key: string]: DayOfWeek } = {
			monday: 'MONDAY',
			tuesday: 'TUESDAY',
			wednesday: 'WEDNESDAY',
			thursday: 'THURSDAY',
			friday: 'FRIDAY',
			saturday: 'SATURDAY',
			sunday: 'SUNDAY'
		};

		dayKeys.forEach(dayKey => {
			// 활동 내용 업데이트
			if (updatedRow[dayKey as keyof TimeScheduleRow] !== undefined) {
				const dayEnum = dayMapToEnum[dayKey];
				const existingSlot = timeSlotsHandler.data.find(slot =>
					slot.day === dayEnum && slot.startTime === startTime && slot.endTime === endTime
				);

				if (existingSlot) {
					// timeSlotsHandler로 업데이트
					timeSlotsHandler.updateItem(existingSlot.id, {
						activity: updatedRow[dayKey as keyof TimeScheduleRow] as string || ''
					});
				}
			}

			// 시간 타입 업데이트 (별도 처리) - studyHours 유지
			const timeTypeKey = `${dayKey}TimeType` as keyof TimeScheduleRow;
			if (updatedRow[timeTypeKey] !== undefined) {
				const dayEnum = dayMapToEnum[dayKey];
				const existingSlot = timeSlotsHandler.data.find(slot =>
					slot.day === dayEnum && slot.startTime === startTime && slot.endTime === endTime
				);

				if (existingSlot) {
					// timeSlotsHandler로 isFixed 업데이트
					timeSlotsHandler.updateItem(existingSlot.id, {
						isFixed: updatedRow[timeTypeKey] === 'fixed'
					});
				}
			}
		});
	}, [tableData, timeSlotsHandler, netTimeData]);

	/**
	 * FixedScheduleTable용 행 삭제 핸들러
	 */
	const handleDeleteRow = useCallback((id: string) => {
		const row = tableData.find(r => r.id === id);
		if (!row || row.isFixed) return;

		const timeKey = row.timeSlot;
		const [startTime, endTime] = timeKey.split('-');

		// 해당 시간대의 모든 TimeSlot을 timeSlotsHandler에서 삭제
		const slotsToDelete = timeSlotsHandler.data.filter(slot =>
			slot.startTime === startTime && slot.endTime === endTime
		);

		slotsToDelete.forEach(slot => {
			timeSlotsHandler.deleteItem(slot.id);
		});
	}, [tableData, timeSlotsHandler]);


	/**
	 * 고정 시간표 설정 저장 핸들러 - 배치 핸들러 사용
	 */
	const handleSaveSettings = async () => {
		try {
			await settingsHandler.saveAll();
			// 성공 시 weeklySchedule 업데이트
			if (settingsHandler.data.length > 0) {
				const settings = settingsHandler.data[0];
				if (settings) {
					setWeeklySchedule({
						id: settings.id,
						userId: settings.userId,
						sessionId: settings.sessionId,
						name: settings.name,
						startDate: settings.startDate,
						endDate: settings.endDate,
						createdAt: settings.createdAt,
						updatedAt: settings.updatedAt,
						timeSlots: [],
						dailyTimeSummaries: []
					});
				}
			}
		} catch (error) {
			console.error('설정 저장 실패:', error);
			toast.error('설정 저장 중 오류가 발생했습니다.');
		}
	};

	/**
	 * 주간 시간표 저장 핸들러 - useBatchDataHandler의 saveAll() 완전 활용
	 */
	const handleSaveTimeTable = async () => {
		try {
			// 고정 스케줄 설정이 완료되었는지 확인
			if (!settingsHandler.data[0]?.id || settingsHandler.data[0].id.startsWith('temp-')) {
				toast.error('먼저 고정 시간표 설정을 완료해주세요.');
				return;
			}

			// useBatchDataHandler의 saveAll()이 모든 배치 작업을 자동 처리
			// - 변경사항 자동 감지
			// - CREATE/UPDATE/DELETE 자동 분류
			// - 배치 API 호출
			// - 에러 처리 및 성공 메시지
			await timeSlotsHandler.saveAll();

			// 순공시간 변경사항이 있는 경우에만 DailyTimeSummary 저장
			let netTimeSaveCount = 0;
			if (Object.keys(pendingNetTimeChanges).length > 0) {
				try {
					const dayKeys = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
					const dayEnums = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];


					// 🎯 변경된 요일만 필터링해서 저장
					const changedDayKeys = Object.keys(pendingNetTimeChanges);

					const summaries = changedDayKeys.map((dayKey) => {
						const dayIndex = dayKeys.indexOf(dayKey);
						if (dayIndex === -1) return null; // 유효하지 않은 키 무시

						// 🎯 변경된 값은 pendingNetTimeChanges에서 직접 가져옴
						const changedValue = pendingNetTimeChanges[dayKey as keyof TimeScheduleRow] as number;

						return {
							day: dayEnums[dayIndex] as string,
							fixedTimeMinutes: calculateFixedTime(dayKey),
							availableTimeMinutes: calculateAvailableTime(dayKey),
							netStudyTimeMinutes: changedValue || 0  // 변경된 값 사용
						};
					}).filter((item): item is { day: string; fixedTimeMinutes: number; availableTimeMinutes: number; netStudyTimeMinutes: number; } => item !== null); // null 값 제거


					// DailyTimeSummary 저장 (변경된 요일만)
					if (summaries.length > 0) {
						await saveDailyTimeSummary(summaries);
					}
					netTimeSaveCount = Object.keys(pendingNetTimeChanges).length;

					// 저장 성공 후 변경사항 목록 클리어
					setPendingNetTimeChanges({});
					// netTimeData 업데이트
					setNetTimeData(prev => ({ ...prev, ...pendingNetTimeChanges }));

				} catch (summaryError) {
					console.error('DailyTimeSummary 저장 실패:', summaryError);
					// DailyTimeSummary 저장 실패는 경고만 표시 (TimeSlot 저장은 성공)
					toast.error('시간표는 저장되었지만 순공시간 저장에 실패했습니다.');
				}
			}

			// 성공 메시지
			const messageParts: string[] = ['시간표 저장'];
			if (netTimeSaveCount > 0) {
				messageParts.push(`순공시간 (${netTimeSaveCount}개 필드 업데이트)`);
			}
			toast.success(`저장 완료! ${messageParts.join(', ')}`);
		} catch (error) {
			console.error('주간 시간표 저장 실패:', error);
			toast.error('주간 시간표 저장 중 오류가 발생했습니다.');
		}
	};


	return (
		<div className="space-y-6">
			{/* 활동 목표 및 방법 안내 카드 */}
			<Card>
				<CardContent className="pt-6 space-y-4">
					{/* 활동목표 섹션 */}
					<div>
						<h4 className="font-semibold text-gray-800 mb-2">활동목표</h4>
						<div className="bg-purple-50 p-4 rounded-lg">
							<p className="text-sm text-gray-700 leading-relaxed">
								① 주간 고정 스케줄을 체계적으로 관리하고 시간대별 활동을 계획하여 규칙적인 생활 패턴을 구축할 수 있다.
							</p>
							<p className="text-sm text-gray-700 leading-relaxed mt-2">
								② 반복되는 일정들을 미리 설정하여 효율적인 시간 배분을 실현하고 학습 시간을 확보할 수 있다.
							</p>
						</div>
					</div>

					{/* 활동방법 섹션 */}
					<div>
						<h4 className="font-semibold text-gray-800 mb-2">활동방법</h4>
						<div className="bg-blue-50 p-4 rounded-lg">
							<p className="text-sm text-gray-700">
								시작일과 종료일을 설정하고, 주간 시간표에 고정적으로 반복되는 활동들(수업, 식사, 수면 등)을 배치하여 체계적인 일정 관리 기반을 마련한다.
							</p>
						</div>
					</div>
				</CardContent>
			</Card>

			{/* 기간 설정 */}
			<Card>
				<CardHeader>
					<div className="flex items-center justify-between">
						<CardTitle className="text-xl font-semibold text-gray-800">
							고정 시간표 설정
						</CardTitle>

						<div className="flex items-center space-x-3">

							{/* 고정 시간표 설정 저장 버튼 */}
							{isEditMode && (
								<Button
									onClick={handleSaveSettings}
									disabled={settingsHandler.isSaving}
									variant="outline"
									size="sm"
									className="flex items-center space-x-2"
								>
									{settingsHandler.isSaving ? (
										<div className="animate-spin rounded-full h-4 w-4 border border-blue-600 border-t-transparent" />
									) : null}
									<span>{settingsHandler.isSaving ? '저장 중...' : '저장'}</span>
								</Button>
							)}
						</div>
					</div>
				</CardHeader>
				<CardContent className="space-y-6">
					{/* 스케줄 이름 */}
					<div>
						<label className="block text-sm font-medium text-gray-700 mb-2">
							스케줄 이름
						</label>
						{isEditMode ? (
							<Input
								value={settingsHandler.data[0]?.name || ''}
								onChange={(e) => {
									if (settingsHandler.data[0]) {
										settingsHandler.updateItem(settingsHandler.data[0].id, { name: e.target.value });
									}
								}}
								placeholder="나의 고정 시간 관리"
								className="w-full"
							/>
						) : (
							<div className="p-3 bg-gray-50 rounded-md text-gray-900">
								{settingsHandler.data[0]?.name || '스케줄 이름이 설정되지 않았습니다'}
							</div>
						)}
					</div>

					{/* 기간 설정 */}
					<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
						<div>
							<label className="block text-sm font-medium text-gray-700 mb-2">
								시작일
							</label>
							{isEditMode ? (
								<div>
									<DatePicker
										value={settingsHandler.data[0]?.startDate ? new Date(settingsHandler.data[0].startDate).toISOString().split('T')[0] : ''}
										onChange={(date) => {
											if (settingsHandler.data[0]) {
												settingsHandler.updateItem(settingsHandler.data[0].id, { startDate: new Date(date) });
											}
										}}
										placeholder="시작일 선택"
										minDate={new Date()} // 오늘 이후만 선택 가능
									/>
								</div>
							) : (
								<div className="p-3 bg-gray-50 rounded-md text-gray-900">
									{settingsHandler.data[0]?.startDate ? new Date(settingsHandler.data[0].startDate).toLocaleDateString() : '시작일이 설정되지 않았습니다'}
								</div>
							)}
						</div>

						<div>
							<label className="block text-sm font-medium text-gray-700 mb-2">
								종료일
							</label>
							{isEditMode ? (
								<div>
									<DatePicker
										value={settingsHandler.data[0]?.endDate ? new Date(settingsHandler.data[0].endDate).toISOString().split('T')[0] : ''}
										onChange={(date) => {
											if (settingsHandler.data[0]) {
												settingsHandler.updateItem(settingsHandler.data[0].id, { endDate: new Date(date) });
											}
										}}
										placeholder="종료일 선택"
										minDate={settingsHandler.data[0]?.startDate ? new Date(new Date(settingsHandler.data[0].startDate).getTime() + 24 * 60 * 60 * 1000) : new Date()} // 시작일 다음날부터 선택 가능
									/>
								</div>
							) : (
								<div className="p-3 bg-gray-50 rounded-md text-gray-900">
									{settingsHandler.data[0]?.endDate ? new Date(settingsHandler.data[0].endDate).toLocaleDateString() : '종료일이 설정되지 않았습니다'}
								</div>
							)}
						</div>
					</div>

				</CardContent>
			</Card>

			{/* 주간 시간표 */}
			<Card>
				<CardHeader>
					<div className="flex items-center justify-between">
						<div className="flex items-center space-x-2">
							<Calendar className="h-5 w-5 text-blue-600" />
							<CardTitle className="text-xl font-semibold text-gray-800">
								주간 시간표
							</CardTitle>
						</div>
						<div className="flex items-center space-x-3">
							{/* 저장 버튼 */}
							{isEditMode && (
								<Button
									onClick={handleSaveTimeTable}
									variant="outline"
									size="sm"
									className="flex items-center space-x-2"
								>
									<span>저장</span>
								</Button>
							)}

						</div>
					</div>
				</CardHeader>
				<CardContent>
					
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
						eventClick={(info) => {
							if (isEditMode) {
								const { timeSlotId, activity } = info.event.extendedProps;

								// Shift + 클릭이면 바로 삭제
								if (info.jsEvent.shiftKey) {
									if (confirm('이 시간 슬롯을 삭제하시겠습니까?')) {
										timeSlotsHandler.deleteItem(timeSlotId);
										toast.success('시간 슬롯이 삭제되었습니다.');
									}
									return;
								}

								// 일반 클릭이면 수정
								const newActivity = prompt('활동 내용을 수정하세요:\n\n💡 팁: 빈 문자열로 입력하면 삭제됩니다.\n💡 팁: Shift + 클릭으로 바로 삭제할 수 있습니다.', activity);

								if (newActivity !== null) {
									if (newActivity.trim() === '') {
										// 빈 문자열이면 삭제 확인
										if (confirm('이 시간 슬롯을 삭제하시겠습니까?')) {
											timeSlotsHandler.deleteItem(timeSlotId);
											toast.success('시간 슬롯이 삭제되었습니다.');
										}
									} else {
										// 활동 내용 업데이트
										timeSlotsHandler.updateItem(timeSlotId, { activity: newActivity.trim() });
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
								const dayOfWeekNum = startDate.getDay(); // 0(일) ~ 6(토)
								const dayOfWeekMapping: DayOfWeek[] = [
									'SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY',
									'THURSDAY', 'FRIDAY', 'SATURDAY'
								];
								const dayOfWeek = dayOfWeekMapping[dayOfWeekNum];

								// 시간 문자열 생성 (HH:MM 형식)
								const startTime = startDate.toTimeString().substring(0, 5);
								const endTime = endDate.toTimeString().substring(0, 5);

								// 활동 내용 입력받기
								const activity = prompt('새로운 활동 내용을 입력하세요:');

								if (activity && activity.trim() !== '') {
									// 고정/가용 시간 타입 선택
									const isFixed = confirm('고정 시간으로 설정하시겠습니까?\n(취소하면 가용 시간으로 설정됩니다)');

									handleAddTimeSlotToCalendar(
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
				</CardContent>
			</Card>
		</div>
	);
}

