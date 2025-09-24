'use client';


// UI 컴포넌트
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import DatePicker from '@/components/ui/date-picker';
import { Input } from '@/components/ui/input';

// 고정 스케줄 설정 관리 API
import {
	fixedScheduleSettingsApi,
	createDefaultFixedScheduleSettings,
	validateFixedScheduleSettings
} from '@/lib/api/time-management/fixedScheduleSettings';

// 시간 슬롯 관리 API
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
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import TimeSlotCalendar from '../../schedule/TimeSlotCalendar';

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

	// FixedScheduleTable용 데이터 변환 (레거시, 제거 예정)
	const [tableData, setTableData] = useState<TimeScheduleRow[]>([...FIXED_ROWS]);

	// 순공시간 데이터를 별도로 관리
	const [netTimeData, setNetTimeData] = useState<Partial<TimeScheduleRow>>({});
	// 순공시간 변경사항을 추적 (저장하지 않은 변경사항)
	const [pendingNetTimeChanges, setPendingNetTimeChanges] = useState<Partial<TimeScheduleRow>>({});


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
					const dayKeys = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];

					// 순공시간 데이터 업데이트
					const netTimeUpdate: Partial<TimeScheduleRow> = {};
					dayKeys.forEach((dayKey, index) => {
						const summary = summaries.find((s: { day: string; netStudyTimeMinutes: number }) => s.day === dayKeys[index]);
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
			// startTime과 endTime으로부터 실제 duration 계산
			const timeSlotString = `${startTime}-${endTime}`;
			const calculatedHours = calculateSlotDuration(timeSlotString);

			timeSlotsHandler.addItem({
				id: uniqueId,
				day,
				startTime,
				endTime,
				activity,
				isFixed: timeType === 'fixed',
				studyHours: calculatedHours
			});

			toast.success(`${day} ${startTime}-${endTime} 시간 슬롯이 추가되었습니다.`);
		} else {
			// 시간 슬롯이 있으면 해당 요일만 업데이트
			const timeSlotString = `${startTime}-${endTime}`;
			const calculatedHours = calculateSlotDuration(timeSlotString);

			timeSlotsHandler.updateItem(existingSlot.id, {
				activity,
				isFixed: timeType === 'fixed',
				studyHours: calculatedHours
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
	// const calculateFixedTime = useCallback((dayField: string) => {
	// 	// 비고정 시간 슬롯들 가져오기
	// 	const timeSlotRows = tableData.filter(row => !row.isFixed);

	// 	// 해당 요일의 고정 시간 유형인 시간 슬롯들의 실제 시간 합계
	// 	const timeTypeFieldName = `${dayField}TimeType` as keyof TimeScheduleRow;

	// 	const fixedSlots = timeSlotRows.filter(row => row[timeTypeFieldName] === 'fixed');
	// 	const totalMinutes = fixedSlots.reduce((total, row) => {
	// 		return total + calculateSlotDuration(row.timeSlot);
	// 	}, 0);


	// 	return totalMinutes;
	// }, [tableData, calculateSlotDuration]);
	const calculateFixedTime = useCallback((dayField: string) => {
		const fixedTimeSlots = timeSlotsHandler.data.filter(
			(slot) => slot.isFixed === true && slot.day === dayField
		);

		return fixedTimeSlots.reduce(
			(total, slot) => total + (slot.studyHours || 0), 0
		);
	}, [timeSlotsHandler.data]);

	const calculateAvailableTime = useCallback((dayField: string) => {
		const availableTimeSlots = timeSlotsHandler.data.filter(
			(slot) => slot.isFixed === false && slot.day === dayField
		);

		return availableTimeSlots.reduce(
			(total, slot) => total + (slot.studyHours || 0), 0
		);
	}, [timeSlotsHandler.data]);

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
					const dayKeys = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];

					// 🎯 변경된 요일만 필터링해서 저장
					const changedDayKeys = Object.keys(pendingNetTimeChanges);

					const summaries = changedDayKeys.map((dayKey) => {
						const dayIndex = dayKeys.indexOf(dayKey);
						if (dayIndex === -1) return null; // 유효하지 않은 키 무시

						// 🎯 변경된 값은 pendingNetTimeChanges에서 직접 가져옴
						const changedValue = pendingNetTimeChanges[dayKey as keyof TimeScheduleRow] as number;

						return {
							day: dayKeys[dayIndex] as string,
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
					
					<TimeSlotCalendar
						timeSlots={timeSlotsHandler.data}
						isEditMode={isEditMode}
						onUpdateTimeSlot={(id, updates) => {
							timeSlotsHandler.updateItem(id, updates);
						}}
						onDeleteTimeSlot={(id) => {
							timeSlotsHandler.deleteItem(id);
						}}
						onAddTimeSlot={handleAddTimeSlotToCalendar}
					/>
				</CardContent>
			</Card>
		</div>
	);
}

