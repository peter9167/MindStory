'use client';

import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { SubjectTypeBadge } from '@/components/ui/subject-type-badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import HoursTimePicker from '@/components/ui/hours-time-picker';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { MultiDateSelector } from '@/components/ui/multi-date-selector';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import DateRangePicker from '@/components/ui/date-range-picker';
import { useSubjectStudySync } from '@/contexts/SubjectStudySyncContext';
import { useAutoSave } from '@/hooks/useAutoSave';
import {
	createDefaultRoadmapOtherPlan,
	createDefaultSubjectStudy,
	learningRoadmapApi,
	roadmapOtherPlanApi,
	studyGoalApi,
	subjectStudyApi,
	validateRoadmapOtherPlans,
	validateSubjectStudies,
	type RoadmapOtherPlan,
	type StudyGoal,
	type SubjectStudy
} from '@/lib/api/learning-roadmap';
import { strategicSubjectPlanApi } from '@/lib/api/strategic-subject-plans';
import { studyPlansApi, otherPlansApi, type StudyPlan } from '@/lib/api/project-planning';
import { formatMinutesToDuration, parseMinutesToDate } from '@/lib/time-utils';
import {
	BookOpen,
	Calendar,
	Clock,
	Download,
	Info,
	Plus,
	Save,
	Trash2
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

interface StrategicSubjectInfo {
	subjectName: string;
	strategicTypes: string[];      // 다중 구분 지원 (배열)
	isFromStudyPlan: boolean;
}

interface EmbeddedLearningRoadmapProps {
	isEditMode: boolean;
	onDataChange: (data: any) => void;
	sessionId: string;
	onManualSave?: () => Promise<void>;
	hasPendingChanges?: boolean;
	isAutoSaving?: boolean;
	onHandlerReady?: (handler: any) => void;
}

export default function EmbeddedLearningRoadmap({
	isEditMode,
	onDataChange,
	sessionId,
	onManualSave,
	hasPendingChanges = false,
	isAutoSaving = false,
	onHandlerReady
}: EmbeddedLearningRoadmapProps) {
	// SubjectStudy 동기화 Context
	const {
		emitSubjectStudyEvent,
		emitRoadmapOtherPlanEvent,
		subscribeToStrategicSubjectEvents
	} = useSubjectStudySync();

	// Study Goals 상태 (단일 객체)
	const [studyGoals, setStudyGoals] = useState<StudyGoal | null>(null);
	const [isLoadingStudyGoals, setIsLoadingStudyGoals] = useState(true);

	// 전략과목 목록 상태
	const [strategicSubjects, setStrategicSubjects] = useState<StrategicSubjectInfo[]>([]);

	// AI 생성 상태
	const [isGeneratingAI, setIsGeneratingAI] = useState(false);

	// 온보딩 상태
	const [showOnboarding, setShowOnboarding] = useState(false);
	const [showOnboardingModal, setShowOnboardingModal] = useState(false);

	// 2개의 Auto-save 핸들러
	const subjectStudiesHandler = useAutoSave<SubjectStudy>({
		sessionId,
		defaultItem: createDefaultSubjectStudy,
		validate: validateSubjectStudies,
		loadData: subjectStudyApi.getAll,
		saveData: subjectStudyApi.saveAll
	});

	const studyPlansHandler = useAutoSave<RoadmapOtherPlan>({
		sessionId,
		defaultItem: createDefaultRoadmapOtherPlan,
		validate: validateRoadmapOtherPlans,
		loadData: roadmapOtherPlanApi.getAll,
		saveData: roadmapOtherPlanApi.saveAll
	});

	// subjectStudiesHandler를 ref로 관리 (이벤트 발행 시 사용)
	const subjectStudiesHandlerRef = React.useRef(subjectStudiesHandler);
	React.useEffect(() => {
		subjectStudiesHandlerRef.current = subjectStudiesHandler;
	}, [subjectStudiesHandler]);

	// 자동 생성 제거: "학습 계획에서 불러오기" 버튼으로만 동기화

	/**
	 * SubjectStudy 추가 with 이벤트 발행
	 */
	const handleAddSubjectStudy = useCallback((item?: Partial<SubjectStudy>) => {
		// 데이터에 추가하고 생성된 아이템 가져오기
		const addedItem = subjectStudiesHandler.addItem(item);

		// 이벤트 발행 (월간 계획 수립에 전달)
		// addedItem이 실제 생성된 객체 (UUID 포함)
		if (addedItem) {
			emitSubjectStudyEvent({
				type: 'ADD',
				subjectStudy: addedItem as SubjectStudy
			});
		}
	}, [subjectStudiesHandler, emitSubjectStudyEvent]);

	/**
	 * SubjectStudy 업데이트 (순방향 연동 제거)
	 */
	const handleUpdateSubjectStudy = useCallback((id: string, updates: Partial<SubjectStudy>) => {
		subjectStudiesHandler.updateItem(id, updates);
		// 순방향 연동 제거: 수정은 독립적으로 동작
	}, [subjectStudiesHandler]);

	/**
	 * SubjectStudy 삭제 (순방향 연동 제거)
	 */
	const handleDeleteSubjectStudy = useCallback((id: string) => {
		subjectStudiesHandler.deleteItem(id);
		// 순방향 연동 제거: 삭제는 독립적으로 동작
	}, [subjectStudiesHandler]);

	/**
	 * RoadmapOtherPlan 추가 with 이벤트 발행
	 */
	const handleAddRoadmapOtherPlan = useCallback((item?: Partial<RoadmapOtherPlan>) => {
		// 데이터에 추가
		studyPlansHandler.addItem(item);

		// 이벤트 발행을 위해 새로 추가된 아이템 생성
		const defaultItem = createDefaultRoadmapOtherPlan();
		const newItem = item ? { ...defaultItem, ...item } : defaultItem;

		emitRoadmapOtherPlanEvent({
			type: 'ADD',
			otherPlan: newItem as RoadmapOtherPlan
		});
	}, [studyPlansHandler, emitRoadmapOtherPlanEvent]);

	/**
	 * RoadmapOtherPlan 업데이트 (순방향 연동 제거)
	 */
	const handleUpdateRoadmapOtherPlan = useCallback((id: string, updates: Partial<RoadmapOtherPlan>) => {
		studyPlansHandler.updateItem(id, updates);
		// 순방향 연동 제거: 수정은 독립적으로 동작
	}, [studyPlansHandler]);

	/**
	 * RoadmapOtherPlan 삭제 (순방향 연동 제거)
	 */
	const handleDeleteRoadmapOtherPlan = useCallback((id: string) => {
		studyPlansHandler.deleteItem(id);
		// 순방향 연동 제거: 삭제는 독립적으로 동작
	}, [studyPlansHandler]);

	// 통합 handler 생성 (2개의 sub-handler + studyGoals를 통합)
	const unifiedHandler = useMemo(() => ({
		checkSaveStatus: async () => {
			const subjectValidation = await subjectStudiesHandler.checkSaveStatus();
			const plansValidation = await studyPlansHandler.checkSaveStatus();

			const missingItems: string[] = [];

			// 과목별 학습 내용은 필수
			if (!subjectValidation.hasData) missingItems.push('과목별 학습 내용을 추가해주세요');
			// 기타 학습 계획은 선택사항

			missingItems.push(...subjectValidation.missingItems);
			missingItems.push(...plansValidation.missingItems);

			const hasData = subjectValidation.hasData || plansValidation.hasData;
			const isValid = subjectValidation.isValid && plansValidation.isValid;

			return {
				hasData,
				isValid,
				missingItems
			};
		},
		hasUnsavedChanges:
			subjectStudiesHandler.hasUnsavedChanges ||
			studyPlansHandler.hasUnsavedChanges,
		saveAll: async () => {
			try {
				// studyGoals는 saveStudyGoals 함수를 사용 (별도 선언되어 있음)
				// 먼저 이 함수가 선언된 후에 사용되도록 saveAll은 나중에 정의

				// 2개의 배치 저장 병렬 실행
				const results = await Promise.all([
					subjectStudiesHandler.saveAll(),
					studyPlansHandler.saveAll()
				]);

				const serverErrors: string[] = [];
				results.forEach((result) => {
					if (!result.success && result.serverErrors) {
						serverErrors.push(...result.serverErrors);
					}
				});

				return {
					success: results.every(r => r.success),
					serverErrors: serverErrors.length > 0 ? serverErrors : undefined
				};
			} catch (error) {
				console.error('저장 실패:', error);
				return {
					success: false,
					serverErrors: ['일부 데이터 저장에 실패했습니다.']
				};
			}
		}
	}), [subjectStudiesHandler, studyPlansHandler, studyGoals]);

	// 통합 handler를 상위 컴포넌트에 전달
	useEffect(() => {
		if (onHandlerReady) {
			onHandlerReady(unifiedHandler);
		}
	}, [onHandlerReady, unifiedHandler]);

	// 역방향 연동 제거: 월간 계획 수정이 학습 로드맵에 영향을 주지 않음

	// Study Goals 로드
	useEffect(() => {
		const loadStudyGoals = async () => {
			try {
				setIsLoadingStudyGoals(true);
				const goals = await studyGoalApi.get(sessionId);
				setStudyGoals(goals);
			} catch (error) {
				console.error('Study Goals 로드 실패:', error);
			} finally {
				setIsLoadingStudyGoals(false);
			}
		};

		loadStudyGoals();
	}, [sessionId]);

	// 전략과목 목록 로드
	useEffect(() => {
		const loadStrategicSubjects = async () => {
			try {
				const plans = await strategicSubjectPlanApi.getAll(sessionId);

				// 과목명별로 그룹화
				const subjectMap = new Map<string, StrategicSubjectInfo>();

				plans.forEach(plan => {
					if (!plan.subjectName || !plan.subjectName.trim()) return;

					const existing = subjectMap.get(plan.subjectName);

					if (existing) {
						// 같은 과목이면 strategicTypes 배열에 추가
						if (!existing.strategicTypes.includes(plan.strategicSubject)) {
							existing.strategicTypes.push(plan.strategicSubject);
						}
						// isFromStudyPlan이 하나라도 true면 true
						if (plan.isFromStudyPlan) {
							existing.isFromStudyPlan = true;
						}
					} else {
						// 새 과목이면 생성
						subjectMap.set(plan.subjectName, {
							subjectName: plan.subjectName,
							strategicTypes: [plan.strategicSubject],
							isFromStudyPlan: plan.isFromStudyPlan ?? false
						});
					}
				});

				setStrategicSubjects(Array.from(subjectMap.values()));
			} catch (error) {
				console.error('전략과목 목록 로드 실패:', error);
			}
		};

		loadStrategicSubjects();
	}, [sessionId]);

	// 전략과목 실시간 업데이트 (이벤트 구독)
	useEffect(() => {
		const unsubscribe = subscribeToStrategicSubjectEvents((event) => {
			if (event.type === 'ADD' || event.type === 'UPDATE') {
				setStrategicSubjects(prev => {
					const existingIndex = prev.findIndex(s => s.subjectName === event.data.subjectName);

					if (existingIndex >= 0) {
						// 같은 과목이 있으면 업데이트
						const updated = [...prev];
						const existing = updated[existingIndex];

						// strategicType이 배열에 없으면 추가
						if (!existing.strategicTypes.includes(event.data.strategicType)) {
							existing.strategicTypes.push(event.data.strategicType);
						}

						// isFromStudyPlan 업데이트
						if (event.data.isFromStudyPlan) {
							existing.isFromStudyPlan = true;
						}

						return updated;
					} else {
						// 새 과목이면 추가
						return [...prev, {
							subjectName: event.data.subjectName,
							strategicTypes: [event.data.strategicType],
							isFromStudyPlan: event.data.isFromStudyPlan
						}];
					}
				});
			} else if (event.type === 'DELETE') {
				// 삭제된 항목의 ID를 기준으로 처리
				// 실제 구현: 전체 데이터를 다시 로드하거나 ID 기반 삭제
				// 지금은 간단히 필터링 (추후 최적화 가능)
				setStrategicSubjects(prev => {
					// 삭제된 ID에 해당하는 과목명과 strategicType을 제거
					// 같은 과목의 다른 구분이 있으면 유지
					return prev; // TODO: 더 정교한 삭제 로직 (나중에 추가 가능)
				});
			}
		});

		return unsubscribe;
	}, [subscribeToStrategicSubjectEvents]);

	// 온보딩 확인 (localStorage)
	useEffect(() => {
		const hasSeenOnboarding = localStorage.getItem('learningRoadmapOnboardingShown');
		if (!hasSeenOnboarding) {
			setShowOnboarding(true);
		}
	}, []);

	// 온보딩 시작 핸들러
	const handleStartOnboarding = useCallback(() => {
		setShowOnboardingModal(true);
	}, []);

	// 온보딩 확인 핸들러
	const handleOnboardingConfirm = useCallback(() => {
		setShowOnboardingModal(false);
		setShowOnboarding(false);
		localStorage.setItem('learningRoadmapOnboardingShown', 'true');
	}, []);

	// Study Goals 업데이트
	const handleStudyGoalsUpdate = useCallback((field: keyof StudyGoal, value: string) => {
		setStudyGoals(prev => {
			if (!prev) {
				return {
					id: '',
					sessionId,
					userId: '',
					targetRank: field === 'targetRank' ? value : '',
					totalSubjectScore: field === 'totalSubjectScore' ? value : '',
					strategicSubjectScore: field === 'strategicSubjectScore' ? value : '',
					createdAt: new Date(),
					updatedAt: new Date()
				};
			}
			return {
				...prev,
				[field]: value
			};
		});
	}, [sessionId]);

	// Study Goals 저장
	const saveStudyGoals = useCallback(async () => {
		try {
			const data = {
				sessionId,
				targetRank: studyGoals?.targetRank || '',
				totalSubjectScore: studyGoals?.totalSubjectScore || '',
				strategicSubjectScore: studyGoals?.strategicSubjectScore || ''
			};

			const saved = await studyGoalApi.createOrUpdate(data);
			setStudyGoals(saved);
			toast.success('학습 목표가 저장되었습니다.');
		} catch (error) {
			console.error('학습 목표 저장 실패:', error);
			toast.error('학습 목표 저장에 실패했습니다.');
		}
	}, [sessionId, studyGoals]);

	// 모든 데이터 저장
	const handleSaveAll = useCallback(async () => {
		try {
			// 학습 목표 먼저 저장
			await saveStudyGoals();

			// 2개의 배치 저장 병렬 실행
			await Promise.all([
				subjectStudiesHandler.saveAll(),
				studyPlansHandler.saveAll()
			]);

			toast.success('모든 데이터가 저장되었습니다.');
		} catch (error) {
			console.error('저장 실패:', error);
			toast.error('일부 데이터 저장에 실패했습니다.');
		}
	}, [saveStudyGoals, subjectStudiesHandler, studyPlansHandler]);

	// 개별 섹션 저장 함수들
	const handleSaveStudyGoals = useCallback(async () => {
		await saveStudyGoals();
	}, [saveStudyGoals]);

	const handleSaveSubjectStudies = useCallback(async () => {
		try {
			await subjectStudiesHandler.saveAll();
			toast.success('과목별 학습이 저장되었습니다.');
		} catch (error) {
			console.error('과목별 학습 저장 실패:', error);
			toast.error('과목별 학습 저장에 실패했습니다.');
		}
	}, [subjectStudiesHandler]);

	const handleSaveStudyPlans = useCallback(async () => {
		try {
			await studyPlansHandler.saveAll();
			toast.success('그 밖의 공부 외의 계획과 메타인지가 저장되었습니다.');
		} catch (error) {
			console.error('그 밖의 공부 외의 계획과 메타인지 저장 실패:', error);
			toast.error('그 밖의 공부 외의 계획과 메타인지 저장에 실패했습니다.');
		}
	}, [studyPlansHandler]);

	/**
	 * 데이터 초기화
	 */
	const handleReset = useCallback(async () => {
		if (!window.confirm('모든 학습 로드맵 데이터를 삭제하시겠습니까?')) {
			return;
		}

		try {
			// DB에서 삭제
			await learningRoadmapApi.delete(sessionId);

			// 로컬 상태 초기화
			setStudyGoals(null);
			// 배치 핸들러는 자동으로 reload됨

			toast.success('학습 로드맵 데이터가 초기화되었습니다.');

			// 데이터 다시 로드
			await Promise.all([
				subjectStudiesHandler.reload(),
				studyPlansHandler.reload()
			]);
		} catch (error) {
			console.error('데이터 초기화 실패:', error);
			toast.error('초기화에 실패했습니다.');
		}
	}, [sessionId, subjectStudiesHandler, studyPlansHandler]);

	/**
	 * AI를 사용한 학습 로드맵 자동 생성
	 */
	const handleAIGenerate = useCallback(async () => {
		if (!isEditMode) return;

		setIsGeneratingAI(true);

		try {
			const response = await fetch('/api/ai/generate-learning-roadmap', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json'
				}
			});

			if (!response.ok) {
				throw new Error('AI 생성 요청 실패');
			}

			const result = await response.json();

			if (!result.success) {
				throw new Error(result.message || 'AI 생성 실패');
			}

			// AI 생성 결과를 현재 데이터 구조에 맞게 변환
			const aiData = result.data;

			// Study Goals 업데이트
			if (aiData.studyGoals) {
				setStudyGoals({
					id: '',
					sessionId,
					userId: '',
					targetRank: aiData.studyGoals.targetRank || '',
					totalSubjectScore: aiData.studyGoals.totalSubjectScore || '',
					strategicSubjectScore: aiData.studyGoals.strategicSubjectScore || '',
					createdAt: new Date(),
					updatedAt: new Date()
				});
			}

			toast.success('AI가 학습 로드맵을 생성했습니다! 필요에 따라 수정해주세요.');

		} catch (error) {
			console.error('AI 학습 로드맵 생성 실패:', error);
			toast.error('AI 생성에 실패했습니다. 다시 시도해주세요.');
		} finally {
			setIsGeneratingAI(false);
		}
	}, [isEditMode, sessionId]);

	/**
	 * 학습 계획에서 불러오기 (명시적 동기화)
	 * ID가 같으면 업데이트, 없으면 생성 (같은 ID 사용)
	 */
	const handleImportFromStudyPlans = useCallback(async () => {
		if (!isEditMode) return;

		try {
			// 학습 계획 데이터 불러오기
			const studyPlans = await studyPlansApi.getAll(sessionId);

			if (studyPlans.length === 0) {
				toast.info('불러올 학습 계획이 없습니다.');
				return;
			}

			let addedCount = 0;
			let updatedCount = 0;

			studyPlans.forEach((plan) => {
				// ID로 기존 항목 찾기 (같은 UUID를 사용하므로)
				const existingItem = subjectStudiesHandler.data.find(
					(existing) => existing.id === plan.id
				);

				if (existingItem) {
					// ID가 같으면 업데이트 (과목명이 달라도 업데이트)
					subjectStudiesHandler.updateItem(existingItem.id, {
						subject: plan.subject || '',
						learningContent: plan.learningContent || '',
						dailyGoal: plan.targetGoal || '',
						textbook: plan.resources || ''
						// studyAmount, allocatedDuration, studyDate는 유지
					});
					updatedCount++;
				} else {
					// ID가 없으면 새로 생성 (같은 ID 사용)
					const newSubjectStudy: Partial<SubjectStudy> = {
						id: plan.id, // 같은 UUID 사용
						subject: plan.subject || '',
						learningContent: plan.learningContent || '',
						dailyGoal: plan.targetGoal || '',
						textbook: plan.resources || '',
						studyAmount: '',
						allocatedDuration: null,
						studyDate: []
					};
					subjectStudiesHandler.addItem(newSubjectStudy);
					addedCount++;
				}
			});

			// 결과 메시지
			const messages = [];
			if (addedCount > 0) messages.push(`${addedCount}개 항목 추가`);
			if (updatedCount > 0) messages.push(`${updatedCount}개 항목 업데이트`);

			if (messages.length > 0) {
				toast.success(`학습 계획에서 불러왔습니다: ${messages.join(', ')}`);
			} else {
				toast.info('변경된 내용이 없습니다.');
			}
		} catch (error) {
			console.error('학습 계획 불러오기 실패:', error);
			toast.error('학습 계획을 불러오는데 실패했습니다.');
		}
	}, [isEditMode, sessionId, subjectStudiesHandler]);

	/**
	 * 그 밖의 계획에서 불러오기 (명시적 동기화)
	 * ID가 같으면 업데이트, 없으면 생성 (같은 ID 사용)
	 */
	const handleImportFromOtherPlans = useCallback(async () => {
		if (!isEditMode) return;

		try {
			// 프로젝트 계획의 "그 밖의 계획" 불러오기
			const otherPlans = await otherPlansApi.getAll(sessionId);

			if (otherPlans.length === 0) {
				toast.info('불러올 그 밖의 계획이 없습니다.');
				return;
			}

			let addedCount = 0;
			let updatedCount = 0;

			otherPlans.forEach((plan) => {
				// ID로 기존 항목 찾기 (같은 UUID를 사용하므로)
				const existingItem = studyPlansHandler.data.find(
					(existing) => existing.id === plan.id
				);

				if (existingItem) {
					// ID가 같으면 업데이트 (필드가 같으므로 그대로 복사)
					studyPlansHandler.updateItem(existingItem.id, {
						planContent: plan.planContent || '',
						expectedPeriodStartDate: plan.expectedPeriodStartDate,
						expectedPeriodEndDate: plan.expectedPeriodEndDate
						// focusItems 등 나머지 필드는 유지
					});
					updatedCount++;
				} else {
					// ID가 없으면 새로 생성 (같은 ID 사용, 필드가 같으므로 그대로 복사)
					const newRoadmapOtherPlan: Partial<RoadmapOtherPlan> = {
						id: plan.id, // 같은 UUID 사용
						planContent: plan.planContent || '',
						expectedPeriodStartDate: plan.expectedPeriodStartDate,
						expectedPeriodEndDate: plan.expectedPeriodEndDate,
						focusItems: '',
						achievementStrategy: '',
						thingsToGiveUp: '',
						studyDate: []
					};
					studyPlansHandler.addItem(newRoadmapOtherPlan);
					addedCount++;
				}
			});

			// 결과 메시지
			const messages = [];
			if (addedCount > 0) messages.push(`${addedCount}개 항목 추가`);
			if (updatedCount > 0) messages.push(`${updatedCount}개 항목 업데이트`);

			if (messages.length > 0) {
				toast.success(`그 밖의 계획에서 불러왔습니다: ${messages.join(', ')}`);
			} else {
				toast.info('변경된 내용이 없습니다.');
			}
		} catch (error) {
			console.error('그 밖의 계획 불러오기 실패:', error);
			toast.error('그 밖의 계획을 불러오는데 실패했습니다.');
		}
	}, [isEditMode, sessionId, studyPlansHandler]);

	const isSaving = subjectStudiesHandler.isSaving || studyPlansHandler.isSaving;

	if (isLoadingStudyGoals || subjectStudiesHandler.isLoading || studyPlansHandler.isLoading) {
		return (
			<div className="flex items-center justify-center p-8">
				<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
				<span className="ml-3 text-gray-600">데이터를 불러오는 중...</span>
			</div>
		);
	}

	return (
		<div className="space-y-6">
			{/* 학습 목표 */}
			<Card>
				<CardHeader>
					<div className="flex items-center justify-between">
						<CardTitle className="flex items-center space-x-3">
							<div className="p-1.5 md:p-2 rounded-lg bg-primary-600 text-white">
								<Clock className="h-4 w-4 md:h-5 md:w-5" />
							</div>
							<div>
								<h3 className="text-base md:text-lg font-semibold">학습 목표</h3>
								<p className="text-xs md:text-sm text-gray-500 font-normal">학습 목표를 설정해주세요</p>
							</div>
						</CardTitle>
						{isEditMode && (
							<Button
								onClick={handleSaveStudyGoals}
								variant="default"
								size="sm"
								className="hidden md:flex items-center space-x-2"
							>
								<Save className="h-4 w-4" />
								<span>저장</span>
							</Button>
						)}
					</div>
				</CardHeader>
				<CardContent>
					{/* 모바일 전용 버튼 */}
					{isEditMode && (
						<div className="flex md:hidden justify-start mb-4">
							<Button
								onClick={handleSaveStudyGoals}
								variant="default"
								size="sm"
								className="flex items-center space-x-2"
							>
								<Save className="h-4 w-4" />
								<span>저장</span>
							</Button>
						</div>
					)}

					<div className="space-y-4">
						{/* 목표 등수 */}
						<div className="flex flex-col sm:flex-row sm:items-center space-y-2 sm:space-y-0 sm:space-x-4">
							<label className="sm:w-40 text-sm font-medium text-gray-700">목표 등수</label>
							{isEditMode ? (
								<Input
									value={studyGoals?.targetRank || ''}
									onChange={(e) => handleStudyGoalsUpdate('targetRank', e.target.value)}
									placeholder="예: 10등"
									className="flex-1"
								/>
							) : (
								<div className="flex-1 text-sm text-gray-900">
									{studyGoals?.targetRank || '-'}
								</div>
							)}
						</div>

						{/* 전체 과목 목표 점수 */}
						<div className="flex flex-col sm:flex-row sm:items-center space-y-2 sm:space-y-0 sm:space-x-4">
							<label className="sm:w-40 text-sm font-medium text-gray-700">전체 과목 목표 점수</label>
							{isEditMode ? (
								<Input
									value={studyGoals?.totalSubjectScore || ''}
									onChange={(e) => handleStudyGoalsUpdate('totalSubjectScore', e.target.value)}
									placeholder="예: 450점"
									className="flex-1"
								/>
							) : (
								<div className="flex-1 text-sm text-gray-900">
									{studyGoals?.totalSubjectScore || '-'}
								</div>
							)}
						</div>

						{/* 전략 과목 목표 점수 */}
						<div className="flex flex-col sm:flex-row sm:items-center space-y-2 sm:space-y-0 sm:space-x-4">
							<label className="sm:w-40 text-sm font-medium text-gray-700">전략 과목 목표 점수</label>
							{isEditMode ? (
								<Input
									value={studyGoals?.strategicSubjectScore || ''}
									onChange={(e) => handleStudyGoalsUpdate('strategicSubjectScore', e.target.value)}
									placeholder="예: 95점"
									className="flex-1"
								/>
							) : (
								<div className="flex-1 text-sm text-gray-900">
									{studyGoals?.strategicSubjectScore || '-'}
								</div>
							)}
						</div>
					</div>
				</CardContent>
			</Card>

			{/* 과목별 학습 */}
			<Card>
				<CardHeader>
					<div className="flex items-center justify-between">
						<CardTitle className="flex items-center space-x-3">
							<div className="p-1.5 md:p-2 rounded-lg bg-green-500 text-white">
								<BookOpen className="h-4 w-4 md:h-5 md:w-5" />
							</div>
							<div>
								<h3 className="text-base md:text-lg font-semibold">과목별 학습</h3>
								<p className="text-xs md:text-sm text-gray-500 font-normal">과목별 학습 내용과 목표를 설정해주세요</p>
							</div>
						</CardTitle>
						{isEditMode && (
							<div className="hidden md:flex items-center space-x-2">
								<Button
									onClick={() => handleAddSubjectStudy()}
									variant="outline"
									size="sm"
									className="flex items-center space-x-2"
								>
									<Plus className="h-4 w-4" />
									<span>과목 추가</span>
								</Button>
								<Button
									onClick={handleImportFromStudyPlans}
									variant="outline"
									size="sm"
									className="flex items-center space-x-2 border-primary-600 text-primary-600 hover:bg-primary-50"
								>
									<Download className="h-4 w-4" />
									<span>학습 계획에서 불러오기</span>
								</Button>
								<Button
									onClick={handleSaveSubjectStudies}
									disabled={subjectStudiesHandler.isSaving}
									variant="default"
									size="sm"
									className="flex items-center space-x-2"
								>
									{subjectStudiesHandler.isSaving ? (
										<div className="animate-spin rounded-full h-4 w-4 border border-white border-t-transparent" />
									) : (
										<Save className="h-4 w-4" />
									)}
									<span>{subjectStudiesHandler.isSaving ? '저장 중...' : '저장'}</span>
								</Button>
							</div>
						)}
					</div>
				</CardHeader>
				<CardContent className="relative">
					{/* 온보딩 오버레이 */}
					{showOnboarding && isEditMode && (
						<div className="absolute inset-0 bg-gray-900/50 backdrop-blur-sm z-10 rounded-lg flex items-center justify-center">
							<div className="text-center space-y-4 max-w-sm px-6">
								<div className="bg-white rounded-full w-16 h-16 flex items-center justify-center mx-auto shadow-lg">
									<BookOpen className="h-8 w-8 text-primary-600" />
								</div>
								<Button
									size="lg"
									onClick={handleStartOnboarding}
									className="bg-primary-600 hover:bg-primary-700 text-white px-8 py-6 text-lg font-semibold shadow-xl"
								>
									학습 로드맵 시작하기
								</Button>
								<p className="text-white text-sm font-medium">클릭해서 사용법을 확인하세요</p>
							</div>
						</div>
					)}

					{/* 모바일 전용 버튼 */}
					{isEditMode && (
						<div className="flex md:hidden flex-col gap-2 mb-4">
							<div className="flex gap-2">
								<Button
									onClick={() => handleAddSubjectStudy()}
									variant="outline"
									size="sm"
									className="flex items-center space-x-2"
								>
									<Plus className="h-4 w-4" />
									<span>과목 추가</span>
								</Button>
								<Button
									onClick={handleSaveSubjectStudies}
									disabled={subjectStudiesHandler.isSaving}
									variant="default"
									size="sm"
									className="flex items-center space-x-2"
								>
									{subjectStudiesHandler.isSaving ? (
										<div className="animate-spin rounded-full h-4 w-4 border border-white border-t-transparent" />
									) : (
										<Save className="h-4 w-4" />
									)}
									<span>{subjectStudiesHandler.isSaving ? '저장 중...' : '저장'}</span>
								</Button>
							</div>
							<Button
								onClick={handleImportFromStudyPlans}
								variant="outline"
								size="sm"
								className="flex items-center space-x-2 border-primary-600 text-primary-600 hover:bg-primary-50 w-full"
							>
								<Download className="h-4 w-4" />
								<span>학습 계획에서 불러오기</span>
							</Button>
						</div>
					)}

					{/* 데스크톱 테이블 뷰 */}
					<div className="hidden md:block overflow-x-auto border rounded-md">
						<Table>
							<TableHeader>
								<TableRow className="bg-gray-50">
									<TableHead className="text-center font-semibold min-w-[100px]">과목</TableHead>
									<TableHead className="text-center font-semibold min-w-[150px]">교재명(출판사)</TableHead>
									<TableHead className="text-center font-semibold min-w-[150px]">학습내용</TableHead>
									<TableHead className="text-center font-semibold min-w-[120px]">학습량(단원 개수/쪽) </TableHead>
									<TableHead className="text-center font-semibold min-w-[120px]">할당 시간</TableHead>
									<TableHead className="text-center font-semibold min-w-[100px]">하루목표</TableHead>
									<TableHead className="text-center font-semibold min-w-[130px]">학습 날짜</TableHead>
									{isEditMode && (
										<TableHead className="text-center font-semibold min-w-[80px]">작업</TableHead>
									)}
								</TableRow>
							</TableHeader>
							<TableBody>
								{subjectStudiesHandler.data
									.sort((a, b) => {
										// 날짜가 없는 경우 맨 뒤로
										if (!a.studyDate && !b.studyDate) return 0;
										if (!a.studyDate) return 1;
										if (!b.studyDate) return -1;

										// 날짜 비교 (낮은 날짜부터 높은 순서로)
										return new Date(a.studyDate).getTime() - new Date(b.studyDate).getTime();
									})
									.map((row) => (
										<TableRow key={row.id} className="hover:bg-gray-50">
											{/* 과목 */}
											<TableCell>
												{isEditMode ? (
													<div className="space-y-1.5">
														<Select
															value={row.isCustomSubject ? '기타' : row.subject}
															onValueChange={(value) => {
																if (value === '기타') {
																	handleUpdateSubjectStudy(row.id, { isCustomSubject: true, subject: '' });
																} else {
																	handleUpdateSubjectStudy(row.id, { isCustomSubject: false, subject: value });
																}
															}}
														>
															<SelectTrigger
																className={`h-9 ${
																	!row.isCustomSubject &&
																	row.subject &&
																	strategicSubjects.find(s => s.subjectName === row.subject && !s.isFromStudyPlan)
																		? 'shimmer-effect'
																		: ''
																}`}
															>
																<SelectValue placeholder="과목 선택" />
															</SelectTrigger>
															<SelectContent>
																{strategicSubjects.map((subjectInfo) => (
																	<SelectItem key={subjectInfo.subjectName} value={subjectInfo.subjectName}>
																		{subjectInfo.subjectName}
																	</SelectItem>
																))}
																<SelectItem value="기타">기타 (직접 입력)</SelectItem>
															</SelectContent>
														</Select>
														{row.isCustomSubject && (
															<Input
																value={row.subject}
																onChange={(e) => handleUpdateSubjectStudy(row.id, { subject: e.target.value })}
																placeholder="과목"
																className="h-9 w-14"
															/>
														)}
														{/* Badge 표시 (편집 모드) */}
														{!row.isCustomSubject && row.subject && (() => {
															const subjectInfo = strategicSubjects.find(s => s.subjectName === row.subject);
															return subjectInfo?.strategicTypes.length ? (
																<div className="flex items-center justify-center gap-1 flex-wrap">
																	{subjectInfo.strategicTypes.map((type, idx) => (
																		<SubjectTypeBadge key={idx} strategicType={type} />
																	))}
																</div>
															) : null;
														})()}
													</div>
												) : (
													<div className="flex flex-col items-center justify-center gap-1">
														<div className="text-center text-sm font-medium">
															{row.subject || '-'}
														</div>
														{/* Badge 표시 (보기 모드) */}
														{!row.isCustomSubject && row.subject && (() => {
															const subjectInfo = strategicSubjects.find(s => s.subjectName === row.subject);
															return subjectInfo?.strategicTypes.length ? (
																<div className="flex items-center gap-1 flex-wrap">
																	{subjectInfo.strategicTypes.map((type, idx) => (
																		<SubjectTypeBadge key={idx} strategicType={type} />
																	))}
																</div>
															) : null;
														})()}
													</div>
												)}
											</TableCell>

											{/* 교재명(출판사) */}
											<TableCell>
												{isEditMode ? (
													<Input
														value={row.textbook}
														onChange={(e) => handleUpdateSubjectStudy(row.id, { textbook: e.target.value })}
														placeholder="교재명(출판사)"
														className="h-9"
													/>
												) : (
													<div className="text-sm">
														{row.textbook || '-'}
													</div>
												)}
											</TableCell>

											{/* 학습내용 */}
											<TableCell>
												{isEditMode ? (
													<Textarea
														value={row.learningContent}
														onChange={(e) => handleUpdateSubjectStudy(row.id, { learningContent: e.target.value })}
														placeholder="학습내용"
														className="min-h-[100px] resize-none"
													/>
												) : (
													<div className="text-sm whitespace-pre-wrap">
														{row.learningContent || '-'}
													</div>
												)}
											</TableCell>

											{/* 학습량(단원 개수/쪽)  */}
											<TableCell>
												{isEditMode ? (
													<Input
														value={row.studyAmount}
														onChange={(e) => handleUpdateSubjectStudy(row.id, { studyAmount: e.target.value })}
														placeholder="예: 50쪽"
														className="text-center h-9"
													/>
												) : (
													<div className="text-center text-sm">
														{row.studyAmount || '-'}
													</div>
												)}
											</TableCell>

											{/* 할당 시간 */}
											<TableCell>
												{isEditMode ? (
													<div className="flex justify-center">
														<HoursTimePicker
															date={parseMinutesToDate(row.allocatedDuration)}
															setDate={(newDate) => {
																const minutes = newDate ? (newDate.getHours() * 60 + newDate.getMinutes()) : null;
																handleUpdateSubjectStudy(row.id, { allocatedDuration: minutes });
															}}
														/>
													</div>
												) : (
													<div className="text-center text-sm">
														{row.allocatedDuration !== null ? formatMinutesToDuration(row.allocatedDuration) : '-'}
													</div>
												)}
											</TableCell>

											{/* 하루목표 */}
											<TableCell>
												{isEditMode ? (
													<Input
														value={row.dailyGoal}
														onChange={(e) => handleUpdateSubjectStudy(row.id, { dailyGoal: e.target.value })}
														placeholder="목표"
														className="text-center h-9"
													/>
												) : (
													<div className="text-center text-sm">
														{row.dailyGoal || '-'}
													</div>
												)}
											</TableCell>

											{/* 학습 날짜 */}
											<TableCell>
												{isEditMode ? (
													<MultiDateSelector
														selectedDates={Array.isArray(row.studyDate) ? row.studyDate : []}
														onDatesChange={(dates) => handleUpdateSubjectStudy(row.id, { studyDate: dates })}
														placeholder="날짜 선택"
													/>
												) : (
													<div className="text-sm">
														{Array.isArray(row.studyDate) && row.studyDate.length > 0
															? row.studyDate.join(', ')
															: '-'}
													</div>
												)}
											</TableCell>

											{/* 삭제 버튼 */}
											{isEditMode && (
												<TableCell className="text-right">
													<Button
														onClick={() => handleDeleteSubjectStudy(row.id)}
														variant="outline"
														size="sm"
														className="text-red-600 hover:text-red-700 hover:bg-red-50"
														disabled={subjectStudiesHandler.data.length <= 1}
													>
														<Trash2 className="h-4 w-4" />
													</Button>
												</TableCell>
											)}
										</TableRow>
									))}
							</TableBody>
						</Table>
					</div>

					{/* 모바일 카드 뷰 */}
					<div className="block md:hidden space-y-3 sm:space-y-4">
						{subjectStudiesHandler.data.length === 0 ? (
							<div className="text-center py-8 text-gray-500">
								{isEditMode ? '과목 추가 버튼을 클릭하여 과목을 추가하세요.' : '등록된 과목이 없습니다.'}
							</div>
						) : (
							subjectStudiesHandler.data
								.sort((a, b) => {
									if (!a.studyDate && !b.studyDate) return 0;
									if (!a.studyDate) return 1;
									if (!b.studyDate) return -1;
									return new Date(a.studyDate).getTime() - new Date(b.studyDate).getTime();
								})
								.map((row) => (
									<div key={row.id} className="border border-border rounded-lg p-3 sm:p-4 space-y-2 sm:space-y-3 bg-white">
										{/* 과목 */}
										<div>
											<Label className="text-xs text-gray-600 mb-1">과목</Label>
											{isEditMode ? (
												<div className="space-y-1.5">
													<Select
														value={row.isCustomSubject ? '기타' : row.subject}
														onValueChange={(value) => {
															if (value === '기타') {
																handleUpdateSubjectStudy(row.id, { isCustomSubject: true, subject: '' });
															} else {
																handleUpdateSubjectStudy(row.id, { isCustomSubject: false, subject: value });
															}
														}}
													>
														<SelectTrigger
															className={`text-sm ${
																!row.isCustomSubject &&
																row.subject &&
																strategicSubjects.find(s => s.subjectName === row.subject && !s.isFromStudyPlan)
																	? 'shimmer-effect'
																	: ''
															}`}
														>
															<SelectValue placeholder="과목 선택" />
														</SelectTrigger>
														<SelectContent>
															{strategicSubjects.map((subjectInfo) => (
																<SelectItem key={subjectInfo.subjectName} value={subjectInfo.subjectName}>
																	{subjectInfo.subjectName}
																</SelectItem>
															))}
															<SelectItem value="기타">기타 (직접 입력)</SelectItem>
														</SelectContent>
													</Select>
													{row.isCustomSubject && (
														<Input
															value={row.subject}
															onChange={(e) => handleUpdateSubjectStudy(row.id, { subject: e.target.value })}
															placeholder="과목"
															className="text-sm w-14"
														/>
													)}
													{/* Badge 표시 (편집 모드) */}
													{!row.isCustomSubject && row.subject && (() => {
														const subjectInfo = strategicSubjects.find(s => s.subjectName === row.subject);
														return subjectInfo?.strategicTypes.length ? (
															<div className="flex items-center gap-1 flex-wrap">
																{subjectInfo.strategicTypes.map((type, idx) => (
																	<SubjectTypeBadge key={idx} strategicType={type} />
																))}
															</div>
														) : null;
													})()}
												</div>
											) : (
												<div className="space-y-1">
													<div className="text-sm text-gray-900">
														{row.subject || '-'}
													</div>
													{/* Badge 표시 (보기 모드) */}
													{!row.isCustomSubject && row.subject && (() => {
														const subjectInfo = strategicSubjects.find(s => s.subjectName === row.subject);
														return subjectInfo?.strategicTypes.length ? (
															<div className="flex items-center gap-1 flex-wrap">
																{subjectInfo.strategicTypes.map((type, idx) => (
																	<SubjectTypeBadge key={idx} strategicType={type} />
																))}
															</div>
														) : null;
													})()}
												</div>
											)}
										</div>

										{/* 교재명(출판사) */}
										<div>
											<Label className="text-xs text-gray-600 mb-1">교재명(출판사)</Label>
											{isEditMode ? (
												<Input
													value={row.textbook}
													onChange={(e) => handleUpdateSubjectStudy(row.id, { textbook: e.target.value })}
													placeholder="교재명(출판사)"
													className="text-sm"
												/>
											) : (
												<div className="text-sm text-gray-900">{row.textbook || '-'}</div>
											)}
										</div>

										{/* 학습내용 */}
										<div>
											<Label className="text-xs text-gray-600 mb-1">학습내용</Label>
											{isEditMode ? (
												<Textarea
													value={row.learningContent}
													onChange={(e) => handleUpdateSubjectStudy(row.id, { learningContent: e.target.value })}
													placeholder="학습내용"
													className="text-sm min-h-[100px] resize-none"
												/>
											) : (
												<div className="text-sm text-gray-900 whitespace-pre-wrap">{row.learningContent || '-'}</div>
											)}
										</div>

										{/* 학습량(단원 개수/쪽)  */}
										<div>
											<Label className="text-xs text-gray-600 mb-1">학습량(단원 개수/쪽) </Label>
											{isEditMode ? (
												<Input
													value={row.studyAmount}
													onChange={(e) => handleUpdateSubjectStudy(row.id, { studyAmount: e.target.value })}
													placeholder="예: 50쪽"
													className="text-sm"
												/>
											) : (
												<div className="text-sm text-gray-900">{row.studyAmount || '-'}</div>
											)}
										</div>

										{/* 할당 시간 */}
										<div>
											<Label className="text-xs text-gray-600 mb-1">할당 시간</Label>
											{isEditMode ? (
												<HoursTimePicker
													date={parseMinutesToDate(row.allocatedDuration)}
													setDate={(newDate) => {
														const minutes = newDate ? (newDate.getHours() * 60 + newDate.getMinutes()) : null;
														handleUpdateSubjectStudy(row.id, { allocatedDuration: minutes });
													}}
												/>
											) : (
												<div className="text-sm text-gray-900">
													{row.allocatedDuration !== null ? formatMinutesToDuration(row.allocatedDuration) : '-'}
												</div>
											)}
										</div>

										{/* 하루목표 */}
										<div>
											<Label className="text-xs text-gray-600 mb-1">하루목표</Label>
											{isEditMode ? (
												<Input
													value={row.dailyGoal}
													onChange={(e) => handleUpdateSubjectStudy(row.id, { dailyGoal: e.target.value })}
													placeholder="목표"
													className="text-sm"
												/>
											) : (
												<div className="text-sm text-gray-900">{row.dailyGoal || '-'}</div>
											)}
										</div>

										{/* 학습 날짜 */}
										<div>
											<Label className="text-xs text-gray-600 mb-1">학습 날짜</Label>
											{isEditMode ? (
												<MultiDateSelector
													selectedDates={Array.isArray(row.studyDate) ? row.studyDate : []}
													onDatesChange={(dates) => handleUpdateSubjectStudy(row.id, { studyDate: dates })}
													placeholder="날짜 선택"
												/>
											) : (
												<div className="text-sm text-gray-900">
													{Array.isArray(row.studyDate) && row.studyDate.length > 0
														? row.studyDate.join(', ')
														: '-'}
												</div>
											)}
										</div>

										{/* 삭제 버튼 (편집 모드에서만 표시) */}
										{isEditMode && (
											<div className="pt-1.5 sm:pt-2 border-t border-border">
												<Button
													onClick={() => handleDeleteSubjectStudy(row.id)}
													variant="secondary"
													size="sm"
													className="w-full"
													disabled={subjectStudiesHandler.data.length <= 1}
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
				</CardContent>
			</Card>

			{/* 그 밖의 공부 외의 계획과 메타인지 */}
			<Card>
				<CardHeader>
					<div className="flex items-center justify-between">
						<CardTitle className="flex items-center space-x-3">
							<div className="p-1.5 md:p-2 rounded-lg bg-orange-500 text-white">
								<Calendar className="h-4 w-4 md:h-5 md:w-5" />
							</div>
							<div>
								<h3 className="text-base md:text-lg font-semibold">그 밖의 공부 외의 계획과 메타인지</h3>
								<p className="text-xs md:text-sm text-gray-500 font-normal">학습 외 계획과 메타인지 전략을 수립해주세요</p>
							</div>
						</CardTitle>
						{isEditMode && (
							<div className="hidden md:flex items-center space-x-2">
								<Button
									onClick={() => handleAddRoadmapOtherPlan()}
									variant="outline"
									size="sm"
									className="flex items-center space-x-2"
								>
									<Plus className="h-4 w-4" />
									<span>계획 추가</span>
								</Button>
								<Button
									onClick={handleImportFromOtherPlans}
									variant="outline"
									size="sm"
									className="flex items-center space-x-2 border-primary-600 text-primary-600 hover:bg-primary-50"
								>
									<Download className="h-4 w-4" />
									<span>그 밖의 계획에서 불러오기</span>
								</Button>
								<Button
									onClick={handleSaveStudyPlans}
									disabled={studyPlansHandler.isSaving}
									variant="default"
									size="sm"
									className="flex items-center space-x-2"
								>
									{studyPlansHandler.isSaving ? (
										<div className="animate-spin rounded-full h-4 w-4 border border-white border-t-transparent" />
									) : (
										<Save className="h-4 w-4" />
									)}
									<span>{studyPlansHandler.isSaving ? '저장 중...' : '저장'}</span>
								</Button>
							</div>
						)}
					</div>
				</CardHeader>
				<CardContent>
					{/* 모바일 전용 버튼 */}
					{isEditMode && (
						<div className="flex md:hidden flex-col gap-2 mb-4">
							<div className="flex gap-2">
								<Button
									onClick={() => handleAddRoadmapOtherPlan()}
									variant="outline"
									size="sm"
									className="flex items-center space-x-2"
								>
									<Plus className="h-4 w-4" />
									<span>계획 추가</span>
								</Button>
								<Button
									onClick={handleSaveStudyPlans}
									disabled={studyPlansHandler.isSaving}
									variant="default"
									size="sm"
									className="flex items-center space-x-2"
								>
									{studyPlansHandler.isSaving ? (
										<div className="animate-spin rounded-full h-4 w-4 border border-white border-t-transparent" />
									) : (
										<Save className="h-4 w-4" />
									)}
									<span>{studyPlansHandler.isSaving ? '저장 중...' : '저장'}</span>
								</Button>
							</div>
							<Button
								onClick={handleImportFromOtherPlans}
								variant="outline"
								size="sm"
								className="flex items-center space-x-2 border-primary-600 text-primary-600 hover:bg-primary-50 w-full"
							>
								<Download className="h-4 w-4" />
								<span>그 밖의 계획에서 불러오기</span>
							</Button>
						</div>
					)}

					{/* 데스크톱 테이블 뷰 */}
					<div className="hidden md:block overflow-x-auto border rounded-md">
						<Table>
							<TableHeader>
								<TableRow className="bg-gray-50">
									<TableHead className="text-center font-semibold min-w-[100px]">계획</TableHead>
									<TableHead className="text-center font-semibold min-w-[120px]">예상시기</TableHead>
									<TableHead className="text-center font-semibold min-w-[150px]">중점 사항</TableHead>
									<TableHead className="text-center font-semibold min-w-[130px]">달성 전략</TableHead>
									<TableHead className="text-center font-semibold min-w-[150px]">내가 버려야 할 것들</TableHead>
									<TableHead className="text-center font-semibold min-w-[130px]">학습 날짜</TableHead>
									{isEditMode && (
										<TableHead className="text-center font-semibold min-w-[80px]">작업</TableHead>
									)}
								</TableRow>
							</TableHeader>
							<TableBody>
								{studyPlansHandler.data
									.sort((a, b) => {
										// 날짜가 없는 경우 맨 뒤로
										if (!a.studyDate && !b.studyDate) return 0;
										if (!a.studyDate) return 1;
										if (!b.studyDate) return -1;

										// 날짜 비교 (낮은 날짜부터 높은 순서로)
										return new Date(a.studyDate).getTime() - new Date(b.studyDate).getTime();
									})
									.map((row) => (
										<TableRow key={row.id} className="hover:bg-gray-50">
											{/* 계획 */}
											<TableCell>
												{isEditMode ? (
													<Input
														value={row.planContent}
														onChange={(e) => handleUpdateRoadmapOtherPlan(row.id, { planContent: e.target.value })}
														placeholder="계획"
														className="h-9"
													/>
												) : (
													<div className="text-sm">
														{row.planContent || '-'}
													</div>
												)}
											</TableCell>

											{/* 예상시기 */}
											<TableCell>
												{isEditMode ? (
													<DateRangePicker
														startDate={row.expectedPeriodStartDate}
														endDate={row.expectedPeriodEndDate}
														onDateChange={(start, end) => handleUpdateRoadmapOtherPlan(row.id, {
															expectedPeriodStartDate: start,
															expectedPeriodEndDate: end
														})}
													/>
												) : (
													<div className="text-center text-sm">
														{row.expectedPeriodStartDate && row.expectedPeriodEndDate
															? `${new Date(row.expectedPeriodStartDate).toLocaleDateString('ko-KR')} ~ ${new Date(row.expectedPeriodEndDate).toLocaleDateString('ko-KR')}`
															: '-'}
													</div>
												)}
											</TableCell>

											{/* 중점 사항 */}
											<TableCell>
												{isEditMode ? (
													<Input
														value={row.focusItems}
														onChange={(e) => handleUpdateRoadmapOtherPlan(row.id, { focusItems: e.target.value })}
														placeholder="중점 사항"
														className="h-9"
													/>
												) : (
													<div className="text-sm">
														{row.focusItems || '-'}
													</div>
												)}
											</TableCell>

											{/* 달성 전략 */}
											<TableCell>
												{isEditMode ? (
													<Input
														value={row.achievementStrategy}
														onChange={(e) => handleUpdateRoadmapOtherPlan(row.id, { achievementStrategy: e.target.value })}
														placeholder="달성 전략"
														className="h-9"
													/>
												) : (
													<div className="text-sm">
														{row.achievementStrategy || '-'}
													</div>
												)}
											</TableCell>

											{/* 내가 버려야 할 것들 */}
											<TableCell>
												{isEditMode ? (
													<Input
														value={row.thingsToGiveUp}
														onChange={(e) => handleUpdateRoadmapOtherPlan(row.id, { thingsToGiveUp: e.target.value })}
														placeholder="버려야 할 것들"
														className="h-9"
													/>
												) : (
													<div className="text-sm">
														{row.thingsToGiveUp || '-'}
													</div>
												)}
											</TableCell>

											{/* 학습 날짜 */}
											<TableCell>
												{isEditMode ? (
													<MultiDateSelector
														selectedDates={Array.isArray(row.studyDate) ? row.studyDate : []}
														onDatesChange={(dates) => handleUpdateRoadmapOtherPlan(row.id, { studyDate: dates })}
														placeholder="날짜 선택"
													/>
												) : (
													<div className="text-sm">
														{Array.isArray(row.studyDate) && row.studyDate.length > 0
															? row.studyDate.join(', ')
															: '-'}
													</div>
												)}
											</TableCell>

											{/* 삭제 버튼 */}
											{isEditMode && (
												<TableCell className="text-right">
													<Button
														onClick={() => handleDeleteRoadmapOtherPlan(row.id)}
														variant="outline"
														size="sm"
														className="text-red-600 hover:text-red-700 hover:bg-red-50"
														disabled={studyPlansHandler.data.length <= 1}
													>
														<Trash2 className="h-4 w-4" />
													</Button>
												</TableCell>
											)}
										</TableRow>
									))}
							</TableBody>
						</Table>
					</div>

					{/* 모바일 카드 뷰 */}
					<div className="block md:hidden space-y-3 sm:space-y-4">
						{studyPlansHandler.data.length === 0 ? (
							<div className="text-center py-8 text-gray-500">
								{isEditMode ? '계획 추가 버튼을 클릭하여 계획을 추가하세요.' : '등록된 계획이 없습니다.'}
							</div>
						) : (
							studyPlansHandler.data
								.sort((a, b) => {
									if (!a.studyDate && !b.studyDate) return 0;
									if (!a.studyDate) return 1;
									if (!b.studyDate) return -1;
									return new Date(a.studyDate).getTime() - new Date(b.studyDate).getTime();
								})
								.map((row) => (
									<div key={row.id} className="border border-border rounded-lg p-3 sm:p-4 space-y-2 sm:space-y-3 bg-white">
										{/* 계획 */}
										<div>
											<Label className="text-xs text-gray-600 mb-1">계획</Label>
											{isEditMode ? (
												<Input
													value={row.planContent}
													onChange={(e) => handleUpdateRoadmapOtherPlan(row.id, { planContent: e.target.value })}
													placeholder="계획"
													className="text-sm"
												/>
											) : (
												<div className="text-sm text-gray-900">{row.planContent || '-'}</div>
											)}
										</div>

										{/* 예상시기 */}
										<div>
											<Label className="text-xs text-gray-600 mb-1">예상시기</Label>
											{isEditMode ? (
												<DateRangePicker
													startDate={row.expectedPeriodStartDate}
													endDate={row.expectedPeriodEndDate}
													onDateChange={(start, end) => handleUpdateRoadmapOtherPlan(row.id, {
														expectedPeriodStartDate: start,
														expectedPeriodEndDate: end
													})}
												/>
											) : (
												<div className="text-sm text-gray-900">
													{row.expectedPeriodStartDate && row.expectedPeriodEndDate
														? `${new Date(row.expectedPeriodStartDate).toLocaleDateString('ko-KR')} ~ ${new Date(row.expectedPeriodEndDate).toLocaleDateString('ko-KR')}`
														: '-'}
												</div>
											)}
										</div>

										{/* 중점 사항 */}
										<div>
											<Label className="text-xs text-gray-600 mb-1">중점 사항</Label>
											{isEditMode ? (
												<Input
													value={row.focusItems}
													onChange={(e) => handleUpdateRoadmapOtherPlan(row.id, { focusItems: e.target.value })}
													placeholder="중점 사항"
													className="text-sm"
												/>
											) : (
												<div className="text-sm text-gray-900">{row.focusItems || '-'}</div>
											)}
										</div>

										{/* 달성 전략 */}
										<div>
											<Label className="text-xs text-gray-600 mb-1">달성 전략</Label>
											{isEditMode ? (
												<Input
													value={row.achievementStrategy}
													onChange={(e) => handleUpdateRoadmapOtherPlan(row.id, { achievementStrategy: e.target.value })}
													placeholder="달성 전략"
													className="text-sm"
												/>
											) : (
												<div className="text-sm text-gray-900">{row.achievementStrategy || '-'}</div>
											)}
										</div>

										{/* 내가 버려야 할 것들 */}
										<div>
											<Label className="text-xs text-gray-600 mb-1">내가 버려야 할 것들</Label>
											{isEditMode ? (
												<Input
													value={row.thingsToGiveUp}
													onChange={(e) => handleUpdateRoadmapOtherPlan(row.id, { thingsToGiveUp: e.target.value })}
													placeholder="버려야 할 것들"
													className="text-sm"
												/>
											) : (
												<div className="text-sm text-gray-900">{row.thingsToGiveUp || '-'}</div>
											)}
										</div>

										{/* 학습 날짜 */}
										<div>
											<Label className="text-xs text-gray-600 mb-1">학습 날짜</Label>
											{isEditMode ? (
												<MultiDateSelector
													selectedDates={Array.isArray(row.studyDate) ? row.studyDate : []}
													onDatesChange={(dates) => handleUpdateRoadmapOtherPlan(row.id, { studyDate: dates })}
													placeholder="날짜 선택"
												/>
											) : (
												<div className="text-sm text-gray-900">
													{Array.isArray(row.studyDate) && row.studyDate.length > 0
														? row.studyDate.join(', ')
														: '-'}
												</div>
											)}
										</div>

										{/* 삭제 버튼 (편집 모드에서만 표시) */}
										{isEditMode && (
											<div className="pt-1.5 sm:pt-2 border-t border-border">
												<Button
													onClick={() => handleDeleteRoadmapOtherPlan(row.id)}
													variant="secondary"
													size="sm"
													className="w-full"
													disabled={studyPlansHandler.data.length <= 1}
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
				</CardContent>
			</Card>

			{/* 온보딩 가이드 모달 */}
			<AlertDialog open={showOnboardingModal} onOpenChange={setShowOnboardingModal}>
				<AlertDialogContent className="max-w-md bg-[#f0fdf7] border-[#dcfce9]">
					<AlertDialogTitle className="text-xl flex items-center gap-2">
						<BookOpen className="h-6 w-6 text-primary-600" />
						학습 로드맵 사용 가이드
					</AlertDialogTitle>
					<AlertDialogDescription>
						학습 날짜를 선택하면 월간 계획에 자동으로 추가됩니다.
					</AlertDialogDescription>
					<div className="space-y-4">
						<div className="bg-white border border-primary-200 rounded-lg p-4">
							<div className="text-sm text-gray-900 font-medium mb-2">
								⚡ 자동 연동 기능
							</div>
							<div className="text-sm text-gray-700">
								<strong>학습 날짜</strong>를 선택하면 <strong className="text-primary-700">월간 계획에 자동으로 추가</strong>됩니다!
							</div>
						</div>

						<div className="space-y-2">
							<div className="text-sm text-gray-700 flex items-center gap-2">
								<Badge className="bg-primary-600 hover:bg-primary-600 text-white">STEP 1</Badge>
								과목별 학습 정보 입력
							</div>
							<div className="text-sm text-gray-700 flex items-center gap-2">
								<Badge className="bg-primary-600 hover:bg-primary-600 text-white">STEP 2</Badge>
								학습 날짜 선택
							</div>
							<div className="text-sm text-gray-700 flex items-center gap-2">
								<Badge className="bg-primary-600 hover:bg-primary-600 text-white">STEP 3</Badge>
								자동으로 월간 계획 생성!
							</div>
						</div>

						<div className="bg-white border border-primary-200 rounded-lg p-3">
							<div className="text-xs text-gray-700 flex items-center gap-1">
								<Info className="h-3 w-3 text-primary-600" />
								<span>한 번에 학습 로드맵과 월간 계획을 모두 관리하세요!</span>
							</div>
						</div>
					</div>
					<AlertDialogFooter>
						<AlertDialogAction
							onClick={handleOnboardingConfirm}
							className="bg-secondary-600 hover:bg-secondary-700"
						>
							시작하기
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</div>
	);
}
