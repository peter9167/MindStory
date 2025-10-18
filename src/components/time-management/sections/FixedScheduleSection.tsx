'use client';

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
import { useBatchDataHandler } from '@/hooks/useBatchDataHandler';
import type { TimeSlotUpdateFields } from '@/types/time-management';
import { FixedScheduleSettings } from '@/types/time-management';
import {
	Calendar
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import TimeSlotCalendar from '../../schedule/TimeSlotCalendar';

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
	const { emitTimeSlotEvent } = useTimeSlotSync();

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

	// 고정 스케줄 설정 정보만 별도 관리 (DailyTimeSummary 로딩용)
	const [fixedScheduleSettings, setFixedScheduleSettings] = useState<FixedScheduleSettings | null>(null);

	// 순공시간 변경사항을 추적 (저장하지 않은 변경사항) - 날짜별로 관리
	const [pendingNetTimeChanges, setPendingNetTimeChanges] = useState<Record<string, Date | null>>({});

	// 캘린더 뷰 및 날짜 범위 추적
	const [currentView, setCurrentView] = useState<'timeGridWeek' | 'dayGridMonth' | null>(null);
	const [currentDateRange, setCurrentDateRange] = useState<{ start: Date; end: Date } | null>(null);

	// currentDateRange를 ref로 관리하여 loadData에서 최신 값 참조
	const currentDateRangeRef = useRef<{ start: Date; end: Date } | null>(null);
	currentDateRangeRef.current = currentDateRange;

	// NetStudyTime 배치 핸들러 - currentDateRange에 따라 동적으로 로드
	const netStudyTimesHandler = useBatchDataHandler({
		apiEndpoint: '/api/time-management/net-study-times/batch',
		sessionId: '', // 빈 문자열 (수동 reload 사용)
		defaultItem: createDefaultNetStudyTime,
		modelName: 'NetStudyTime',
		validate: validateNetStudyTimes,
		loadData: async () => {
			try {
				// 현재 보고 있는 주간 범위의 NetStudyTime 로드 (ref 사용)
				console.log('[NetStudyTime loadData] currentDateRange:', currentDateRangeRef.current);
				if (!currentDateRangeRef.current) {
					console.log('[NetStudyTime loadData] currentDateRange 없음 - 빈 배열 반환');
					return [];
				}
				const result = await netStudyTimesApi.getByDateRange(
					currentDateRangeRef.current.start,
					currentDateRangeRef.current.end
				);
				console.log('[NetStudyTime loadData] 로드 완료:', result);
				return result;
			} catch (error) {
				console.error('[NetStudyTime loadData] 로드 실패:', error);
				return [];
			}
		}
	});

	// 통합 handler 생성 (3개의 sub-handler를 통합)
	const unifiedHandler = useMemo(() => ({
		checkSaveStatus: async () => {
			const settingsValidation = await settingsHandler.checkSaveStatus();
			const timeSlotsValidation = await timeSlotsHandler.checkSaveStatus();
			// netStudyTimesHandler는 선택사항이므로 검증에서 제외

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
		},
		hasUnsavedChanges:
			settingsHandler.hasUnsavedChanges ||
			timeSlotsHandler.hasUnsavedChanges ||
			Object.keys(pendingNetTimeChanges).length > 0, // 순공시간 미저장 변경사항도 포함
		saveAll: async () => {
			// 1단계: FixedScheduleSettings 먼저 저장 (DB에 실제 ID 생성)
			const settingsResult = await settingsHandler.saveAll();

			// Settings 저장 실패 시 조기 종료
			if (!settingsResult.success) {
				return {
					success: false,
					serverErrors: settingsResult.serverErrors
				};
			}

			// 2단계: TimeSlots의 fixedScheduleId 업데이트 (temp-ID를 실제 ID로 교체)
			const actualFixedScheduleId = settingsHandler.data[0]?.id;
			if (actualFixedScheduleId) {
				timeSlotsHandler.data.forEach(slot => {
					if (slot.fixedScheduleId?.startsWith?.('temp-') || !slot.fixedScheduleId) {
						timeSlotsHandler.updateItem(slot.id, {
							fixedScheduleId: actualFixedScheduleId
						});
					}
				});
			}

			// 3단계: TimeSlots 저장 (실제 fixedScheduleId 사용)
			const timeSlotsResult = await timeSlotsHandler.saveAll();

			// 4단계: NetStudyTimes 저장 (있는 경우만)
			if (Object.keys(pendingNetTimeChanges).length > 0) {
				try {
					const createItems: Array<{ date: Date; duration: number }> = [];
					const updateItems: Array<{ id: string; data: { duration: number } }> = [];

					Object.entries(pendingNetTimeChanges).forEach(([dateStr, date]) => {
						const duration = date ? (date.getHours() * 60 + date.getMinutes()) : 0;
						const existingItem = netStudyTimesHandler.data.find(
							item => dayjs.utc(item.date).format('YYYY-MM-DD') === dateStr
						);

						if (existingItem) {
							updateItems.push({ id: existingItem.id, data: { duration } });
						} else {
							const utcDate = dayjs.utc(dateStr).toDate();
							createItems.push({ date: utcDate, duration });
						}
					});

					const response = await fetch('/api/time-management/net-study-times/batch', {
						method: 'POST',
						headers: { 'Content-Type': 'application/json' },
						credentials: 'include',
						body: JSON.stringify({
							sessionId: sessionId || 'default',
							operations: { create: createItems, update: updateItems, delete: [] }
						})
					});

					if (response.ok) {
						setPendingNetTimeChanges({});
						await netStudyTimesHandler.reload();
					}
				} catch (error) {
					console.error('순공시간 저장 실패:', error);
				}
			}

			// 결과 통합
			const serverErrors: string[] = [];
			if (!settingsResult.success && settingsResult.serverErrors) {
				serverErrors.push(...settingsResult.serverErrors);
			}
			if (!timeSlotsResult.success && timeSlotsResult.serverErrors) {
				serverErrors.push(...timeSlotsResult.serverErrors);
			}

			return {
				success: settingsResult.success && timeSlotsResult.success,
				serverErrors: serverErrors.length > 0 ? serverErrors : undefined
			};
		}
	}), [settingsHandler, timeSlotsHandler, netStudyTimesHandler, pendingNetTimeChanges, sessionId]);

	// 순공시간 데이터 로드 함수 제거 - netStudyTimesHandler가 자동으로 처리

	// 고정 스케줄 설정 정보 로드를 위한 설정 확인
	const loadFixedScheduleInfo = useCallback(async () => {
		try {
			const settingsData = await fixedScheduleSettingsApi.getAll(sessionId);
			if (settingsData.length > 0) {
				const setting = settingsData[0];
				if (setting?.id) {
					setFixedScheduleSettings({
						id: setting.id,
						userId: setting.userId,
						sessionId: setting.sessionId,
						name: setting.name,
						startDate: setting.startDate,
						endDate: setting.endDate,
						createdAt: setting.createdAt,
						updatedAt: setting.updatedAt,
						timeSlots: []
					});
				}
			}
		} catch (error) {
			console.error('고정 스케줄 설정 정보 로드 실패:', error);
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
		console.log('[useEffect] currentDateRange 변경됨:', currentDateRange);
		if (currentDateRange) {
			console.log('[useEffect] NetStudyTime reload 호출');
			netStudyTimesHandler.reload();
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [currentDateRange]);

	// 통합 handler를 상위 컴포넌트에 전달
	useEffect(() => {
		if (onHandlerReady) {
			onHandlerReady(unifiedHandler);
		}
	}, [onHandlerReady, unifiedHandler]);

	/**
	 * 달력에서 특정 요일에 새로운 시간 슬롯 추가
	 */
	const handleAddTimeSlotToCalendar = (startDateTime: Date, endDateTime: Date, timeType: 'fixed' | 'available', activity: string) => {
		// 임시 스케줄이라도 시간 슬롯 추가를 허용
		if (!fixedScheduleSettings && (!settingsHandler.data[0]?.name?.trim())) {
			toast.error('먼저 스케줄 이름을 입력해주세요.');
			return;
		}

		// fixedScheduleId 설정
		const fixedScheduleId = fixedScheduleSettings?.id || settingsHandler.data[0]?.id || '';

		// duration 계산
		const durationMinutes = (endDateTime.getTime() - startDateTime.getTime()) / (1000 * 60);

		// 새로운 시간 슬롯 추가
		const uniqueId = `temp-${Date.now()}`;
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
	 * 고정 시간표 설정 저장 핸들러 - 배치 핸들러 사용
	 */
	const handleSaveSettings = async () => {
		try {
			await settingsHandler.saveAll();
			// 성공 시 fixedScheduleSettings 업데이트
			if (settingsHandler.data.length > 0) {
				const settings = settingsHandler.data[0];
				if (settings) {
					setFixedScheduleSettings({
						id: settings.id,
						userId: settings.userId,
						sessionId: settings.sessionId,
						name: settings.name,
						startDate: settings.startDate,
						endDate: settings.endDate,
						createdAt: settings.createdAt,
						updatedAt: settings.updatedAt,
						timeSlots: []
					});
				}
			}
		} catch (error) {
			console.error('설정 저장 실패:', error);
			toast.error('설정 저장 중 오류가 발생했습니다.');
		}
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

			// 순공시간 변경사항이 있는 경우에만 저장
			let netTimeSaveCount = 0;
			if (Object.keys(pendingNetTimeChanges).length > 0) {
				try {
					console.log('[순공시간 저장 시작]', pendingNetTimeChanges);
					console.log('[현재 netStudyTimesHandler.data]', netStudyTimesHandler.data);

					// pendingNetTimeChanges를 create/update 작업으로 분류
					const createItems: Array<{ date: Date; duration: number }> = [];
					const updateItems: Array<{ id: string; data: { duration: number } }> = [];

					Object.entries(pendingNetTimeChanges).forEach(([dateStr, date]) => {
						// Date → 분으로 변환
						const duration = date ? (date.getHours() * 60 + date.getMinutes()) : 0;

						const existingItem = netStudyTimesHandler.data.find(
							item => dayjs.utc(item.date).format('YYYY-MM-DD') === dateStr
						);

						console.log(`[날짜 ${dateStr}] existingItem:`, existingItem);

						if (existingItem) {
							// 기존 항목 업데이트
							console.log(`[날짜 ${dateStr}] 기존 항목 업데이트`, { id: existingItem.id, duration });
							updateItems.push({ id: existingItem.id, data: { duration } });
						} else {
							// 새 항목 추가 - UTC 기준 자정으로 Date 생성 (타임존 변환 방지)
							const utcDate = dayjs.utc(dateStr).toDate();
							console.log(`[날짜 ${dateStr}] 새 항목 추가`, { date: utcDate, dateStr, duration });
							createItems.push({ date: utcDate, duration });
						}
					});

					console.log('[Batch 요청 준비]', { createItems, updateItems });

					// Batch API 직접 호출
					const batchRequest = {
						sessionId: sessionId || 'default', // sessionId 추가
						operations: {
							create: createItems,
							update: updateItems,
							delete: []
						}
					};

					console.log('[Batch API 호출]', batchRequest);

					const response = await fetch('/api/time-management/net-study-times/batch', {
						method: 'POST',
						headers: {
							'Content-Type': 'application/json'
						},
						credentials: 'include',
						body: JSON.stringify(batchRequest)
					});

					if (!response.ok) {
						throw new Error(`HTTP error! status: ${response.status}`);
					}

					const result = await response.json();
					console.log('[Batch API 응답]', result);

					netTimeSaveCount = Object.keys(pendingNetTimeChanges).length;
					console.log('[순공시간 저장 완료]', netTimeSaveCount);

					// 저장 성공 후 변경사항 목록 클리어
					setPendingNetTimeChanges({});

					// 저장 후 데이터 리로드
					await netStudyTimesHandler.reload();
					console.log('[리로드 후 netStudyTimesHandler.data]', netStudyTimesHandler.data);

				} catch (summaryError) {
					console.error('순공시간 저장 실패:', summaryError);
					// 순공시간 저장 실패는 경고만 표시 (TimeSlot 저장은 성공)
					toast.error('시간표는 저장되었지만 순공시간 저장에 실패했습니다.');
				}
			}

			// 성공 메시지
			const messageParts: string[] = ['시간표 저장'];
			if (netTimeSaveCount > 0) {
				messageParts.push(`순공시간 (${netTimeSaveCount}개 날짜 업데이트)`);
			}
			toast.success(`저장 완료! ${messageParts.join(', ')}`);
		} catch (error) {
			console.error('주간 시간표 저장 실패:', error);
			toast.error('주간 시간표 저장 중 오류가 발생했습니다.');
		}
	};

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
			const netTime = netStudyTimesHandler.data.find(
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
	}, [currentDateRange, currentView, timeSlotsHandler.data, netStudyTimesHandler.data]);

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

						<div className="flex items-center space-x-3">

							{/* 고정 시간표 설정 저장 버튼 */}
							{isEditMode && (
								<Button
									onClick={handleSaveSettings}
									disabled={
										settingsHandler.isSaving ||
										!settingsHandler.data[0]?.name?.trim() ||
										!settingsHandler.data[0]?.startDate ||
										!settingsHandler.data[0]?.endDate
									}
									variant="outline"
									size="sm"
									className="flex items-center space-x-2"
								>
									{settingsHandler.isSaving ? (
										<div className="animate-spin rounded-full h-4 w-4 border border-gray-600 border-t-transparent" />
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
		</div>
	);
}

