'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import DatePicker from '@/components/ui/date-picker';
import { Input } from '@/components/ui/input';
import { FIXED_ROWS, TimeScheduleRow } from '@/types/schedule';
import {
	Calendar,
	Plus
} from 'lucide-react';
import { useCallback, useState } from 'react';
import { toast } from 'sonner';
import AddTimeSlotModal from '../../schedule/AddTimeSlotModal';
import FixedScheduleTable from '../../schedule/FixedScheduleTable';


interface FixedScheduleSectionProps {
	isEditMode: boolean;
	sessionId: string;
}

export default function FixedScheduleSection({
	isEditMode,
	sessionId
}: FixedScheduleSectionProps) {
	// 기본 상태
	const [startDate, setStartDate] = useState('');
	const [endDate, setEndDate] = useState('');
	const [scheduleName, setScheduleName] = useState('');

	// 시간표 데이터 상태
	const [scheduleData, setScheduleData] = useState<TimeScheduleRow[]>([...FIXED_ROWS]);

	// 모달 상태
	const [isAddTimeModalOpen, setIsAddTimeModalOpen] = useState(false);

	// 날짜 에러 상태
	const [dateErrors] = useState<{ startDate?: string; endDate?: string }>({});








	/**
	 * 시간 슬롯들을 시간 순서대로 정렬하는 헬퍼 함수
	 */
	const sortTimeSlots = useCallback((timeSlots: TimeScheduleRow[]) => {
		return timeSlots.sort((a, b) => {
			const aStart = a.timeSlot.split('-')[0] || '';
			const bStart = b.timeSlot.split('-')[0] || '';
			return aStart.localeCompare(bStart);
		});
	}, []);

	/**
	 * 전체 스케줄 데이터를 정렬하여 반환 (시간 슬롯들 먼저, 고정 행들 나중에)
	 */
	const sortScheduleData = useCallback((data: TimeScheduleRow[]) => {
		const timeSlots = data.filter(row => !row.isFixed);
		const fixedRows = data.filter(row => row.isFixed);
		const sortedTimeSlots = sortTimeSlots(timeSlots);

		return [...sortedTimeSlots, ...fixedRows];
	}, [sortTimeSlots]);



	/**
	 * 새로운 시간 슬롯 추가
	 */
	const handleAddTimeSlot = (timeSlot: string, timeType: 'fixed' | 'available' | 'study' = 'study') => {
		const newRow: TimeScheduleRow = {
			id: `time-${Date.now()}`,
			timeSlot,
			timeType,
			isFixed: false,
			monday: '',
			tuesday: '',
			wednesday: '',
			thursday: '',
			friday: '',
			saturday: '',
			sunday: '',
			mondayChecked: false,
			tuesdayChecked: false,
			wednesdayChecked: false,
			thursdayChecked: false,
			fridayChecked: false,
			saturdayChecked: false,
			sundayChecked: false,
			// 각 요일별 시간 유형을 기본값으로 설정
			mondayTimeType: timeType,
			tuesdayTimeType: timeType,
			wednesdayTimeType: timeType,
			thursdayTimeType: timeType,
			fridayTimeType: timeType,
			saturdayTimeType: timeType,
			sundayTimeType: timeType,
		};

		const newData = [...scheduleData, newRow];
		const sortedData = sortScheduleData(newData);
		setScheduleData(sortedData);
		setIsAddTimeModalOpen(false);
		toast.success(`${timeSlot} ${getTimeTypeLabel(timeType)} 시간대가 추가되었습니다.`);
	};

	/**
	 * 시간 유형에 따른 라벨 반환
	 */
	const getTimeTypeLabel = (timeType: 'fixed' | 'available' | 'study'): string => {
		switch (timeType) {
			case 'fixed': return '고정';
			case 'available': return '가용';
			case 'study': return '학습';
			default: return '';
		}
	};

	/**
	 * 시간표 데이터 업데이트 (사용하지 않음)
	 */
	// const handleUpdateScheduleData = (updatedData: TimeScheduleRow[]) => {
	//   const sortedData = sortScheduleData(updatedData);
	//   setScheduleData(sortedData);
	// };

	/**
	 * 개별 행 업데이트 핸들러 (FixedScheduleTable용)
	 */
	const handleUpdateRow = useCallback((id: string, updatedRow: Partial<TimeScheduleRow>) => {
		setScheduleData(prev => {
			const updated = prev.map(row =>
				row.id === id ? { ...row, ...updatedRow } : row
			);

			return updated;
		});
	}, []);

	/**
	 * 개별 행 삭제 핸들러 (FixedScheduleTable용)
	 */
	const handleDeleteRow = useCallback((id: string) => {
		setScheduleData(prev => {
			const filtered = prev.filter(row => row.id !== id);
			return filtered;
		});
	}, []);




	return (
		<div className="space-y-6">
			{/* 활동 목표 및 방법 안내 카드 */}
			<Card>
				<CardContent className="pt-6 space-y-4">
					{/* 활동목표 섹션 */}
					<div>
						<h4 className="font-semibold text-gray-800 mb-2">활동목표</h4>
						<div className="bg-purple-50 p-4 rounded-lg">
							<p className="text-sm text-gray-700 leading-relaxed">
								① 주간 고정 스케줄을 체계적으로 관리하고 시간대별 활동을 계획하여 규칙적인 생활 패턴을 구축할 수 있다.
							</p>
							<p className="text-sm text-gray-700 leading-relaxed mt-2">
								② 반복되는 일정들을 미리 설정하여 효율적인 시간 배분을 실현하고 학습 시간을 확보할 수 있다.
							</p>
						</div>
					</div>

					{/* 활동방법 섹션 */}
					<div>
						<h4 className="font-semibold text-gray-800 mb-2">활동방법</h4>
						<div className="bg-blue-50 p-4 rounded-lg">
							<p className="text-sm text-gray-700">
								시작일과 종료일을 설정하고, 주간 시간표에 고정적으로 반복되는 활동들(수업, 식사, 수면 등)을 배치하여 체계적인 일정 관리 기반을 마련한다.
							</p>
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
							{/* 완료하기 버튼 */}
							{isEditMode && (
								<Button
									onClick={() => {
										// 완료하기 로직은 나중에 구현
										toast.success('완료하기 기능은 나중에 구현됩니다.');
									}}
									className="flex items-center space-x-2 bg-green-600 hover:bg-green-700"
									size="sm"
								>
									<span>완료하기</span>
								</Button>
							)}

							{/* 고정 시간표 설정 저장 버튼 */}
							{isEditMode && (
								<Button
									onClick={() => {
										// 저장하기 로직은 나중에 구현
										toast.success('저장하기 기능은 나중에 구현됩니다.');
									}}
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
				<CardContent className="space-y-6">
					{/* 스케줄 이름 */}
					<div>
						<label className="block text-sm font-medium text-gray-700 mb-2">
							스케줄 이름
						</label>
						{isEditMode ? (
							<Input
								value={scheduleName}
								onChange={(e) => setScheduleName(e.target.value)}
								placeholder="나의 고정 시간 관리"
								className="w-full"
							/>
						) : (
							<div className="p-3 bg-gray-50 rounded-md text-gray-900">
								{scheduleName || '스케줄 이름이 설정되지 않았습니다'}
							</div>
						)}
					</div>

					{/* 기간 설정 */}
					<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
						<div>
							<label className="block text-sm font-medium text-gray-700 mb-2">
								시작일
							</label>
							{isEditMode ? (
								<div>
									<DatePicker
										value={startDate}
										onChange={(date) => setStartDate(date)}
										placeholder="시작일 선택"
										className={dateErrors.startDate ? 'border-red-500' : ''}
										minDate={new Date()} // 오늘 이후만 선택 가능
									/>
									{dateErrors.startDate && (
										<p className="text-red-500 text-xs mt-1">{dateErrors.startDate}</p>
									)}
								</div>
							) : (
								<div className="p-3 bg-gray-50 rounded-md text-gray-900">
									{startDate || '시작일이 설정되지 않았습니다'}
								</div>
							)}
						</div>

						<div>
							<label className="block text-sm font-medium text-gray-700 mb-2">
								종료일
							</label>
							{isEditMode ? (
								<div>
									<DatePicker
										value={endDate}
										onChange={(date) => setEndDate(date)}
										placeholder="종료일 선택"
										className={dateErrors.endDate ? 'border-red-500' : ''}
										minDate={startDate ? new Date(new Date(startDate).getTime() + 24 * 60 * 60 * 1000) : new Date()} // 시작일 다음날부터 선택 가능
									/>
									{dateErrors.endDate && (
										<p className="text-red-500 text-xs mt-1">{dateErrors.endDate}</p>
									)}
								</div>
							) : (
								<div className="p-3 bg-gray-50 rounded-md text-gray-900">
									{endDate || '종료일이 설정되지 않았습니다'}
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
							<Calendar className="h-5 w-5 text-blue-600" />
							<CardTitle className="text-xl font-semibold text-gray-800">
								주간 시간표
							</CardTitle>
						</div>
						<div className="flex items-center space-x-3">
							{/* 완료하기 버튼 */}
							{isEditMode && (
								<Button
									onClick={() => {
										// 완료하기 로직은 나중에 구현
										toast.success('완료하기 기능은 나중에 구현됩니다.');
									}}
									className="flex items-center space-x-2 bg-green-600 hover:bg-green-700"
									size="sm"
								>
									<span>완료하기</span>
								</Button>
							)}

							{/* 저장 버튼 */}
							{isEditMode && (
								<Button
									onClick={() => {
										// 저장하기 로직은 나중에 구현
										toast.success('저장하기 기능은 나중에 구현됩니다.');
									}}
									variant="outline"
									size="sm"
									className="flex items-center space-x-2"
								>
									<span>저장</span>
								</Button>
							)}

							{isEditMode && (
								<div className="flex items-center space-x-2">
									<Button
										onClick={() => setIsAddTimeModalOpen(true)}
										className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700"
										size="sm"
									>
										<Plus className="h-4 w-4" />
										<span>시간 추가</span>
									</Button>
								</div>
							)}
						</div>
					</div>
				</CardHeader>
				<CardContent>
					<FixedScheduleTable
						data={scheduleData}
						isEditMode={isEditMode}
						onUpdate={handleUpdateRow}
						onDelete={handleDeleteRow}
					/>
				</CardContent>
			</Card>


			{/* 시간 추가 모달 */}
			<AddTimeSlotModal
				isOpen={isAddTimeModalOpen}
				onClose={() => setIsAddTimeModalOpen(false)}
				onSave={(startTime: string, endTime: string, timeType: 'fixed' | 'available' | 'study') => {
					const timeSlot = `${startTime}-${endTime}`;
					handleAddTimeSlot(timeSlot, timeType);
				}}
			/>
		</div>
	);
}