'use client';

import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { AutoSaveIndicator } from '@/components/ui/auto-save-indicator';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAutoSave } from '@/hooks/useAutoSave';
import type { SubjectStudy } from '@/lib/api/learning-roadmap';
import {
	createDefaultMonthlyPlan,
	createDefaultSubjectContent,
	monthlyPlansApi,
	validateMonthlyPlans
} from '@/lib/api/monthly-plans';
import type { MonthlyPlan, MonthlyPlanCalendarEvent, PlanType } from '@/types/monthly-plan';
import { Calendar, Download, Loader2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { v4 as uuidv4 } from 'uuid';
import dayjs, { formatDateString, formatDateFromLocal } from '@/utils/dayjs';
import DailyPlanView from './components/DailyPlanView';
import DailyStudyDetailModal from './components/DailyStudyDetailModal';
import MonthlyCalendar from './components/MonthlyCalendar';
import MonthlyPlanModal from './components/MonthlyPlanModal';
import WeekSelector from './components/WeekSelector';
import WeeklyPlanView from './components/WeeklyPlanView';

interface MonthlyPlanningProps {
	onDataChange?: (data: any) => void;
	sessionData?: any;
	sessionId?: string;
	onManualSave?: () => Promise<void>;
	hasPendingChanges?: boolean;
	isAutoSaving?: boolean;
	onHandlerReady?: (handler: any) => void;
}

export default function MonthlyPlanning({
	onDataChange,
	sessionData,
	sessionId,
	onManualSave,
	hasPendingChanges = false,
	isAutoSaving = false,
	onHandlerReady
}: MonthlyPlanningProps = {}) {
	const isEditMode = true;

	// useAutoSave 훅 사용
	const plansHandler = useAutoSave<MonthlyPlan>({
		sessionId: sessionId || '',
		defaultItem: () => createDefaultMonthlyPlan() as MonthlyPlan,
		validate: validateMonthlyPlans,
		loadData: monthlyPlansApi.getAll,
		saveData: monthlyPlansApi.saveAll
	});

	// SubjectStudy 데이터 제거 - 가져오기 버튼으로만 동작

	// 탭 상태
	const [selectedTab, setSelectedTab] = useState<'monthly' | 'weekly' | 'daily'>('monthly');

	// 모달 상태
	const [isMonthlyModalOpen, setIsMonthlyModalOpen] = useState(false);
	const [isDailyModalOpen, setIsDailyModalOpen] = useState(false);
	const [selectedDate, setSelectedDate] = useState('');
	const [selectedPlan, setSelectedPlan] = useState<MonthlyPlan | undefined>(undefined);

	// 주간 뷰 상태
	const [isWeeklyViewOpen, setIsWeeklyViewOpen] = useState(false);
	const [selectedWeekStart, setSelectedWeekStart] = useState('');
	const [selectedWeekEnd, setSelectedWeekEnd] = useState('');

	// 일일 뷰 상태 (초기값: 오늘 날짜)
	const [selectedDailyDate, setSelectedDailyDate] = useState(
		dayjs().format('YYYY-MM-DD')
	);

	// 학습 로드맵 복사 상태
	const [isCopyingFromRoadmap, setIsCopyingFromRoadmap] = useState(false);
	const [showCopyModal, setShowCopyModal] = useState(false);
	const [copiedCount, setCopiedCount] = useState(0);

	// 현재 보고 있는 월 (YYYY-MM 형식) - 초기값: 오늘 날짜의 월
	const [currentMonth, setCurrentMonth] = useState<string>(() => {
		return dayjs().format('YYYY-MM');
	});

	// 데이터 변경 시 부모에게 알림
	useEffect(() => {
		if (onDataChange && !plansHandler.isLoading) {
			onDataChange({
				selectedMonth: '',
				events: plansHandler.data,
				dailyPlans: [],
			});
		}
	}, [plansHandler.data, onDataChange, plansHandler.isLoading]);

	// 자동 가져오기 제거 - 수동 버튼 클릭 방식으로 변경
	// useEffect(() => {
	// 	const copyFromRoadmap = async () => {
	// 		if (!sessionId || plansHandler.isLoading) return;

	// 		const storageKey = `roadmapCopied_${sessionId}`;

	// 		// 이미 복사했으면 스킵
	// 		if (sessionStorage.getItem(storageKey)) {
	// 			return;
	// 		}

	// 		setIsCopyingFromRoadmap(true);

	// 		try {
	// 			const copied = await monthlyPlansApi.copyFromRoadmap(sessionId);

	// 			if (copied > 0) {
	// 				// 복사 완료 모달 표시
	// 				setCopiedCount(copied);
	// 				setShowCopyModal(true);

	// 				// 데이터 reload
	// 				await plansHandler.reload();
	// 			}

	// 			// 복사 완료 플래그 저장
	// 			sessionStorage.setItem(storageKey, 'true');
	// 		} catch (error) {
	// 			console.error('학습 로드맵 복사 실패:', error);
	// 			toast.error('학습 로드맵 복사에 실패했습니다.');
	// 		} finally {
	// 			setIsCopyingFromRoadmap(false);
	// 		}
	// 	};

	// 	copyFromRoadmap();
	// }, [sessionId, plansHandler.isLoading]);

	/**
	 * 달력 뷰 변경 시 현재 월 추적
	 */
	const handleViewChange = useCallback((start: Date) => {
		setCurrentMonth(dayjs(start).format('YYYY-MM'));
	}, []);

	/**
	 * 학습 로드맵에서 가져오기 버튼 핸들러 (수동 트리거)
	 */
	const handleCopyFromRoadmap = useCallback(async () => {
		if (!sessionId || !currentMonth) {
			toast.error('현재 월 정보를 확인할 수 없습니다.');
			return;
		}

		setIsCopyingFromRoadmap(true);

		try {
			const result = await monthlyPlansApi.copyFromRoadmap(sessionId, currentMonth);

			if (result.copied > 0) {
				setCopiedCount(result.copied);
				setShowCopyModal(true);
				await plansHandler.reload();
				toast.success(result.message);
			} else {
				toast.info(result.message || '가져올 새로운 과목이 없습니다.');
			}
		} catch (error) {
			console.error('학습 로드맵 복사 실패:', error);
			toast.error('학습 로드맵 복사에 실패했습니다.');
		} finally {
			setIsCopyingFromRoadmap(false);
		}
	}, [sessionId, currentMonth, plansHandler]);

	// 통합 handler를 상위 컴포넌트에 전달
	useEffect(() => {
		if (onHandlerReady) {
			onHandlerReady(plansHandler);
		}
	}, [onHandlerReady, plansHandler]);



	/**
	 * MonthlyPlan 배열을 FullCalendar 이벤트로 변환
	 */
	const convertToCalendarEvents = useCallback(
		(plans: MonthlyPlan[]): MonthlyPlanCalendarEvent[] => {
			return plans.map((plan) => {
				const subjectCount = plan.subjectContents?.length || 0;

				// 학습태도 평균 점수 계산
				const scores = [
					plan.postureScore,
					plan.previewScore,
					plan.classScore,
					plan.reviewScore,
					plan.noteScore,
					plan.mediaScore,
				].filter((score): score is number => score !== null && score !== undefined);

				const averageScore =
					scores.length > 0
						? scores.reduce((sum, score) => sum + score, 0) / scores.length
						: undefined;

				// 과목 요약 생성
				const subjectNames = plan.subjectContents?.map(sc => sc.subject) || [];
				const title = subjectNames.length > 0
					? (subjectNames.length <= 2
						? subjectNames.join(', ')
						: `${subjectNames[0]} 외 ${subjectNames.length - 1}개`)
					: '학습 계획';

				// date를 string으로 확실히 변환 (dayjs 사용)
				let dateStr: string;
				if (typeof plan.date === 'string') {
					dateStr = plan.date.split('T')[0] || plan.date;
				} else if (plan.date) {
					dateStr = dayjs(plan.date).format('YYYY-MM-DD');
				} else {
					dateStr = dayjs().format('YYYY-MM-DD');
				}

				return {
					id: plan.id,
					title,
					date: dateStr,
					backgroundColor: 'var(--color-primary-500)',
					borderColor: 'var(--color-primary-600)',
					extendedProps: {
						monthlyPlanId: plan.id,
						subjectCount,
						averageAttitudeScore: averageScore,
					},
				};
			});
		},
		[]
	);

	/**
	 * 주 선택 핸들러 - 주간 뷰로 전환
	 */
	const handleWeekSelect = (weekInfo: any) => {
		if (!isEditMode) return;

		// WeekSelector는 로컬 timezone Date를 전달하므로 formatDateFromLocal 사용
		const weekStartDate = formatDateFromLocal(weekInfo.startDate);
		const weekEndDate = formatDateFromLocal(weekInfo.endDate);

		setSelectedWeekStart(weekStartDate);
		setSelectedWeekEnd(weekEndDate);
		setIsWeeklyViewOpen(true);
	};

	/**
	 * 이전 주로 이동
	 */
	const handlePrevWeek = () => {
		const start = dayjs(selectedWeekStart);

		// 이전 주의 마지막 날 (토요일)
		const prevWeekEnd = start.subtract(1, 'day');

		// 이전 주의 첫 날 계산
		let prevWeekStart: dayjs.Dayjs;
		const firstDay = prevWeekEnd.startOf('month');
		const firstDayOfWeek = firstDay.day();
		const daysUntilSaturday = firstDayOfWeek === 0 ? 6 : 6 - firstDayOfWeek;
		const firstWeekEnd = 1 + daysUntilSaturday;

		if (prevWeekEnd.date() <= firstWeekEnd) {
			// 첫 주
			prevWeekStart = firstDay;
		} else {
			// 일요일부터 시작
			prevWeekStart = prevWeekEnd.subtract(6, 'day');
		}

		setSelectedWeekStart(prevWeekStart.format('YYYY-MM-DD'));
		setSelectedWeekEnd(prevWeekEnd.format('YYYY-MM-DD'));
	};

	/**
	 * 다음 주로 이동
	 */
	const handleNextWeek = () => {
		const end = dayjs(selectedWeekEnd);

		// 다음 주의 첫 날 (일요일)
		const nextWeekStart = end.add(1, 'day');

		// 다음 주의 마지막 날 (토요일)
		let nextWeekEnd = nextWeekStart.add(6, 'day');

		// 월 범위 체크
		const lastDayOfMonth = nextWeekStart.endOf('month');
		if (nextWeekEnd.isAfter(lastDayOfMonth)) {
			nextWeekEnd = lastDayOfMonth;
		}

		setSelectedWeekStart(nextWeekStart.format('YYYY-MM-DD'));
		setSelectedWeekEnd(nextWeekEnd.format('YYYY-MM-DD'));
	};

	/**
	 * 일일 뷰 - 날짜 변경 핸들러
	 */
	const handleDailyDateChange = (date: string) => {
		setSelectedDailyDate(date);
	};

	/**
	 * 날짜 클릭 핸들러 - 탭에 따라 다른 모달 열기
	 */
	const handleDateClick = (date: string) => {
		if (!isEditMode) return;

		// 해당 날짜의 계획 찾기
		const existingPlan = plansHandler.data.find((plan) => {
			const planDate =
				typeof plan.date === 'string' ? plan.date.split('T')[0] : plan.date;
			return planDate === date;
		});

		setSelectedDate(date);
		setSelectedPlan(existingPlan);

		// 탭에 따라 다른 모달 열기
		if (selectedTab === 'monthly') {
			setIsMonthlyModalOpen(true);
		} else if (selectedTab === 'daily') {
			setIsDailyModalOpen(true);
		}
	};

	/**
	 * 이벤트 클릭 핸들러 - 기존 계획 수정
	 */
	const handleEventClick = (monthlyPlanId: string, date: string) => {
		const plan = plansHandler.data.find((p) => p.id === monthlyPlanId);

		setSelectedDate(date);
		setSelectedPlan(plan);

		// 현재 선택된 탭에 따라 모달 열기
		if (selectedTab === 'monthly') {
			setIsMonthlyModalOpen(true);
		} else if (selectedTab === 'daily') {
			setIsDailyModalOpen(true);
		}
	};

	/**
	 * 모달에서 저장 버튼 클릭 시 (Auto-save)
	 */
	const handleSave = async (planData: Partial<MonthlyPlan>) => {
		try {
			if (selectedPlan) {
				// 기존 계획 수정 (Auto-save)
				plansHandler.updateItem(selectedPlan.id, planData);
			} else {
				// 새 계획 생성 (클라이언트 UUID, Auto-save)
				const newPlan = createDefaultMonthlyPlan(selectedDate);
				plansHandler.addItem({ ...newPlan, ...planData });
			}

			// Auto-save이므로 모달을 닫지 않음
			// setIsModalOpen(false);
			// toast.success('저장되었습니다.');
		} catch (error) {
			toast.error('저장에 실패했습니다.');
		}
	};

	/**
	 * 월간 계획 삭제
	 */
	const deleteMonthlyPlan = async (id: string) => {
		if (window.confirm('이 계획을 삭제하시겠습니까?')) {
			plansHandler.deleteItem(id);
			setIsDailyModalOpen(false);
			toast.success('일일 학습 계획이 삭제되었습니다.');
		}
	};

	/**
	 * 수동 저장 버튼 클릭 (상위 컴포넌트와 연동)
	 */
	const handleManualSave = async () => {
		if (onManualSave) {
			await onManualSave();
		}
	};

	/**
	 * 삭제 핸들러
	 */
	const handleDelete = async () => {
		if (!selectedPlan) return;
		await deleteMonthlyPlan(selectedPlan.id);
	};

	/**
	 * 이벤트 복사 핸들러 - resize로 다른 날에 복사
	 */
	const handleCopyEvent = async (monthlyPlanId: string, targetDates: string[]) => {
		try {
			// 원본 계획 찾기
			const originalPlan = plansHandler.data.find((p) => p.id === monthlyPlanId);
			if (!originalPlan) {
				toast.error('원본 계획을 찾을 수 없습니다.');
				return;
			}

			let copiedCount = 0;

			// 각 날짜에 복사
			targetDates.forEach((dateStr) => {
				// 해당 날짜에 이미 계획이 있는지 확인
				const existingPlan = plansHandler.data.find((p) => {
					const planDate = typeof p.date === 'string' ? p.date.split('T')[0] : p.date;
					return planDate === dateStr;
				});

				if (existingPlan) {
					// 이미 계획이 있으면 스킵
					return;
				}

				// 새 계획 생성 (원본 계획 내용 복사, 클라이언트 UUID)
				const newPlan = createDefaultMonthlyPlan(dateStr);
				const planId = newPlan.id || '';
				newPlan.id = planId;
				newPlan.postureScore = originalPlan.postureScore;
				newPlan.previewScore = originalPlan.previewScore;
				newPlan.classScore = originalPlan.classScore;
				newPlan.reviewScore = originalPlan.reviewScore;
				newPlan.noteScore = originalPlan.noteScore;
				newPlan.mediaScore = originalPlan.mediaScore;
				newPlan.subjectContents = originalPlan.subjectContents?.map((sc) => {
					const subjectContent = createDefaultSubjectContent(planId);
					return {
						...subjectContent,
						subject: sc.subject,
						textbook: sc.textbook,
						learningContent: sc.learningContent,
						allocatedDuration: sc.allocatedDuration,
						// 복사 시에는 sourceSubjectStudyId를 undefined로 설정 (독립적인 복사본)
						sourceSubjectStudyId: undefined,
					};
				}) || [];

				plansHandler.addItem(newPlan as MonthlyPlan);
				copiedCount++;
			});

			if (copiedCount > 0) {
				toast.success(`${copiedCount}일에 계획이 복사되었습니다.`);
			}
		} catch (error) {
			toast.error('계획 복사에 실패했습니다.');
		}
	};

	if (plansHandler.isLoading) {
		return (
			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<Calendar className="w-5 h-5" />
						월간 계획 수립
					</CardTitle>
				</CardHeader>
				<CardContent>
					<div className="flex justify-center items-center py-12">
						<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-600" />
						<span className="ml-2 text-gray-600">데이터를 불러오는 중...</span>
					</div>
				</CardContent>
			</Card>
		);
	}

	// 월간 계획은 모두 같은 데이터를 사용 (planType 필드 제거됨)
	const getFilteredData = () => {
		return plansHandler.data;
	};

	return (
		<>
			<Card>
				<CardHeader>
					<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
						<CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
							<Calendar className="w-5 h-5" />
							월간 계획 수립
						</CardTitle>
						<AutoSaveIndicator isSaving={plansHandler.isSaving} />
					</div>
				</CardHeader>
				<CardContent>
					<Tabs value={selectedTab} onValueChange={(value) => setSelectedTab(value as PlanType)}>
						<TabsList className="grid w-full grid-cols-3">
							<TabsTrigger value="monthly">월간</TabsTrigger>
							<TabsTrigger value="weekly">주간</TabsTrigger>
							<TabsTrigger value="daily">일일</TabsTrigger>
						</TabsList>

						<TabsContent value="monthly" className="space-y-4 mt-4">
							<div className="flex items-center justify-between">
								<p className="text-xs sm:text-sm text-gray-600">
									달력에서 날짜를 클릭하여 월간 과목 계획을 작성하세요.
								</p>
								<Button
									onClick={handleCopyFromRoadmap}
									disabled={isCopyingFromRoadmap || !currentMonth}
									variant="outline"
									size="sm"
									className="flex items-center gap-2 border-primary-600 text-primary-600 hover:bg-primary-50"
								>
									<Download className="h-4 w-4" />
									<span className="hidden sm:inline">학습 로드맵에서 가져오기</span>
									<span className="sm:hidden">가져오기</span>
								</Button>
							</div>
							<MonthlyCalendar
								events={convertToCalendarEvents(getFilteredData())}
								onDateClick={handleDateClick}
								onEventClick={handleEventClick}
								onCopyEvent={handleCopyEvent}
								onViewChange={handleViewChange}
								isEditMode={isEditMode}
							/>
						</TabsContent>

						<TabsContent value="weekly" className="space-y-4 mt-4">
							{!isWeeklyViewOpen ? (
								<>
									<div className="flex items-center justify-between">
										<p className="text-xs sm:text-sm text-gray-600">
											주를 선택하여 주간 학습 계획을 작성하세요.
										</p>
										<Button
											disabled={true}
											variant="outline"
											size="sm"
											className="flex items-center gap-2 border-gray-400 text-gray-400"
											title="준비 중입니다"
										>
											<Download className="h-4 w-4" />
											<span className="hidden sm:inline">월간에서 가져오기 (준비 중)</span>
											<span className="sm:hidden">가져오기</span>
										</Button>
									</div>
									<WeekSelector
										plans={plansHandler.data}
										onWeekSelect={handleWeekSelect}
										isEditMode={isEditMode}
									/>
								</>
							) : (
								<WeeklyPlanView
									weekStartDate={selectedWeekStart}
									weekEndDate={selectedWeekEnd}
									sessionId={sessionId || ''}
									plansHandler={plansHandler}
									onPrevWeek={handlePrevWeek}
									onNextWeek={handleNextWeek}
									onBackToSelector={() => setIsWeeklyViewOpen(false)}
									isEditMode={isEditMode}
								/>
							)}
						</TabsContent>

						<TabsContent value="daily" className="space-y-4 mt-4">
							<div className="flex items-center justify-end mb-4">
								<Button
									disabled={true}
									variant="outline"
									size="sm"
									className="flex items-center gap-2 border-gray-400 text-gray-400"
									title="준비 중입니다"
								>
									<Download className="h-4 w-4" />
									<span className="hidden sm:inline">주간에서 가져오기 (준비 중)</span>
									<span className="sm:hidden">가져오기</span>
								</Button>
							</div>
							<DailyPlanView
								selectedDate={selectedDailyDate}
								sessionId={sessionId || ''}
								onDateChange={handleDailyDateChange}
								isEditMode={isEditMode}
							/>
						</TabsContent>
					</Tabs>
				</CardContent>
			</Card>

			{/* 월간 계획 모달 */}
			<MonthlyPlanModal
				isOpen={isMonthlyModalOpen}
				onClose={() => setIsMonthlyModalOpen(false)}
				onSave={handleSave}
				onDelete={deleteMonthlyPlan}
				selectedDate={selectedDate}
				existingPlan={selectedPlan}
				availableSubjects={[]}
			/>

			{/* 일일 학습 상세 모달 */}
			<DailyStudyDetailModal
				isOpen={isDailyModalOpen}
				onClose={() => setIsDailyModalOpen(false)}
				onSave={handleSave}
				onDelete={selectedPlan ? handleDelete : undefined}
				selectedDate={selectedDate}
				existingPlan={selectedPlan}
				subjectStudies={[]}
			/>

			{/* 학습 로드맵 복사 중 로딩 오버레이 */}
			{isCopyingFromRoadmap && (
				<div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
					<div className="bg-white rounded-lg p-6 flex flex-col items-center gap-3">
						<Loader2 className="h-8 w-8 animate-spin text-primary-600" />
						<p className="text-sm font-medium">학습 로드맵에서 데이터를 가져오는 중...</p>
					</div>
				</div>
			)}

			{/* 복사 완료 모달 */}
			<AlertDialog open={showCopyModal} onOpenChange={setShowCopyModal}>
				<AlertDialogContent className="bg-[#f0fdf7] border-[#dcfce9]">
					<AlertDialogHeader>
						<AlertDialogTitle className="text-secondary-600">
							학습 로드맵에서 {copiedCount}개 과목을 가져왔습니다
						</AlertDialogTitle>
						<AlertDialogDescription className="space-y-1">
							• 학습날짜에 맞게 월간 계획에 자동 배치되었습니다.
							<br />
							• 이후 수정은 각자 독립적으로 관리됩니다.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogAction
							className="bg-secondary-600 hover:bg-secondary-700"
							onClick={() => setShowCopyModal(false)}
						>
							확인
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</>
	);
}
