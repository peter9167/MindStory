'use client';

import { Button } from '@/components/ui/button';
import HoursTimePicker from '@/components/ui/hours-time-picker';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue
} from '@/components/ui/select';
import { SubjectSelect } from '@/components/ui/subject-select';
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { parseMinutesToDate } from '@/lib/time-utils';
import type { StudySubject } from '@/types/time-management';
import { Trash2 } from 'lucide-react';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useDraggableTable } from '@/hooks/useDraggableTable';
import { DraggableTableRow } from '@/components/ui/draggable-table-row';

/**
 * StudyStatusTable 컴포넌트 Props
 */
interface StudyStatusTableProps {
	data: StudySubject[];
	isEditMode: boolean;
	onUpdate: (id: string, updatedItem: Partial<StudySubject>) => void;
	onDelete: (id: string) => Promise<void>;
	onReorder?: (items: StudySubject[]) => void;
}

/**
 * 학습 현황 테이블 컴포넌트
 *
 * 기능:
 * - 학습 현황 데이터를 테이블 형태로 표시
 * - 편집 모드에서 인라인 편집 기능 제공
 * - 반응형 디자인으로 모바일 지원
 *
 * 특징:
 * - 7개 컬럼: 과목, 교재명(출판사), 목적, 우선순위, 주간 평균시간, 기간, 역할 수행
 * - 편집 모드에서 실시간 데이터 수정 가능
 */
