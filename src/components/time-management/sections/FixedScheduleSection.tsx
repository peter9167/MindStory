'use client';

import { v4 as uuidv4 } from 'uuid';
import dayjs from 'dayjs';

// UI 컴포넌트
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import DatePicker from '@/components/ui/date-picker';
import { Input } from '@/components/ui/input';
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";

// 고정 스케줄 설정 관리 API
import {
	createDefaultFixedScheduleSettings,
	fixedScheduleSettingsApi,
	validateFixedScheduleSettings
} from '@/lib/api/time-management/fixedScheduleSettings';

// 시간 슬롯 관리 API
import {
	createDefaultTimeSlot,
	timeSlotsApi,
	validateTimeSlots
} from '@/lib/api/time-management/timeSlots';

// 순공시간 관리 API
import {
	createDefaultNetStudyTime,
	netStudyTimesApi,
	validateNetStudyTimes
} from '@/lib/api/time-management/netStudyTimes';

import HoursTimePicker from '@/components/ui/hours-time-picker';

import { useTimeSlotSync } from '@/contexts/TimeSlotSyncContext';
import { useAutoSave } from '@/hooks/useAutoSave';
import type { TimeSlotUpdateFields } from '@/types/time-management';
import { FixedScheduleSettings } from '@/types/time-management';
import { AutoSaveIndicator } from '@/components/ui/auto-save-indicator';
import {
	Calendar,
	Edit2,
	Loader2
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import TimeSlotCalendar, { TimeSlotCalendarRef } from '../../schedule/TimeSlotCalendar';
import {
	Dialog,
	DialogContent,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from '@/components/ui/dialog';

interface FixedScheduleSectionProps {
	isEditMode: boolean;
	sessionId: string;
	onHandlerReady?: (handler: any) => void;
}

export default function FixedScheduleSection({
	isEditMode,
	sessionId,
	onHandlerReady
}: FixedScheduleSectionProps) {
	// TimeSlot 동기화 Context
	const { emitTimeSlotEvent, subscribeToSelfObservationEvents } = useTimeSlotSync();

	// TimeSlotCalendar ref (loadCustomActivities 호출용)
	const timeSlotCalendarRef = useRef<TimeSlotCalendarRef>(null);

	// Auto-save 핸들러로 고정 스케줄 설정 관리
	const settingsHandler = useAutoSave({
		sessionId,
		defaultItem: createDefaultFixedScheduleSettings,
		validate: validateFixedScheduleSettings,
		loadData: fixedScheduleSettingsApi.getAll,
		saveData: fixedScheduleSettingsApi.saveAll
	});

	// Auto-save 핸들러로 TimeSlot 관리
	const timeSlotsHandler = useAutoSave({
		sessionId,
		defaultItem: createDefaultTimeSlot,
		validate: validateTimeSlots,
		loadData: timeSlotsApi.getAll,
		saveData: timeSlotsApi.saveAll
	});

	// timeSlotsHandler를 ref로 관리 (무한 루프 방지)
	const timeSlotsHandlerRef = useRef(timeSlotsHandler);
	useEffect(() => {
		timeSlotsHandlerRef.current = timeSlotsHandler;
	}, [timeSlotsHandler]);

	// 고정 스케줄 설정 정보만 별도 관리 (DailyTimeSummary 로딩용)
	const [fixedScheduleSettings, setFixedScheduleSettings] = useState<FixedScheduleSettings | null>(null);

	// 순공시간 변경사항을 추적 (저장하지 않은 변경사항) - 날짜별로 관리
	const [pendingNetTimeChanges, setPendingNetTimeChanges] = useState<Record<string, Date | null>>({});

	// 사용자 정의 활동 관리
	const [customActivities, setCustomActivities] = useState<string[]>([]);
	const [isLoadingCustomActivities, setIsLoadingCustomActivities] = useState(false);
	const [isRenameDialogOpen, setIsRenameDialogOpen] = useState(false);
	const [renamingActivity, setRenamingActivity] = useState<{ oldName: string; newName: string } | null>(null);
	const [isRenaming, setIsRenaming] = useState(false);

	// 캘린더 뷰 및 날짜 범위 추적
	const [currentView, setCurrentView] = useState<'timeGridWeek' | 'dayGridMonth' | null>(null);
	const [currentDateRange, setCurrentDateRange] = useState<{ start: Date; end: Date } | null>(null);

	// currentDateRange를 ref로 관리하여 loadData에서 최신 값 참조
	const currentDateRangeRef = useRef<{ start: Date; end: Date } | null>(null);
	currentDateRangeRef.current = currentDateRange;

	// NetStudyTime 로드 및 상태 관리 (날짜 범위에 따라 동적 로드)
	const [netStudyTimes, setNetStudyTimes] = useState<any[]>([]);
	const [isLoadingNetStudyTimes, setIsLoadingNetStudyTimes] = useState(false);

	// NetStudyTime 로드 함수
	const loadNetStudyTimes = useCallback(async () => {
		if (!currentDateRangeRef.current) return;

		try {
			setIsLoadingNetStudyTimes(true);
			const result = await netStudyTimesApi.getByDateRange(
				currentDateRangeRef.current.start,
				currentDateRangeRef.current.end
			);
			setNetStudyTimes(result);
		} catch (error) {
			console.error('[NetStudyTime loadData] 로드 실패:', error);
		} finally {
			setIsLoadingNetStudyTimes(false);
		}
	}, []);

	// 사용자 정의 활동 로드
	const loadCustomActivities = useCallback(async () => {
		try {
			setIsLoadingCustomActivities(true);
			const response = await fetch(`/api/time-management/custom-activities?sessionId=${sessionId}`);
			if (response.ok) {
				const activities = await response.json();
				setCustomActivities(activities);
			}
		} catch (error) {
			console.error('Failed to load custom activities:', error);
		} finally {
			setIsLoadingCustomActivities(false);
		}
	}, [sessionId]);

	// 활동 이름 변경
	const handleRenameActivity = async () => {
		if (!renamingActivity || !renamingActivity.newName.trim()) {
			toast.error('새 활동 이름을 입력해주세요.');
			return;
		}

		try {
			setIsRenaming(true);
			const response = await fetch('/api/time-management/custom-activities/rename', {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					oldName: renamingActivity.oldName,
					newName: renamingActivity.newName.trim(),
					sessionId
				})
			});

			if (!response.ok) {
				const data = await response.json();
				throw new Error(data.error || '활동 이름 변경에 실패했습니다.');
			}

			// 성공 시 목록 갱신
			await loadCustomActivities();

			// TimeSlotCalendar의 목록도 갱신
			if (timeSlotCalendarRef.current) {
				await timeSlotCalendarRef.current.loadCustomActivities();
			}

			// TimeSlot 데이터 리로드 (activity 필드가 변경되었으므로)
			// timeSlotsHandler는 자동으로 리로드되므로 별도 처리 불필요

			toast.success('활동 이름이 변경되었습니다.');
			setIsRenameDialogOpen(false);
			setRenamingActivity(null);
		} catch (error: any) {
			console.error('Failed to rename activity:', error);
			toast.error(error.message || '활동 이름 변경에 실패했습니다.');
		} finally {
			setIsRenaming(false);
		}
	};

	// 통합 handler (checkSaveStatus만 - Auto-save 방식이므로 saveAll 불필요)
	const unifiedHandler = useMemo(() => ({
		checkSaveStatus: async () => {
			const settingsValidation = await settingsHandler.checkSaveStatus();
			const timeSlotsValidation = await timeSlotsHandler.checkSaveStatus();
			// netStudyTimes는 선택사항이므로 검증에서 제외

			const missingItems: string[] = [];

			// 설정 데이터 확인
			if (!settingsValidation.hasData) {
				missingItems.push('고정 시간표 설정을 추가해주세요');
			} else {
				// 세부 항목 확인
				const settings = settingsHandler.data[0];
				if (!settings?.name?.trim()) missingItems.push('스케줄 이름이 비어있습니다');
				if (!settings?.startDate) missingItems.push('시작일이 비어있습니다');
				if (!settings?.endDate) missingItems.push('종료일이 비어있습니다');
			}

			// 시간 슬롯 확인
			if (!timeSlotsValidation.hasData) {
				missingItems.push('주간 시간표를 추가해주세요 (최소 1개 이상의 시간 슬롯)');
			}

			missingItems.push(...settingsValidation.missingItems);
			missingItems.push(...timeSlotsValidation.missingItems);

			const hasData = settingsValidation.hasData && timeSlotsValidation.hasData;
			const isValid = settingsValidation.isValid && timeSlotsValidation.isValid;

			return {
				hasData,
				isValid,
				missingItems
			};
		}
	}), [settingsHandler, timeSlotsHandler]);

	// 고정 스케줄 설정 정보 로드를 위한 설정 확인
	const loadFixedScheduleInfo = useCallback(async (): Promise<FixedScheduleSettings | null> => {
		try {
			const settingsData = await fixedScheduleSettingsApi.getAll(sessionId);
			if (settingsData.length > 0) {
				const setting = settingsData[0];
				if (setting?.id) {
					const scheduleSettings: FixedScheduleSettings = {
						id: setting.id,
						userId: setting.userId,
						sessionId: setting.sessionId,
						name: setting.name,
						startDate: setting.startDate,
						endDate: setting.endDate,
						createdAt: setting.createdAt,
						updatedAt: setting.updatedAt,
						timeSlots: []
					};
					setFixedScheduleSettings(scheduleSettings);
					return scheduleSettings;
				}
			}
			return null;
		} catch (error) {
			console.error('고정 스케줄 설정 정보 로드 실패:', error);
			return null;
		}
	}, [sessionId]);

	// 데이터 초기화 - settingsHandler가 자동으로 처리
	useEffect(() => {
		if (settingsHandler.data.length === 0 && settingsHandler.isLoading == false) {
			settingsHandler.addItem(true); // 조용히 기본 데이터 추가
		}
	}, []);

	// 고정 스케줄 설정 정보 로딩
	useEffect(() => {
		loadFixedScheduleInfo();
	}, [loadFixedScheduleInfo]);

	// currentDateRange 변경 시 NetStudyTime 리로드
	useEffect(() => {
		if (currentDateRange) {
			loadNetStudyTimes();
		}
	}, [currentDateRange, loadNetStudyTimes]);

	// customActivities 초기 로드
	useEffect(() => {
		loadCustomActivities();
	}, [loadCustomActivities]);

	// 통합 handler를 상위 컴포넌트에 전달
	useEffect(() => {
		if (onHandlerReady) {
			onHandlerReady(unifiedHandler);
		}
	}, [onHandlerReady, unifiedHandler]);

	// 역방향 동기화: 자기 관찰 → 주간 시간표
	useEffect(() => {
		const unsubscribe = subscribeToSelfObservationEvents((event) => {
			switch (event.type) {
				case 'UPDATE': {
					// sourceTimeSlotId로 해당 TimeSlot 찾기 (ref 사용)
					const timeSlot = timeSlotsHandlerRef.current.data.find(ts => ts.id === event.sourceTimeSlotId);
					if (!timeSlot) return;

					const updates: any = {};

					if (event.activity !== undefined) {
						updates.activity = event.activity;
					}

					// 분 단위 시간을 받아서 원본 날짜를 유지하며 시간만 변경
					if (event.startTimeMinutes !== undefined) {
						const hours = Math.floor(event.startTimeMinutes / 60);
						const minutes = event.startTimeMinutes % 60;
						const originalDate = dayjs(timeSlot.startDateTime);
						updates.startDateTime = originalDate.hour(hours).minute(minutes).second(0).millisecond(0).toDate();
					}

					if (event.endTimeMinutes !== undefined) {
						const hours = Math.floor(event.endTimeMinutes / 60);
						const minutes = event.endTimeMinutes % 60;
						const originalDate = dayjs(timeSlot.endDateTime);
						updates.endDateTime = originalDate.hour(hours).minute(minutes).second(0).millisecond(0).toDate();
					}

					// studyHours 재계산 (시간 변경 시)
					if (event.startTimeMinutes !== undefined || event.endTimeMinutes !== undefined) {
						const start = updates.startDateTime || timeSlot.startDateTime;
						const end = updates.endDateTime || timeSlot.endDateTime;
						updates.studyHours = (new Date(end).getTime() - new Date(start).getTime()) / (1000 * 60);
					}

					if (Object.keys(updates).length > 0) {
						timeSlotsHandlerRef.current.updateItem(timeSlot.id, updates);
						toast.success('자기 관찰 변경사항이 주간 시간표에 반영되었습니다.');
					}
					break;
				}
				case 'DELETE': {
					// sourceTimeSlotId로 해당 TimeSlot 찾아서 삭제
					if (event.sourceTimeSlotId) {
						const timeSlot = timeSlotsHandlerRef.current.data.find(ts => ts.id === event.sourceTimeSlotId);
						if (timeSlot) {
							timeSlotsHandlerRef.current.deleteItem(timeSlot.id);
							toast.success('자기 관찰에서 삭제한 시간 슬롯이 주간 시간표에서도 삭제되었습니다.');
						}
					}
					break;
				}
			}
		});

		return () => unsubscribe();
	}, [subscribeToSelfObservationEvents]);

	/**
	 * 달력에서 특정 요일에 새로운 시간 슬롯 추가
	 */
	const handleAddTimeSlotToCalendar = async (startDateTime: Date, endDateTime: Date, timeType: 'fixed' | 'available', activity: string) => {
		// 임시 스케줄이라도 시간 슬롯 추가를 허용
		if (!fixedScheduleSettings && (!settingsHandler.data[0]?.name?.trim())) {
			toast.error('먼저 스케줄 이름을 입력해주세요.');
			return;
		}

		let currentScheduleSettings = fixedScheduleSettings;

		// fixedScheduleSettings가 없으면 먼저 settings를 저장하고 로드
		if (!currentScheduleSettings) {
			try {
				// 1. settingsHandler를 즉시 저장
				await settingsHandler.saveNow();
				// 2. DB에서 저장된 settings를 다시 로드하고 반환값 사용
				currentScheduleSettings = await loadFixedScheduleInfo();

				if (!currentScheduleSettings) {
					toast.error('스케줄 설정을 저장하는 중 오류가 발생했습니다.');
					return;
				}
			} catch (error) {
				console.error('고정 스케줄 설정 저장/로드 실패:', error);
				toast.error('스케줄 설정을 저장하는 중 오류가 발생했습니다.');
				return;
			}
		}

		// fixedScheduleId 설정 (currentScheduleSettings 사용)
		const fixedScheduleId = currentScheduleSettings.id;

		if (!fixedScheduleId) {
			toast.error('스케줄 설정을 먼저 저장해주세요.');
			return;
		}

		// duration 계산
		const durationMinutes = (endDateTime.getTime() - startDateTime.getTime()) / (1000 * 60);

		// 새로운 시간 슬롯 추가
		const uniqueId = uuidv4();
		const newTimeSlot = {
			id: uniqueId,
			fixedScheduleId,
			startDateTime,
			endDateTime,
			activity,
			isFixed: timeType === 'fixed',
			studyHours: durationMinutes,
			netStudyTimeId: null,
			netStudyTime: null,
			createdAt: new Date(),
			updatedAt: new Date()
		};

		timeSlotsHandler.addItem(newTimeSlot as any);

		// 자기 관찰 섹션에 이벤트 발행
		emitTimeSlotEvent({
			type: 'ADD',
			timeSlot: newTimeSlot
		});

		toast.success(`시간 슬롯이 추가되었습니다.`);
	};


	/**
	 * 순공시간 변경 핸들러
	 */
	const handleNetStudyTimeChange = (dateStr: string, date: Date | null) => {
		console.log('[순공시간 변경]', { dateStr, date });
		setPendingNetTimeChanges(prev => {
			const updated = {
				...prev,
				[dateStr]: date
			};
			console.log('[pendingNetTimeChanges 업데이트됨]', updated);
			return updated;
		});
	};

	/**
	 * 순공시간 Auto-save (pendingNetTimeChanges 변경 시 자동 저장)
	 */
	const saveNetStudyTimesDebounced = useCallback(async () => {
		if (Object.keys(pendingNetTimeChanges).length === 0) return;

		try {
			const dataToSave = Object.entries(pendingNetTimeChanges).map(([dateStr, date]) => {
				const duration = date ? (date.getHours() * 60 + date.getMinutes()) : 0;
				const existingItem = netStudyTimes.find(
					item => dayjs.utc(item.date).format('YYYY-MM-DD') === dateStr
				);

				return {
					id: existingItem?.id || uuidv4(),
					date: dayjs.utc(dateStr).toDate(),
					duration
				};
			});

			await netStudyTimesApi.saveAll(dataToSave);
			setPendingNetTimeChanges({});
			await loadNetStudyTimes();
		} catch (error) {
			console.error('순공시간 저장 실패:', error);
		}
	}, [pendingNetTimeChanges, netStudyTimes, loadNetStudyTimes]);

	// pendingNetTimeChanges 변경 시 1초 후 자동 저장
	useEffect(() => {
		if (Object.keys(pendingNetTimeChanges).length === 0) return;

		const timer = setTimeout(() => {
			saveNetStudyTimesDebounced();
		}, 1000);

		// 클린업: 페이지를 벗어날 때 즉시 저장
		return () => {
			clearTimeout(timer);
			// 미저장 변경사항이 있다면 즉시 저장
			if (Object.keys(pendingNetTimeChanges).length > 0) {
				saveNetStudyTimesDebounced();
			}
		};
	}, [pendingNetTimeChanges, saveNetStudyTimesDebounced]);

	// 분 단위를 "Xh Ym" 형식으로 변환
	const formatMinutes = (minutes: number): string => {
		const hours = Math.floor(minutes / 60);
		const mins = minutes % 60;
		if (hours === 0) return `${mins}분`;
		if (mins === 0) return `${hours}시간`;
		return `${hours}시간 ${mins}분`;
	};

	// 분 단위를 Date 객체로 변환 (시간 선택기용)
	const convertMinutesToDate = (minutes: number): Date => {
		const d = new Date();
		d.setHours(Math.floor(minutes / 60));
		d.setMinutes(minutes % 60);
		d.setSeconds(0);
		d.setMilliseconds(0);
		return d;
	};

	// 날짜별 시간 통계 (Week 뷰용)
	const dailyTimeStats = useMemo(() => {
		if (!currentDateRange || currentView !== 'timeGridWeek') {
			return [];
		}

		const stats: Array<{
			date: Date;
			dayOfWeek: string;
			fixedMinutes: number;
			availableMinutes: number;
			netStudyMinutes: number;
		}> = [];

		const currentDate = new Date(currentDateRange.start);

		// 7일간 순회 (일~토)
		for (let i = 0; i < 7; i++) {
			const dateStr = dayjs(currentDate).format('YYYY-MM-DD');

			// 해당 날짜의 TimeSlot 필터링 및 합계
			let fixedMinutes = 0;
			let availableMinutes = 0;

			timeSlotsHandler.data.forEach(slot => {
				const slotDate = dayjs(slot.startDateTime).format('YYYY-MM-DD');
				if (slotDate === dateStr) {
					const duration = (new Date(slot.endDateTime).getTime() - new Date(slot.startDateTime).getTime()) / (1000 * 60);
					if (slot.isFixed) {
						fixedMinutes += duration;
					} else {
						availableMinutes += duration;
					}
				}
			});

			// 해당 날짜의 NetStudyTime 찾기 (UTC 기준으로 비교)
			const netTime = netStudyTimes.find(
				nt => dayjs.utc(nt.date).format('YYYY-MM-DD') === dateStr
			);

			// 요일 이름 배열
			const dayNames = ['일', '월', '화', '수', '목', '금', '토'] as const;

			stats.push({
				date: new Date(currentDate),
				dayOfWeek: dayNames[currentDate.getDay()] as string,
				fixedMinutes: Math.round(fixedMinutes),
				availableMinutes: Math.round(availableMinutes),
				netStudyMinutes: netTime?.duration || 0
			});

			currentDate.setDate(currentDate.getDate() + 1);
		}

		return stats;
	}, [currentDateRange, currentView, timeSlotsHandler.data, netStudyTimes]);

	return (
		<div className="space-y-6">
			{/* 활동 목표 및 방법 안내 카드 */}
			<Card>
				<CardContent className="pt-6 space-y-4">
					{/* 활동목표 섹션 */}
					<div>
						<h4 className="font-semibold text-gray-800 mb-2">활동목표</h4>
						<div className="bg-gray-50 p-4 rounded-lg border border-border">
							<p className="text-sm text-gray-700 leading-relaxed font-semibold">
								① 주간 고정 스케줄을 체계적으로 관리하고 시간대별 활동을 계획하여 규칙적인 생활 패턴을 구축할 수 있다.
							</p>
							<p className="text-sm text-gray-700 leading-relaxed mt-2 font-semibold">
								② 반복되는 일정들을 미리 설정하여 효율적인 시간 배분을 실현하고 학습 시간을 확보할 수 있다.
							</p>
						</div>
					</div>

					{/* 활동방법 섹션 */}
					<div>
						<h4 className="font-semibold text-gray-800 mb-2">활동방법</h4>
						<div className="bg-gray-50 p-4 rounded-lg space-y-2 border border-border">
							<p className="text-sm text-gray-700 font-semibold">
								시작일과 종료일을 설정하고, 주간 시간표에 고정적으로 반복되는 활동들(수업, 식사, 수면 등)을 배치하여 체계적인 일정 관리 기반을 마련한다.
							</p>
							<div className="pt-2 border-t border-gray-200 space-y-2">
								<div>
									<p className="text-xs text-gray-600 font-medium">※ 필수 입력 항목</p>
									<ul className="text-xs text-gray-600 mt-1 space-y-0.5 ml-4">
										<li>• 스케줄 이름, 시작일, 종료일</li>
									</ul>
								</div>
								<div className="pt-2 border-t border-gray-200">
									<p className="text-xs text-gray-600 font-medium">※ 시간표 편집 단축키</p>
									<ul className="text-xs text-gray-600 mt-1 space-y-0.5 ml-4">
										<li>• 일반 클릭: 활동 내용 수정</li>
										<li>• Shift + 클릭: 시간 슬롯 삭제</li>
										<li>• Ctrl/Cmd + 클릭: 고정시간 ↔ 가용시간 전환</li>
									</ul>
								</div>
							</div>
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

						{/* Auto-save 상태 표시 */}
						{isEditMode && (
							<AutoSaveIndicator isSaving={settingsHandler.isSaving} />
						)}
					</div>
				</CardHeader>
				<CardContent className="space-y-6">
					{/* 스케줄 이름 */}
					<div>
						<label className="block text-sm font-medium text-gray-700 mb-2">
							스케줄 이름 <span className="text-red-500">*</span>
						</label>
						{/* TODO(human): 디버깅 로그 추가 - isEditMode, settingsHandler 상태 확인 */}
						{isEditMode ? (
							<Input
								value={settingsHandler.data[0]?.name || ''}
								onChange={(e) => {
									const firstItem = settingsHandler.data[0];
									if (firstItem) {
										settingsHandler.updateItem(firstItem.id, { name: e.target.value });
									} else {
										// 데이터가 없는 경우 새로 추가
										settingsHandler.addItem({ name: e.target.value });
									}
								}}
								placeholder="나의 고정 시간 관리"
								className="w-full"
							/>
						) : (
							<div className="p-3 bg-gray-50 rounded-md text-gray-900 border">
								{settingsHandler.data[0]?.name || '스케줄 이름이 설정되지 않았습니다'}
							</div>
						)}
					</div>

					{/* 기간 설정 */}
					<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
						<div>
							<label className="block text-sm font-medium text-gray-700 mb-2">
								시작일 <span className="text-red-500">*</span>
							</label>
							{isEditMode ? (
								<div>
									<DatePicker
										value={settingsHandler.data[0]?.startDate ? dayjs(settingsHandler.data[0].startDate).format('YYYY-MM-DD') : ''}
										onChange={(date) => {
											const firstItem = settingsHandler.data[0];
											if (firstItem) {
												settingsHandler.updateItem(firstItem.id, { startDate: new Date(date) });
											} else {
												// 데이터가 없는 경우 새로 추가
												settingsHandler.addItem({ startDate: new Date(date) });
											}
										}}
										placeholder="시작일 선택"
									/>
								</div>
							) : (
								<div className="p-3 bg-gray-50 rounded-md text-gray-900 border">
									{settingsHandler.data[0]?.startDate ? new Date(settingsHandler.data[0].startDate).toLocaleDateString() : '시작일이 설정되지 않았습니다'}
								</div>
							)}
						</div>

						<div>
							<label className="block text-sm font-medium text-gray-700 mb-2">
								종료일 <span className="text-red-500">*</span>
							</label>
							{isEditMode ? (
								<div>
									<DatePicker
										value={settingsHandler.data[0]?.endDate ? dayjs(settingsHandler.data[0].endDate).format('YYYY-MM-DD') : ''}
										onChange={(date) => {
											const firstItem = settingsHandler.data[0];
											if (firstItem) {
												settingsHandler.updateItem(firstItem.id, { endDate: new Date(date) });
											} else {
												// 데이터가 없는 경우 새로 추가
												settingsHandler.addItem({ endDate: new Date(date) });
											}
										}}
										placeholder="종료일 선택"
										minDate={settingsHandler.data[0]?.startDate}
									/>
								</div>
							) : (
								<div className="p-3 bg-gray-50 rounded-md text-gray-900 border">
									{settingsHandler.data[0]?.endDate ? new Date(settingsHandler.data[0].endDate).toLocaleDateString() : '종료일이 설정되지 않았습니다'}
								</div>
							)}
						</div>
					</div>

				</CardContent>
			</Card>

			{/* 사용자 정의 활동 관리 (편집 모드에서만 표시) */}
			{isEditMode && customActivities.length > 0 && (
				<Card>
					<CardHeader>
						<div className="flex items-center justify-between">
							<CardTitle className="text-xl font-semibold text-gray-800">
								사용자 정의 활동 관리
							</CardTitle>
							{isLoadingCustomActivities && (
								<Loader2 className="h-4 w-4 animate-spin text-gray-500" />
							)}
						</div>
					</CardHeader>
					<CardContent>
						<div className="text-sm text-gray-600 mb-4">
							직접 입력으로 추가한 활동의 이름을 변경할 수 있습니다.
						</div>

						{/* 데스크톱: 테이블 형태 */}
						<div className="hidden md:block border rounded-md">
							<Table>
								<TableHeader>
									<TableRow className="hover:bg-transparent">
										<TableHead>활동 이름</TableHead>
										<TableHead className="text-right">작업</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{customActivities.map((activity) => (
										<TableRow key={activity} className="hover:bg-transparent">
											<TableCell className="font-medium">{activity}</TableCell>
											<TableCell className="text-right">
												<Button
													variant="ghost"
													size="sm"
													onClick={() => {
														setRenamingActivity({ oldName: activity, newName: activity });
														setIsRenameDialogOpen(true);
													}}
													className="h-8 w-8 p-0"
												>
													<Edit2 className="h-4 w-4" />
												</Button>
											</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
						</div>

						{/* 모바일: 카드 형태 */}
						<div className="md:hidden space-y-2">
							{customActivities.map((activity) => (
								<div key={activity} className="border border-border rounded-lg p-3 bg-white flex items-center justify-between">
									<span className="font-medium text-gray-900">{activity}</span>
									<Button
										variant="ghost"
										size="sm"
										onClick={() => {
											setRenamingActivity({ oldName: activity, newName: activity });
											setIsRenameDialogOpen(true);
										}}
										className="h-8 w-8 p-0"
									>
										<Edit2 className="h-4 w-4" />
									</Button>
								</div>
							))}
						</div>
					</CardContent>
				</Card>
			)}

			{/* 주간 시간표 */}
			<Card>
				<CardHeader>
					<div className="flex items-center justify-between">
						<div className="flex items-center space-x-2">
							<Calendar className="h-5 w-5 text-gray-600" />
							<CardTitle className="text-xl font-semibold text-gray-800">
								주간 시간표
							</CardTitle>
						</div>

						{/* Auto-save 상태 표시 */}
						{isEditMode && (
							<AutoSaveIndicator isSaving={timeSlotsHandler.isSaving} />
						)}
					</div>
				</CardHeader>
				<CardContent>
					<TimeSlotCalendar
						ref={timeSlotCalendarRef}
						timeSlots={timeSlotsHandler.data}
						isEditMode={isEditMode}
						sessionId={sessionId}
						onUpdateTimeSlot={(id, updates: TimeSlotUpdateFields) => {
							// 로컬 상태 업데이트
							timeSlotsHandler.updateItem(id, updates);

							// 자기 관찰 섹션에 업데이트 이벤트 발행
							emitTimeSlotEvent({
								type: 'UPDATE',
								id,
								timeSlot: updates
							});
						}}
						onDeleteTimeSlot={(id) => {
							// 로컬 상태에서 삭제
							timeSlotsHandler.deleteItem(id);

							// 자기 관찰 섹션에 삭제 이벤트 발행
							emitTimeSlotEvent({
								type: 'DELETE',
								id
							});
						}}
						onAddTimeSlot={handleAddTimeSlotToCalendar}
						onViewChange={setCurrentView}
						onDateRangeChange={(start, end) => setCurrentDateRange({ start, end })}
					/>

					{/* 주간 시간 통계 (Week 뷰에서만 표시) */}
					{currentView === 'timeGridWeek' && dailyTimeStats.length > 0 && (
						<div className="mt-6">
							<h3 className="text-lg font-semibold text-gray-800 mb-3">주간 시간 통계</h3>

							{/* 데스크톱: 테이블 형태 */}
							<div className="hidden md:block border rounded-md">
								<Table>
									<TableHeader>
										<TableRow className="hover:bg-transparent">
											<TableHead>날짜</TableHead>
											<TableHead className="text-center">고정시간</TableHead>
											<TableHead className="text-center">가용시간</TableHead>
											<TableHead className="text-center">순공시간</TableHead>
										</TableRow>
									</TableHeader>
									<TableBody>
										{dailyTimeStats.map((stat, idx) => {
											const dateStr = dayjs(stat.date).format('YYYY-MM-DD');
											const currentNetStudyDate = pendingNetTimeChanges[dateStr] ?? convertMinutesToDate(stat.netStudyMinutes);

											return (
												<TableRow key={idx} className="hover:bg-transparent">
													<TableCell className="font-medium">
														{stat.dayOfWeek} {stat.date.getMonth() + 1}/{stat.date.getDate()}
													</TableCell>
													<TableCell className="text-center">{formatMinutes(stat.fixedMinutes)}</TableCell>
													<TableCell className="text-center">{formatMinutes(stat.availableMinutes)}</TableCell>
													<TableCell>
														{isEditMode ? (
															<div className="flex justify-center items-center">
																<HoursTimePicker
																	date={currentNetStudyDate}
																	setDate={(date) => handleNetStudyTimeChange(dateStr, date)}
																/>
															</div>
														) : (
															<div className="text-center">
																{formatMinutes(currentNetStudyDate.getHours() * 60 + currentNetStudyDate.getMinutes())}
															</div>
														)}
													</TableCell>
												</TableRow>
											);
										})}
									</TableBody>
								</Table>
							</div>

							{/* 모바일: 카드 형태 */}
							<div className="md:hidden space-y-3 ">
								{dailyTimeStats.map((stat, idx) => {
									const dateStr = dayjs(stat.date).format('YYYY-MM-DD');
									const currentNetStudyDate = pendingNetTimeChanges[dateStr] ?? convertMinutesToDate(stat.netStudyMinutes);

									return (
										<div key={idx} className="border border-border rounded-lg p-4 bg-white">
											<div className="font-semibold text-gray-900 mb-3">
												{stat.dayOfWeek} {stat.date.getMonth() + 1}/{stat.date.getDate()}
											</div>
											<div className="space-y-2">
												<div className="flex justify-between items-center">
													<span className="text-sm text-gray-600">고정시간</span>
													<span className="text-sm font-medium">{formatMinutes(stat.fixedMinutes)}</span>
												</div>
												<div className="flex justify-between items-center">
													<span className="text-sm text-gray-600">가용시간</span>
													<span className="text-sm font-medium">{formatMinutes(stat.availableMinutes)}</span>
												</div>
												<div className="flex justify-between items-center">
													<span className="text-sm text-gray-600">순공시간</span>
													{isEditMode ? (
														<HoursTimePicker
															date={currentNetStudyDate}
															setDate={(date) => handleNetStudyTimeChange(dateStr, date ?? null)}
														/>
													) : (
														<span className="text-sm font-medium">{formatMinutes(currentNetStudyDate.getHours() * 60 + currentNetStudyDate.getMinutes())}</span>
													)}
												</div>
											</div>
										</div>
									);
								})}
							</div>
						</div>
					)}
				</CardContent>
			</Card>

			{/* 활동 이름 변경 다이얼로그 */}
			<Dialog open={isRenameDialogOpen} onOpenChange={setIsRenameDialogOpen}>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>활동 이름 변경</DialogTitle>
					</DialogHeader>

					<div className="space-y-4 py-4">
						<div className="space-y-2">
							<label className="text-sm font-medium text-gray-700">
								기존 이름
							</label>
							<div className="p-3 bg-gray-50 rounded-md text-gray-900 border">
								{renamingActivity?.oldName}
							</div>
						</div>

						<div className="space-y-2">
							<label className="text-sm font-medium text-gray-700">
								새 이름 <span className="text-red-500">*</span>
							</label>
							<Input
								value={renamingActivity?.newName || ''}
								onChange={(e) => {
									if (renamingActivity) {
										setRenamingActivity({
											...renamingActivity,
											newName: e.target.value
										});
									}
								}}
								placeholder="새 활동 이름 입력"
								onKeyDown={(e) => {
									if (e.key === 'Enter' && !isRenaming) {
										handleRenameActivity();
									}
								}}
								autoFocus
							/>
						</div>
					</div>

					<DialogFooter className="gap-2">
						<Button
							variant="outline"
							onClick={() => {
								setIsRenameDialogOpen(false);
								setRenamingActivity(null);
							}}
							disabled={isRenaming}
						>
							취소
						</Button>
						<Button
							onClick={handleRenameActivity}
							disabled={isRenaming || !renamingActivity?.newName.trim()}
							className="bg-secondary-600 hover:bg-secondary-700"
						>
							{isRenaming ? (
								<>
									<Loader2 className="h-4 w-4 mr-2 animate-spin" />
									변경 중...
								</>
							) : (
								'변경'
							)}
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</div>
	);
}

