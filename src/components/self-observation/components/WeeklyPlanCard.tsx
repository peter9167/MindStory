'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import HoursTimePicker from '@/components/ui/hours-time-picker';
import { Input } from '@/components/ui/input';
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { parseMinutesToDate, formatMinutesToDuration, formatMinutesToTimeString } from '@/lib/time-utils';
import type { WeeklyPlan } from '@/types/monthly-plan';
import { Plus, Trash2, GripVertical, ChevronRight } from 'lucide-react';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface WeeklyPlanCardProps {
	date: string; // YYYY-MM-DD
	dayOfWeek: string; // 요일 (월, 화, ...)
	weeklyPlans: WeeklyPlan[];
	onAddSubject: () => void;
	onRemoveSubject: (planId: string) => void;
	onUpdatePlan: (planId: string, field: string, value: any) => void;
	onReorder?: (plans: WeeklyPlan[]) => void;
	onNavigateToDaily?: (date: string) => void;
	isEditMode?: boolean;
}

// 드래그 가능한 과목 행 (데스크탑)
function DraggableSubjectRow({
	plan,
	index,
	isEditMode,
	onUpdatePlan,
	onRemoveSubject
}: {
	plan: WeeklyPlan;
	index: number;
	isEditMode: boolean;
	onUpdatePlan: (planId: string, field: string, value: any) => void;
	onRemoveSubject: (planId: string) => void;
}) {
	const {
		attributes,
		listeners,
		setNodeRef,
		transform,
		transition,
		isDragging
	} = useSortable({ id: plan.id });

	const style = {
		transform: CSS.Transform.toString(transform),
		transition,
		opacity: isDragging ? 0.5 : 1
	};

	return (
		<tr ref={setNodeRef} style={style} className={`hover:bg-gray-50 ${isDragging ? 'z-50' : ''}`}>
			{isEditMode && (
				<TableCell className="w-12 cursor-grab active:cursor-grabbing">
					<div {...attributes} {...listeners}>
						<GripVertical className="h-4 w-4 text-gray-400 hover:text-gray-600" />
					</div>
				</TableCell>
			)}
			<TableCell className="text-center">{index + 1}</TableCell>

			{/* 과목 */}
			<TableCell className="text-center">
				{isEditMode ? (
					<Input
						value={plan.subject}
						onChange={(e) => onUpdatePlan(plan.id, 'subject', e.target.value)}
						placeholder="과목"
						className="min-w-[100px] text-center"
					/>
				) : (
					<span className="text-center">{plan.subject}</span>
				)}
			</TableCell>

			{/* 교재명 */}
			<TableCell className="text-center">
				{isEditMode ? (
					<Input
						value={plan.textbook || ''}
						onChange={(e) => onUpdatePlan(plan.id, 'textbook', e.target.value)}
						placeholder="교재명"
						className="min-w-[120px] text-center"
					/>
				) : (
					<span className="text-center">{plan.textbook || '-'}</span>
				)}
			</TableCell>

			{/* 출판사 */}
			<TableCell className="text-center">
				{isEditMode ? (
					<Input
						value={plan.publisher || ''}
						onChange={(e) => onUpdatePlan(plan.id, 'publisher', e.target.value)}
						placeholder="출판사"
						className="min-w-[100px] text-center"
					/>
				) : (
					<span className="text-center">{plan.publisher || '-'}</span>
				)}
			</TableCell>

			{/* 학습내용 */}
			<TableCell className="text-center">
				{isEditMode ? (
					<Textarea
						value={plan.learningContent || ''}
						onChange={(e) =>
							onUpdatePlan(plan.id, 'learningContent', e.target.value)
						}
						placeholder="학습내용"
						className="min-w-[150px] min-h-[100px] resize-none text-center"
					/>
				) : (
					<span className="whitespace-pre-wrap text-center">{plan.learningContent || '-'}</span>
				)}
			</TableCell>

			{/* 할당 시간 */}
			<TableCell className="text-center">
				{isEditMode ? (
					<div className="flex justify-center">
						<HoursTimePicker
							date={parseMinutesToDate(plan.allocatedDuration)}
							setDate={(newDate) => {
								const minutes = newDate ? (newDate.getHours() * 60 + newDate.getMinutes()) : null;
								onUpdatePlan(plan.id, 'allocatedDuration', minutes);
							}}
						/>
					</div>
				) : (
					<div className="text-center text-sm">
						{plan.allocatedDuration !== null ? formatMinutesToDuration(plan.allocatedDuration) : '-'}
					</div>
				)}
			</TableCell>

			{/* 공부예정시작시간 */}
			<TableCell className="text-center">
				{isEditMode ? (
					<div className="flex justify-center">
						<HoursTimePicker
							date={parseMinutesToDate(plan.scheduledStartTime)}
							setDate={(newDate) => {
								const minutes = newDate ? (newDate.getHours() * 60 + newDate.getMinutes()) : null;
								onUpdatePlan(plan.id, 'scheduledStartTime', minutes);
							}}
						/>
					</div>
				) : (
					<span className="text-center">{plan.scheduledStartTime !== null ? formatMinutesToTimeString(plan.scheduledStartTime) : '-'}</span>
				)}
			</TableCell>

			{/* 삭제 버튼 */}
			{isEditMode && (
				<TableCell className="text-center">
					<Button
						variant="ghost"
						size="sm"
						onClick={() => onRemoveSubject(plan.id)}
						className="text-red-600 hover:text-red-700 hover:bg-red-50"
					>
						<Trash2 className="h-4 w-4" />
					</Button>
				</TableCell>
			)}
		</tr>
	);
}