export default function StudyStatusTable({
	data,
	isEditMode,
	onUpdate,
	onDelete,
	onReorder
}: StudyStatusTableProps) {
	const { handleDragEnd } = useDraggableTable(data, onReorder);

	const sensors = useSensors(
		useSensor(PointerSensor),
		useSensor(KeyboardSensor, {
			coordinateGetter: sortableKeyboardCoordinates
		})
	);

	/**
	 * 편집 데이터를 부모 컴포넌트에 전달
	 */
	const handleEditChange = (id: string, field: keyof StudySubject, value: string | number | Date | null | undefined) => {
		onUpdate(id, { [field]: value });
	};

	/**
	 * 항목 삭제 처리 (useBatchDataHandler가 confirm과 toast 처리)
	 */
	const handleDelete = (id: string) => {
		onDelete(id);
	};

	return (
		<div className="space-y-4">

			{/* 데스크톱 테이블 뷰 */}
			<div className="hidden lg:block">
				<div className="border rounded-md overflow-hidden">
					<DndContext
						sensors={sensors}
						collisionDetection={closestCenter}
						onDragEnd={handleDragEnd}
					>
						<Table className="border-collapse">
							<TableHeader>
								<TableRow className="bg-gray-50">
									{isEditMode && (
										<TableHead className="w-[50px] px-2 rounded-tl-md"></TableHead>
									)}
									<TableHead className={`text-center px-2 ${!isEditMode ? 'rounded-tl-md' : ''}`}>
										과목 <span className="text-red-500">*</span>
									</TableHead>
									<TableHead className="text-center px-2">
										교재명 <span className="text-red-500">*</span>
									</TableHead>
									<TableHead className="text-center px-2">
										출판사
									</TableHead>
									<TableHead className="text-center px-2">
										목적 <span className="text-red-500">*</span>
									</TableHead>
									<TableHead className="text-center px-2">
										우선순위 <span className="text-red-500">*</span>
									</TableHead>
									<TableHead className="text-center px-2">
										주간 평균시간 <span className="text-red-500">*</span>
									</TableHead>
									<TableHead className="text-center px-2">
										역할 수행 <span className="text-red-500">*</span>
									</TableHead>
									<TableHead className={`text-center px-2 ${!isEditMode ? 'rounded-tr-md' : ''}`}>
										학습기간 <span className="text-red-500">*</span>
									</TableHead>
									{isEditMode && (
										<TableHead className="text-center min-w-[80px] px-2 rounded-tr-md">
											액션
										</TableHead>
									)}
								</TableRow>
							</TableHeader>
							<TableBody>
								<SortableContext
									items={data.map(item => item.id)}
									strategy={verticalListSortingStrategy}
								>
									{data.map((item) => {
										return (
											<DraggableTableRow key={item.id} id={item.id} isEditMode={isEditMode}>
										{/* 과목 */}
										<TableCell className="text-center px-2">
											{isEditMode ? (
												<SubjectSelect
													value={item.subject}
													onChange={(value) => handleEditChange(item.id, 'subject', value)}
													className="w-full max-w-[80px] text-sm text-center"
													placeholder="과목"
												/>
											) : (
												<div className="text-sm text-gray-900 font-medium">
													{item.subject}
												</div>
											)}
										</TableCell>

										{/* 교재명 */}
										<TableCell className="text-center px-2">
											{isEditMode ? (
												<Input
													value={item.textbookName}
													onChange={(e) => handleEditChange(item.id, 'textbookName', e.target.value)}
													className="min-w-[110px] text-sm text-center"
													placeholder="교재명"
												/>
											) : (
												<div className="text-sm text-gray-700">
													{item.textbookName}
												</div>
											)}
										</TableCell>

										{/* 출판사 */}
										<TableCell className="text-center px-2">
											{isEditMode ? (
												<Input
													value={item.publisher || ''}
													onChange={(e) => handleEditChange(item.id, 'publisher', e.target.value)}
													className="min-w-[110px] text-sm text-center"
													placeholder="출판사"
												/>
											) : (
												<div className="text-sm text-gray-700">
													{item.publisher || '-'}
												</div>
											)}
										</TableCell>

										{/* 목적 */}
										<TableCell className="text-center px-2">
											{isEditMode ? (
												<Textarea
													value={item.purpose}
													onChange={(e) => handleEditChange(item.id, 'purpose', e.target.value)}
													className="min-w-[200px] text-sm text-center resize-none"
													placeholder="학습 목적"
													rows={2}
												/>
											) : (
												<div className="text-sm text-gray-700 whitespace-pre-wrap text-center">
													{item.purpose}
												</div>
											)}
										</TableCell>

										{/* 우선순위 */}
										<TableCell className="text-center px-2">
											{isEditMode ? (
												<Select
													value={item.priority || undefined}
													onValueChange={(value) => handleEditChange(item.id, 'priority', value as '높음' | '보통' | '낮음')}
												>
													<SelectTrigger className="min-w-[90px] text-sm text-center">
														<SelectValue placeholder="우선순위 선택" />
													</SelectTrigger>
													<SelectContent>
														<SelectItem value="높음">높음</SelectItem>
														<SelectItem value="보통">보통</SelectItem>
														<SelectItem value="낮음">낮음</SelectItem>
													</SelectContent>
												</Select>
											) : (
												<div className="text-sm text-gray-700">
													{item.priority || '-'}
												</div>
											)}
										</TableCell>

										{/* 주간 평균시간 */}
										<TableCell className="text-center px-2">
											{isEditMode ? (
												<HoursTimePicker
													date={parseMinutesToDate(item.weeklyHours)}
													setDate={(newDate) => handleEditChange(item.id, 'weeklyHours', newDate ? (newDate.getHours() * 60 + newDate.getMinutes()) : null)}
												/>
											) : (
												<div className="text-sm text-gray-700">
													{item.weeklyHours
														? (() => {
															const time = parseMinutesToDate(item.weeklyHours);
															return time ? `${time.getHours()}시간 ${time.getMinutes()}분` : '-';
														})()
														: '-'}
												</div>
											)}
										</TableCell>

										{/* 역할 수행 */}
										<TableCell className="text-center px-2">
											{isEditMode ? (
												<Select
													value={item.rolePerformance || undefined}
													onValueChange={(value) => handleEditChange(item.id, 'rolePerformance', value)}
												>
													<SelectTrigger className="min-w-[90px] text-sm text-center">
														<SelectValue placeholder="역할 수행 선택" />
													</SelectTrigger>
													<SelectContent>
														<SelectItem value="스스로">스스로</SelectItem>
														<SelectItem value="학교선생님">학교선생님</SelectItem>
														<SelectItem value="학원선생님">학원선생님</SelectItem>
														<SelectItem value="부모">부모</SelectItem>
														<SelectItem value="과외선생님">과외선생님</SelectItem>
														<SelectItem value="스터디그룹">스터디그룹</SelectItem>
													</SelectContent>
												</Select>
											) : (
												<div className="text-sm text-gray-700">
													{item.rolePerformance || '-'}
												</div>
											)}
										</TableCell>

										{/* 학습기간 */}
										<TableCell className="text-center px-2">
											{isEditMode ? (
												<Select
													value={item.learningPeriod || undefined}
													onValueChange={(value) => handleEditChange(item.id, 'learningPeriod', value as '1주' | '2주' | '3주' | '1개월' | '2개월' | '3개월이상' | '6개월이상')}
												>
													<SelectTrigger className="min-w-[120px] text-sm text-center">
														<SelectValue placeholder="학습기간 선택" />
													</SelectTrigger>
													<SelectContent>
														<SelectItem value="1주">1주</SelectItem>
														<SelectItem value="2주">2주</SelectItem>
														<SelectItem value="3주">3주</SelectItem>
														<SelectItem value="1개월">1개월</SelectItem>
														<SelectItem value="2개월">2개월</SelectItem>
														<SelectItem value="3개월이상">3개월이상</SelectItem>
														<SelectItem value="6개월이상">6개월이상</SelectItem>
													</SelectContent>
												</Select>
											) : (
												<div className="text-sm text-gray-700">
													{item.learningPeriod || '-'}
												</div>
											)}
										</TableCell>

										{/* 액션 버튼들 (편집 모드에서만 표시) */}
										{isEditMode && (
											<TableCell className="text-center px-2">
												<div className="flex justify-center">
													{/* 삭제 버튼 */}
													<Button
														onClick={() => handleDelete(item.id)}
														className="bg-secondary-600 hover:bg-secondary-700"
														size="sm"
													>
														<Trash2 className="h-3 w-3" />
													</Button>
												</div>
											</TableCell>
										)}
									</DraggableTableRow>
								);
							})}
								</SortableContext>
							</TableBody>
						</Table>
					</DndContext>

					{/* 데이터가 없을 때 표시할 메시지 */}
					{data.length === 0 && (
						<div className="text-center py-8 text-gray-500">
							<p>등록된 학습 현황이 없습니다.</p>
							{isEditMode && (
								<p className="text-sm mt-2">우상단의 &apos;과목 추가&apos; 버튼을 클릭하여 새로운 과목을 추가해보세요.</p>
							)}
						</div>
					)}
				</div>
			</div>

			{/* 모바일 카드 뷰 */}
			<div className="block lg:hidden space-y-3 sm:space-y-4">
				{data.length === 0 ? (
					<div className="text-center py-8 text-gray-500">
						<p>등록된 학습 현황이 없습니다.</p>
						{isEditMode && (
							<p className="text-sm mt-2">우상단의 &apos;과목 추가&apos; 버튼을 클릭하여 새로운 과목을 추가해보세요.</p>
						)}
					</div>
				) : (
					data.map((item) => {
						return (
							<div key={item.id} className="rounded-lg p-3 sm:p-4 space-y-2 sm:space-y-3 bg-white shadow-sm">
								{/* 과목 */}
								<div>
									<Label className="text-xs text-gray-600 mb-1">
										과목 <span className="text-red-500">*</span>
									</Label>
									{isEditMode ? (
										<SubjectSelect
											value={item.subject}
											onChange={(value) => handleEditChange(item.id, 'subject', value)}
											className="w-14 text-sm"
											placeholder="과목"
										/>
									) : (
										<div className="text-sm text-gray-900 font-medium">
											{item.subject}
										</div>
									)}
								</div>

								{/* 교재명 */}
								<div>
									<Label className="text-xs text-gray-600 mb-1">
										교재명 <span className="text-red-500">*</span>
									</Label>
									{isEditMode ? (
										<Input
											value={item.textbookName}
											onChange={(e) => handleEditChange(item.id, 'textbookName', e.target.value)}
											className="text-sm"
											placeholder="교재명"
										/>
									) : (
										<div className="text-sm text-gray-700">
											{item.textbookName}
										</div>
									)}
								</div>

								{/* 출판사 */}
								<div>
									<Label className="text-xs text-gray-600 mb-1">
										출판사
									</Label>
									{isEditMode ? (
										<Input
											value={item.publisher || ''}
											onChange={(e) => handleEditChange(item.id, 'publisher', e.target.value)}
											className="text-sm"
											placeholder="출판사"
										/>
									) : (
										<div className="text-sm text-gray-700">
											{item.publisher || '-'}
										</div>
									)}
								</div>

								{/* 목적 */}
								<div>
									<Label className="text-xs text-gray-600 mb-1">
										목적 <span className="text-red-500">*</span>
									</Label>
									{isEditMode ? (
										<Textarea
											value={item.purpose}
											onChange={(e) => handleEditChange(item.id, 'purpose', e.target.value)}
											className="text-sm text-center resize-none"
											placeholder="학습 목적"
											rows={3}
										/>
									) : (
										<div className="text-sm text-gray-700 whitespace-pre-wrap text-center">
											{item.purpose}
										</div>
									)}
								</div>

								{/* 우선순위 */}
								<div>
									<Label className="text-xs text-gray-600 mb-1">우선순위 <span className="text-red-500">*</span></Label>
									{isEditMode ? (
										<Select
											value={item.priority || undefined}
											onValueChange={(value) => handleEditChange(item.id, 'priority', value as '높음' | '보통' | '낮음')}
										>
											<SelectTrigger className="text-sm">
												<SelectValue placeholder="우선순위 선택" />
											</SelectTrigger>
											<SelectContent>
												<SelectItem value="높음">높음</SelectItem>
												<SelectItem value="보통">보통</SelectItem>
												<SelectItem value="낮음">낮음</SelectItem>
											</SelectContent>
										</Select>
									) : (
										<div className="text-sm text-gray-700">
											{item.priority || '-'}
										</div>
									)}
								</div>

								{/* 주간 평균시간 */}
								<div>
									<Label className="text-xs text-gray-600 mb-1">주간 평균시간 <span className="text-red-500">*</span></Label>
									{isEditMode ? (
										<HoursTimePicker
											date={parseMinutesToDate(item.weeklyHours)}
											setDate={(newDate) => handleEditChange(item.id, 'weeklyHours', newDate ? (newDate.getHours() * 60 + newDate.getMinutes()) : null)}
										/>
									) : (
										<div className="text-sm text-gray-700">
											{item.weeklyHours
												? (() => {
													const time = parseMinutesToDate(item.weeklyHours);
													return time ? `${time.getHours()}시간 ${time.getMinutes()}분` : '-';
												})()
												: '-'}
										</div>
									)}
								</div>

								{/* 역할 수행 */}
								<div>
									<Label className="text-xs text-gray-600 mb-1">역할 수행 <span className="text-red-500">*</span></Label>
									{isEditMode ? (
										<Select
											value={item.rolePerformance || undefined}
											onValueChange={(value) => handleEditChange(item.id, 'rolePerformance', value)}
										>
											<SelectTrigger className="text-sm">
												<SelectValue placeholder="역할 수행 선택" />
											</SelectTrigger>
											<SelectContent>
												<SelectItem value="스스로">스스로</SelectItem>
												<SelectItem value="학교선생님">학교선생님</SelectItem>
												<SelectItem value="학원선생님">학원선생님</SelectItem>
												<SelectItem value="부모">부모</SelectItem>
												<SelectItem value="과외선생님">과외선생님</SelectItem>
												<SelectItem value="스터디그룹">스터디그룹</SelectItem>
											</SelectContent>
										</Select>
									) : (
										<div className="text-sm text-gray-700">
											{item.rolePerformance || '-'}
										</div>
									)}
								</div>

								{/* 학습기간 */}
								<div>
									<Label className="text-xs text-gray-600 mb-1">
										학습기간 <span className="text-red-500">*</span>
									</Label>
									{isEditMode ? (
										<Select
											value={item.learningPeriod || undefined}
											onValueChange={(value) => handleEditChange(item.id, 'learningPeriod', value as '1주' | '2주' | '3주' | '1개월' | '2개월' | '3개월이상' | '6개월이상')}
										>
											<SelectTrigger className="text-sm">
												<SelectValue placeholder="학습기간 선택" />
											</SelectTrigger>
											<SelectContent>
												<SelectItem value="1주">1주</SelectItem>
												<SelectItem value="2주">2주</SelectItem>
												<SelectItem value="3주">3주</SelectItem>
												<SelectItem value="1개월">1개월</SelectItem>
												<SelectItem value="2개월">2개월</SelectItem>
												<SelectItem value="3개월이상">3개월이상</SelectItem>
												<SelectItem value="6개월이상">6개월이상</SelectItem>
											</SelectContent>
										</Select>
									) : (
										<div className="text-sm text-gray-700">
											{item.learningPeriod || '-'}
										</div>
									)}
								</div>

								{/* 삭제 버튼 (편집 모드에서만 표시) */}
								{isEditMode && (
									<div className="pt-1.5 sm:pt-2 border-t border-border">
										<Button
											onClick={() => handleDelete(item.id)}
											className="bg-secondary-600 hover:bg-secondary-700 w-full"
											size="sm"
										>
											<Trash2 className="h-4 w-4 mr-2" />
											삭제
										</Button>
									</div>
								)}
							</div>
						);
					})
				)}
			</div>
		</div>
	);
}