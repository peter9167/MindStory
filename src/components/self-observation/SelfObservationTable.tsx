'use client';

import ActivityCombobox from '@/components/ui/activity-combobox';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import SimpleTimeSelector from '@/components/ui/simple-time-selector';
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { formatMinutesToTimeString } from '@/lib/time-utils';
import { Check, ChevronDown, ChevronUp, Trash2, X, GripVertical, Plus } from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ObservationRow } from './SelfObservationManager';
import { DEFAULT_CATEGORIES, type ActivityCategory } from '@/lib/constants/activity-categories';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, DragEndEvent } from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { arrayMove } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

// 시간 슬롯 정보
interface TimeSlotInfo {
	id: string;                // 시간 슬롯 ID
	startTime: number | null;  // 시작 시간 (분)
	endTime: number | null;    // 종료 시간 (분)
}

// 활동별 그룹 인터페이스
interface ActivityGroup {
	id: string;                    // 그룹 고유 ID (드래그용)
	activity: string;              // 활동명
	timeSlots: TimeSlotInfo[];     // 시간 목록 (여러 개)
	totalMinutes: number;          // 총 합계 시간 (분)
	interruption: string;          // 만족도 (그룹당 1개)
	obstacleFactors: string;       // 요인 분석 (그룹당 1개)
	method: string;                // 개선 방법 (그룹당 1개)
	backgroundColor: string;       // 그룹 배경색
}

// 만족도에 따른 저해 요인 제안
const OBSTACLE_SUGGESTIONS = {
	'very-satisfied': [
		'특별한 저해 요인 없음',
		'계속 집중할 수 있었음',
		'환경이 최적화되어 있음'
	],
	'satisfied': [
		'가끔 주의가 분산됨',
		'약간의 소음',
		'가벼운 피로감'
	],
	'normal': [
		'스마트폰 알림',
		'주변 소음',
		'집중력 부족',
		'졸음'
	],
	'dissatisfied': [
		'지속적인 방해',
		'환경 부적절',
		'동기 부족',
		'스트레스',
		'피로감'
	],
	'very-dissatisfied': [
		'심각한 방해 요소',
		'극도의 집중력 부족',
		'강한 스트레스',
		'환경 매우 부적절',
		'의욕 상실'
	]
};

interface SelfObservationTableProps {
	data: ObservationRow[];
	categories?: ActivityCategory[];
	sessionId: string;
	isEditMode: boolean;
	onUpdate: (id: string, updatedRow: Partial<ObservationRow>) => void;
	onSimpleUpdate: (id: string, updates: { obstacleFactors?: string | null; conversionMethod?: string | null }) => void;
	onDelete: (id: string) => void;
	onAddTimeSlot: () => void;
	onReorder?: (items: ObservationRow[]) => void;
}

// 드래그 가능한 그룹 행 컴포넌트
function DraggableGroupRow({
	groupId,
	isEditMode,
	children
}: {
	groupId: string;
	isEditMode: boolean;
	children: React.ReactNode;
}) {
	const {
		attributes,
		listeners,
		setNodeRef,
		transform,
		transition,
		isDragging
	} = useSortable({ id: groupId });

	const style = {
		transform: CSS.Transform.toString(transform),
		transition,
		opacity: isDragging ? 0.5 : 1
	};

	return (
		<tr ref={setNodeRef} style={style} className={`hover:bg-gray-50 ${isDragging ? 'z-50' : ''}`}>
			{isEditMode && (
				<td className="px-2 py-3 cursor-grab active:cursor-grabbing align-top">
					<div {...attributes} {...listeners} className="pt-[50px]">
						<GripVertical className="h-4 w-4 text-gray-400 hover:text-gray-600" />
					</div>
				</td>
			)}
			{children}
		</tr>
	);
}

