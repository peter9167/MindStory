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
import { Check, Plus, Trash2, X } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { DEFAULT_CATEGORIES, ObservationRow } from './SelfObservationManager';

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
	categories?: { id: string; label: string; activities: string[] }[];
	isEditMode: boolean;
	onUpdate: (id: string, updatedRow: Partial<ObservationRow>) => void;
	onDelete: (id: string) => void;
	onAddTimeSlot: () => void;
}


export default function SelfObservationTable({
	data,
	categories = DEFAULT_CATEGORIES,
	isEditMode,
	onUpdate,
	onDelete,
	onAddTimeSlot
}: SelfObservationTableProps) {
	// 직접 입력 관리를 위한 state
	const [customInputs, setCustomInputs] = useState<Record<string, string>>({});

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
			onUpdate(id, { content: customValue });
			setCustomInputs(prev => {
				const newInputs = { ...prev };
				delete newInputs[id];
				return newInputs;
			});
		}
	}, [customInputs, onUpdate]);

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
								<TableHead className="text-center font-semibold min-w-[80px]">활동</TableHead>
								<TableHead className="text-center font-semibold min-w-[80px]">시간</TableHead>
								<TableHead className="text-center font-semibold min-w-[80px]">만족</TableHead>
								<TableHead className="text-center font-semibold min-w-[200px]">요인 분석</TableHead>
								<TableHead className="text-center font-semibold min-w-[150px]">개선 방법</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{sortedData.map((row) => (
								<TableRow key={row.id} className="hover:bg-gray-50">
									<TableCell className="text-center">
										{row.content || '-'}
									</TableCell>
									<TableCell className="text-center">
										{row.startTime !== null && row.endTime !== null
											? `${formatMinutesToTimeString(row.startTime)} ~ ${formatMinutesToTimeString(row.endTime)}`
											: '-'}
									</TableCell>
									<TableCell className="text-center">
										{row.interruption ? getSatisfactionText(row.interruption) : '-'}
									</TableCell>
									<TableCell>
										<div className="text-sm text-primary-700 mb-2 text-center font-semibold bg-primary-50 rounded px-2 py-1">
											{getObstacleLabel(row.interruption)}
										</div>
										<div className="text-center">{row.obstacleFactors || '-'}</div>
									</TableCell>
									<TableCell>
										<div className="text-sm text-primary-700 mb-2 text-center font-semibold bg-primary-50 rounded px-2 py-1">
											{getConversionLabel(row.interruption)}
										</div>
										<div className="text-center">{row.method || '-'}</div>
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				</div>

				{/* 모바일 카드 뷰 */}
				<div className="block md:hidden space-y-3">
					{sortedData.map((row) => (
						<div key={row.id} className="border border-border rounded-lg p-4 bg-white space-y-3">
							<div>
								<div className="text-xs text-gray-500 mb-1">활동</div>
								<div className="text-sm font-medium text-gray-900">{row.content || '-'}</div>
							</div>
							<div>
								<div className="text-xs text-gray-500 mb-1">시간</div>
								<div className="text-sm text-gray-700 space-y-0.5">
									{row.startTime !== null && row.endTime !== null ? (
										<>
											<div>{formatMinutesToTimeString(row.startTime)}</div>
											<div>{formatMinutesToTimeString(row.endTime)}</div>
										</>
									) : (
										<div>-</div>
									)}
								</div>
							</div>
							<div>
								<div className="text-xs text-gray-500 mb-1">만족</div>
								<div className="text-sm text-gray-700">
									{row.interruption ? getSatisfactionText(row.interruption) : '-'}
								</div>
							</div>
							<div>
								<div className="text-sm text-primary-700 mb-2 font-semibold bg-primary-50 rounded px-2 py-1">
									{getObstacleLabel(row.interruption)}
								</div>
								<div className="text-sm text-gray-700 whitespace-pre-wrap">{row.obstacleFactors || '-'}</div>
							</div>
							<div>
								<div className="text-sm text-primary-700 mb-2 font-semibold bg-primary-50 rounded px-2 py-1">
									{getConversionLabel(row.interruption)}
								</div>
								<div className="text-sm text-gray-700 whitespace-pre-wrap">{row.method || '-'}</div>
							</div>
						</div>
					))}
				</div>
			</>
		);
	}

	// Edit 모드: 편집 가능한 테이블
	return (
		<div className="space-y-4">
			{/* 데스크톱 테이블 뷰 */}
			<div className="hidden md:block overflow-x-auto border rounded-md">
				<Table>
					<TableHeader>
						<TableRow className="bg-gray-50">
							<TableHead className="text-center font-semibold min-w-[120px]">활동</TableHead>
							<TableHead className="text-center font-semibold min-w-[100px]">시간</TableHead>
							<TableHead className="text-center font-semibold min-w-[100px]">만족</TableHead>
							<TableHead className="text-center font-semibold min-w-[200px]">요인 분석</TableHead>
							<TableHead className="text-center font-semibold min-w-[200px]">개선 방법</TableHead>
							<TableHead className="text-center font-semibold min-w-[80px]">작업</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{sortedData.map((row) => (
							<TableRow key={row.id} className={row.isAutoLoaded ? "bg-gray-50" : "hover:bg-gray-50"}>
								{/* 활동 내용 */}
								<TableCell>
									{row.isAutoLoaded ? (
										<div className="p-2 text-center text-gray-700 font-medium bg-gray-100 rounded border border-gray-300">
											{row.content}
										</div>
									) : (
										<ActivityCombobox
											categories={categories}
											value={row.content === 'custom' ? 'custom' : row.content}
											onChange={(value) => {
												// custom에서 다른 활동으로 변경할 때 customInputs 정리
												if (row.content === 'custom' && value !== 'custom') {
													setCustomInputs(prev => {
														const newInputs = { ...prev };
														delete newInputs[row.id];
														return newInputs;
													});
												}
												handleCellUpdate(row.id, 'content', value);
											}}
											placeholder="활동 선택"
											className="w-full"
										/>
									)}
									{row.content === 'custom' && (
										<div className="mt-2 space-y-2">
											<div className="flex items-center space-x-2">
												<Input
													className="text-center flex-1"
													placeholder="활동 내용을 입력하세요"
													value={customInputs[row.id] || ''}
													onChange={(e) => handleCustomInputChange(row.id, e.target.value)}
													onKeyDown={(e) => {
														if (e.key === 'Enter') {
															handleCustomInputComplete(row.id);
														} else if (e.key === 'Escape') {
															handleCustomInputCancel(row.id);
														}
													}}
													autoFocus
												/>
												<Button
													size="sm"
													variant="outline"
													onClick={() => handleCustomInputComplete(row.id)}
													className="text-green-600 hover:text-green-700 hover:bg-green-50"
												>
													<Check className="h-4 w-4" />
												</Button>
												<Button
													size="sm"
													variant="outline"
													onClick={() => handleCustomInputCancel(row.id)}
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
								</TableCell>

								{/* 시간 */}
								<TableCell>
									{row.isAutoLoaded ? (
										<div className="text-center text-gray-700 font-medium">
											{row.startTime !== null && row.endTime !== null
												? `${Math.floor(row.startTime / 60)}:${String(row.startTime % 60).padStart(2, '0')} ~ ${Math.floor(row.endTime / 60)}:${String(row.endTime % 60).padStart(2, '0')}`
												: '-'}
										</div>
									) : (
										<SimpleTimeSelector
											startTime={row.startTime}
											endTime={row.endTime}
											onStartTimeChange={(time) => handleCellUpdate(row.id, 'startTime', time)}
											onEndTimeChange={(time) => handleCellUpdate(row.id, 'endTime', time)}
											className="justify-center"
										/>
									)}
								</TableCell>

								{/* 만족도 */}
								<TableCell>
									<Select
										value={row.interruption}
										onValueChange={(value) => handleCellUpdate(row.id, 'interruption', value)}
									>
										<SelectTrigger>
											<SelectValue placeholder="만족도" />
										</SelectTrigger>
										<SelectContent>
											<SelectItem value="very-satisfied">매우 만족</SelectItem>
											<SelectItem value="satisfied">만족</SelectItem>
											<SelectItem value="normal">보통</SelectItem>
											<SelectItem value="dissatisfied">불만족</SelectItem>
											<SelectItem value="very-dissatisfied">매우 불만족</SelectItem>
										</SelectContent>
									</Select>
								</TableCell>

								{/* 저해 요인 / 성공 요인 */}
								<TableCell>
									<div className="text-sm text-primary-700 mb-2 text-center font-semibold bg-primary-50 rounded px-2 py-1">
										{getObstacleLabel(row.interruption)}
									</div>
									<Textarea
										placeholder={
											getObstacleLabel(row.interruption) === '성공 요인'
												? '잘된 점을 입력하세요'
												: getObstaclePlaceholder(row.interruption)
										}
										value={row.obstacleFactors}
										onChange={(e) => handleCellUpdate(row.id, 'obstacleFactors', e.target.value)}
										className="min-h-[60px] resize-none placeholder:text-gray-400 placeholder:font-normal text-center"
									/>
								</TableCell>

								{/* 전환 방법 / 유지발전 방법 */}
								<TableCell>
									<div className="text-sm text-primary-700 mb-2 text-center font-semibold bg-primary-50 rounded px-2 py-1">
										{getConversionLabel(row.interruption)}
									</div>
									<Textarea
										placeholder={getConversionPlaceholder(row.interruption)}
										value={row.method}
										onChange={(e) => handleCellUpdate(row.id, 'method', e.target.value)}
										className="min-h-[60px] resize-none text-center"
									/>
								</TableCell>

								{/* 작업 버튼 */}
								<TableCell>
									<div className="flex justify-center">
										<Button
											onClick={() => onDelete(row.id)}
											variant="secondary"
											size="sm"
										>
											<Trash2 className="h-4 w-4" />
										</Button>
									</div>
								</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</div>

			{/* 모바일 카드 뷰 */}
			<div className="block md:hidden space-y-3">
				{sortedData.map((row) => (
					<div key={row.id} className="border border-border rounded-lg p-4 bg-white space-y-3">
						{/* 활동 */}
						<div>
							<Label className="text-xs text-gray-600 mb-1">활동</Label>
							<ActivityCombobox
								categories={categories}
								value={row.content === 'custom' ? 'custom' : row.content}
								onChange={(value) => {
									if (row.content === 'custom' && value !== 'custom') {
										setCustomInputs(prev => {
											const newInputs = { ...prev };
											delete newInputs[row.id];
											return newInputs;
										});
									}
									handleCellUpdate(row.id, 'content', value);
								}}
								placeholder="활동 선택"
								className="w-full"
							/>
							{row.content === 'custom' && (
								<div className="mt-2 space-y-2">
									<div className="flex items-center space-x-2">
										<Input
											className="flex-1"
											placeholder="활동 내용을 입력하세요"
											value={customInputs[row.id] || ''}
											onChange={(e) => handleCustomInputChange(row.id, e.target.value)}
											onKeyDown={(e) => {
												if (e.key === 'Enter') {
													handleCustomInputComplete(row.id);
												} else if (e.key === 'Escape') {
													handleCustomInputCancel(row.id);
												}
											}}
											autoFocus
										/>
										<Button
											size="sm"
											variant="outline"
											onClick={() => handleCustomInputComplete(row.id)}
											className="text-green-600 hover:text-green-700 hover:bg-green-50"
										>
											<Check className="h-4 w-4" />
										</Button>
										<Button
											size="sm"
											variant="outline"
											onClick={() => handleCustomInputCancel(row.id)}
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

						{/* 시간 */}
						<div>
							<Label className="text-xs text-gray-600 mb-1">시간</Label>
							<SimpleTimeSelector
								startTime={row.startTime}
								endTime={row.endTime}
								onStartTimeChange={(time) => handleCellUpdate(row.id, 'startTime', time)}
								onEndTimeChange={(time) => handleCellUpdate(row.id, 'endTime', time)}
								vertical
								className="justify-start"
							/>
						</div>

						{/* 만족도 */}
						<div>
							<Label className="text-xs text-gray-600 mb-1">만족도</Label>
							<Select
								value={row.interruption}
								onValueChange={(value) => handleCellUpdate(row.id, 'interruption', value)}
							>
								<SelectTrigger>
									<SelectValue placeholder="만족도" />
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

						{/* 요인 분석 (저해 요인 / 성공 요인) */}
						<div>
							<div className="text-sm text-primary-700 mb-2 font-semibold bg-primary-50 rounded px-2 py-1">
								{getObstacleLabel(row.interruption)}
							</div>
							<Textarea
								placeholder={
									getObstacleLabel(row.interruption) === '성공 요인'
										? '잘된 점을 입력하세요'
										: getObstaclePlaceholder(row.interruption)
								}
								value={row.obstacleFactors}
								onChange={(e) => handleCellUpdate(row.id, 'obstacleFactors', e.target.value)}
								className="min-h-[60px] resize-none text-sm"
							/>
						</div>

						{/* 전환 방법 / 유지발전 방법 */}
						<div>
							<div className="text-sm text-primary-700 mb-2 font-semibold bg-primary-50 rounded px-2 py-1">
								{getConversionLabel(row.interruption)}
							</div>
							<Textarea
								placeholder={getConversionPlaceholder(row.interruption)}
								value={row.method}
								onChange={(e) => handleCellUpdate(row.id, 'method', e.target.value)}
								className="min-h-[60px] resize-none text-sm"
							/>
						</div>

						{/* 삭제 버튼 */}
						<div className="pt-2 border-t border-border">
							<Button
								onClick={() => onDelete(row.id)}
								variant="secondary"
								size="sm"
								className="w-full"
							>
								<Trash2 className="h-4 w-4 mr-2" />
								삭제
							</Button>
						</div>
					</div>
				))}
			</div>

			{/* 시간대 추가 버튼 */}
			<div className="flex justify-center pt-4">
				<Button
					onClick={onAddTimeSlot}
					variant="outline"
					className="flex items-center space-x-2"
				>
					<Plus className="h-4 w-4" />
					<span>시간대 추가</span>
				</Button>
			</div>

		</div>
	);
}