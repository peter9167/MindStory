'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import DatePicker from '@/components/ui/date-picker';
import { Input } from '@/components/ui/input';
import { weeklyTimeTableApi } from '@/lib/api/time-management';
import { fixedScheduleSettingsApi } from '@/lib/api/time-management/fixedScheduleSettings';
import { FIXED_ROWS, TimeScheduleRow } from '@/types/schedule';
import type { TimeSlot as PrismaTimeSlot } from '@/types/time-management';
import { DayOfWeek, WeeklySchedule } from '@/types/time-management';
import {
	Calendar,
	Plus
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import AddTimeSlotModal from '../../schedule/AddTimeSlotModal';
import FixedScheduleTable from '../../schedule/FixedScheduleTable';

// 확장된 TimeSlot 타입 (isFixed와 studyHours 포함)
interface TimeSlot extends PrismaTimeSlot {
	isFixed: boolean;
	studyHours: number | null;
}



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
	// 스케줄 이름은 useRef로 성능 최적화
	const scheduleNameRef = useRef<string>('');
	const scheduleIdRef = useRef<string | undefined>(undefined);

	// 고정 스케줄 설정 데이터 상태 (날짜만 useState)
	const [settingsData, setSettingsData] = useState<{
		startDate: string;
		endDate: string;
	}>({
		startDate: '',
		endDate: ''
	});

	// 시간표 데이터 상태 - 새로운 TimeSlot 구조
	const [scheduleData, setScheduleData] = useState<{
		weeklySchedule: WeeklySchedule | null;
		timeSlots: TimeSlot[];
		deletedTimeSlotIds: string[]; // 삭제된 TimeSlot ID들 추적
	}>({
		weeklySchedule: null,
		timeSlots: [],
		deletedTimeSlotIds: []
	});

	// 원본 TimeSlot 데이터 (변경사항 감지용)
	const [originalTimeSlots, setOriginalTimeSlots] = useState<TimeSlot[]>([]);

	// FixedScheduleTable용 데이터 변환
	const [tableData, setTableData] = useState<TimeScheduleRow[]>([...FIXED_ROWS]);

	// 순공시간 데이터를 별도로 관리
	const [netTimeData, setNetTimeData] = useState<Partial<TimeScheduleRow>>({});
	// 순공시간 변경사항을 추적 (저장하지 않은 변경사항)
	const [pendingNetTimeChanges, setPendingNetTimeChanges] = useState<Partial<TimeScheduleRow>>({});

	// 모달 상태
	const [isAddTimeModalOpen, setIsAddTimeModalOpen] = useState(false);

	// 저장 상태 체크 함수
	const checkSaveStatus = useCallback(async () => {
		try {
			const [settingsData, timeSlotsData] = await Promise.all([
				fixedScheduleSettingsApi.getAll(sessionId),
				scheduleData.weeklySchedule ?
					fetch(`/api/time-management/weekly-time-table?sessionId=${sessionId}`).then(res => res.json()) :
					Promise.resolve({ success: true, data: [] })
			]);

			const status = {
				hasSettings: false,
				hasTimeSlots: false,
				missingItems: [] as string[]
			};

			// 고정 스케줄 설정 확인
			if (settingsData && settingsData.length > 0) {
				const settings = settingsData[0];
				if (settings.name?.trim() && settings.startDate && settings.endDate) {
					status.hasSettings = true;
				} else {
					if (!settings.name?.trim()) status.missingItems.push('스케줄 이름');
					if (!settings.startDate) status.missingItems.push('시작일');
					if (!settings.endDate) status.missingItems.push('종료일');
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
	}, [sessionId, scheduleData.weeklySchedule]);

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

	// 데이터 로드 함수 - 새로운 TimeSlot 구조
	const loadDataFromServer = useCallback(async () => {
		try {

			// 고정 스케줄 설정 로드
			const settingsData = await fixedScheduleSettingsApi.getAll(sessionId);

			// 고정 스케줄 설정 데이터 처리
			let weeklySchedule: WeeklySchedule | null = null;
			if (settingsData.length > 0) {
				const setting = settingsData[0]; // 첫 번째 설정 사용
				if (setting) {
					weeklySchedule = {
						id: setting.id,
						userId: setting.userId,
						sessionId: setting.sessionId,
						name: setting.name,
						startDate: setting.startDate,
						endDate: setting.endDate,
						createdAt: setting.createdAt,
						updatedAt: setting.updatedAt,
						timeSlots: setting.timeSlots || [],
						dailyTimeSummaries: [] // 일단 빈 배열로 설정
					};
					scheduleIdRef.current = setting.id;
					scheduleNameRef.current = setting.name || '';
					setSettingsData({
						startDate: setting.startDate ? new Date(setting.startDate).toISOString().split('T')[0] : '',
						endDate: setting.endDate ? new Date(setting.endDate).toISOString().split('T')[0] : ''
					});

					// 해당 스케줄의 TimeSlot들 로드 및 처리 (방어적 코딩 추가)
					console.log('Setting data:', setting);
					console.log('Setting timeSlots:', setting.timeSlots);

					const rawTimeSlots = Array.isArray(setting.timeSlots) ? setting.timeSlots : [];
					const timeSlots = rawTimeSlots.map((slot): TimeSlot => ({
						...slot // 기존에 있던 timeSlots 과 똑같으면 안되기 때문에..
					})).sort((a, b) => {
						// 요일별, 시간별 정렬
						const dayOrder = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
						const dayDiff = dayOrder.indexOf(a.day) - dayOrder.indexOf(b.day);
						if (dayDiff !== 0) return dayDiff;
						return a.startTime.localeCompare(b.startTime);
					});

					setScheduleData({
						weeklySchedule,
						timeSlots,
						deletedTimeSlotIds: [] // 서버에서 로드 시 삭제 목록 초기화
					});

					// 원본 데이터 저장 (변경사항 감지용)
					setOriginalTimeSlots([...timeSlots]);

					// DailyTimeSummary 로드
					await loadDailyTimeSummary(setting.id);
				}
			} else {
				setScheduleData({
					weeklySchedule: null,
					timeSlots: [],
					deletedTimeSlotIds: []
				});
			}
		} catch (error) {
			console.error('데이터 로드 실패:', error);
			toast.error('데이터를 불러올 수 없습니다.');
		}
	}, [sessionId]);

	// 데이터 초기화
	useEffect(() => {
		loadDataFromServer();
	}, [loadDataFromServer]);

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
	 * TimeSlot들을 요일별, 시간별로 정렬하는 헬퍼 함수
	 */
	const sortTimeSlots = useCallback((timeSlots: TimeSlot[]) => {
		return timeSlots.sort((a, b) => {
			const dayOrder = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
			const dayDiff = dayOrder.indexOf(a.day) - dayOrder.indexOf(b.day);
			if (dayDiff !== 0) return dayDiff;
			return a.startTime.localeCompare(b.startTime);
		});
	}, []);

	/**
	 * TimeSlot을 TimeScheduleRow로 변환하는 함수
	 */
	const convertTimeSlotsToTableData = useCallback((timeSlots: TimeSlot[]) => {
		// 시간대별로 그룹화
		const timeSlotGroups = new Map<string, { [key: string]: TimeSlot }>();

		console.log("-----------------------")
		console.log(timeSlots)
		console.log("-----------------------")

		// timeSlots가 배열인지 확인 (방어적 코딩)
		if (!Array.isArray(timeSlots)) {
			console.warn('timeSlots is not an array:', timeSlots);
			console.log('timeSlots is not an array:', timeSlots);
			return [];
		}

		timeSlots.forEach((slot, index) => {
			console.log(`TimeSlot[${index}]:`, {
				id: slot.id,
				day: slot.day,
				startTime: slot.startTime,
				endTime: slot.endTime,
				activity: slot.activity,
				isFixed: slot.isFixed,
				studyHours: slot.studyHours
			});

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

		console.log('🔧 Using net-time data:', netTimeData);
		return [...rows, ...finalFixedRows];
	}, [netTimeData]);

	// TimeSlot 데이터가 변경될 때마다 tableData 업데이트
	useEffect(() => {
		const newTableData = convertTimeSlotsToTableData(scheduleData.timeSlots);
		setTableData(newTableData);
	}, [scheduleData.timeSlots, convertTimeSlotsToTableData]);



	/**
	 * 시간 중복 체크 함수
	 */
	const checkTimeConflict = (newStartTime: string, newEndTime: string): boolean => {
		return scheduleData.timeSlots.some(slot => {
			// 같은 시간대가 이미 존재하는지 체크
			return slot.startTime === newStartTime && slot.endTime === newEndTime;
		});
	};

	/**
	 * 새로운 시간 슬롯 추가 - 요일별로 생성
	 */
	const handleAddTimeSlot = (startTime: string, endTime: string, isFixed: boolean = false) => {
		// 임시 스케줄이라도 시간 슬롯 추가를 허용
		if (!scheduleData.weeklySchedule && !scheduleNameRef.current) {
			toast.error('먼저 스케줄 이름을 입력해주세요.');
			return;
		}

		// 중복 시간 체크
		if (checkTimeConflict(startTime, endTime)) {
			toast.error(`${startTime}-${endTime} 시간대가 이미 존재합니다.`);
			return;
		}

		// 임시 스케줄 생성 (아직 저장되지 않은 경우)
		let currentSchedule = scheduleData.weeklySchedule;
		if (!currentSchedule) {
			currentSchedule = {
				id: `temp-schedule-${Date.now()}`,
				userId: 'temp-user',
				sessionId,
				name: scheduleNameRef.current,
				startDate: new Date(settingsData.startDate || new Date()),
				endDate: new Date(settingsData.endDate || new Date()),
				createdAt: new Date(),
				updatedAt: new Date(),
				timeSlots: [],
				dailyTimeSummaries: []
			};
			setScheduleData(prev => ({
				...prev,
				weeklySchedule: currentSchedule,
				deletedTimeSlotIds: prev.deletedTimeSlotIds || []
			}));
		}

		// 모든 요일에 대해 동일한 시간대 생성
		const newTimeSlots: TimeSlot[] = [
			'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'
		].map((day) => ({
			id: `temp-${day.toLowerCase()}-${Date.now()}`,
			weeklyScheduleId: currentSchedule!.id,
			day: day as DayOfWeek,
			startTime,
			endTime,
			activity: '', // 비어있음
			isFixed,
			studyHours: null,
			createdAt: new Date(),
			updatedAt: new Date()
		}));

		const updatedTimeSlots = [...scheduleData.timeSlots, ...newTimeSlots];
		const sortedTimeSlots = sortTimeSlots(updatedTimeSlots);

		setScheduleData(prev => ({
			...prev,
			timeSlots: sortedTimeSlots,
			deletedTimeSlotIds: prev.deletedTimeSlotIds || []
		}));

		setIsAddTimeModalOpen(false);
		toast.success(`${startTime}-${endTime} ${isFixed ? '고정' : '가용'} 시간대가 추가되었습니다.`);
	};

	/**
	 * TimeSlot 변경사항 감지 함수
	 */
	const hasTimeSlotModifications = useCallback(() => {
		// 개수가 다르면 변경사항 있음
		if (originalTimeSlots.length !== scheduleData.timeSlots.length) {
			return true;
		}

		// 각 TimeSlot을 원본과 비교
		for (const currentSlot of scheduleData.timeSlots) {
			// 새로 추가된 항목 (temp- ID)
			if (currentSlot.id.startsWith('temp-')) {
				return true;
			}

			// 기존 항목의 경우 원본과 비교
			const originalSlot = originalTimeSlots.find(slot => slot.id === currentSlot.id);
			if (!originalSlot) {
				return true; // 원본에 없는 항목
			}

			// 필드별 변경사항 체크
			if (
				originalSlot.activity !== currentSlot.activity ||
				originalSlot.isFixed !== currentSlot.isFixed ||
				originalSlot.studyHours !== currentSlot.studyHours ||
				originalSlot.startTime !== currentSlot.startTime ||
				originalSlot.endTime !== currentSlot.endTime ||
				originalSlot.day !== currentSlot.day
			) {
				console.log('🔍 TimeSlot modification detected:', {
					id: currentSlot.id,
					original: originalSlot,
					current: currentSlot
				});
				return true;
			}
		}

		return false;
	}, [originalTimeSlots, scheduleData.timeSlots]);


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

		console.log(`⏱️ ${dayField} Fixed Time:`, {
			totalMinutes,
			fixedSlots: fixedSlots.length,
			timeSlotRows: timeSlotRows.length
		});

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
		if (!scheduleData.weeklySchedule) return;

		try {
			const response = await fetch('/api/time-management/daily-time-summary', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify({
					weeklyScheduleId: scheduleData.weeklySchedule.id,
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
	}, [scheduleData.weeklySchedule]);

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
						changedFields[key as keyof TimeScheduleRow] = updatedRow[key as keyof TimeScheduleRow] as any;
					}
				});

				if (Object.keys(changedFields).length > 0) {
					setPendingNetTimeChanges(prev => ({ ...prev, ...changedFields }));
					console.log('📝 Net time changes tracked:', changedFields);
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
				const existingSlot = scheduleData.timeSlots.find(slot =>
					slot.day === dayEnum && slot.startTime === startTime && slot.endTime === endTime
				);

				if (existingSlot) {
					// 기존 슬롯 업데이트
					setScheduleData(prev => ({
						...prev,
						timeSlots: prev.timeSlots.map(slot =>
							slot.id === existingSlot.id
								? {
									...slot,
									activity: updatedRow[dayKey as keyof TimeScheduleRow] as string || ''
								}
								: slot
						)
					}));
				}
			}

			// 시간 타입 업데이트 (별도 처리) - studyHours 유지
			const timeTypeKey = `${dayKey}TimeType` as keyof TimeScheduleRow;
			if (updatedRow[timeTypeKey] !== undefined) {
				const dayEnum = dayMapToEnum[dayKey];
				const existingSlot = scheduleData.timeSlots.find(slot =>
					slot.day === dayEnum && slot.startTime === startTime && slot.endTime === endTime
				);

				if (existingSlot) {
					// 기존 슬롯의 isFixed 업데이트 (studyHours 보존)
					setScheduleData(prev => ({
						...prev,
						timeSlots: prev.timeSlots.map(slot =>
							slot.id === existingSlot.id
								? {
									...slot,
									isFixed: updatedRow[timeTypeKey] === 'fixed',
									// studyHours는 기존 값 유지
									studyHours: slot.studyHours
								}
								: slot
						)
					}));
				}
			}
		});
	}, [tableData, scheduleData.timeSlots, calculateFixedTime, calculateAvailableTime, saveDailyTimeSummary, scheduleData.weeklySchedule]);

	/**
	 * FixedScheduleTable용 행 삭제 핸들러
	 */
	const handleDeleteRow = useCallback((id: string) => {
		const row = tableData.find(r => r.id === id);
		if (!row || row.isFixed) return;

		const timeKey = row.timeSlot;
		const [startTime, endTime] = timeKey.split('-');

		console.log(`🗑️ Deleting time slot: ${timeKey}`);

		// 해당 시간대의 모든 TimeSlot 삭제 및 ID 추적
		setScheduleData(prev => {
			const slotsToDelete = prev.timeSlots.filter(slot =>
				slot.startTime === startTime && slot.endTime === endTime
			);

			// 실제 DB에 있는 항목들의 ID만 deletedTimeSlotIds에 추가 (temp- 제외)
			const realSlotIds = slotsToDelete
				.filter(slot => !slot.id.startsWith('temp-'))
				.map(slot => slot.id);

			console.log(`🗑️ Adding to delete list:`, realSlotIds);

			return {
				...prev,
				timeSlots: prev.timeSlots.filter(slot =>
					!(slot.startTime === startTime && slot.endTime === endTime)
				),
				deletedTimeSlotIds: [...prev.deletedTimeSlotIds, ...realSlotIds]
			};
		});
	}, [tableData]);


	/**
	 * 고정 시간표 설정 저장 핸들러 (StudyStatusSection 패턴)
	 */
	const handleSaveSettings = async () => {
		try {
			// 현재 DB 데이터 가져오기
			const currentDbData = await fixedScheduleSettingsApi.getAll(sessionId);
			const currentDbIds = currentDbData.map(item => item.id);

			// 새로운 설정 데이터
			const newSettingsArray = [{
				id: scheduleIdRef.current || `temp-${Date.now()}`,
				scheduleName: scheduleNameRef.current,
				...settingsData
			}];

			const newDataIds = newSettingsArray.map(item => item.id);

			// 배치 작업 구성
			const operations = {
				create: [] as { name: string; startDate: Date; endDate: Date; sessionId: string }[],
				update: [] as { id: string; data: { name: string; startDate: Date; endDate: Date } }[],
				delete: [] as string[]
			};

			// 삭제할 항목들 (DB에는 있지만 현재 데이터에는 없음)
			const itemsToDelete = currentDbIds.filter(id => !newDataIds.includes(id));
			operations.delete = itemsToDelete;

			// 추가/수정할 항목들
			for (const item of newSettingsArray) {
				const isNewItem = item.id.startsWith('temp-');

				if (isNewItem) {
					// 새 항목 생성
					operations.create.push({
						name: item.scheduleName,
						startDate: new Date(item.startDate),
						endDate: new Date(item.endDate),
						sessionId
					});
				} else if (currentDbIds.includes(item.id)) {
					// 기존 항목 수정
					operations.update.push({
						id: item.id,
						data: {
							name: item.scheduleName,
							startDate: new Date(item.startDate),
							endDate: new Date(item.endDate)
						}
					});
				}
			}

			// 배치 API 호출
			if (operations.create.length > 0 || operations.update.length > 0 || operations.delete.length > 0) {
				const batchResponse = await fixedScheduleSettingsApi.batch({
					sessionId,
					operations
				});

				// 응답 데이터로 scheduleData 업데이트
				if (batchResponse.success) {
					// 생성된 항목이 있으면 첫 번째 항목을 사용
					const updatedSchedule = batchResponse.results.created[0] || batchResponse.results.updated[0];

					if (updatedSchedule) {
						scheduleIdRef.current = updatedSchedule.id;
						scheduleNameRef.current = updatedSchedule.name || '';

						// WeeklySchedule 형태로 변환
						const weeklySchedule: WeeklySchedule = {
							...updatedSchedule,
							timeSlots: scheduleData.timeSlots, // 기존 timeSlots 유지
							dailyTimeSummaries: [] // 빈 배열로 초기화
						};

						setScheduleData(prev => ({
							...prev,
							weeklySchedule
						}));
					}
				}
			}

			toast.success('고정 스케줄 설정이 저장되었습니다.');

		} catch (error) {
			console.error('설정 저장 실패:', error);
			toast.error('설정 저장 중 오류가 발생했습니다.');
		}
	};

	/**
	 * 주간 시간표 저장 핸들러 - 스케줄 설정과 시간표를 통합 저장
	 */
	const handleSaveTimeTable = async () => {
		try {
			if (!scheduleData.weeklySchedule || scheduleData.weeklySchedule.id.startsWith('temp-')) {
				toast.error('먼저 고정 시간표 설정을 완료해주세요.');
				return;
			}

			// 변경사항이 있는지 확인
			const hasTimeSlotChanges = hasTimeSlotModifications() || scheduleData.deletedTimeSlotIds.length > 0;
			const hasNetTimeChanges = Object.keys(pendingNetTimeChanges).length > 0;

			console.log('🔍 Change detection:', {
				hasTimeSlotModifications: hasTimeSlotModifications(),
				hasDeletedSlots: scheduleData.deletedTimeSlotIds.length > 0,
				hasTimeSlotChanges,
				hasNetTimeChanges,
				pendingNetTimeChanges,
				originalTimeSlotsCount: originalTimeSlots.length,
				currentTimeSlotsCount: scheduleData.timeSlots.length
			});

			// 배치 작업 구성
			const operations = {
				create: [] as {
					weeklyScheduleId: string;
					day: DayOfWeek;
					startTime: string;
					endTime: string;
					activity: string;
					isFixed: boolean;
					studyHours: number | null;
				}[],
				update: [] as {
					id: string;
					data: {
						day?: DayOfWeek;
						startTime?: string;
						endTime?: string;
						activity?: string;
						isFixed?: boolean;
						studyHours?: number | null;
					};
				}[],
				delete: [...scheduleData.deletedTimeSlotIds] // 삭제된 ID들 추가
			};

			console.log('💾 Save operations:', {
				create: operations.create.length,
				update: operations.update.length,
				delete: operations.delete
			});

			console.log('📊 Total TimeSlots to process:', scheduleData.timeSlots.length);

			// TimeSlot들 처리 - 정확한 weeklyScheduleId 사용
			console.log('🔄 Processing TimeSlots for save:', scheduleData.timeSlots);

			for (const slot of scheduleData.timeSlots) {
				console.log('Processing slot:', {
					id: slot.id,
					day: slot.day,
					startTime: slot.startTime,
					endTime: slot.endTime,
					activity: slot.activity,
					isFixed: slot.isFixed,
					studyHours: slot.studyHours
				});

				// undefined 값 검증
				if (!slot.day || !slot.startTime || !slot.endTime) {
					console.error('❌ Slot has undefined required fields:', slot);
					continue; // 이 슬롯은 건너뜀
				}

				const isNewItem = slot.id.startsWith('temp-');

				if (isNewItem) {
					// 새 항목 생성 - 현재 스케줄의 ID 사용
					const createData = {
						weeklyScheduleId: scheduleData.weeklySchedule.id,
						day: slot.day,
						startTime: slot.startTime,
						endTime: slot.endTime,
						activity: slot.activity || '',
						isFixed: slot.isFixed,
						studyHours: slot.studyHours
					};
					console.log('➕ Adding to create:', createData);
					operations.create.push(createData);
				} else {
					// 기존 항목의 경우 원본과 비교해서 변경된 경우에만 업데이트
					const originalSlot = originalTimeSlots.find(orig => orig.id === slot.id);

					if (originalSlot) {
						// 변경된 필드만 식별
						const changedFields: any = {};
						let hasChanges = false;

						if (originalSlot.activity !== slot.activity) {
							changedFields.activity = slot.activity || '';
							hasChanges = true;
						}
						if (originalSlot.isFixed !== slot.isFixed) {
							changedFields.isFixed = slot.isFixed;
							hasChanges = true;
						}
						if (originalSlot.studyHours !== slot.studyHours) {
							changedFields.studyHours = slot.studyHours;
							hasChanges = true;
						}
						if (originalSlot.day !== slot.day) {
							changedFields.day = slot.day;
							hasChanges = true;
						}
						if (originalSlot.startTime !== slot.startTime) {
							changedFields.startTime = slot.startTime;
							hasChanges = true;
						}
						if (originalSlot.endTime !== slot.endTime) {
							changedFields.endTime = slot.endTime;
							hasChanges = true;
						}

						// 실제 변경사항이 있는 경우에만 업데이트 배열에 추가
						if (hasChanges) {
							const updateData = {
								id: slot.id,
								data: changedFields
							};
							console.log('✏️ Adding modified slot to update:', {
								id: slot.id,
								changes: changedFields
							});
							operations.update.push(updateData);
						}
					}
				}
			}









			// 배치 API 호출 - 실제 변경사항이 있을 때만
			if (hasTimeSlotChanges && (operations.create.length > 0 || operations.update.length > 0 || operations.delete.length > 0)) {
				const { batchResult, freshData } = await weeklyTimeTableApi.batchWithRefetch({
					sessionId,
					weeklyScheduleId: scheduleData.weeklySchedule.id,
					operations
				});





				// 최신 데이터로 전체 상태 업데이트 (refetch 방식)
				if (batchResult.success && freshData.length > 0) {
					console.log("🔄 Updating with fresh data:", freshData);

					// freshData는 이제 TimeSlotWithSchedule[] 배열입니다
					// scheduleData.weeklySchedule.id와 일치하는 timeSlots만 필터링
					const relevantTimeSlots = freshData.filter(slot =>
						slot.weeklyScheduleId === scheduleData.weeklySchedule?.id
					);

					console.log("✅ Relevant TimeSlots:", relevantTimeSlots);

					if (relevantTimeSlots.length > 0) {
						setScheduleData(prev => ({
							...prev,
							timeSlots: relevantTimeSlots,
							deletedTimeSlotIds: [] // 저장 후 삭제 목록 초기화
						}));

						// 저장 성공 후 원본 데이터 업데이트
						setOriginalTimeSlots([...relevantTimeSlots]);
					}
				}
			} else if (!hasTimeSlotChanges) {
				console.log('ℹ️ No TimeSlot changes detected, skipping batch operation');
			}

			// 순공시간 변경사항이 있는 경우에만 DailyTimeSummary 저장
			let netTimeSaveCount = 0;
			if (hasNetTimeChanges) {
				try {
					const dayKeys = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
					const dayEnums = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];

					// 현재 tableData에서 순공시간 행 찾기
					const netTimeRow = tableData.find(row => row.id === 'net-time');

					// 🎯 변경된 요일만 필터링해서 저장
					const changedDayKeys = Object.keys(pendingNetTimeChanges);
					console.log('📝 Changed day keys:', changedDayKeys);
					console.log('📝 Pending changes:', pendingNetTimeChanges);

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
					}).filter(Boolean); // null 값 제거

					console.log('💾 Saving only changed summaries:', summaries);

					// DailyTimeSummary 저장 (변경된 요일만)
					if (summaries.length > 0) {
						await saveDailyTimeSummary(summaries);
					}
					netTimeSaveCount = Object.keys(pendingNetTimeChanges).length;

					// 저장 성공 후 변경사항 목록 클리어
					setPendingNetTimeChanges({});
					// netTimeData 업데이트
					setNetTimeData(prev => ({ ...prev, ...pendingNetTimeChanges }));

					console.log('✅ Net time changes saved:', pendingNetTimeChanges);
				} catch (summaryError) {
					console.error('DailyTimeSummary 저장 실패:', summaryError);
					// DailyTimeSummary 저장 실패는 경고만 표시 (TimeSlot 저장은 성공)
					toast.error('시간표는 저장되었지만 순공시간 저장에 실패했습니다.');
				}
			}

			// 저장 완료 메시지 구성
			if (hasTimeSlotChanges || hasNetTimeChanges) {
				const messageParts: string[] = [];

				if (hasTimeSlotChanges) {
					messageParts.push(`시간표 (생성: ${operations.create.length}, 수정: ${operations.update.length}, 삭제: ${operations.delete.length})`);
				}

				if (hasNetTimeChanges) {
					messageParts.push(`순공시간 (${netTimeSaveCount}개 필드 업데이트)`);
				}

				const summary = `저장 완료! ${messageParts.join(', ')}`;
				toast.success(summary);
				console.log('✅ Save completed:', summary);
			} else {
				toast.success('변경사항이 없습니다. 모든 데이터가 이미 저장되어 있습니다.');
				console.log('ℹ️ No changes to save');
			}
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
				<CardContent className="space-y-6">
					{/* 스케줄 이름 */}
					<div>
						<label className="block text-sm font-medium text-gray-700 mb-2">
							스케줄 이름
						</label>
						{isEditMode ? (
							<Input
								defaultValue={scheduleNameRef.current}
								onChange={(e) => {
									scheduleNameRef.current = e.target.value;
								}}
								placeholder="나의 고정 시간 관리"
								className="w-full"
							/>
						) : (
							<div className="p-3 bg-gray-50 rounded-md text-gray-900">
								{scheduleNameRef.current || '스케줄 이름이 설정되지 않았습니다'}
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
										value={settingsData.startDate}
										onChange={(date) => setSettingsData(prev => ({
											...prev,
											startDate: date
										}))}
										placeholder="시작일 선택"
										minDate={new Date()} // 오늘 이후만 선택 가능
									/>
								</div>
							) : (
								<div className="p-3 bg-gray-50 rounded-md text-gray-900">
									{settingsData.startDate || '시작일이 설정되지 않았습니다'}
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
										value={settingsData.endDate}
										onChange={(date) => setSettingsData(prev => ({
											...prev,
											endDate: date
										}))}
										placeholder="종료일 선택"
										minDate={settingsData.startDate ? new Date(new Date(settingsData.startDate).getTime() + 24 * 60 * 60 * 1000) : new Date()} // 시작일 다음날부터 선택 가능
									/>
								</div>
							) : (
								<div className="p-3 bg-gray-50 rounded-md text-gray-900">
									{settingsData.endDate || '종료일이 설정되지 않았습니다'}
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

							{isEditMode && (
								<div className="flex items-center space-x-2">
									<Button
										onClick={() => setIsAddTimeModalOpen(true)}
										className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700"
										size="sm"
									>
										<Plus className="h-4 w-4" />
										<span>시간 추가</span>
									</Button>
								</div>
							)}
						</div>
					</div>
				</CardHeader>
				<CardContent>
					<FixedScheduleTable
						data={tableData}
						isEditMode={isEditMode}
						onUpdate={handleUpdateRow}
						onDelete={handleDeleteRow}
					/>
				</CardContent>
			</Card>


			{/* 시간 추가 모달 */}
			<AddTimeSlotModal
				isOpen={isAddTimeModalOpen}
				onClose={() => setIsAddTimeModalOpen(false)}
				onSave={(startTime: string, endTime: string, isFixed: boolean) => {
					handleAddTimeSlot(startTime, endTime, isFixed);
				}}
			/>
		</div>
	);
}

