'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import DatePicker from '@/components/ui/date-picker';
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
import type { StudyStatus } from '@/types/time-management';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { parseMinutesToDate } from '@/lib/time-utils';
import { cn } from '@/lib/utils';

/**
 * StudyStatusTable 컴포넌트 Props
 */
interface StudyStatusTableProps {
	data: StudyStatus[];
	isEditMode: boolean;
	onUpdate: (id: string, updatedItem: Partial<StudyStatus>) => void;
	onDelete: (id: string) => Promise<void>;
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
 * - 7개 컬럼: 과목, 교재명, 목적, 우선순위, 주간 평균시간, 기간, 역할 수행
 * - 편집 모드에서 실시간 데이터 수정 가능
 */
export default function StudyStatusTable({
	data,
	isEditMode,
	onUpdate,
	onDelete
}: StudyStatusTableProps) {
	// 편집 중인 항목들의 임시 데이터
	const [editingData, setEditingData] = useState<{ [key: string]: StudyStatus }>({});

	/**
	 * 편집 데이터를 부모 컴포넌트에 전달 (실시간 업데이트)
	 */
	const handleEditChange = (id: string, field: keyof StudyStatus, value: string | number | Date | null | undefined) => {
		console.log('🎯 [StudyStatusTable] 필드 변경:', { id, field, value });

		const currentItem = editingData[id] || data.find(item => item.id === id)!;
		const updatedItem = {
			...currentItem,
			[field]: value
		};

		// 진행과정이 '현재까지'로 변경되면 종료일을 null로 설정
		if (field === 'progressStatus' && value === '현재까지') {
			updatedItem.periodEndDate = null;
		}

		setEditingData(prev => ({
			...prev,
			[id]: updatedItem
		}));

		// 부모 컴포넌트에 즉시 반영
		console.log('🚀 [StudyStatusTable] onUpdate 호출:', { id, field, value });
		if (field === 'progressStatus' && value === '현재까지') {
			onUpdate(id, { [field]: value, periodEndDate: null });
		} else {
			onUpdate(id, { [field]: value });
		}
	};

	/**
	 * 현재 표시할 데이터 반환 (편집 중이면 편집 데이터, 아니면 원본 데이터)
	 */
	const getDisplayData = (item: StudyStatus) => {
		return editingData[item.id] || item;
	};

	/**
	 * 항목 삭제 처리
	 */
	const handleDelete = (id: string) => {
		if (window.confirm('이 항목을 삭제하시겠습니까?')) {
			onDelete(id);
			// 편집 데이터에서도 제거
			setEditingData(prev => {
				const newData = { ...prev };
				delete newData[id];
				return newData;
			});
			toast.success('항목이 삭제되었습니다.');
		}
	};

	return (
		<div className="space-y-4">

			{/* 데스크톱 테이블 뷰 */}
			<div className="hidden md:block overflow-x-auto">
				<table className="w-full border-collapse border border-border" style={{ minWidth: '900px' }}>
					<thead>
						<tr className="bg-gray-50">
							<th className="border border-border px-3 py-3 text-left text-sm font-semibold text-gray-900 min-w-[100px]">
								과목 <span className="text-red-500">*</span>
							</th>
							<th className="border border-border px-3 py-3 text-left text-sm font-semibold text-gray-900 min-w-[120px]">
								교재명 <span className="text-red-500">*</span>
							</th>
							<th className="border border-border px-3 py-3 text-left text-sm font-semibold text-gray-900 min-w-[140px]">
								목적 <span className="text-red-500">*</span>
							</th>
							<th className="border border-border px-3 py-3 text-left text-sm font-semibold text-gray-900 min-w-[100px]">
								우선순위 <span className="text-red-500">*</span>
							</th>
							<th className="border border-border px-3 py-3 text-left text-sm font-semibold text-gray-900 min-w-[120px]">
								주간 평균시간 <span className="text-red-500">*</span>
							</th>
							<th className="border border-border px-3 py-3 text-left text-sm font-semibold text-gray-900 min-w-[100px]">
								역할 수행 <span className="text-red-500">*</span>
							</th>
							<th className="border border-border px-3 py-3 text-left text-sm font-semibold text-gray-900 min-w-[200px]">
								진행과정 <span className="text-red-500">*</span>
							</th>
							{isEditMode && (
								<th className="border border-border px-3 py-3 text-center text-sm font-semibold text-gray-900 min-w-[80px]">
									액션
								</th>
							)}
						</tr>
					</thead>
					<tbody>
						{data.map((item) => {
							const displayData = getDisplayData(item);

							return (
								<tr key={item.id} className="hover:bg-gray-50">
									{/* 과목 */}
									<td className="border border-border px-3 py-3">
										{isEditMode ? (
											<Input
												value={displayData.subject}
												onChange={(e) => handleEditChange(item.id, 'subject', e.target.value)}
												className={cn(
													"min-w-[90px] text-sm",
													!displayData.subject?.trim() && "border-red-300 focus:border-red-500 focus:ring-red-500"
												)}
												placeholder="과목명"
											/>
										) : (
											<div className="text-sm text-gray-900 font-medium">
												{displayData.subject}
											</div>
										)}
									</td>

									{/* 교재명 */}
									<td className="border border-border px-3 py-3">
										{isEditMode ? (
											<Input
												value={displayData.textbook}
												onChange={(e) => handleEditChange(item.id, 'textbook', e.target.value)}
												className={cn(
													"min-w-[110px] text-sm",
													!displayData.textbook?.trim() && "border-red-300 focus:border-red-500 focus:ring-red-500"
												)}
												placeholder="교재명"
											/>
										) : (
											<div className="text-sm text-gray-700">
												{displayData.textbook}
											</div>
										)}
									</td>

									{/* 목적 */}
									<td className="border border-border px-3 py-3">
										{isEditMode ? (
											<Input
												value={displayData.purpose}
												onChange={(e) => handleEditChange(item.id, 'purpose', e.target.value)}
												className={cn(
													"min-w-[130px] text-sm",
													!displayData.purpose?.trim() && "border-red-300 focus:border-red-500 focus:ring-red-500"
												)}
												placeholder="학습 목적"
											/>
										) : (
											<div className="text-sm text-gray-700">
												{displayData.purpose}
											</div>
										)}
									</td>

									{/* 우선순위 */}
									<td className="border border-border px-3 py-3">
										{isEditMode ? (
											<Select
												value={displayData.priority}
												onValueChange={(value) => handleEditChange(item.id, 'priority', value as '높음' | '보통' | '낮음')}
											>
												<SelectTrigger className={cn(
													"min-w-[90px] text-sm",
													!displayData.priority && "border-red-300 focus:border-red-500 focus:ring-red-500"
												)}>
													<SelectValue />
												</SelectTrigger>
												<SelectContent>
													<SelectItem value="높음">높음</SelectItem>
													<SelectItem value="보통">보통</SelectItem>
													<SelectItem value="낮음">낮음</SelectItem>
												</SelectContent>
											</Select>
										) : (
											<Badge>
												{displayData.priority}
											</Badge>
										)}
									</td>

									{/* 주간 평균시간 */}
									<td className="border border-border px-3 py-3">
										{isEditMode ? (
											<div className={cn(
												"rounded-md",
												!displayData.weeklyHours && "ring-2 ring-red-300"
											)}>
												<HoursTimePicker
													date={parseMinutesToDate(displayData.weeklyHours)}
													setDate={(newDate) => handleEditChange(item.id, 'weeklyHours', newDate ? (newDate.getHours() * 60 + newDate.getMinutes()) : null)}
												/>
											</div>
										) : (
											<div className="text-sm text-gray-700">
												{displayData.weeklyHours
													? (() => {
															const time = parseMinutesToDate(displayData.weeklyHours);
															return time ? `${time.getHours()}시간 ${time.getMinutes()}분` : '-';
														})()
													: '-'}
											</div>
										)}
									</td>

									{/* 역할 수행 */}
									<td className="border border-border px-3 py-3">
										{isEditMode ? (
											<Select
												value={displayData.rolePerformance}
												onValueChange={(value) => handleEditChange(item.id, 'rolePerformance', value)}
											>
												<SelectTrigger className={cn(
													"min-w-[90px] text-sm",
													!displayData.rolePerformance && "border-red-300 focus:border-red-500 focus:ring-red-500"
												)}>
													<SelectValue />
												</SelectTrigger>
												<SelectContent>
													<SelectItem value="스스로">스스로</SelectItem>
													<SelectItem value="학교선생님">학교선생님</SelectItem>
													<SelectItem value="학원선생님">학원선생님</SelectItem>
													<SelectItem value="부모">부모</SelectItem>
													<SelectItem value="과외선생님">과외선생님</SelectItem>
													<SelectItem value="스터디그룹">스터디그룹</SelectItem>
													<SelectItem value="기타">기타</SelectItem>
												</SelectContent>
											</Select>
										) : (
											<Badge>
												{displayData.rolePerformance}
											</Badge>
										)}
									</td>

									{/* 진행과정 */}
									<td className="border border-border px-3 py-3">
										{isEditMode ? (
											<div className="space-y-2">
												{/* 진행 상태 선택 */}
												<Select
													value={displayData.progressStatus || ''}
													onValueChange={(value) => handleEditChange(item.id, 'progressStatus', value as '현재까지' | '종료')}
												>
													<SelectTrigger className={cn(
														"min-w-[120px] text-sm",
														!displayData.progressStatus && "border-red-300 focus:border-red-500 focus:ring-red-500"
													)}>
														<SelectValue placeholder="진행상태" />
													</SelectTrigger>
													<SelectContent>
														<SelectItem value="현재까지">현재까지</SelectItem>
														<SelectItem value="종료">종료</SelectItem>
													</SelectContent>
												</Select>

												{/* 시작일 */}
												<div className="flex items-center space-x-2">
													<DatePicker
														value={displayData.periodStartDate ? (displayData.periodStartDate instanceof Date ? displayData.periodStartDate.toISOString().split('T')[0] : new Date(displayData.periodStartDate).toISOString().split('T')[0]) : ''}
														onChange={(dateString) => handleEditChange(item.id, 'periodStartDate', dateString ? new Date(dateString) : null)}
														placeholder="시작일"
														className="min-w-[120px] text-sm"
													/>

													{/* 종료일 (종료 선택시에만 표시) */}
													{displayData.progressStatus === '종료' && (
														<>
															<span className="text-xs text-gray-500">~</span>
															<DatePicker
																value={displayData.periodEndDate ? (displayData.periodEndDate instanceof Date ? displayData.periodEndDate.toISOString().split('T')[0] : new Date(displayData.periodEndDate).toISOString().split('T')[0]) : ''}
																onChange={(dateString) => handleEditChange(item.id, 'periodEndDate', dateString ? new Date(dateString) : null)}
																placeholder="종료일"
																className="min-w-[120px] text-sm"
																minDate={displayData.periodStartDate ? (displayData.periodStartDate instanceof Date ? displayData.periodStartDate : new Date(displayData.periodStartDate)) : undefined}
															/>
														</>
													)}
												</div>
											</div>
										) : (
											<div className="text-sm text-gray-700">
												<div className="mb-1">
													<Badge className="mb-1">
														{displayData.progressStatus || '미설정'}
													</Badge>
												</div>
												<div>
													{displayData.periodStartDate && displayData.progressStatus === '종료' && displayData.periodEndDate
														? `${displayData.periodStartDate instanceof Date ? displayData.periodStartDate.toLocaleDateString('ko-KR') : new Date(displayData.periodStartDate).toLocaleDateString('ko-KR')} ~ ${displayData.periodEndDate instanceof Date ? displayData.periodEndDate.toLocaleDateString('ko-KR') : new Date(displayData.periodEndDate).toLocaleDateString('ko-KR')}`
														: displayData.periodStartDate && displayData.progressStatus === '현재까지'
															? `${displayData.periodStartDate instanceof Date ? displayData.periodStartDate.toLocaleDateString('ko-KR') : new Date(displayData.periodStartDate).toLocaleDateString('ko-KR')} ~ 현재까지`
															: displayData.periodStartDate
																? `${displayData.periodStartDate instanceof Date ? displayData.periodStartDate.toLocaleDateString('ko-KR') : new Date(displayData.periodStartDate).toLocaleDateString('ko-KR')}`
																: '-'
													}
												</div>
											</div>
										)}
									</td>

									{/* 액션 버튼들 (편집 모드에서만 표시) */}
									{isEditMode && (
										<td className="border border-border px-3 py-3">
											<div className="flex justify-center">
												{/* 삭제 버튼 */}
												<Button
													onClick={() => handleDelete(item.id)}
													variant="secondary"
													size="sm"
												>
													<Trash2 className="h-3 w-3" />
												</Button>
											</div>
										</td>
									)}
								</tr>
							);
						})}
					</tbody>
				</table>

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

			{/* 모바일 카드 뷰 */}
			<div className="block md:hidden space-y-3 sm:space-y-4">
				{data.length === 0 ? (
					<div className="text-center py-8 text-gray-500">
						<p>등록된 학습 현황이 없습니다.</p>
						{isEditMode && (
							<p className="text-sm mt-2">우상단의 &apos;과목 추가&apos; 버튼을 클릭하여 새로운 과목을 추가해보세요.</p>
						)}
					</div>
				) : (
					data.map((item) => {
						const displayData = getDisplayData(item);

						return (
							<div key={item.id} className="border border-border rounded-lg p-3 sm:p-4 space-y-2 sm:space-y-3 bg-white">
								{/* 과목 */}
								<div>
									<Label className="text-xs text-gray-600 mb-1">
										과목 <span className="text-red-500">*</span>
									</Label>
									{isEditMode ? (
										<Input
											value={displayData.subject}
											onChange={(e) => handleEditChange(item.id, 'subject', e.target.value)}
											className={cn(
												"text-sm",
												!displayData.subject?.trim() && "border-red-300 focus:border-red-500 focus:ring-red-500"
											)}
											placeholder="과목명"
										/>
									) : (
										<div className="text-sm text-gray-900 font-medium">
											{displayData.subject}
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
											value={displayData.textbook}
											onChange={(e) => handleEditChange(item.id, 'textbook', e.target.value)}
											className={cn(
												"text-sm",
												!displayData.textbook?.trim() && "border-red-300 focus:border-red-500 focus:ring-red-500"
											)}
											placeholder="교재명"
										/>
									) : (
										<div className="text-sm text-gray-700">
											{displayData.textbook}
										</div>
									)}
								</div>

								{/* 목적 */}
								<div>
									<Label className="text-xs text-gray-600 mb-1">
										목적 <span className="text-red-500">*</span>
									</Label>
									{isEditMode ? (
										<Input
											value={displayData.purpose}
											onChange={(e) => handleEditChange(item.id, 'purpose', e.target.value)}
											className={cn(
												"text-sm",
												!displayData.purpose?.trim() && "border-red-300 focus:border-red-500 focus:ring-red-500"
											)}
											placeholder="학습 목적"
										/>
									) : (
										<div className="text-sm text-gray-700">
											{displayData.purpose}
										</div>
									)}
								</div>

								{/* 우선순위 */}
								<div>
									<Label className="text-xs text-gray-600 mb-1">우선순위 <span className="text-red-500">*</span></Label>
									{isEditMode ? (
										<Select
											value={displayData.priority}
											onValueChange={(value) => handleEditChange(item.id, 'priority', value as '높음' | '보통' | '낮음')}
										>
											<SelectTrigger className={cn(
												"text-sm",
												!displayData.priority && "border-red-300 focus:border-red-500 focus:ring-red-500"
											)}>
												<SelectValue />
											</SelectTrigger>
											<SelectContent>
												<SelectItem value="높음">높음</SelectItem>
												<SelectItem value="보통">보통</SelectItem>
												<SelectItem value="낮음">낮음</SelectItem>
											</SelectContent>
										</Select>
									) : (
										<Badge>
											{displayData.priority}
										</Badge>
									)}
								</div>

								{/* 주간 평균시간 */}
								<div>
									<Label className="text-xs text-gray-600 mb-1">주간 평균시간 <span className="text-red-500">*</span></Label>
									{isEditMode ? (
										<div className={cn(
											"rounded-md",
											!displayData.weeklyHours && "ring-2 ring-red-300"
										)}>
											<HoursTimePicker
												date={parseMinutesToDate(displayData.weeklyHours)}
												setDate={(newDate) => handleEditChange(item.id, 'weeklyHours', convertToMinutes(formatTimeForApi(newDate)))}
											/>
										</div>
									) : (
										<div className="text-sm text-gray-700">
											{displayData.weeklyHours
												? (() => {
														const time = parseMinutesToDate(displayData.weeklyHours);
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
											value={displayData.rolePerformance}
											onValueChange={(value) => handleEditChange(item.id, 'rolePerformance', value)}
										>
											<SelectTrigger className={cn(
												"text-sm",
												!displayData.rolePerformance && "border-red-300 focus:border-red-500 focus:ring-red-500"
											)}>
												<SelectValue />
											</SelectTrigger>
											<SelectContent>
												<SelectItem value="스스로">스스로</SelectItem>
												<SelectItem value="학교선생님">학교선생님</SelectItem>
												<SelectItem value="학원선생님">학원선생님</SelectItem>
												<SelectItem value="부모">부모</SelectItem>
												<SelectItem value="과외선생님">과외선생님</SelectItem>
												<SelectItem value="스터디그룹">스터디그룹</SelectItem>
												<SelectItem value="기타">기타</SelectItem>
											</SelectContent>
										</Select>
									) : (
										<Badge>
											{displayData.rolePerformance}
										</Badge>
									)}
								</div>

								{/* 진행과정 */}
								<div>
									<Label className="text-xs text-gray-600 mb-1">
										진행과정 <span className="text-red-500">*</span>
									</Label>
									{isEditMode ? (
										<div className="space-y-2">
											{/* 진행 상태 선택 */}
											<Select
												value={displayData.progressStatus || ''}
												onValueChange={(value) => handleEditChange(item.id, 'progressStatus', value as '현재까지' | '종료')}
											>
												<SelectTrigger className={cn(
													"text-sm",
													!displayData.progressStatus && "border-red-300 focus:border-red-500 focus:ring-red-500"
												)}>
													<SelectValue placeholder="진행상태" />
												</SelectTrigger>
												<SelectContent>
													<SelectItem value="현재까지">현재까지</SelectItem>
													<SelectItem value="종료">종료</SelectItem>
												</SelectContent>
											</Select>

											{/* 시작일 */}
											<DatePicker
												value={displayData.periodStartDate ? (displayData.periodStartDate instanceof Date ? displayData.periodStartDate.toISOString().split('T')[0] : new Date(displayData.periodStartDate).toISOString().split('T')[0]) : ''}
												onChange={(dateString) => handleEditChange(item.id, 'periodStartDate', dateString ? new Date(dateString) : null)}
												placeholder="시작일"
												className="text-sm w-full"
											/>

											{/* 종료일 (종료 선택시에만 표시) */}
											{displayData.progressStatus === '종료' && (
												<DatePicker
													value={displayData.periodEndDate ? (displayData.periodEndDate instanceof Date ? displayData.periodEndDate.toISOString().split('T')[0] : new Date(displayData.periodEndDate).toISOString().split('T')[0]) : ''}
													onChange={(dateString) => handleEditChange(item.id, 'periodEndDate', dateString ? new Date(dateString) : null)}
													placeholder="종료일"
													className="text-sm w-full"
													minDate={displayData.periodStartDate ? (displayData.periodStartDate instanceof Date ? displayData.periodStartDate : new Date(displayData.periodStartDate)) : undefined}
												/>
											)}
										</div>
									) : (
										<div className="text-sm text-gray-700">
											<Badge className="mb-1">
												{displayData.progressStatus || '미설정'}
											</Badge>
											<div className="mt-1">
												{displayData.periodStartDate && displayData.progressStatus === '종료' && displayData.periodEndDate
													? `${displayData.periodStartDate instanceof Date ? displayData.periodStartDate.toLocaleDateString('ko-KR') : new Date(displayData.periodStartDate).toLocaleDateString('ko-KR')} ~ ${displayData.periodEndDate instanceof Date ? displayData.periodEndDate.toLocaleDateString('ko-KR') : new Date(displayData.periodEndDate).toLocaleDateString('ko-KR')}`
													: displayData.periodStartDate && displayData.progressStatus === '현재까지'
														? `${displayData.periodStartDate instanceof Date ? displayData.periodStartDate.toLocaleDateString('ko-KR') : new Date(displayData.periodStartDate).toLocaleDateString('ko-KR')} ~ 현재까지`
														: displayData.periodStartDate
															? `${displayData.periodStartDate instanceof Date ? displayData.periodStartDate.toLocaleDateString('ko-KR') : new Date(displayData.periodStartDate).toLocaleDateString('ko-KR')}`
															: '-'
												}
											</div>
										</div>
									)}
								</div>

								{/* 삭제 버튼 (편집 모드에서만 표시) */}
								{isEditMode && (
									<div className="pt-1.5 sm:pt-2 border-t border-border">
										<Button
											onClick={() => handleDelete(item.id)}
											variant="secondary"
											size="sm"
											className="w-full"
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