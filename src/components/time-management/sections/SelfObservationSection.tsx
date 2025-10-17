'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import DatePicker from '@/components/ui/date-picker';
import {
	selfObservationBatchApi
} from '@/lib/api/time-management';
import { timeSlotsApi } from '@/lib/api/time-management/timeSlots';
import dayjs from '@/utils/dayjs';
import {
	BarChart3,
	Plus,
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


	// 로딩 상태
	const [isLoading, setIsLoading] = useState(false);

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
	const loadTimeSlotsForDateRange = useCallback(async (startDate: string, endDate: string) => {
		if (!startDate || !endDate) return;

		try {
			const start = new Date(startDate);
			const end = new Date(endDate);

			const timeSlots = await timeSlotsApi.getByDateRange(sessionId, start, end);

			if (timeSlots && timeSlots.length > 0) {
				const autoRecords = convertTimeSlotsToRecords(timeSlots);

				// 기존 수동 추가 기록은 유지하고, 자동 로드 기록만 교체
				setRecordsData(prev => {
					const manualRecords = prev.records.filter(r => !r.isAutoLoaded);
					return {
						...prev,
						records: [...autoRecords, ...manualRecords]
					};
				});

				toast.success(`고정시간표에서 ${timeSlots.length}개의 활동을 불러왔습니다.`);
			}
		} catch (error) {
			console.error('TimeSlot 자동 로드 실패:', error);
			toast.error('고정시간표 데이터를 불러오는데 실패했습니다.');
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
			console.error('자기 관찰 데이터 로드 실패:', error);
			toast.error('자기 관찰 데이터를 불러오는데 실패했습니다.');
		}
	}, [sessionId]);

	// 날짜 범위 변경 시 TimeSlot 자동 로드
	useEffect(() => {
		if (settingsData.startDate && settingsData.endDate) {
			loadTimeSlotsForDateRange(settingsData.startDate, settingsData.endDate);
		}
	}, [settingsData.startDate, settingsData.endDate, loadTimeSlotsForDateRange]);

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

	/**
	 * 자기 관찰 통합 저장 핸들러 (날짜 범위 지원)
	 * 기본 설정과 기록을 함께 배치 처리
	 */
	const handleSave = async () => {
		try {
			if (!settingsData.startDate || !settingsData.endDate) {
				toast.error('관찰 날짜 범위를 설정해주세요.');
				return;
			}

			// FixedScheduleSection 패턴: 현재 DB 상태 확인 후 operations 생성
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

			// 설정 operations 생성 - DB에 데이터가 있는지 확인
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

			// 디버깅을 위한 로깅
			console.log('Saving operations:', {
				sessionId,
				settingsOperations,
				recordsOperations,
				currentRecords: recordsData.records
			});

			// 통합 배치 API 호출
			const result = await selfObservationBatchApi.batch({
				sessionId,
				settingsOperations,
				recordsOperations
			});

			console.log('Save result:', result);

			toast.success('자기 관찰 데이터가 저장되었습니다.');

			// 저장 후 데이터 다시 로드
			await loadData();

		} catch (error) {
			console.error('자기 관찰 저장 실패:', error);
			toast.error('저장 중 오류가 발생했습니다.');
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
		// SelfObservationSection은 useBatchDataHandler를 사용하지 않으므로
		// 간단하게 항상 true를 반환하여 완료 시 항상 저장하도록 함
		hasUnsavedChanges: true,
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

				return {
					success: true
				};
			} catch (error) {
				console.error('자기 관찰 저장 실패:', error);
				return {
					success: false,
					serverErrors: ['저장 중 오류가 발생했습니다.']
				};
			}
		}
	}), [settingsData, recordsData, sessionId, loadData]);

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
	}, []);

	/**
	 * 관찰 데이터 행 삭제
	 */
	const handleDeleteRow = useCallback((id: string) => {
		if (window.confirm('이 관찰 기록을 삭제하시겠습니까?')) {
			setRecordsData(prev => ({
				records: prev.records.filter(record => record.id !== id),
				deletedRecordIds: [...prev.deletedRecordIds, id]
			}));
			toast.success('관찰 기록이 삭제 목록에 추가되었습니다. 저장 버튼을 눌러주세요.');
		}
	}, []);

	/**
	 * 새 관찰 행 추가
	 */
	const handleAddRow = () => {
		const newRow: ObservationRecord = {
			id: `temp-record-${Date.now()}`,
			activity: '',
			startTime: '',
			endTime: '',
			satisfactionLevel: 3,
			obstacleFactors: '',
			conversionMethod: ''
		};
		setRecordsData(prev => ({
			...prev,
			records: [...prev.records, newRow]
		}));
	};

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
							{/* 기본 설정 저장 버튼 */}
							{isEditMode && (
								<Button
									onClick={handleSave}
									variant="outline"
									size="sm"
									className="flex items-center space-x-2"
								>
									<Save className="h-4 w-4" />
									<span>저장</span>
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
									onChange={(date) => setSettingsData(prev => ({ ...prev, startDate: date }))}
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
									onChange={(date) => setSettingsData(prev => ({ ...prev, endDate: date }))}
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
							{/* 기록 저장 버튼 */}
							{isEditMode && (
								<Button
									onClick={handleSave}
									variant="outline"
									size="sm"
									className="flex items-center space-x-2"
								>
									<Save className="h-4 w-4" />
									<span>저장</span>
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
							data={convertToObservationRows(recordsData.records.filter((row, index, arr) =>
								// 중복 ID 제거 (같은 ID의 첫 번째 항목만 유지)
								arr.findIndex(r => r.id === row.id) === index
							))}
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
							onAddTimeSlot={handleAddRow}
						/>
					)}
				</CardContent>
			</Card>
		</div>
	);
}