export default function WeeklyPlanCard({
	date,
	dayOfWeek,
	weeklyPlans,
	onAddSubject,
	onRemoveSubject,
	onUpdatePlan,
	onReorder,
	onNavigateToDaily,
	isEditMode = true,
}: WeeklyPlanCardProps) {
	// 센서 설정
	const sensors = useSensors(
		useSensor(PointerSensor),
		useSensor(KeyboardSensor, {
			coordinateGetter: sortableKeyboardCoordinates
		})
	);

	// 드래그 종료 핸들러
	const handleDragEnd = (event: any) => {
		const { active, over } = event;

		if (!over || active.id === over.id || !onReorder) {
			return;
		}

		const oldIndex = weeklyPlans.findIndex((plan) => plan.id === active.id);
		const newIndex = weeklyPlans.findIndex((plan) => plan.id === over.id);

		if (oldIndex === -1 || newIndex === -1) {
			return;
		}

		// arrayMove 함수
		const arrayMove = (array: WeeklyPlan[], from: number, to: number) => {
			const newArray = [...array];
			const item = newArray.splice(from, 1)[0];
			newArray.splice(to, 0, item);
			return newArray;
		};

		const reorderedPlans = arrayMove(weeklyPlans, oldIndex, newIndex);
		onReorder(reorderedPlans);
	};

	// 날짜 포맷 (MM월 DD일)
	const formatDate = (dateStr: string) => {
		const d = new Date(dateStr);
		const month = d.getMonth() + 1;
		const day = d.getDate();
		return `${month}월 ${day}일`;
	};

	return (
		<Card className="mb-4">
			<CardHeader className="pb-3">
				<div className="flex items-center justify-between">
					<CardTitle className="text-base sm:text-lg">
						📆 {formatDate(date)} ({dayOfWeek})
					</CardTitle>
					<div className="flex items-center gap-2">
						{onNavigateToDaily && (
							<Button
								type="button"
								variant="ghost"
								size="sm"
								onClick={() => onNavigateToDaily(date)}
							>
								일일 계획 보기
								<ChevronRight className="w-4 h-4 ml-1" />
							</Button>
						)}
						{isEditMode && (
							<Button type="button" size="sm" onClick={onAddSubject}>
								<Plus className="w-4 h-4 mr-1" />
								과목 추가
							</Button>
						)}
					</div>
				</div>
			</CardHeader>
			<CardContent>
				{weeklyPlans.length > 0 ? (
					<>
						{/* 데스크탑 테이블 뷰 */}
						<div className="hidden md:block border rounded-md overflow-x-auto">
							<DndContext
								sensors={sensors}
								collisionDetection={closestCenter}
								onDragEnd={handleDragEnd}
							>
								<Table>
									<TableHeader>
										<TableRow>
											{isEditMode && <TableHead className="w-12" />}
											<TableHead className="text-center w-[50px]">순서</TableHead>
											<TableHead className="text-center min-w-[100px]">과목</TableHead>
											<TableHead className="text-center min-w-[120px]">교재명</TableHead>
											<TableHead className="text-center min-w-[100px]">출판사</TableHead>
											<TableHead className="text-center min-w-[150px]">학습내용</TableHead>
											<TableHead className="text-center min-w-[180px]">할당 시간</TableHead>
											<TableHead className="text-center min-w-[140px]">공부예정시작시간</TableHead>
											{isEditMode && <TableHead className="text-center w-[50px]">작업</TableHead>}
										</TableRow>
									</TableHeader>
									<TableBody>
										<SortableContext
											items={weeklyPlans.map(plan => plan.id)}
											strategy={verticalListSortingStrategy}
										>
											{weeklyPlans.map((plan, index) => (
												<DraggableSubjectRow
													key={plan.id}
													plan={plan}
													index={index}
													isEditMode={isEditMode}
													onUpdatePlan={onUpdatePlan}
													onRemoveSubject={onRemoveSubject}
												/>
											))}
										</SortableContext>
									</TableBody>
								</Table>
							</DndContext>
						</div>

						{/* 모바일 카드 뷰 */}
						<div className="md:hidden space-y-4">
							{weeklyPlans.map((plan, index) => (
								<Card key={plan.id} className="p-4">
									<div className="flex items-center justify-between mb-3">
										<div className="text-sm font-semibold">과목 {index + 1}</div>
										{isEditMode && (
											<Button
												variant="ghost"
												size="sm"
												onClick={() => onRemoveSubject(plan.id)}
												className="text-red-600"
											>
												<Trash2 className="h-4 w-4" />
											</Button>
										)}
									</div>

									<div className="space-y-3">
										{/* 과목 */}
										<div>
											<label className="text-xs text-gray-600 block mb-1">과목</label>
											{isEditMode ? (
												<Input
													value={plan.subject}
													onChange={(e) => onUpdatePlan(plan.id, 'subject', e.target.value)}
													placeholder="과목"
													className="w-14"
												/>
											) : (
												<div className="text-sm">{plan.subject}</div>
											)}
										</div>

										{/* 교재명 */}
										<div>
											<label className="text-xs text-gray-600 block mb-1">교재명</label>
											{isEditMode ? (
												<Input
													value={plan.textbook || ''}
													onChange={(e) => onUpdatePlan(plan.id, 'textbook', e.target.value)}
													placeholder="교재명"
												/>
											) : (
												<div className="text-sm">{plan.textbook || '-'}</div>
											)}
										</div>

										{/* 출판사 */}
										<div>
											<label className="text-xs text-gray-600 block mb-1">출판사</label>
											{isEditMode ? (
												<Input
													value={plan.publisher || ''}
													onChange={(e) => onUpdatePlan(plan.id, 'publisher', e.target.value)}
													placeholder="출판사"
												/>
											) : (
												<div className="text-sm">{plan.publisher || '-'}</div>
											)}
										</div>

										{/* 학습내용 */}
										<div>
											<label className="text-xs text-gray-600 block mb-1">학습내용</label>
											{isEditMode ? (
												<Textarea
													value={plan.learningContent || ''}
													onChange={(e) =>
														onUpdatePlan(plan.id, 'learningContent', e.target.value)
													}
													placeholder="학습내용"
													className="min-h-[100px] resize-none"
												/>
											) : (
												<div className="text-sm whitespace-pre-wrap">{plan.learningContent || '-'}</div>
											)}
										</div>

										{/* 할당 시간 */}
										<div>
											<label className="text-xs text-gray-600 block mb-1">할당 시간</label>
											{isEditMode ? (
												<HoursTimePicker
													date={parseMinutesToDate(plan.allocatedDuration)}
													setDate={(newDate) => {
														const minutes = newDate ? (newDate.getHours() * 60 + newDate.getMinutes()) : null;
														onUpdatePlan(plan.id, 'allocatedDuration', minutes);
													}}
												/>
											) : (
												<div className="text-sm">
													{plan.allocatedDuration !== null ? formatMinutesToDuration(plan.allocatedDuration) : '-'}
												</div>
											)}
										</div>

										{/* 공부예정시작시간 */}
										<div>
											<label className="text-xs text-gray-600 block mb-1">공부예정시작시간</label>
											{isEditMode ? (
												<HoursTimePicker
													date={parseMinutesToDate(plan.scheduledStartTime)}
													setDate={(newDate) => {
														const minutes = newDate ? (newDate.getHours() * 60 + newDate.getMinutes()) : null;
														onUpdatePlan(plan.id, 'scheduledStartTime', minutes);
													}}
												/>
											) : (
												<div className="text-sm">{plan.scheduledStartTime !== null ? formatMinutesToTimeString(plan.scheduledStartTime) : '-'}</div>
											)}
										</div>
									</div>
								</Card>
							))}
						</div>
					</>
				) : (
					<div className="text-center py-8 text-gray-500">
						<p className="text-sm">과목이 없습니다.</p>
						{isEditMode && <p className="text-xs mt-1">과목 추가 버튼을 클릭하세요.</p>}
					</div>
				)}
			</CardContent>
		</Card>
	);
}