export default function SelfObservationTable({
	data,
	categories: initialCategories = DEFAULT_CATEGORIES,
	sessionId,
	isEditMode,
	onUpdate,
	onSimpleUpdate,
	onDelete,
	onAddTimeSlot,
	onReorder
}: SelfObservationTableProps) {
	// 직접 입력 관리를 위한 state
	const [customInputs, setCustomInputs] = useState<Record<string, string>>({});
	// 사용자 정의 활동 목록 (DB 기반)
	const [customActivities, setCustomActivities] = useState<string[]>([]);
	// 아코디언 펼침/접힘 상태 (활동명 기준)
	const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());

	// DB에서 사용자 정의 활동 로드
	const loadCustomActivities = useCallback(async () => {
		try {
			const response = await fetch(`/api/time-management/custom-activities?sessionId=${sessionId}`);
			if (response.ok) {
				const activities = await response.json();
				setCustomActivities(activities);
			}
		} catch (error) {
			console.error('Failed to load custom activities:', error);
		}
	}, [sessionId]);

	// 초기 로드
	useEffect(() => {
		loadCustomActivities();
	}, [loadCustomActivities]);

	// 사용자 정의 활동을 "기타" 카테고리에 추가
	const categories = useMemo(() => {
		return initialCategories.map(category => {
			if (category.id === 'other') {
				// "기타" 카테고리에 직접입력 + 사용자 정의 활동 추가
				return {
					...category,
					activities: ['직접입력', ...customActivities]
				};
			}
			return category;
		});
	}, [initialCategories, customActivities]);

	/**
	 * 시간순으로 정렬된 데이터
	 */
	const sortedData = useMemo(() => {
		return [...data].sort((a, b) => {
			const timeA = a.startTime ?? 0;
			const timeB = b.startTime ?? 0;
			return timeA - timeB; // 시간이 낮은 순서대로 정렬
		});
	}, [data]);

	/**
	 * 활동별로 그룹화된 데이터 (시간 슬롯별로 분리)
	 */
	const groupedData = useMemo(() => {
		const groups = new Map<string, ActivityGroup>();

		sortedData.forEach(record => {
			const activity = record.content || '미분류';

			if (!groups.has(activity)) {
				// 첫 번째 레코드의 값을 그룹 대표값으로 사용
				groups.set(activity, {
					id: `group-${activity}`, // 그룹 고유 ID
					activity,
					timeSlots: [],
					totalMinutes: 0,
					interruption: record.interruption || '',
					obstacleFactors: record.obstacleFactors || '',
					method: record.method || '',
					backgroundColor: '' // 배경색 제거
				});
			}

			const group = groups.get(activity)!;

			// 시간 슬롯 추가
			group.timeSlots.push({
				id: record.id,
				startTime: record.startTime,
				endTime: record.endTime
			});

			// 시간 계산
			if (record.startTime !== null && record.endTime !== null) {
				const duration = Number(record.endTime) - Number(record.startTime);
				group.totalMinutes += duration;
			}
		});

		return Array.from(groups.values());
	}, [sortedData]);

	// 드래그 앤 드롭용 상태 및 센서
	const [orderedGroups, setOrderedGroups] = useState<ActivityGroup[]>(groupedData);

	const sensors = useSensors(
		useSensor(PointerSensor),
		useSensor(KeyboardSensor, {
			coordinateGetter: sortableKeyboardCoordinates
		})
	);

	// groupedData가 변경되면 orderedGroups 업데이트
	useEffect(() => {
		setOrderedGroups(groupedData);
	}, [groupedData]);

	/**
	 * 드래그 종료 이벤트 핸들러
	 */
	const handleDragEnd = useCallback((event: DragEndEvent) => {
		const { active, over } = event;

		if (!over || active.id === over.id) {
			return;
		}

		setOrderedGroups((currentGroups) => {
			const oldIndex = currentGroups.findIndex((group) => group.id === active.id);
			const newIndex = currentGroups.findIndex((group) => group.id === over.id);

			if (oldIndex === -1 || newIndex === -1) {
				return currentGroups;
			}

			const reorderedGroups = arrayMove(currentGroups, oldIndex, newIndex);

			// 그룹 순서가 변경되면 전체 데이터도 재정렬
			if (onReorder) {
				const reorderedData: ObservationRow[] = [];
				reorderedGroups.forEach((group) => {
					group.timeSlots.forEach((slot) => {
						const record = data.find(r => r.id === slot.id);
						if (record) {
							reorderedData.push(record);
						}
					});
				});
				onReorder(reorderedData);
			}

			return reorderedGroups;
		});
	}, [data, onReorder]);

	/**
	 * 셀 값 업데이트 핸들러
	 */
	const handleCellUpdate = useCallback((
		id: string,
		field: keyof ObservationRow,
		value: string | number | null
	) => {
		onUpdate(id, { [field]: value });
	}, [onUpdate]);

	/**
	 * 그룹 내 공통 필드 업데이트 핸들러 (만족도용 - 즉시 업데이트)
	 */
	const handleGroupInterruptionUpdate = useCallback((
		activity: string,
		value: string
	) => {
		const activityRecords = data.filter(record => record.content === activity);
		activityRecords.forEach(record => {
			onUpdate(record.id, { interruption: value });
		});
	}, [data, onUpdate]);

	/**
	 * 요인 분석 필드 업데이트 (useAutoSave의 debounce 사용)
	 */
	const handleObstacleFactorsChange = useCallback((activity: string, value: string) => {
		const activityRecords = data.filter(record => record.content === activity);
		activityRecords.forEach(record => {
			onSimpleUpdate(record.id, { obstacleFactors: value || null });
		});
	}, [data, onSimpleUpdate]);

	/**
	 * 개선 방법 필드 업데이트 (useAutoSave의 debounce 사용)
	 */
	const handleMethodChange = useCallback((activity: string, value: string) => {
		const activityRecords = data.filter(record => record.content === activity);
		activityRecords.forEach(record => {
			onSimpleUpdate(record.id, { conversionMethod: value || null });
		});
	}, [data, onSimpleUpdate]);

	/**
	 * 직접 입력 핸들러
	 */
	const handleCustomInputChange = useCallback((id: string, value: string) => {
		setCustomInputs(prev => ({
			...prev,
			[id]: value
		}));
	}, []);

	/**
	 * 직접 입력 완료 핸들러
	 */
	const handleCustomInputComplete = useCallback((id: string) => {
		const customValue = customInputs[id]?.trim();

		if (customValue) {
			// 레코드 업데이트
			onUpdate(id, { content: customValue });

			// 직접 입력한 활동은 DB에 자동 저장됨 (activity 필드)
			// customActivities 재로드
			setTimeout(() => loadCustomActivities(), 500);

			// 입력 상태 정리
			setCustomInputs(prev => {
				const newInputs = { ...prev };
				delete newInputs[id];
				return newInputs;
			});
		}
	}, [customInputs, onUpdate, loadCustomActivities]);

	/**
	 * 직접 입력 취소 핸들러
	 */
	const handleCustomInputCancel = useCallback((id: string) => {
		onUpdate(id, { content: '' });
		setCustomInputs(prev => {
			const newInputs = { ...prev };
			delete newInputs[id];
			return newInputs;
		});
	}, [onUpdate]);

	/**
	 * 아코디언 토글 핸들러
	 */
	const toggleGroup = useCallback((activity: string) => {
		setExpandedGroups(prev => {
			const next = new Set(prev);
			if (next.has(activity)) {
				next.delete(activity);
			} else {
				next.add(activity);
			}
			return next;
		});
	}, []);


	/**
	 * 만족도 영어 값을 한국어로 변환
	 */
	const getSatisfactionText = useCallback((satisfaction: string) => {
		const satisfactionMap: Record<string, string> = {
			'very-satisfied': '매우 만족',
			'satisfied': '만족',
			'normal': '보통',
			'dissatisfied': '불만족',
			'very-dissatisfied': '매우 불만족'
		};
		return satisfactionMap[satisfaction] || satisfaction;
	}, []);

	/**
	 * 만족도에 따른 저해 요인 제안 텍스트 가져오기
	 */
	const getObstaclePlaceholder = useCallback((satisfaction: string) => {
		const suggestions = OBSTACLE_SUGGESTIONS[satisfaction as keyof typeof OBSTACLE_SUGGESTIONS];
		if (suggestions && suggestions.length > 0) {
			return `예: ${suggestions.slice(0, 3).join(', ')}`;
		}
		return '저해 요인을 입력하세요';
	}, []);

	/**
	 * 만족도에 따른 저해 요인 / 성공 요인 label 결정
	 */
	const getObstacleLabel = useCallback((satisfaction: string) => {
		if (satisfaction === 'satisfied' || satisfaction === 'very-satisfied') {
			return '성공 요인';
		}
		return '저해 요인';
	}, []);

	/**
	 * 만족도에 따른 전환 방법 label 결정
	 */
	const getConversionLabel = useCallback((satisfaction: string) => {
		if (satisfaction === 'satisfied' || satisfaction === 'very-satisfied') {
			return '유지/발전 방법';
		}
		return '전환 방법';
	}, []);

	/**
	 * 만족도에 따른 전환 방법 placeholder 결정
	 */
	const getConversionPlaceholder = useCallback((satisfaction: string) => {
		if (satisfaction === 'satisfied' || satisfaction === 'very-satisfied') {
			return '이 좋은 상태를 유지하거나 더 발전시킬 방법을 입력하세요';
		}
		return '상황을 개선하거나 전환할 방법을 입력하세요';
	}, []);

	if (!isEditMode) {
		// View 모드: 읽기 전용 테이블
		return (
			<>
				{/* 데스크톱 테이블 뷰 */}
				<div className="hidden md:block overflow-x-auto border rounded-md">
					<Table>
						<TableHeader>
							<TableRow className="bg-gray-50">
								<TableHead className="text-center font-semibold min-w-[120px]">활동</TableHead>
								<TableHead className="text-center font-semibold min-w-[250px]">시간</TableHead>
								<TableHead className="text-center font-semibold min-w-[100px]">만족</TableHead>
								<TableHead className="text-center font-semibold min-w-[200px]">요인 분석</TableHead>
								<TableHead className="text-center font-semibold min-w-[200px]">개선 방법</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{groupedData.map((group) => {
								return (
									<TableRow
										key={group.activity}
										className="hover:bg-gray-50"
									>
										{/* 활동 컬럼 */}
										<TableCell className="text-center align-middle font-medium">
											{group.activity}
										</TableCell>

										{/* 시간 컬럼 - 아코디언 방식 */}
										<TableCell className="align-top">
											{group.timeSlots.length > 1 ? (
												<div>
													{/* 총합시간 헤더 (클릭 가능) */}
													<button
														onClick={() => toggleGroup(group.activity)}
														className="w-full flex items-center justify-start gap-2 text-sm font-semibold text-primary-700 bg-primary-50 hover:bg-primary-100 rounded-md py-2 px-4 transition-colors"
													>
														<span>총합: {formatMinutesToTimeString(group.totalMinutes)} ({group.timeSlots.length}개)</span>
														{expandedGroups.has(group.activity) ? (
															<ChevronUp className="h-4 w-4" />
														) : (
															<ChevronDown className="h-4 w-4" />
														)}
													</button>

													{/* 시간 슬롯 목록 (펼쳐졌을 때만 표시) */}
													{expandedGroups.has(group.activity) && (
														<div className="mt-2 flex flex-wrap gap-2">
															{group.timeSlots.map((slot) => (
																<div key={slot.id} className="inline-flex items-center px-3 py-1.5 bg-white rounded-md border border-gray-200 text-sm whitespace-nowrap">
																	{slot.startTime !== null && slot.endTime !== null
																		? `${formatMinutesToTimeString(Number(slot.startTime))} ~ ${formatMinutesToTimeString(Number(slot.endTime))}`
																		: '-'}
																</div>
															))}
														</div>
													)}
												</div>
											) : (
												// 시간 슬롯이 1개일 때는 바로 표시
												<div className="flex justify-center">
													{group.timeSlots[0] && (
														<div className="inline-flex items-center px-3 py-1.5 bg-white rounded-md border border-gray-200 text-sm whitespace-nowrap">
															{group.timeSlots[0].startTime !== null && group.timeSlots[0].endTime !== null
																? `${formatMinutesToTimeString(Number(group.timeSlots[0].startTime))} ~ ${formatMinutesToTimeString(Number(group.timeSlots[0].endTime))}`
																: '-'}
														</div>
													)}
												</div>
											)}
										</TableCell>

										{/* 만족도 컬럼 - 그룹당 1개 */}
										<TableCell className="text-center align-middle">
											{group.interruption ? getSatisfactionText(group.interruption) : '-'}
										</TableCell>

										{/* 요인 분석 컬럼 - 만족도 선택 시에만 표시 */}
										<TableCell className="align-middle">
											{group.interruption ? (
												<>
													<div className="text-sm text-primary-700 mb-2 text-center font-semibold bg-primary-50 rounded px-2 py-1">
														{getObstacleLabel(group.interruption)}
													</div>
													<div className="text-center">{group.obstacleFactors || '-'}</div>
												</>
											) : (
												<div className="text-center text-gray-400">-</div>
											)}
										</TableCell>

										{/* 개선 방법 컬럼 - 만족도 선택 시에만 표시 */}
										<TableCell className="align-middle">
											{group.interruption ? (
												<>
													<div className="text-sm text-primary-700 mb-2 text-center font-semibold bg-primary-50 rounded px-2 py-1">
														{getConversionLabel(group.interruption)}
													</div>
													<div className="text-center">{group.method || '-'}</div>
												</>
											) : (
												<div className="text-center text-gray-400">-</div>
											)}
										</TableCell>
									</TableRow>
								);
							})}
						</TableBody>
					</Table>
				</div>

				{/* 모바일 카드 뷰 */}
				<div className="block md:hidden space-y-3">
					{groupedData.map((group) => {
						return (
							<div key={group.activity} className="border border-border rounded-lg bg-white">
								{/* 활동별 단일 카드 (시간 목록 포함) */}
								<div className="p-4 space-y-3">
									<div>
										<div className="text-xs text-gray-500 mb-1">활동</div>
										<div className="text-sm font-medium text-gray-900">{group.activity}</div>
									</div>
									<div>
										<div className="text-xs text-gray-500 mb-2">시간</div>
										{group.timeSlots.length > 1 ? (
											<div>
												{/* 총합시간 헤더 (클릭 가능) */}
												<button
													onClick={() => toggleGroup(group.activity)}
													className="w-full flex items-center justify-start gap-2 text-sm font-semibold text-primary-700 bg-primary-50 hover:bg-primary-100 rounded-md py-2 px-4 transition-colors"
												>
													<span>총합: {formatMinutesToTimeString(group.totalMinutes)} ({group.timeSlots.length}개)</span>
													{expandedGroups.has(group.activity) ? (
														<ChevronUp className="h-4 w-4" />
													) : (
														<ChevronDown className="h-4 w-4" />
													)}
												</button>

												{/* 시간 슬롯 목록 (펼쳐졌을 때만 표시) */}
												{expandedGroups.has(group.activity) && (
													<div className="mt-2 flex flex-wrap gap-2">
														{group.timeSlots.map((slot) => (
															<div key={slot.id} className="inline-flex items-center px-3 py-1.5 bg-white rounded-md border border-gray-200 text-sm whitespace-nowrap">
																{slot.startTime !== null && slot.endTime !== null
																	? `${formatMinutesToTimeString(Number(slot.startTime))} ~ ${formatMinutesToTimeString(Number(slot.endTime))}`
																	: '-'}
															</div>
														))}
													</div>
												)}
											</div>
										) : (
											// 시간 슬롯이 1개일 때는 바로 표시
											<div className="flex flex-wrap gap-2">
												{group.timeSlots[0] && (
													<div className="inline-flex items-center px-3 py-1.5 bg-white rounded-md border border-gray-200 text-sm whitespace-nowrap">
														{group.timeSlots[0].startTime !== null && group.timeSlots[0].endTime !== null
															? `${formatMinutesToTimeString(Number(group.timeSlots[0].startTime))} ~ ${formatMinutesToTimeString(Number(group.timeSlots[0].endTime))}`
															: '-'}
													</div>
												)}
											</div>
										)}
									</div>
									<div>
										<div className="text-xs text-gray-500 mb-1">만족</div>
										<div className="text-sm text-gray-700">
											{group.interruption ? getSatisfactionText(group.interruption) : '-'}
										</div>
									</div>
									{group.interruption && (
										<div>
											<div className="text-sm text-primary-700 mb-2 font-semibold bg-primary-50 rounded px-2 py-1">
												{getObstacleLabel(group.interruption)}
											</div>
											<div className="text-sm text-gray-700 whitespace-pre-wrap">{group.obstacleFactors || '-'}</div>
										</div>
									)}
									{group.interruption && (
										<div>
											<div className="text-sm text-primary-700 mb-2 font-semibold bg-primary-50 rounded px-2 py-1">
												{getConversionLabel(group.interruption)}
											</div>
											<div className="text-sm text-gray-700 whitespace-pre-wrap">{group.method || '-'}</div>
										</div>
									)}
								</div>
							</div>
						);
					})}
				</div>
			</>
		);
	}

	// Edit 모드: 편집 가능한 테이블
	return (
		<div className="space-y-4">
			{/* 추가 버튼 */}
			<div className="flex justify-end">
				<Button
					onClick={onAddTimeSlot}
					className="flex items-center space-x-2"
				>
					<Plus className="h-4 w-4" />
					<span>시간대 추가</span>
				</Button>
			</div>

			{/* 데스크톱 테이블 뷰 */}
			<div className="hidden md:block overflow-x-auto border rounded-md">
				<DndContext
					sensors={sensors}
					collisionDetection={closestCenter}
					onDragEnd={handleDragEnd}
				>
					<Table>
						<TableHeader>
							<TableRow className="bg-gray-50">
								{isEditMode && <TableHead className="w-[50px]"></TableHead>}
								<TableHead className="text-center font-semibold min-w-[120px]">활동</TableHead>
								<TableHead className="text-center font-semibold min-w-[300px]" colSpan={2}>시간 및 작업</TableHead>
								<TableHead className="text-center font-semibold min-w-[100px]">만족</TableHead>
								<TableHead className="text-center font-semibold min-w-[200px]">요인 분석</TableHead>
								<TableHead className="text-center font-semibold min-w-[200px]">개선 방법</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							<SortableContext
								items={orderedGroups.map(group => group.id)}
								strategy={verticalListSortingStrategy}
							>
								{orderedGroups.map((group) => {
							// 첫 번째 슬롯의 레코드 데이터 (활동명, custom input 용도)
							const firstRecord = sortedData.find(r => r.id === group.timeSlots[0]?.id);

							return (
								<DraggableGroupRow key={group.id} groupId={group.id} isEditMode={isEditMode}>
									{/* 활동 내용 */}
									<TableCell className="align-top">
										{/* 총합시간 헤더 높이만큼 여백 추가 */}
										<div className="pt-[50px]">
											<ActivityCombobox
												categories={categories}
												value={firstRecord?.content === 'custom' ? 'custom' : group.activity}
												onChange={(value) => {
													// custom에서 다른 활동으로 변경할 때 customInputs 정리
													if (firstRecord?.content === 'custom' && value !== 'custom') {
														setCustomInputs(prev => {
															const newInputs = { ...prev };
															delete newInputs[firstRecord.id];
															return newInputs;
														});
													}
													// 그룹 내 모든 레코드의 활동명 변경
													group.timeSlots.forEach(timeSlot => {
														handleCellUpdate(timeSlot.id, 'content', value);
													});
												}}
												placeholder="활동 선택"
												className="w-full"
											/>
											{firstRecord?.content === 'custom' && (
												<div className="mt-2 space-y-2">
													<div className="flex items-center space-x-2">
														<Input
															className="text-center flex-1"
															placeholder="활동 내용을 입력하세요"
															value={customInputs[firstRecord.id] || ''}
															onChange={(e) => handleCustomInputChange(firstRecord.id, e.target.value)}
															onKeyDown={(e) => {
																if (e.key === 'Enter') {
																	handleCustomInputComplete(firstRecord.id);
																} else if (e.key === 'Escape') {
																	handleCustomInputCancel(firstRecord.id);
																}
															}}
															autoFocus
														/>
														<Button
															size="sm"
															variant="outline"
															onClick={() => handleCustomInputComplete(firstRecord.id)}
															className="text-green-600 hover:text-green-700 hover:bg-green-50"
														>
															<Check className="h-4 w-4" />
														</Button>
														<Button
															size="sm"
															variant="outline"
															onClick={() => handleCustomInputCancel(firstRecord.id)}
															className="text-red-600 hover:text-red-700 hover:bg-red-50"
														>
															<X className="h-4 w-4" />
														</Button>
													</div>
													<div className="text-xs text-gray-500 text-center">
														Enter: 완료 | Esc: 취소
													</div>
												</div>
											)}
										</div>
									</TableCell>

									{/* 시간 및 삭제 - 아코디언 방식 */}
									<TableCell className="align-top" colSpan={2}>
										{group.timeSlots.length > 1 ? (
											<div>
												{/* 총합시간 헤더 (클릭 가능) */}
												<button
													onClick={() => toggleGroup(group.activity)}
													className="w-full flex items-center justify-start gap-2 text-sm font-semibold text-primary-700 bg-primary-50 hover:bg-primary-100 rounded-md py-2 px-4 transition-colors"
												>
													<span>총합: {formatMinutesToTimeString(group.totalMinutes)} ({group.timeSlots.length}개)</span>
													{expandedGroups.has(group.activity) ? (
														<ChevronUp className="h-4 w-4" />
													) : (
														<ChevronDown className="h-4 w-4" />
													)}
												</button>

												{/* 첫 번째 시간 슬롯 (항상 표시) */}
												<div className="mt-2 flex flex-col items-center space-y-2">
													{group.timeSlots.slice(0, 1).map((slot) => (
														<div key={slot.id} className="flex items-center gap-2">
															<div className="px-3 py-2 bg-gray-50 rounded-md border border-gray-200">
																<SimpleTimeSelector
																	startTime={slot.startTime}
																	endTime={slot.endTime}
																	onStartTimeChange={(time) => handleCellUpdate(slot.id, 'startTime', time)}
																	onEndTimeChange={(time) => handleCellUpdate(slot.id, 'endTime', time)}
																	className="justify-center"
																/>
															</div>
															<Button
																onClick={() => onDelete(slot.id)}
																className="bg-secondary-600 hover:bg-secondary-700 shrink-0"
																size="sm"
															>
																<Trash2 className="h-3.5 w-3.5" />
															</Button>
														</div>
													))}
												</div>

												{/* 나머지 시간 슬롯 목록 (펼쳐졌을 때만 표시) */}
												{expandedGroups.has(group.activity) && group.timeSlots.length > 1 && (
													<div className="mt-2 flex flex-col items-center space-y-2">
														{group.timeSlots.slice(1).map((slot) => (
															<div key={slot.id} className="flex items-center gap-2">
																<div className="px-3 py-2 bg-gray-50 rounded-md border border-gray-200">
																	<SimpleTimeSelector
																		startTime={slot.startTime}
																		endTime={slot.endTime}
																		onStartTimeChange={(time) => handleCellUpdate(slot.id, 'startTime', time)}
																		onEndTimeChange={(time) => handleCellUpdate(slot.id, 'endTime', time)}
																		className="justify-center"
																	/>
																</div>
																<Button
																	onClick={() => onDelete(slot.id)}
																	className="bg-secondary-600 hover:bg-secondary-700 shrink-0"
																	size="sm"
																>
																	<Trash2 className="h-3.5 w-3.5" />
																</Button>
															</div>
														))}
													</div>
												)}
											</div>
										) : (() => {
											// 시간 슬롯이 1개일 때
											const singleSlot = group.timeSlots[0];
											if (!singleSlot) return null;

											return (
												<div>
													{/* 총합 헤더 높이만큼 빈 공간 확보 */}
													<div className="h-[42px]" />
													{/* 시간 슬롯 */}
													<div className="mt-2 flex items-center justify-center gap-2">
														<div className="px-3 py-2 bg-gray-50 rounded-md border border-gray-200">
															<SimpleTimeSelector
																startTime={singleSlot.startTime}
																endTime={singleSlot.endTime}
																onStartTimeChange={(time) => handleCellUpdate(singleSlot.id, 'startTime', time)}
																onEndTimeChange={(time) => handleCellUpdate(singleSlot.id, 'endTime', time)}
																className="justify-center"
															/>
														</div>
														<Button
															onClick={() => onDelete(singleSlot.id)}
															className="bg-secondary-600 hover:bg-secondary-700 shrink-0"
															size="sm"
														>
															<Trash2 className="h-3.5 w-3.5" />
														</Button>
													</div>
												</div>
											);
										})()}
									</TableCell>

									{/* 만족도 - 그룹 전체 동기화 */}
									<TableCell className="align-top">
										{/* 총합시간 헤더 높이만큼 여백 추가 */}
										<div className="pt-[50px]">
											<Select
												value={group.interruption || undefined}
												onValueChange={(value) => handleGroupInterruptionUpdate(group.activity, value)}
											>
												<SelectTrigger>
													<SelectValue placeholder="선택" />
												</SelectTrigger>
												<SelectContent>
													<SelectItem value="very-satisfied">매우 만족</SelectItem>
													<SelectItem value="satisfied">만족</SelectItem>
													<SelectItem value="normal">보통</SelectItem>
													<SelectItem value="dissatisfied">불만족</SelectItem>
													<SelectItem value="very-dissatisfied">매우 불만족</SelectItem>
												</SelectContent>
											</Select>
										</div>
									</TableCell>

									{/* 요인 분석 - 만족도 선택 시에만 표시 */}
									<TableCell className="align-top">
										{group.interruption && (
											<div className="flex flex-col">
												{/* 라벨 (총합시간 헤더와 같은 높이) */}
												<div className="text-sm text-primary-700 text-center font-semibold bg-primary-50 rounded px-2 py-2 mb-2 min-h-[42px] flex items-center justify-center">
													{getObstacleLabel(group.interruption)}
												</div>
												{/* Textarea - useAutoSave의 debounce 사용 */}
												<Textarea
													placeholder={
														getObstacleLabel(group.interruption) === '성공 요인'
															? '잘된 점을 입력하세요'
															: getObstaclePlaceholder(group.interruption)
													}
													value={group.obstacleFactors || ''}
													onChange={(e) => handleObstacleFactorsChange(group.activity, e.target.value)}
													className="min-h-[60px] resize-none placeholder:text-gray-400 placeholder:font-normal text-center"
												/>
											</div>
										)}
									</TableCell>

									{/* 개선 방법 - 만족도 선택 시에만 표시 */}
									<TableCell className="align-top">
										{group.interruption && (
											<div className="flex flex-col">
												{/* 라벨 (총합시간 헤더와 같은 높이) */}
												<div className="text-sm text-primary-700 text-center font-semibold bg-primary-50 rounded px-2 py-2 mb-2 min-h-[42px] flex items-center justify-center">
													{getConversionLabel(group.interruption)}
												</div>
												{/* Textarea - useAutoSave의 debounce 사용 */}
												<Textarea
													placeholder={getConversionPlaceholder(group.interruption)}
													value={group.method || ''}
													onChange={(e) => handleMethodChange(group.activity, e.target.value)}
													className="min-h-[60px] resize-none text-center"
												/>
											</div>
										)}
									</TableCell>
								</DraggableGroupRow>
							);
						})}
							</SortableContext>
					</TableBody>
				</Table>
				</DndContext>
			</div>

			{/* 모바일 카드 뷰 */}
			<div className="block md:hidden space-y-3">
				{groupedData.map((group) => {
					// 첫 번째 슬롯의 레코드 데이터
					const firstRecord = sortedData.find(r => r.id === group.timeSlots[0]?.id);

					return (
						<div key={group.activity} className="border border-border rounded-lg bg-white">
							{/* 그룹 헤더 (총합시간 표시) */}
							{group.timeSlots.length > 1 && (
								<div className="p-3 border-b bg-white bg-opacity-50">
									<div className="font-semibold text-primary-700">
										{group.activity} - 총 {formatMinutesToTimeString(group.totalMinutes)}
										<span className="text-xs text-gray-500 ml-1">({group.timeSlots.length}개)</span>
									</div>
								</div>
							)}

							{/* 활동별 단일 카드 */}
							<div className="p-4 space-y-3">
								{/* 활동 - 그룹당 1회 표시 */}
								<div>
									<Label className="text-xs text-gray-600 mb-1">활동</Label>
									<ActivityCombobox
										categories={categories}
										value={firstRecord?.content === 'custom' ? 'custom' : group.activity}
										onChange={(value) => {
											if (firstRecord?.content === 'custom' && value !== 'custom') {
												setCustomInputs(prev => {
													const newInputs = { ...prev };
													delete newInputs[firstRecord.id];
													return newInputs;
												});
											}
											// 그룹 내 모든 레코드의 활동명 변경
											group.timeSlots.forEach(timeSlot => {
												handleCellUpdate(timeSlot.id, 'content', value);
											});
										}}
										placeholder="활동 선택"
										className="w-full"
									/>
									{firstRecord?.content === 'custom' && (
										<div className="mt-2 space-y-2">
											<div className="flex items-center space-x-2">
												<Input
													className="flex-1"
													placeholder="활동 내용을 입력하세요"
													value={customInputs[firstRecord.id] || ''}
													onChange={(e) => handleCustomInputChange(firstRecord.id, e.target.value)}
													onKeyDown={(e) => {
														if (e.key === 'Enter') {
															handleCustomInputComplete(firstRecord.id);
														} else if (e.key === 'Escape') {
															handleCustomInputCancel(firstRecord.id);
														}
													}}
													autoFocus
												/>
												<Button
													size="sm"
													variant="outline"
													onClick={() => handleCustomInputComplete(firstRecord.id)}
													className="text-green-600 hover:text-green-700 hover:bg-green-50"
												>
													<Check className="h-4 w-4" />
												</Button>
												<Button
													size="sm"
													variant="outline"
													onClick={() => handleCustomInputCancel(firstRecord.id)}
													className="text-red-600 hover:text-red-700 hover:bg-red-50"
												>
													<X className="h-4 w-4" />
												</Button>
											</div>
											<div className="text-xs text-gray-500">
												Enter: 완료 | Esc: 취소
											</div>
										</div>
									)}
								</div>

								{/* 시간 슬롯 목록 - 아코디언 방식 */}
								<div>
									<Label className="text-xs text-gray-600 mb-2">시간 슬롯</Label>
									{group.timeSlots.length > 1 ? (
										<div>
											{/* 총합시간 헤더 (클릭 가능) */}
											<button
												onClick={() => toggleGroup(group.activity)}
												className="w-full flex items-center justify-start gap-2 text-sm font-semibold text-primary-700 bg-primary-50 hover:bg-primary-100 rounded-md py-2 px-4 transition-colors"
											>
												<span>총합: {formatMinutesToTimeString(group.totalMinutes)} ({group.timeSlots.length}개)</span>
												{expandedGroups.has(group.activity) ? (
													<ChevronUp className="h-4 w-4" />
												) : (
													<ChevronDown className="h-4 w-4" />
												)}
											</button>

											{/* 시간 슬롯 목록 (펼쳐졌을 때만 표시) */}
											{expandedGroups.has(group.activity) && (
												<div className="mt-2 space-y-2">
													{group.timeSlots.map((slot) => (
														<div key={slot.id} className="flex items-center gap-2">
															<div className="flex-1 p-2 bg-gray-50 rounded-md border border-gray-200">
																<SimpleTimeSelector
																	startTime={slot.startTime}
																	endTime={slot.endTime}
																	onStartTimeChange={(time) => handleCellUpdate(slot.id, 'startTime', time)}
																	onEndTimeChange={(time) => handleCellUpdate(slot.id, 'endTime', time)}
																	vertical
																	className="justify-start"
																/>
															</div>
															<Button
																onClick={() => onDelete(slot.id)}
																className="bg-secondary-600 hover:bg-secondary-700"
																size="sm"
															>
																<Trash2 className="h-4 w-4" />
															</Button>
														</div>
													))}
												</div>
											)}
										</div>
									) : (
										// 시간 슬롯이 1개일 때는 바로 표시
										<div className="space-y-2">
											{group.timeSlots.map((slot) => (
												<div key={slot.id} className="flex items-center gap-2">
													<div className="flex-1 p-2 bg-gray-50 rounded-md border border-gray-200">
														<SimpleTimeSelector
															startTime={slot.startTime}
															endTime={slot.endTime}
															onStartTimeChange={(time) => handleCellUpdate(slot.id, 'startTime', time)}
															onEndTimeChange={(time) => handleCellUpdate(slot.id, 'endTime', time)}
															vertical
															className="justify-start"
														/>
													</div>
													<Button
														onClick={() => onDelete(slot.id)}
														className="bg-secondary-600 hover:bg-secondary-700"
														size="sm"
													>
														<Trash2 className="h-4 w-4" />
													</Button>
												</div>
											))}
										</div>
									)}
								</div>

								{/* 만족도 - 그룹 전체 공유 */}
								<div>
									<Label className="text-xs text-gray-600 mb-1">만족도</Label>
									<Select
										value={group.interruption || undefined}
										onValueChange={(value) => handleGroupInterruptionUpdate(group.activity, value)}
									>
										<SelectTrigger>
											<SelectValue placeholder="선택" />
										</SelectTrigger>
										<SelectContent>
											<SelectItem value="very-satisfied">매우 만족</SelectItem>
											<SelectItem value="satisfied">만족</SelectItem>
											<SelectItem value="normal">보통</SelectItem>
											<SelectItem value="dissatisfied">불만족</SelectItem>
											<SelectItem value="very-dissatisfied">매우 불만족</SelectItem>
										</SelectContent>
									</Select>
								</div>

								{/* 요인 분석 - 만족도 선택 시에만 표시 */}
								{group.interruption && (
									<div>
										<div className="text-sm text-primary-700 mb-2 font-semibold bg-primary-50 rounded px-2 py-1">
											{getObstacleLabel(group.interruption)}
										</div>
										<Textarea
											placeholder={
												getObstacleLabel(group.interruption) === '성공 요인'
													? '잘된 점을 입력하세요'
													: getObstaclePlaceholder(group.interruption)
											}
											value={group.obstacleFactors || ''}
											onChange={(e) => handleObstacleFactorsChange(group.activity, e.target.value)}
											className="min-h-[60px] resize-none text-sm"
										/>
									</div>
								)}

								{/* 개선 방법 - 만족도 선택 시에만 표시 */}
								{group.interruption && (
									<div>
										<div className="text-sm text-primary-700 mb-2 font-semibold bg-primary-50 rounded px-2 py-1">
											{getConversionLabel(group.interruption)}
										</div>
										<Textarea
											placeholder={getConversionPlaceholder(group.interruption)}
											value={group.method || ''}
											onChange={(e) => handleMethodChange(group.activity, e.target.value)}
											className="min-h-[60px] resize-none text-sm"
										/>
									</div>
								)}
							</div>
						</div>
					);
				})}
			</div>

		</div>
	);
}