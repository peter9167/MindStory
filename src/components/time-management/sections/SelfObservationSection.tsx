'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import DatePicker from '@/components/ui/date-picker';
import ValidationModal from '@/components/ui/validation-modal';
import {
	selfObservationBatchApi
} from '@/lib/api/time-management';
import { timeSlotsApi } from '@/lib/api/time-management/timeSlots';
import { useTimeSlotSync } from '@/contexts/TimeSlotSyncContext';
import dayjs from '@/utils/dayjs';
import {
	AlertCircle,
	BarChart3,
	Loader2,
	Save
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { DEFAULT_CATEGORIES, ObservationRow } from '../../self-observation/SelfObservationManager';
import SelfObservationTable from '../../self-observation/SelfObservationTable';

// 자기 관찰 분석 데이터 타입 정의 (DB 스키마 기반)
export interface ObservationRecord {
	id: string;
	activity: string;
	startTime: string;
	endTime: string;
	satisfactionLevel: number;
	obstacleFactors: string;
	conversionMethod: string;
	isAutoLoaded?: boolean;           // 고정시간에서 자동 로드된 행인지
	sourceTimeSlotId?: string | null; // 원본 TimeSlot ID
}

interface SelfObservationSectionProps {
	isEditMode: boolean;
	sessionId: string;
	onHandlerReady?: (handler: any) => void;
}

export default function SelfObservationSection({
	isEditMode,
	sessionId,
	onHandlerReady
}: SelfObservationSectionProps) {
	// TimeSlot 동기화 Context
	const { subscribeToTimeSlotEvents } = useTimeSlotSync();

	// 1. 자기 관찰 기본 설정 상태 (날짜 범위로 변경)
	const [settingsData, setSettingsData] = useState<{
		startDate: string;
		endDate: string;
	}>({
		startDate: '',
		endDate: ''
	});

	// 2. 자기 관찰 기록 상태 (FixedScheduleSection의 scheduleData 패턴)
	const [recordsData, setRecordsData] = useState<{
		records: ObservationRecord[];
		deletedRecordIds: string[]; // 삭제된 Record ID들 추적
	}>({
		records: [],
		deletedRecordIds: []
	});

	// 로딩 및 저장 상태
	const [isLoading, setIsLoading] = useState(false);
	const [isSavingSettings, setIsSavingSettings] = useState(false);
	const [isSavingRecords, setIsSavingRecords] = useState(false);
	const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

	// 초기 로드 플래그 (날짜 변경 useEffect 중복 방지)
	const [isInitialLoad, setIsInitialLoad] = useState(true);

	// 저장 후 재로드 스킵 플래그
	const [skipAutoLoad, setSkipAutoLoad] = useState(false);

	// ValidationModal 상태 (기본 설정용)
	const [settingsValidationModal, setSettingsValidationModal] = useState<{
		isOpen: boolean;
		title: string;
		items: string[];
	}>({
		isOpen: false,
		title: '',
		items: []
	});

	// ValidationModal 상태 (시간대별 기록용)
	const [recordsValidationModal, setRecordsValidationModal] = useState<{
		isOpen: boolean;
		title: string;
		items: string[];
	}>({
		isOpen: false,
		title: '',
		items: []
	});

	// ObservationRecord를 ObservationRow로 변환
	const convertToObservationRows = (records: ObservationRecord[]): ObservationRow[] => {
		return records.map(record => {
			// 만족도 숫자를 문자열로 변환
			const satisfactionMap: Record<number, string> = {
				5: 'very-satisfied',
				4: 'satisfied',
				3: 'normal',
				2: 'dissatisfied',
				1: 'very-dissatisfied'
			};

			return {
				id: record.id,
				obstacleFactors: record.obstacleFactors,
				startTime: record.startTime,
				endTime: record.endTime,
				interruption: satisfactionMap[record.satisfactionLevel] || 'normal',
				content: record.activity,
				method: record.conversionMethod,
				isAutoLoaded: record.isAutoLoaded
			};
		});
	};

	// TimeSlot → ObservationRecord 변환 (자동 로드용)
	const convertTimeSlotsToRecords = useCallback((timeSlots: any[]): ObservationRecord[] => {
		return timeSlots.map(slot => {
			// startDateTime, endDateTime을 분 단위로 변환
			const startDateTime = dayjs(slot.startDateTime);
			const endDateTime = dayjs(slot.endDateTime);

			const startTimeMinutes = startDateTime.hour() * 60 + startDateTime.minute();
			const endTimeMinutes = endDateTime.hour() * 60 + endDateTime.minute();

			return {
				id: `auto-${slot.id}`, // 임시 ID (auto- prefix로 자동 로드 구분)
				activity: slot.activity || '',
				startTime: String(startTimeMinutes),
				endTime: String(endTimeMinutes),
				satisfactionLevel: 3, // 기본값 '보통'
				obstacleFactors: '',
				conversionMethod: '',
				isAutoLoaded: true,
				sourceTimeSlotId: slot.id
			};
		});
	}, []);

	// 날짜 범위에 따라 TimeSlot 자동 로드
	const loadTimeSlotsForDateRange = useCallback(async (startDate: string, endDate: string, skipToast = false) => {
		if (!startDate || !endDate) return;

		try {
			const start = new Date(startDate);
			const end = new Date(endDate);

			const timeSlots = await timeSlotsApi.getByDateRange(sessionId, start, end);

			if (timeSlots && timeSlots.length > 0) {
				const autoRecords = convertTimeSlotsToRecords(timeSlots);

				// 기존 수동 추가 기록은 유지하고, 자동 로드 기록은 완전히 교체
				setRecordsData(prev => {
					const manualRecords = prev.records.filter(r => !r.isAutoLoaded);

					// 이미 존재하는 ID들을 Set으로 관리 (중복 방지)
					const existingIds = new Set(manualRecords.map(r => r.id));

					// 중복되지 않는 자동 로드 기록만 추가
					const uniqueAutoRecords = autoRecords.filter(record => !existingIds.has(record.id));

					return {
						...prev,
						records: [...manualRecords, ...uniqueAutoRecords]
					};
				});

				if (!skipToast) {
					toast.success(`고정시간표에서 ${timeSlots.length}개의 활동을 불러왔습니다.`);
				}
			}
		} catch (error) {
			if (!skipToast) {
				toast.error('고정시간표 데이터를 불러오는데 실패했습니다.');
			}
		}
	}, [sessionId, convertTimeSlotsToRecords]);

	// 통합 데이터 로드 함수 (날짜 범위 지원)
	const loadData = useCallback(async () => {
		try {
			const result = await selfObservationBatchApi.get(sessionId);

			if (result) {
				const { observationStartDate, observationEndDate, observationDate, selfObservationRecords } = result;

				// 기본 설정 데이터 설정 (새 필드 우선, 없으면 기존 observationDate 사용)
				const startDate = observationStartDate
					? new Date(observationStartDate).toISOString().split('T')[0]
					: (observationDate ? new Date(observationDate).toISOString().split('T')[0] : '');

				const endDate = observationEndDate
					? new Date(observationEndDate).toISOString().split('T')[0]
					: (observationDate ? new Date(observationDate).toISOString().split('T')[0] : '');

				setSettingsData({
					startDate,
					endDate
				});

				// 관찰 기록 데이터 설정
				const observationRecords: ObservationRecord[] = (selfObservationRecords || []).map((record: any) => ({
					id: String(record.id),
					activity: String(record.activity || ''),
					startTime: String(record.startTime || ''),
					endTime: String(record.endTime || ''),
					satisfactionLevel: Number(record.satisfactionLevel) || 3,
					obstacleFactors: String(record.obstacleFactors || ''),
					conversionMethod: String(record.conversionMethod || ''),
					isAutoLoaded: Boolean(record.isAutoLoaded),
					sourceTimeSlotId: record.sourceTimeSlotId || null
				}));

				setRecordsData({
					records: observationRecords,
					deletedRecordIds: []
				});

			} else {
				// 데이터가 없는 경우 기본값 설정
				setSettingsData({ startDate: '', endDate: '' });
				setRecordsData({
					records: [],
					deletedRecordIds: []
				});
			}
		} catch (error) {
			toast.error('자기 관찰 데이터를 불러오는데 실패했습니다.');
		}
	}, [sessionId]);

	// 날짜 범위 변경 시 TimeSlot 자동 로드 (초기 로드 및 저장 후 제외)
	useEffect(() => {
		// 초기 로드 시 플래그만 업데이트
		if (isInitialLoad && (settingsData.startDate || settingsData.endDate)) {
			setIsInitialLoad(false);
			return;
		}

		// 초기 로드가 아니고, 저장 후 스킵 플래그가 false일 때만 자동 로드
		if (settingsData.startDate && settingsData.endDate && !isInitialLoad && !skipAutoLoad) {
			loadTimeSlotsForDateRange(settingsData.startDate, settingsData.endDate);
		}

		// 스킵 플래그가 true인 경우 다시 false로 설정
		if (skipAutoLoad) {
			setSkipAutoLoad(false);
		}
	}, [settingsData.startDate, settingsData.endDate, loadTimeSlotsForDateRange, isInitialLoad, skipAutoLoad]);

	// 컴포넌트 마운트 시 데이터 로드
	useEffect(() => {
		const initializeData = async () => {
			setIsLoading(true);
			try {
				await loadData();
			} finally {
				setIsLoading(false);
			}
		};
		initializeData();
	}, [loadData]);

	// TimeSlot 이벤트 리스너 (주간 시간표 → 자기 관찰)
	useEffect(() => {
		const unsubscribe = subscribeToTimeSlotEvents((event) => {
			// 날짜 범위가 설정되지 않았으면 무시
			if (!settingsData.startDate || !settingsData.endDate) {
				return;
			}

			const startDate = new Date(settingsData.startDate);
			const endDate = new Date(settingsData.endDate);

			switch (event.type) {
				case 'ADD': {
					const timeSlot = event.timeSlot;
					const slotDate = new Date(timeSlot.startDateTime);

					// 날짜 범위 내의 TimeSlot인지 확인
					if (slotDate >= startDate && slotDate <= endDate) {
						// 중복 체크: 이미 동일한 sourceTimeSlotId가 있는지 확인
						setRecordsData(prev => {
							const exists = prev.records.some(r => r.sourceTimeSlotId === timeSlot.id);
							if (exists) {
								return prev; // 이미 존재하면 추가하지 않음
							}

							// TimeSlot → ObservationRecord 변환
							const startDateTime = dayjs(timeSlot.startDateTime);
							const endDateTime = dayjs(timeSlot.endDateTime);

							const startTimeMinutes = startDateTime.hour() * 60 + startDateTime.minute();
							const endTimeMinutes = endDateTime.hour() * 60 + endDateTime.minute();

							const newRecord: ObservationRecord = {
								id: `auto-${timeSlot.id}`,
								activity: timeSlot.activity || '',
								startTime: String(startTimeMinutes),
								endTime: String(endTimeMinutes),
								satisfactionLevel: 3,
								obstacleFactors: '',
								conversionMethod: '',
								isAutoLoaded: true,
								sourceTimeSlotId: timeSlot.id
							};

							toast.success('주간 시간표에서 활동이 추가되었습니다.');

							return {
								...prev,
								records: [...prev.records, newRecord]
							};
						});
						setHasUnsavedChanges(true);
					}
					break;
				}
				case 'UPDATE': {
					// TimeSlot 업데이트 시 연결된 ObservationRecord도 업데이트
					const timeSlotId = event.id;
					const updates = event.timeSlot;

					setRecordsData(prev => {
						const targetRecord = prev.records.find(r => r.sourceTimeSlotId === timeSlotId);

						// 연결된 레코드가 없으면 변경 안 함
						if (!targetRecord) {
							return prev;
						}

						const updatedRecords = prev.records.map(record => {
							if (record.sourceTimeSlotId !== timeSlotId) {
								return record;
							}

							// 업데이트할 필드만 변경
							const updatedRecord = { ...record };

							// activity 업데이트
							if (updates.activity !== undefined) {
								updatedRecord.activity = updates.activity;
							}

							// startDateTime 업데이트
							if (updates.startDateTime !== undefined) {
								const startDateTime = dayjs(updates.startDateTime);
								updatedRecord.startTime = String(startDateTime.hour() * 60 + startDateTime.minute());
							}

							// endDateTime 업데이트
							if (updates.endDateTime !== undefined) {
								const endDateTime = dayjs(updates.endDateTime);
								updatedRecord.endTime = String(endDateTime.hour() * 60 + endDateTime.minute());
							}

							return updatedRecord;
						});

						toast.success('주간 시간표 변경사항이 반영되었습니다.');

						return {
							...prev,
							records: updatedRecords
						};
					});
					setHasUnsavedChanges(true);
					break;
				}
				case 'DELETE': {
					// TimeSlot 삭제 시 연결된 ObservationRecord도 조용히 삭제 (이벤트 발행 안 함)
					setRecordsData(prev => {
						const filteredRecords = prev.records.filter(record => record.sourceTimeSlotId !== event.id);
						const deletedRecords = prev.records.filter(record => record.sourceTimeSlotId === event.id);

						// 삭제된 레코드가 없으면 상태 변경 안 함
						if (deletedRecords.length === 0) {
							return prev;
						}

						// 삭제된 레코드의 ID를 deletedRecordIds에 추가
						const deletedIds = deletedRecords
							.map(r => r.id)
							.filter(id => !id.startsWith('auto-') && !id.startsWith('temp-'));

						return {
							records: filteredRecords,
							deletedRecordIds: [...prev.deletedRecordIds, ...deletedIds]
						};
					});
					setHasUnsavedChanges(true);
					break;
				}
			}
		});

		return () => unsubscribe();
	}, [subscribeToTimeSlotEvents, settingsData.startDate, settingsData.endDate]);

	/**
	 * 기본 설정만 저장 (날짜 범위)
	 */
	const handleSaveSettings = async () => {
		// ① 클라이언트 검증 실행
		const missingItems: string[] = [];

		if (!settingsData.startDate?.trim()) {
			missingItems.push('관찰 시작일을 설정해주세요');
		}
		if (!settingsData.endDate?.trim()) {
			missingItems.push('관찰 종료일을 설정해주세요');
		}

		if (missingItems.length > 0) {
			// 검증 실패 → 모달 표시
			setSettingsValidationModal({
				isOpen: true,
				title: '기본 설정 저장 불가',
				items: missingItems
			});
			return;
		}

		// ② 서버 저장 진행
		setIsSavingSettings(true);
		try {
			// 저장 전에 skipAutoLoad 플래그 설정
			setSkipAutoLoad(true);

			// 현재 DB 상태 확인
			const currentData = await selfObservationBatchApi.get(sessionId);

			const settingsOperations: any = {
				create: [],
				update: []
			};

			// 설정 operations 생성
			if (currentData && currentData.id) {
				// 기존 설정 업데이트
				settingsOperations.update.push({
					id: currentData.id,
					data: {
						observationDate: settingsData.startDate, // 호환성 유지
						observationStartDate: settingsData.startDate,
						observationEndDate: settingsData.endDate
					}
				});
			} else {
				// 새 설정 생성
				settingsOperations.create.push({
					observationDate: settingsData.startDate, // 호환성 유지
					observationStartDate: settingsData.startDate,
					observationEndDate: settingsData.endDate
				});
			}

			// 기본 설정만 저장 (기록은 빈 배열)
			await selfObservationBatchApi.batch({
				sessionId,
				settingsOperations,
				recordsOperations: { create: [], update: [], delete: [] }
			});

			toast.success('기본 설정이 저장되었습니다.');
			setHasUnsavedChanges(false);

		} catch (error) {
			// ③ 서버 에러 처리
			setSettingsValidationModal({
				isOpen: true,
				title: '기본 설정 저장 실패',
				items: ['저장 중 오류가 발생했습니다. 다시 시도해주세요.']
			});
			setSkipAutoLoad(false); // 에러 발생 시 플래그 리셋
		} finally {
			setIsSavingSettings(false);
		}
	};

	/**
	 * 시간대별 기록만 저장
	 */
	const handleSaveRecords = async () => {
		// ① 클라이언트 검증 실행
		const missingItems: string[] = [];

		// 시간대별 기록 체크 (하나라도 내용이 있으면 됨)
		const hasValidRecords = recordsData.records.some(record => {
			return (
				record.activity?.trim() ||
				record.startTime?.trim() ||
				record.endTime?.trim() ||
				record.obstacleFactors?.trim() ||
				record.conversionMethod?.trim()
			);
		});

		if (!hasValidRecords) {
			missingItems.push('시간대별 자기 관찰 기록을 하나 이상 추가해주세요');
		}

		if (missingItems.length > 0) {
			// 검증 실패 → 모달 표시
			setRecordsValidationModal({
				isOpen: true,
				title: '시간대별 기록 저장 불가',
				items: missingItems
			});
			return;
		}

		// ② 서버 저장 진행
		setIsSavingRecords(true);
		try {
			// 저장 전에 skipAutoLoad 플래그 설정
			setSkipAutoLoad(true);

			const recordsOperations: any = {
				create: [],
				update: [],
				delete: recordsData.deletedRecordIds || []
			};

			// 기록 operations 생성
			recordsData.records.forEach((record) => {
				// auto- prefix는 TimeSlot에서 자동 로드된 것이므로 새 기록으로 처리
				if (!record.id || record.id.startsWith('temp-') || record.id.startsWith('record-') || record.id.startsWith('auto-')) {
					// 새 기록 (ID가 없거나 임시 ID)
					recordsOperations.create.push({
						activity: record.activity,
						startTime: record.startTime,
						endTime: record.endTime,
						satisfactionLevel: record.satisfactionLevel,
						obstacleFactors: record.obstacleFactors,
						conversionMethod: record.conversionMethod,
						isAutoLoaded: record.isAutoLoaded || false,
						sourceTimeSlotId: record.sourceTimeSlotId || null
					});
				} else {
					// 기존 기록 업데이트
					recordsOperations.update.push({
						id: record.id,
						data: {
							activity: record.activity,
							startTime: record.startTime,
							endTime: record.endTime,
							satisfactionLevel: record.satisfactionLevel,
							obstacleFactors: record.obstacleFactors,
							conversionMethod: record.conversionMethod,
							isAutoLoaded: record.isAutoLoaded || false,
							sourceTimeSlotId: record.sourceTimeSlotId || null
						}
					});
				}
			});

			// 시간대별 기록만 저장 (설정은 빈 배열)
			await selfObservationBatchApi.batch({
				sessionId,
				settingsOperations: { create: [], update: [] },
				recordsOperations
			});

			toast.success('시간대별 기록이 저장되었습니다.');
			setHasUnsavedChanges(false);

			// 저장 후 데이터 다시 로드 (toast는 스킵)
			await loadData();

		} catch (error) {
			// ③ 서버 에러 처리
			setRecordsValidationModal({
				isOpen: true,
				title: '시간대별 기록 저장 실패',
				items: ['저장 중 오류가 발생했습니다. 다시 시도해주세요.']
			});
			setSkipAutoLoad(false); // 에러 발생 시 플래그 리셋
		} finally {
			setIsSavingRecords(false);
		}
	};

	// 통합 handler 생성
	const unifiedHandler = useMemo(() => ({
		checkSaveStatus: async () => {
			const missingItems: string[] = [];

			// 1. 관찰 날짜 범위 체크
			if (!settingsData.startDate?.trim() || !settingsData.endDate?.trim()) {
				missingItems.push('관찰 날짜 범위(시작일~종료일)를 설정해주세요');
			}

			// 2. 시간대별 기록 체크 (하나라도 내용이 있으면 됨)
			const hasValidRecords = recordsData.records.some(record => {
				return (
					record.activity?.trim() ||
					record.startTime?.trim() ||
					record.endTime?.trim() ||
					record.obstacleFactors?.trim() ||
					record.conversionMethod?.trim()
				);
			});

			if (!hasValidRecords) {
				missingItems.push('시간대별 자기 관찰 기록을 하나 이상 추가해주세요');
			}

			const hasData = (settingsData.startDate?.trim() && settingsData.endDate?.trim()) || recordsData.records.length > 0;
			const isValid = missingItems.length === 0;

			return {
				hasData,
				isValid,
				missingItems
			};
		},
		hasUnsavedChanges,
		saveAll: async () => {
			try {
				if (!settingsData.startDate || !settingsData.endDate) {
					return {
						success: false,
						serverErrors: ['관찰 날짜 범위를 설정해주세요.']
					};
				}

				// 기존 handleSave 로직 사용
				const currentData = await selfObservationBatchApi.get(sessionId);

				const settingsOperations: any = {
					create: [],
					update: []
				};

				const recordsOperations: any = {
					create: [],
					update: [],
					delete: recordsData.deletedRecordIds || []
				};

				// 설정 operations 생성
				if (currentData && currentData.id) {
					settingsOperations.update.push({
						id: currentData.id,
						data: {
							observationDate: settingsData.startDate, // 호환성 유지
							observationStartDate: settingsData.startDate,
							observationEndDate: settingsData.endDate
						}
					});
				} else {
					settingsOperations.create.push({
						observationDate: settingsData.startDate, // 호환성 유지
						observationStartDate: settingsData.startDate,
						observationEndDate: settingsData.endDate
					});
				}

				// 기록 operations 생성
				recordsData.records.forEach((record) => {
					// auto- prefix는 TimeSlot에서 자동 로드된 것이므로 새 기록으로 처리
					if (!record.id || record.id.startsWith('temp-') || record.id.startsWith('record-') || record.id.startsWith('auto-')) {
						recordsOperations.create.push({
							activity: record.activity,
							startTime: record.startTime,
							endTime: record.endTime,
							satisfactionLevel: record.satisfactionLevel,
							obstacleFactors: record.obstacleFactors,
							conversionMethod: record.conversionMethod,
							isAutoLoaded: record.isAutoLoaded || false,
							sourceTimeSlotId: record.sourceTimeSlotId || null
						});
					} else {
						recordsOperations.update.push({
							id: record.id,
							data: {
								activity: record.activity,
								startTime: record.startTime,
								endTime: record.endTime,
								satisfactionLevel: record.satisfactionLevel,
								obstacleFactors: record.obstacleFactors,
								conversionMethod: record.conversionMethod,
								isAutoLoaded: record.isAutoLoaded || false,
								sourceTimeSlotId: record.sourceTimeSlotId || null
							}
						});
					}
				});

				// 배치 API 호출
				await selfObservationBatchApi.batch({
					sessionId,
					settingsOperations,
					recordsOperations
				});

				// 저장 후 데이터 다시 로드
				await loadData();
				setHasUnsavedChanges(false);

				return {
					success: true
				};
			} catch (error) {
				return {
					success: false,
					serverErrors: ['저장 중 오류가 발생했습니다.']
				};
			}
		}
	}), [settingsData, recordsData, sessionId, loadData, hasUnsavedChanges]);

	// 통합 handler를 상위 컴포넌트에 전달
	useEffect(() => {
		if (onHandlerReady) {
			onHandlerReady(unifiedHandler);
		}
	}, [onHandlerReady, unifiedHandler]);

	/**
	 * 관찰 데이터 행 업데이트
	 */
	const handleUpdateRow = useCallback((id: string, updatedRow: Partial<ObservationRecord>) => {
		setRecordsData(prev => ({
			...prev,
			records: prev.records.map(record =>
				record.id === id ? { ...record, ...updatedRow } : record
			)
		}));
		setHasUnsavedChanges(true);
	}, []);

	/**
	 * 관찰 데이터 행 삭제
	 */
	const handleDeleteRow = useCallback((id: string) => {
		const record = recordsData.records.find(r => r.id === id);

		// 삭제 확인 메시지 (sourceTimeSlotId가 있으면 주간 시간표에서도 삭제됨을 안내)
		const confirmMessage = record?.sourceTimeSlotId
			? '이 시간 슬롯을 삭제하면 주간 시간표에서도 삭제됩니다. 계속하시겠습니까?'
			: '이 관찰 기록을 삭제하시겠습니까?';

		if (window.confirm(confirmMessage)) {
			// 로컬 상태에서 삭제
			setRecordsData(prev => ({
				records: prev.records.filter(record => record.id !== id),
				deletedRecordIds: [...prev.deletedRecordIds, id]
			}));
			setHasUnsavedChanges(true);

			// 참고: sourceTimeSlotId가 있는 경우 API에서 연쇄 삭제 처리됨 (이벤트 발행 안 함)
			toast.success('관찰 기록이 삭제 목록에 추가되었습니다. 저장 버튼을 눌러주세요.');
		}
	}, [recordsData.records]);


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
								① 학습 과정을 관찰하고 분석하여 개선점을 찾고 더 효율적인 학습 방법을 개발할 수 있다.
							</p>
							<p className="text-sm text-gray-700 leading-relaxed mt-2 font-semibold">
								② 시간대별 활동과 방해 요인을 기록하여 학습 패턴을 분석하고 개선 방안을 도출할 수 있다.
							</p>
						</div>
					</div>

					{/* 활동방법 섹션 */}
					<div>
						<h4 className="font-semibold text-gray-800 mb-2">활동방법</h4>
						<div className="bg-gray-50 p-4 rounded-lg border border-border">
							<p className="text-sm text-gray-700 font-semibold">
								하루 동안의 시간대별 활동을 상세하게 기록하고, 각 활동에서 발생한 방해 요인, 만족도, 그리고 개선 방안을 분석하여 자신의 학습 패턴을 파악한다.
							</p>
						</div>
					</div>
				</CardContent>
			</Card>

			{/* 1. 자기 관찰 기본 설정 카드 */}
			<Card>
				<CardHeader>
					<div className="flex items-center justify-between">
						<CardTitle className="text-xl font-semibold text-gray-800">
							자기 관찰 기본 설정
						</CardTitle>

						<div className="flex items-center space-x-3">
							{/* 미저장 변경사항 표시 */}
							{isEditMode && hasUnsavedChanges && (
								<div className="text-xs text-orange-600 flex items-center gap-1">
									<AlertCircle className="h-3 w-3" />
									저장되지 않은 변경사항이 있습니다
								</div>
							)}

							{/* 기본 설정 저장 버튼 */}
							{isEditMode && (
								<Button
									onClick={handleSaveSettings}
									disabled={isSavingSettings}
									className="bg-secondary-600 hover:bg-secondary-700 disabled:opacity-50"
									size="sm"
								>
									{isSavingSettings ? (
										<>
											<Loader2 className="h-4 w-4 animate-spin mr-2" />
											<span>저장 중...</span>
										</>
									) : (
										<>
											<Save className="h-4 w-4 mr-2" />
											<span>저장</span>
										</>
									)}
								</Button>
							)}
						</div>
					</div>
				</CardHeader>
				<CardContent className="space-y-6">
					{/* 관찰 날짜 범위 */}
					<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
						{/* 시작일 */}
						<div>
							<label className="block text-sm font-medium text-gray-700 mb-2">
								관찰 시작일 <span className="text-red-500">*</span>
							</label>
							{isEditMode ? (
								<DatePicker
									value={settingsData.startDate}
									onChange={(date) => {
										setSettingsData(prev => ({ ...prev, startDate: date }));
										setHasUnsavedChanges(true);
									}}
									placeholder="시작일을 선택해주세요"
									className="w-full"
								/>
							) : (
								<div className="p-3 bg-gray-50 rounded-md text-gray-900 border">
									{settingsData.startDate ? new Date(settingsData.startDate).toLocaleDateString() : '시작일이 설정되지 않았습니다'}
								</div>
							)}
						</div>

						{/* 종료일 */}
						<div>
							<label className="block text-sm font-medium text-gray-700 mb-2">
								관찰 종료일 <span className="text-red-500">*</span>
							</label>
							{isEditMode ? (
								<DatePicker
									value={settingsData.endDate}
									onChange={(date) => {
										setSettingsData(prev => ({ ...prev, endDate: date }));
										setHasUnsavedChanges(true);
									}}
									placeholder="종료일을 선택해주세요"
									minDate={settingsData.startDate}
									className="w-full"
								/>
							) : (
								<div className="p-3 bg-gray-50 rounded-md text-gray-900 border">
									{settingsData.endDate ? new Date(settingsData.endDate).toLocaleDateString() : '종료일이 설정되지 않았습니다'}
								</div>
							)}
						</div>
					</div>

					{/* 안내 메시지 */}
					{isEditMode && settingsData.startDate && settingsData.endDate && (
						<div className="bg-primary-50 border border-primary-200 rounded-lg p-3">
							<p className="text-sm text-primary-700">
								📅 선택한 날짜 범위의 고정시간표 데이터를 자동으로 불러옵니다.
							</p>
						</div>
					)}
				</CardContent>
			</Card>

			{/* 2. 시간대별 자기 관찰 기록 카드 */}
			<Card>
				<CardHeader>
					<div className="flex items-center justify-between">
						<div className="flex items-center space-x-2">
							<BarChart3 className="h-5 w-5 text-gray-600" />
							<CardTitle className="text-xl font-semibold text-gray-800">
								시간대별 자기 관찰 기록
							</CardTitle>
						</div>
						<div className="flex items-center space-x-3">
							{/* 미저장 변경사항 표시 */}
							{isEditMode && hasUnsavedChanges && (
								<div className="text-xs text-orange-600 flex items-center gap-1">
									<AlertCircle className="h-3 w-3" />
									저장되지 않은 변경사항이 있습니다
								</div>
							)}

							{/* 기록 저장 버튼 */}
							{isEditMode && (
								<Button
									onClick={handleSaveRecords}
									disabled={isSavingRecords}
									className="bg-secondary-600 hover:bg-secondary-700 disabled:opacity-50"
									size="sm"
								>
									{isSavingRecords ? (
										<>
											<Loader2 className="h-4 w-4 animate-spin mr-2" />
											<span>저장 중...</span>
										</>
									) : (
										<>
											<Save className="h-4 w-4 mr-2" />
											<span>저장</span>
										</>
									)}
								</Button>
							)}
						</div>
					</div>
				</CardHeader>
				<CardContent>
					{isLoading ? (
						<div className="flex justify-center items-center py-12">
							<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-600" />
							<span className="ml-2 text-gray-600">데이터를 불러오는 중...</span>
						</div>
					) : (
						<SelfObservationTable
							data={convertToObservationRows(recordsData.records)}
							isEditMode={isEditMode}
							onUpdate={(id, updatedRow) => {
								// ObservationRow를 ObservationRecord로 역변환
								const recordUpdate: Partial<ObservationRecord> = {};

								// 각 필드별로 안전하게 업데이트
								if (updatedRow.content !== undefined) {
									recordUpdate.activity = updatedRow.content;
								}
								if (updatedRow.startTime !== undefined) {
									recordUpdate.startTime = updatedRow.startTime;
								}
								if (updatedRow.endTime !== undefined) {
									recordUpdate.endTime = updatedRow.endTime;
								}
								if (updatedRow.interruption !== undefined) {
									// 만족도는 숫자로 변환
									const satisfactionMap: Record<string, number> = {
										'very-satisfied': 5,
										'satisfied': 4,
										'normal': 3,
										'dissatisfied': 2,
										'very-dissatisfied': 1
									};
									recordUpdate.satisfactionLevel = satisfactionMap[updatedRow.interruption] || parseInt(updatedRow.interruption) || 3;
								}
								if (updatedRow.obstacleFactors !== undefined) {
									recordUpdate.obstacleFactors = updatedRow.obstacleFactors;
								}
								if (updatedRow.method !== undefined) {
									recordUpdate.conversionMethod = updatedRow.method;
								}

								handleUpdateRow(id, recordUpdate);
							}}
							onDelete={handleDeleteRow}
						/>
					)}
				</CardContent>
			</Card>

			{/* 기본 설정 ValidationModal */}
			<ValidationModal
				isOpen={settingsValidationModal.isOpen}
				onClose={() => setSettingsValidationModal(prev => ({ ...prev, isOpen: false }))}
				title={settingsValidationModal.title}
				items={settingsValidationModal.items}
			/>

			{/* 시간대별 기록 ValidationModal */}
			<ValidationModal
				isOpen={recordsValidationModal.isOpen}
				onClose={() => setRecordsValidationModal(prev => ({ ...prev, isOpen: false }))}
				title={recordsValidationModal.title}
				items={recordsValidationModal.items}
			/>
		</div>
	);
}