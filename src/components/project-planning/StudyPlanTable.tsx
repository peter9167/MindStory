'use client';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import HoursTimePicker from '@/components/ui/hours-time-picker';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { parseMinutesToDate } from '@/lib/time-utils';
import { CheckCircle, Trash2, GripVertical } from 'lucide-react';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { useDraggableTable } from '@/hooks/useDraggableTable';
import { CSS } from '@dnd-kit/utilities';
import { useEffect } from 'react';

/**
 * 프로젝트 목표 데이터 구조
 */
interface ProjectGoal {
	id: string;
	category: string;
	goal: string;
}

/**
 * 학습 계획 데이터 구조
 */
interface StudyPlan {
	id: string;
	subject: string;
	learningContent: string;
	targetGoal: string;
	projectGoalId?: string;
	resources: string;
	expectedHours: number | null;
	confirmed: boolean;
}

/**
 * StudyPlanTable 컴포넌트 Props
 */
interface StudyPlanTableProps {
	data: StudyPlan[];
	projectGoals: ProjectGoal[];
	isEditMode: boolean;
	onUpdate: (id: string, updatedPlan: Partial<StudyPlan>) => void;
	onDelete: (id: string) => void;
	onReorder?: (items: StudyPlan[]) => void;
}

// 드래그 가능한 학습 계획 행 컴포넌트
function DraggablePlanRow({
	plan,
	projectGoals,
	isEditMode,
	onUpdate,
	onDelete
}: {
	plan: StudyPlan;
	projectGoals: ProjectGoal[];
	isEditMode: boolean;
	onUpdate: (id: string, updatedPlan: Partial<StudyPlan>) => void;
	onDelete: (id: string) => void;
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
		<tr ref={setNodeRef} style={style} className={`hover ${isDragging ? 'z-50' : ''}`}>
			{isEditMode && (
				<td className="border-r border-border px-2 py-3 cursor-grab active:cursor-grabbing">
					<div {...attributes} {...listeners}>
						<GripVertical className="h-4 w-4 text-gray-400 hover:text-gray-600" />
					</div>
				</td>
			)}
			{/* 과목 */}
			<td className="border-r border-border px-2 py-3 first:border-l-0 rounded-bl-lg text-center">
				{isEditMode ? (
					<div className="flex h-full">
						<Input
							value={plan.subject || ''}
							onChange={(e) => onUpdate(plan.id, { subject: e.target.value })}
							className="w-full flex-1 border-gray-300 rounded-md text-center"
							placeholder="과목"
						/>
					</div>
				) : (
					<span className="text-sm text-gray-900 font-medium">
						{plan.subject}
					</span>
				)}
			</td>

			{/* 학습 내용 */}
			<td className="border-r border-border px-4 py-3 text-center">
				{isEditMode ? (
					<Textarea
						value={plan.learningContent || ''}
						onChange={(e) => onUpdate(plan.id, { learningContent: e.target.value })}
						className="w-full min-h-[80px] resize-none border-gray-300 rounded-md text-center"
						placeholder="구체적인 학습 내용"
					/>
				) : (
					<span className="text-sm text-gray-700 whitespace-pre-wrap">
						{plan.learningContent}
					</span>
				)}
			</td>

			{/* 도달 목표 */}
			<td className="border-r border-border px-4 py-3 text-center">
				{isEditMode ? (
					<Textarea
						value={plan.targetGoal || ''}
						onChange={(e) => onUpdate(plan.id, { targetGoal: e.target.value })}
						className="w-full min-h-[80px] resize-none border-gray-300 rounded-md text-center"
						placeholder="달성하고자 하는 목표"
					/>
				) : (
					<span className="text-sm text-gray-700 whitespace-pre-wrap">
						{plan.targetGoal}
					</span>
				)}
			</td>

			{/* 활용 자원 */}
			<td className="border-r border-border px-4 py-3 text-center">
				{isEditMode ? (
					<Textarea
						value={plan.resources || ''}
						onChange={(e) => onUpdate(plan.id, { resources: e.target.value })}
						className="w-full min-h-[80px] resize-none border-gray-300 rounded-md text-center"
						placeholder="교재, 도구 등"
					/>
				) : (
					<span className="text-sm text-gray-700 whitespace-pre-wrap">
						{plan.resources}
					</span>
				)}
			</td>

			{/* 연결된 목표 */}
			<td className="border-r border-border px-4 py-3 text-center">
				{isEditMode ? (
					<Select
						value={plan.projectGoalId || 'none'}
						onValueChange={(value) => onUpdate(plan.id, { projectGoalId: value === 'none' ? undefined : value })}
					>
						<SelectTrigger className="w-full">
							<SelectValue placeholder="목표 선택" />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="none">선택 안함</SelectItem>
							{projectGoals.map((goal) => (
								<SelectItem key={goal.id} value={goal.id}>
									<div className="flex flex-col items-start">
										<span className="font-medium text-xs text-gray-600">{goal.category}</span>
										<span className="text-sm">{goal.goal}</span>
									</div>
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				) : (
					<span className="text-sm text-gray-700">
						{plan.projectGoalId ? (
							(() => {
								const linkedGoal = projectGoals.find(g => g.id === plan.projectGoalId);
								return linkedGoal ? (
									<div className="flex flex-col">
										<span className="font-medium text-xs text-gray-600">{linkedGoal.category}</span>
										<span className="text-sm">{linkedGoal.goal}</span>
									</div>
								) : '목표 없음';
							})()
						) : '연결 안함'}
					</span>
				)}
			</td>

			{/* 예상시간 */}
			<td className="border-r border-border px-4 py-3 text-center">
				{isEditMode ? (
					<div className="rounded-md flex justify-center">
						<HoursTimePicker
							date={parseMinutesToDate(plan.expectedHours)}
							setDate={(newDate) => onUpdate(plan.id, { expectedHours: newDate ? (newDate.getHours() * 60 + newDate.getMinutes()) : null })}
						/>
					</div>
				) : (
					<span className="text-sm text-gray-700">
						{plan.expectedHours
							? (() => {
								const time = parseMinutesToDate(plan.expectedHours);
								return time ? `${time.getHours()}시간 ${time.getMinutes()}분` : '-';
							})()
							: '-'}
					</span>
				)}
			</td>

			{/* 확인 */}
			<td className={`px-4 py-3 text-center ${isEditMode ? 'border-r border-border' : ''}`}>
				{isEditMode ? (
					<div className="flex items-center justify-center">
						<Checkbox
							checked={plan.confirmed}
							onCheckedChange={(checked) => onUpdate(plan.id, { confirmed: !!checked })}
							className="w-5 h-5"
						/>
					</div>
				) : (
					<div className="flex items-center justify-center">
						{plan.confirmed ? (
							<CheckCircle className="w-5 h-5 text-green-500" />
						) : (
							<div className="w-5 h-5 border-2 border-gray-300 rounded" />
						)}
					</div>
				)}
			</td>

			{/* 액션 버튼 */}
			{isEditMode && (
				<td className="px-2 py-3 text-center">
					<div className="flex justify-center">
						<Button
							onClick={() => onDelete(plan.id)}
							size="sm"
							className="bg-secondary-600 hover:bg-secondary-700"
						>
							<Trash2 className="h-3 w-3" />
						</Button>
					</div>
				</td>
			)}
		</tr>
	);
}

/**
 * 학습 계획 테이블 컴포넌트
 */
export default function StudyPlanTable({
	data,
	projectGoals,
	isEditMode,
	onUpdate,
	onDelete,
	onReorder
}: StudyPlanTableProps) {
	const { items, handleDragEnd, updateItems } = useDraggableTable(data, onReorder);

	const sensors = useSensors(
		useSensor(PointerSensor),
		useSensor(KeyboardSensor, {
			coordinateGetter: sortableKeyboardCoordinates
		})
	);

	// data가 변경되면 items 업데이트
	useEffect(() => {
		updateItems(data);
	}, [data, updateItems]);

	/**
	 * 항목 삭제 처리 (useBatchDataHandler가 confirm과 toast 처리)
	 */
	const handleDelete = (id: string) => {
		onDelete(id);
	};

	return (
		<div className="space-y-4 px-6 rounded-lg">
			{/* 데스크톱 테이블 뷰 */}
			<DndContext
				sensors={sensors}
				collisionDetection={closestCenter}
				onDragEnd={handleDragEnd}
			>
				<table className="hidden lg:table w-full border-separate border border-border rounded-lg">
					<colgroup>
						{isEditMode && <col className="w-[50px]" />}
						<col className={isEditMode ? "w-[8%]" : "w-[10%]"} />
						<col className={isEditMode ? "w-[20%]" : "w-[22%]"} />
						<col className={isEditMode ? "w-[20%]" : "w-[22%]"} />
						<col className={isEditMode ? "w-[18%]" : "w-[20%]"} />
						<col className={isEditMode ? "w-[18%]" : "w-[14%]"} />
						<col className={isEditMode ? "w-[8%]" : "w-[10%]"} />
						<col className="w-[4%]" />
						{isEditMode && <col className="w-[4%]" />}
					</colgroup>
					<thead>
						<tr className="bg-gray-50">
							{isEditMode && (
								<th className="w-[50px]"></th>
							)}
							<th className="border-r border-border px-4 py-3 text-center text-sm font-semibold text-gray-900 rounded-l-lg">
								과목 <span className="text-red-500">*</span>
							</th>
							<th className="border-r border-border px-4 py-3 text-center text-sm font-semibold text-gray-900">
								학습 내용 <span className="text-red-500">*</span>
							</th>
							<th className="border-r border-border px-4 py-3 text-center text-sm font-semibold text-gray-900">
								도달 목표 <span className="text-red-500">*</span>
							</th>
							<th className="border-r border-border px-4 py-3 text-center text-sm font-semibold text-gray-900">
								활용 자원 <span className="text-red-500">*</span>
							</th>
							<th className="border-r border-border px-4 py-3 text-center text-sm font-semibold text-gray-900">
								연결된 목표 <span className="text-red-500">*</span>
							</th>
							<th className="border-r border-border px-4 py-3 text-center text-sm font-semibold text-gray-900">
								예상시간 <span className="text-red-500">*</span>
							</th>
							<th className={`px-4 py-3 text-center text-sm font-semibold text-gray-900 ${isEditMode ? 'border-r border-border' : 'rounded-tr-lg'}`}>
								확인
							</th>
							{isEditMode && (
								<th className="px-4 py-3 text-center text-sm font-semibold text-gray-900 rounded-lg">
									액션
								</th>
							)}
						</tr>
					</thead>
					<tbody>
						{items.length === 0 ? (
							<tr>
								<td colSpan={isEditMode ? 9 : 7} className="px-4 py-8 text-center text-gray-500">
									등록된 학습 계획이 없습니다.
									{isEditMode && <p className="text-sm mt-2">우상단의 &apos;학습 계획 추가&apos; 버튼을 클릭하여 새로운 계획을 추가해보세요.</p>}
								</td>
							</tr>
						) : (
							<SortableContext
								items={items.map(item => item.id)}
								strategy={verticalListSortingStrategy}
							>
								{items.map((plan) => (
									<DraggablePlanRow
										key={plan.id}
										plan={plan}
										projectGoals={projectGoals}
										isEditMode={isEditMode}
										onUpdate={onUpdate}
										onDelete={handleDelete}
									/>
								))}
							</SortableContext>
						)}
					</tbody>
				</table>
			</DndContext>

			{/* 모바일 카드 뷰 */}
			<div className="block lg:hidden space-y-3 sm:space-y-4">
				{items.length === 0 ? (
					<div className="text-center py-8 text-gray-500">
						<p>등록된 학습 계획이 없습니다.</p>
						{isEditMode && (
							<p className="text-sm mt-2">우상단의 &apos;학습 계획 추가&apos; 버튼을 클릭하여 새로운 계획을 추가해보세요.</p>
						)}
					</div>
				) : (
					items.map((plan) => (
						<div key={plan.id} className="border border-border rounded-lg p-3 sm:p-4 space-y-2 sm:space-y-3 bg-white">
							{/* 과목 */}
							<div>
								<Label className="text-xs text-gray-600 mb-1">
									과목 <span className="text-red-500">*</span>
								</Label>
								{isEditMode ? (
									<Input
										value={plan.subject || ''}
										onChange={(e) => onUpdate(plan.id, { subject: e.target.value })}
										className="text-sm"
										placeholder="과목"
									/>
								) : (
									<div className="text-sm text-gray-900 font-medium">{plan.subject}</div>
								)}
							</div>

							{/* 학습 내용 */}
							<div>
								<Label className="text-xs text-gray-600 mb-1">
									학습 내용 <span className="text-red-500">*</span>
								</Label>
								{isEditMode ? (
									<Textarea
										value={plan.learningContent || ''}
										onChange={(e) => onUpdate(plan.id, { learningContent: e.target.value })}
										className="min-h-[60px] sm:min-h-[80px] resize-none text-sm"
										placeholder="구체적인 학습 내용"
									/>
								) : (
									<div className="text-sm text-gray-700 whitespace-pre-wrap">{plan.learningContent}</div>
								)}
							</div>

							{/* 도달 목표 */}
							<div>
								<Label className="text-xs text-gray-600 mb-1">
									도달 목표 <span className="text-red-500">*</span>
								</Label>
								{isEditMode ? (
									<Textarea
										value={plan.targetGoal || ''}
										onChange={(e) => onUpdate(plan.id, { targetGoal: e.target.value })}
										className="min-h-[60px] sm:min-h-[80px] resize-none text-sm"
										placeholder="달성하고자 하는 목표"
									/>
								) : (
									<div className="text-sm text-gray-700 whitespace-pre-wrap">{plan.targetGoal}</div>
								)}
							</div>

							{/* 활용 자원 */}
							<div>
								<Label className="text-xs text-gray-600 mb-1">
									활용 자원 <span className="text-red-500">*</span>
								</Label>
								{isEditMode ? (
									<Textarea
										value={plan.resources || ''}
										onChange={(e) => onUpdate(plan.id, { resources: e.target.value })}
										className="min-h-[60px] sm:min-h-[80px] resize-none text-sm"
										placeholder="교재, 도구 등"
									/>
								) : (
									<div className="text-sm text-gray-700 whitespace-pre-wrap">{plan.resources}</div>
								)}
							</div>

							{/* 연결된 목표 */}
							<div>
								<Label className="text-xs text-gray-600 mb-1">
									연결된 목표 <span className="text-red-500">*</span>
								</Label>
								{isEditMode ? (
									<Select
										value={plan.projectGoalId || 'none'}
										onValueChange={(value) => onUpdate(plan.id, { projectGoalId: value === 'none' ? undefined : value })}
									>
										<SelectTrigger className="text-sm">
											<SelectValue placeholder="목표 선택" />
										</SelectTrigger>
										<SelectContent>
											<SelectItem value="none">선택 안함</SelectItem>
											{projectGoals.map((goal) => (
												<SelectItem key={goal.id} value={goal.id}>
													<div className="flex flex-col items-start">
														<span className="font-medium text-xs text-gray-600">{goal.category}</span>
														<span className="text-sm">{goal.goal}</span>
													</div>
												</SelectItem>
											))}
										</SelectContent>
									</Select>
								) : (
									<div className="text-sm text-gray-700">
										{plan.projectGoalId ? (
											(() => {
												const linkedGoal = projectGoals.find(g => g.id === plan.projectGoalId);
												return linkedGoal ? (
													<div className="flex flex-col">
														<span className="font-medium text-xs text-gray-600">{linkedGoal.category}</span>
														<span className="text-sm">{linkedGoal.goal}</span>
													</div>
												) : '목표 없음';
											})()
										) : '연결 안함'}
									</div>
								)}
							</div>

							{/* 예상시간 */}
							<div>
								<Label className="text-xs text-gray-600 mb-1">
									예상시간 <span className="text-red-500">*</span>
								</Label>
								{isEditMode ? (
									<div className="rounded-md">
										<HoursTimePicker
											date={parseMinutesToDate(plan.expectedHours)}
											setDate={(newDate) => onUpdate(plan.id, { expectedHours: newDate ? (newDate.getHours() * 60 + newDate.getMinutes()) : null })}
										/>
									</div>
								) : (
									<div className="text-sm text-gray-700">
										{plan.expectedHours
											? (() => {
												const time = parseMinutesToDate(plan.expectedHours);
												return time ? `${time.getHours()}시간 ${time.getMinutes()}분` : '-';
											})()
											: '-'}
									</div>
								)}
							</div>

							{/* 확인 */}
							<div className="flex items-center justify-between p-2 sm:p-3 bg-gray-50 rounded-md">
								<Label className="text-xs sm:text-sm font-medium text-gray-700">확인</Label>
								{isEditMode ? (
									<Checkbox
										checked={plan.confirmed}
										onCheckedChange={(checked) => onUpdate(plan.id, { confirmed: !!checked })}
										className="w-5 h-5"
									/>
								) : (
									plan.confirmed ? (
										<CheckCircle className="w-5 h-5 text-green-500" />
									) : (
										<div className="w-5 h-5 border-2 border-gray-300 rounded" />
									)
								)}
							</div>

							{/* 삭제 버튼 (편집 모드에서만 표시) */}
							{isEditMode && (
								<div className="pt-1.5 sm:pt-2 border-t border-border">
									<Button
										onClick={() => handleDelete(plan.id)}
										size="sm"
										className="bg-secondary-600 hover:bg-secondary-700 w-full"
									>
										<Trash2 className="h-4 w-4 mr-2" />
										삭제
									</Button>
								</div>
							)}
						</div>
					))
				)}
			</div>
		</div>
	);
}