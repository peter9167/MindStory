'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import HoursTimePicker from '@/components/ui/hours-time-picker';
import { Input } from '@/components/ui/input';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/components/ui/select';
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { parseMinutesToDate } from '@/lib/time-utils';
import type { DailyPlan } from '@/types/monthly-plan';
import { FileText, Plus, Trash2, GripVertical } from 'lucide-react';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface DailyPlanCardProps {
	date: string; // YYYY-MM-DD
	dayOfWeek: string; // 요일 (월, 화, ...)
	dailyPlans: DailyPlan[];
	onAddPlan: () => void;
	onRemovePlan: (planId: string) => void;
	onUpdatePlan: (planId: string, field: string, value: any) => void;
	onOpenDetail: (plan: DailyPlan) => void;
	onReorder?: (plans: DailyPlan[]) => void;
	isEditMode?: boolean;
}

// 드래그 가능한 일일 계획 행 (데스크탑)
function DraggableDailyPlanRow({
	plan,
	index,
	isEditMode,
	onUpdatePlan,
	onRemovePlan,
	onOpenDetail
}: {
	plan: DailyPlan;
	index: number;
	isEditMode: boolean;
	onUpdatePlan: (planId: string, field: string, value: any) => void;
	onRemovePlan: (planId: string) => void;
	onOpenDetail: (plan: DailyPlan) => void;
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
			<TableCell>
				{isEditMode ? (
					<Input
						value={plan.subject}
						onChange={(e) => onUpdatePlan(plan.id, 'subject', e.target.value)}
						placeholder="과목"
						className="w-14"
					/>
				) : (
					<span>{plan.subject}</span>
				)}
			</TableCell>

			{/* 교재명(출판사) */}
			<TableCell>
				{isEditMode ? (
					<Input
						value={plan.textbook || ''}
						onChange={(e) => onUpdatePlan(plan.id, 'textbook', e.target.value)}
						placeholder="교재명(출판사)"
						className="min-w-[120px]"
					/>
				) : (
					<span>{plan.textbook || '-'}</span>
				)}
			</TableCell>

			{/* 학습내용 */}
			<TableCell>
				{isEditMode ? (
					<Textarea
						value={plan.learningContent || ''}
						onChange={(e) =>
							onUpdatePlan(plan.id, 'learningContent', e.target.value)
						}
						placeholder="학습내용"
						className="min-w-[150px] min-h-[100px] resize-none"
					/>
				) : (
					<span className="whitespace-pre-wrap">{plan.learningContent || '-'}</span>
				)}
			</TableCell>

			{/* 시작시간 */}
			<TableCell>
				{isEditMode ? (
					<div className="flex justify-center">
						<HoursTimePicker
							date={parseMinutesToDate(plan.startTime)}
							setDate={(newDate) => {
								const minutes = newDate
									? newDate.getHours() * 60 + newDate.getMinutes()
									: null;
								onUpdatePlan(plan.id, 'startTime', minutes);
							}}
						/>
					</div>
				) : (
					<span className="text-center">
						{plan.startTime !== null
							? `${Math.floor(plan.startTime / 60)
								.toString()
								.padStart(2, '0')}:${(plan.startTime % 60)
									.toString()
									.padStart(2, '0')}`
							: '-'}
					</span>
				)}
			</TableCell>

			{/* 끝시간 */}
			<TableCell>
				{isEditMode ? (
					<div className="flex justify-center">
						<HoursTimePicker
							date={parseMinutesToDate(plan.endTime)}
							setDate={(newDate) => {
								const minutes = newDate
									? newDate.getHours() * 60 + newDate.getMinutes()
									: null;
								onUpdatePlan(plan.id, 'endTime', minutes);
							}}
						/>
					</div>
				) : (
					<span className="text-center">
						{plan.endTime !== null
							? `${Math.floor(plan.endTime / 60)
								.toString()
								.padStart(2, '0')}:${(plan.endTime % 60)
									.toString()
									.padStart(2, '0')}`
							: '-'}
					</span>
				)}
			</TableCell>

			{/* 진행도 (1-9) */}
			<TableCell>
				{isEditMode ? (
					<Select
						value={plan.progress?.toString() || ''}
						onValueChange={(value) =>
							onUpdatePlan(plan.id, 'progress', value ? parseInt(value) : null)
						}
					>
						<SelectTrigger className="w-[70px]">
							<SelectValue placeholder="-" />
						</SelectTrigger>
						<SelectContent>
							{[1, 2, 3, 4, 5, 6, 7, 8, 9].map((score) => (
								<SelectItem key={score} value={score.toString()}>
									{score}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				) : (
					<span>{plan.progress || '-'}</span>
				)}
			</TableCell>

			{/* 상세보기 버튼 */}
			<TableCell className="text-right">
				<Button
					variant="ghost"
					size="sm"
					onClick={() => onOpenDetail(plan)}
					className="text-primary-600 hover:text-primary-700 hover:bg-primary-50"
				>
					<FileText className="h-4 w-4" />
				</Button>
			</TableCell>

			{/* 삭제 버튼 */}
			{isEditMode && (
				<TableCell className="text-right">
					<Button
						variant="ghost"
						size="sm"
						onClick={() => onRemovePlan(plan.id)}
						className="text-red-600 hover:text-red-700 hover:bg-red-50"
					>
						<Trash2 className="h-4 w-4" />
					</Button>
				</TableCell>
			)}
		</tr>
	);
}

export default function DailyPlanCard({
	date,
	dayOfWeek,
	dailyPlans,
	onAddPlan,
	onRemovePlan,
	onUpdatePlan,
	onOpenDetail,
	onReorder,
	isEditMode = true,
}: DailyPlanCardProps) {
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

		const oldIndex = dailyPlans.findIndex((plan) => plan.id === active.id);
		const newIndex = dailyPlans.findIndex((plan) => plan.id === over.id);

		if (oldIndex === -1 || newIndex === -1) {
			return;
		}

		// arrayMove 함수
		const arrayMove = (array: DailyPlan[], from: number, to: number) => {
			const newArray = [...array];
			const item = newArray.splice(from, 1)[0];
			newArray.splice(to, 0, item);
			return newArray;
		};

		const reorderedPlans = arrayMove(dailyPlans, oldIndex, newIndex);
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
					{isEditMode && (
						<Button type="button" size="sm" onClick={onAddPlan}>
							<Plus className="w-4 h-4 mr-1" />
							과목 추가
						</Button>
					)}
				</div>
			</CardHeader>
			<CardContent>
				{dailyPlans.length > 0 ? (
					<>
						{/* 데스크톱 테이블 뷰 */}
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
											<TableHead className="w-[50px]">순서</TableHead>
											<TableHead className="min-w-[100px]">과목</TableHead>
											<TableHead className="min-w-[120px]">교재명(출판사)</TableHead>
											<TableHead className="min-w-[150px]">학습내용</TableHead>
											<TableHead className="min-w-[200px]" colSpan={2}>
												시간
											</TableHead>
											<TableHead className="min-w-[80px]">진행도 (1-9)</TableHead>
											<TableHead className="w-[70px]">상세</TableHead>
											{isEditMode && <TableHead className="w-[50px]" />}
										</TableRow>
									</TableHeader>
									<TableBody>
										<SortableContext
											items={dailyPlans.map(plan => plan.id)}
											strategy={verticalListSortingStrategy}
										>
											{dailyPlans.map((plan, index) => (
												<DraggableDailyPlanRow
													key={plan.id}
													plan={plan}
													index={index}
													isEditMode={isEditMode}
													onUpdatePlan={onUpdatePlan}
													onRemovePlan={onRemovePlan}
													onOpenDetail={onOpenDetail}
												/>
											))}
										</SortableContext>
									</TableBody>
								</Table>
							</DndContext>
						</div>

						{/* 모바일 카드 뷰 */}
						<div className="md:hidden space-y-4">
							{dailyPlans.map((plan, index) => (
								<Card key={plan.id} className="p-4">
									<div className="flex items-center justify-between mb-3">
										<div className="text-sm font-semibold">과목 {index + 1}</div>
										{isEditMode && (
											<Button
												variant="ghost"
												size="sm"
												onClick={() => onRemovePlan(plan.id)}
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

										{/* 교재명(출판사) */}
										<div>
											<label className="text-xs text-gray-600 block mb-1">교재명(출판사)</label>
											{isEditMode ? (
												<Input
													value={plan.textbook || ''}
													onChange={(e) => onUpdatePlan(plan.id, 'textbook', e.target.value)}
													placeholder="교재명(출판사)"
												/>
											) : (
												<div className="text-sm">{plan.textbook || '-'}</div>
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

										{/* 시간 */}
										<div className="grid grid-cols-2 gap-2">
											<div>
												<label className="text-xs text-gray-600 block mb-1">시작시간</label>
												{isEditMode ? (
													<HoursTimePicker
														date={parseMinutesToDate(plan.startTime)}
														setDate={(newDate) => {
															const minutes = newDate
																? newDate.getHours() * 60 + newDate.getMinutes()
																: null;
															onUpdatePlan(plan.id, 'startTime', minutes);
														}}
													/>
												) : (
													<div className="text-sm">
														{plan.startTime !== null
															? `${Math.floor(plan.startTime / 60)
																.toString()
																.padStart(2, '0')}:${(plan.startTime % 60)
																	.toString()
																	.padStart(2, '0')}`
															: '-'}
													</div>
												)}
											</div>
											<div>
												<label className="text-xs text-gray-600 block mb-1">끝시간</label>
												{isEditMode ? (
													<HoursTimePicker
														date={parseMinutesToDate(plan.endTime)}
														setDate={(newDate) => {
															const minutes = newDate
																? newDate.getHours() * 60 + newDate.getMinutes()
																: null;
															onUpdatePlan(plan.id, 'endTime', minutes);
														}}
													/>
												) : (
													<div className="text-sm">
														{plan.endTime !== null
															? `${Math.floor(plan.endTime / 60)
																.toString()
																.padStart(2, '0')}:${(plan.endTime % 60)
																	.toString()
																	.padStart(2, '0')}`
															: '-'}
													</div>
												)}
											</div>
										</div>

										{/* 진행도 */}
										<div>
											<label className="text-xs text-gray-600 block mb-1">진행도 (1-9)</label>
											{isEditMode ? (
												<Select
													value={plan.progress?.toString() || ''}
													onValueChange={(value) =>
														onUpdatePlan(plan.id, 'progress', value ? parseInt(value) : null)
													}
												>
													<SelectTrigger>
														<SelectValue placeholder="-" />
													</SelectTrigger>
													<SelectContent>
														{[1, 2, 3, 4, 5, 6, 7, 8, 9].map((score) => (
															<SelectItem key={score} value={score.toString()}>
																{score}
															</SelectItem>
														))}
													</SelectContent>
												</Select>
											) : (
												<div className="text-sm">{plan.progress || '-'}</div>
											)}
										</div>

										{/* 상세보기 버튼 */}
										<div className="pt-2">
											<Button
												variant="outline"
												size="sm"
												onClick={() => onOpenDetail(plan)}
												className="w-full"
											>
												<FileText className="h-4 w-4 mr-2" />
												상세보기
											</Button>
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
