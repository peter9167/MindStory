'use client';

// React 훅과 UI 컴포넌트 import
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useBatchDataHandler } from '@/hooks/useBatchDataHandler';
import {
	createDefaultOtherPlan,
	createDefaultProjectBasicInfo,
	createDefaultProjectGoal,
	createDefaultStudyPlan,
	otherPlansApi,
	projectBasicInfoApi,
	projectGoalsApi,
	studyPlansApi,
	validateOtherPlans,
	validateProjectBasicInfo,
	validateProjectGoals,
	validateStudyPlans
} from '@/lib/api/project-planning';
import {
	AlertCircle,
	Loader2,
	Plus,
	Save
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import OtherPlanTable from '../../project-planning/OtherPlanTable';
import ProjectBasicInfoForm from '../../project-planning/ProjectBasicInfoForm';
import ProjectGoalTable from '../../project-planning/ProjectGoalTable';
import StudyPlanTable from '../../project-planning/StudyPlanTable';
import ValidationModal from '@/components/ui/validation-modal';

interface ProjectPlanningSectionProps {
	isEditMode: boolean;
	sessionId: string;
	onHandlerReady?: (handler: any) => void;
}

export default function ProjectPlanningSection({
	isEditMode,
	sessionId,
	onHandlerReady
}: ProjectPlanningSectionProps) {
	// 검증 모달 상태
	const [validationModal, setValidationModal] = useState<{
		isOpen: boolean;
		title: string;
		items: string[];
	}>({
		isOpen: false,
		title: '',
		items: []
	});

	// 범용 배치 핸들러들
	const basicInfoHandler = useBatchDataHandler({
		apiEndpoint: '/api/time-management/project-basic-info/batch',
		sessionId,
		defaultItem: createDefaultProjectBasicInfo, // 새 항목 추가 기능 사용 안함
		modelName: 'ProjectBasicInfo',
		validate: validateProjectBasicInfo,
		loadData: projectBasicInfoApi.getAll
	});

	const projectGoalHandler = useBatchDataHandler({
		apiEndpoint: '/api/time-management/project-goals/batch',
		sessionId,
		defaultItem: createDefaultProjectGoal,
		modelName: 'ProjectGoal',
		validate: validateProjectGoals,
		loadData: projectGoalsApi.getAll
	});

	const studyPlanHandler = useBatchDataHandler({
		apiEndpoint: '/api/time-management/study-plans/batch',
		sessionId,
		defaultItem: createDefaultStudyPlan,
		modelName: 'StudyPlan',
		validate: validateStudyPlans,
		loadData: studyPlansApi.getAll
	});

	const otherPlanHandler = useBatchDataHandler({
		apiEndpoint: '/api/time-management/other-plans/batch',
		sessionId,
		defaultItem: createDefaultOtherPlan,
		modelName: 'OtherPlan',
		validate: validateOtherPlans,
		loadData: otherPlansApi.getAll
	});

	// StudyStatusSection처럼 자동 생성하지 않음 - 사용자가 직접 추가

	// 통합 handler 생성 (4개의 sub-handler를 통합)
	const unifiedHandler = useMemo(() => ({
		checkSaveStatus: async () => {
			const basicValidation = await basicInfoHandler.checkSaveStatus();
			const goalValidation = await projectGoalHandler.checkSaveStatus();
			const studyValidation = await studyPlanHandler.checkSaveStatus();
			const otherValidation = await otherPlanHandler.checkSaveStatus();

			const missingItems: string[] = [];
			if (!basicValidation.hasData) missingItems.push('프로젝트 기본 정보를 추가해주세요');
			if (!goalValidation.hasData) missingItems.push('프로젝트 목표를 추가해주세요');
			if (!studyValidation.hasData) missingItems.push('학습 계획을 추가해주세요');
			// 기타 계획은 선택사항이므로 체크하지 않음

			missingItems.push(...basicValidation.missingItems);
			missingItems.push(...goalValidation.missingItems);
			missingItems.push(...studyValidation.missingItems);
			missingItems.push(...otherValidation.missingItems);

			const hasData = basicValidation.hasData || goalValidation.hasData || studyValidation.hasData || otherValidation.hasData;
			const isValid = basicValidation.isValid && goalValidation.isValid && studyValidation.isValid && otherValidation.isValid;

			return {
				hasData,
				isValid,
				missingItems
			};
		},
		hasUnsavedChanges:
			basicInfoHandler.hasUnsavedChanges ||
			projectGoalHandler.hasUnsavedChanges ||
			studyPlanHandler.hasUnsavedChanges ||
			otherPlanHandler.hasUnsavedChanges,
		saveAll: async () => {
			try {
				// 1단계: BasicInfo & ProjectGoal 먼저 저장
				const [basicResult, goalResult] = await Promise.all([
					basicInfoHandler.saveAll(),
					projectGoalHandler.saveAll()
				]);

				// ProjectGoal 저장 실패 시 조기 종료
				if (!basicResult.success || !goalResult.success) {
					const serverErrors: string[] = [];
					if (!basicResult.success && basicResult.serverErrors) {
						serverErrors.push(...basicResult.serverErrors);
					}
					if (!goalResult.success && goalResult.serverErrors) {
						serverErrors.push(...goalResult.serverErrors);
					}
					return {
						success: false,
						serverErrors: serverErrors.length > 0 ? serverErrors : undefined
					};
				}

				// 2단계: StudyPlan & OtherPlan 저장
				// (StudyPlan batch API에서 임시 ID를 자동 처리하도록 수정됨)
				const [studyResult, otherResult] = await Promise.all([
					studyPlanHandler.saveAll(),
					otherPlanHandler.saveAll()
				]);

				// 결과 통합
				const allResults = [basicResult, goalResult, studyResult, otherResult];
				const serverErrors: string[] = [];
				allResults.forEach((result) => {
					if (!result.success && result.serverErrors) {
						serverErrors.push(...result.serverErrors);
					}
				});

				return {
					success: allResults.every(r => r.success),
					serverErrors: serverErrors.length > 0 ? serverErrors : undefined
				};
			} catch (error) {
				console.error('프로젝트 계획 저장 실패:', error);
				return {
					success: false,
					serverErrors: ['일부 데이터 저장에 실패했습니다.']
				};
			}
		}
	}), [basicInfoHandler, projectGoalHandler, studyPlanHandler, otherPlanHandler]);

	// 통합 handler를 상위 컴포넌트에 전달
	useEffect(() => {
		if (onHandlerReady) {
			onHandlerReady(unifiedHandler);
		}
	}, [onHandlerReady, unifiedHandler]);

	useEffect(() => {
		if (basicInfoHandler.data.length === 0 && basicInfoHandler.isLoading == false) {
			basicInfoHandler.addItem(true);
		}
	})

	return (
		<div className="space-y-6 sm:space-y-8">
			{/* 활동 목표 및 방법 안내 카드 */}
			<Card>
				<CardContent className="pt-6 space-y-4">
					{/* 활동목표 섹션 */}
					<div>
						<h4 className="font-semibold text-gray-800 mb-2">활동목표</h4>
						<div className="bg-gray-50 p-4 rounded-lg border border-border">
							<p className="text-sm text-gray-700 leading-relaxed font-semibold">
								① 구체적이고 실행 가능한 프로젝트 계획을 수립하여 학습 목표 달성을 위한 체계적인 접근이 가능하다.
							</p>
							<p className="text-sm text-gray-700 leading-relaxed mt-2 font-semibold">
								② 학습과 기타 활동을 통합적으로 계획하여 균형 잡힌 시간 관리와 목표 달성을 실현할 수 있다.
							</p>
						</div>
					</div>
					{/* 활동방법 섹션 */}
					<div>
						<h4 className="font-semibold text-gray-800 mb-2">활동방법</h4>
						<div className="bg-gray-50 p-4 rounded-lg space-y-2 border border-border">
							<p className="text-sm text-gray-700 font-semibold">
								프로젝트명, 목표, 전략을 명확히 정의하고, 학습 내용과 기타 계획을 구체적으로 작성하여 실행 가능한 계획을 수립한다.
							</p>
							<div className="pt-2 border-t border-gray-200">
								<p className="text-xs text-gray-600 font-medium">※ 필수 입력 항목</p>
								<ul className="text-xs text-gray-600 mt-1 space-y-0.5 ml-4">
									<li>• 프로젝트명, 이번 계획의 전략, 카테고리, 목표, 과목, 학습 내용, 도달 목표, 활용 자원, 연결된 목표, 예상시간, 계획 내용, 예상 시기</li>
								</ul>
							</div>
						</div>
					</div>
				</CardContent>
			</Card>

			{/* 기본 프로젝트 정보 섹션 */}
			<Card>
				<CardHeader>
					<div className="flex items-center justify-between">
						<CardTitle className="flex items-center space-x-3">
							<div className="flex flex-col gap-1">
								<h3 className="text-lg font-semibold">프로젝트 기본 정보</h3>
								<p className="text-sm text-gray-500 font-normal">프로젝트의 핵심 정보를 설정합니다</p>
								{/* 미저장 변경사항 표시 */}
								{isEditMode && (basicInfoHandler.hasUnsavedChanges || projectGoalHandler.hasUnsavedChanges) && (
									<div className="text-xs text-orange-600 flex items-center gap-1">
										<AlertCircle className="h-3 w-3" />
										저장되지 않은 변경사항이 있습니다
									</div>
								)}
							</div>
						</CardTitle>
						<div className="flex items-center space-x-3">
							{/* 저장 버튼 (기본 정보 + 목표 함께 저장) */}
							{isEditMode && basicInfoHandler.data.length > 0 && (
								<Button
									onClick={async () => {
										// ① 클라이언트 검증 실행
										const basicValidation = validateProjectBasicInfo(basicInfoHandler.data);
										const goalValidation = validateProjectGoals(projectGoalHandler.data);

										const missingItems: string[] = [];
										missingItems.push(...basicValidation.missingItems);
										missingItems.push(...goalValidation.missingItems);

										if (!basicValidation.isValid || !goalValidation.isValid) {
											// 클라이언트 검증 실패 → 모달 표시
											setValidationModal({
												isOpen: true,
												title: '프로젝트 기본정보 저장 불가',
												items: missingItems
											});
											return;
										}

										// ② 서버 저장 진행
										try {
											// 1. 기본 정보 먼저 저장 (ProjectPlan 생성)
											const basicSaveResult = await basicInfoHandler.saveAll();

											// 2. 기본 정보 저장 성공 후 목표 저장
											const goalSaveResult = await projectGoalHandler.saveAll();

											// ③ 서버 에러 처리
											const serverErrors: string[] = [];
											if (!basicSaveResult.success && basicSaveResult.serverErrors) {
												serverErrors.push(...basicSaveResult.serverErrors);
											}
											if (!goalSaveResult.success && goalSaveResult.serverErrors) {
												serverErrors.push(...goalSaveResult.serverErrors);
											}

											if (serverErrors.length > 0) {
												setValidationModal({
													isOpen: true,
													title: '프로젝트 기본정보 저장 실패',
													items: serverErrors
												});
											}
										} catch (error) {
											// 에러는 useBatchDataHandler에서 처리됨
										}
									}}
									disabled={basicInfoHandler.isSaving || projectGoalHandler.isSaving}
									size="sm"
									className="bg-secondary-600 hover:bg-secondary-700 flex items-center gap-1.5 disabled:opacity-50 transition-all"
								>
									{(basicInfoHandler.isSaving || projectGoalHandler.isSaving) ? (
										<>
											<Loader2 className="h-4 w-4 animate-spin" />
											<span className="text-sm">저장 중...</span>
										</>
									) : (
										<>
											<Save className="h-4 w-4" />
											<span className="text-sm">저장</span>
										</>
									)}
								</Button>
							)}
						</div>
					</div>
				</CardHeader>
				<CardContent className="space-y-4 sm:space-y-6">
					<div className="relative">
						{/* 저장 중 오버레이 */}
						{(basicInfoHandler.isSaving || projectGoalHandler.isSaving) && (
							<div className="absolute inset-0 bg-white/50 backdrop-blur-sm z-10 flex items-center justify-center rounded-lg">
								<div className="bg-white rounded-lg shadow-lg p-4 flex items-center gap-3 border">
									<Loader2 className="h-5 w-5 animate-spin text-primary" />
									<span className="text-sm font-medium">저장 중...</span>
								</div>
							</div>
						)}

						<div className="space-y-6">
							{/* 프로젝트 기본 정보 */}
							<ProjectBasicInfoForm
								data={basicInfoHandler.data}
								isEditMode={isEditMode}
								onUpdate={basicInfoHandler.updateItem}
							/>

							{/* 프로젝트 목표 - 기본 정보와 독립적으로 표시 */}
							<ProjectGoalTable
								data={projectGoalHandler.data}
								isEditMode={isEditMode}
								onUpdate={projectGoalHandler.updateItem}
								onDelete={projectGoalHandler.deleteItem}
								onAdd={projectGoalHandler.addItem}
							/>
						</div>
					</div>
				</CardContent>
			</Card>

			{/* 학습 계획 섹션 */}
			<Card>
				<CardHeader>
					<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
						<div className="flex flex-col gap-1">
							<CardTitle className="text-base sm:text-lg font-semibold text-gray-800">
								학습 계획
							</CardTitle>
							{/* 미저장 변경사항 표시 */}
							{isEditMode && studyPlanHandler.hasUnsavedChanges && (
								<div className="text-xs text-orange-600 flex items-center gap-1">
									<AlertCircle className="h-3 w-3" />
									저장되지 않은 변경사항이 있습니다
								</div>
							)}
						</div>

						<div className="flex items-center gap-2">
							{/* 저장 버튼 */}
							{isEditMode && (
								<Button
									onClick={async () => {
										// ① 클라이언트 검증 실행
										const validationResult = validateStudyPlans(studyPlanHandler.data);

										if (!validationResult.isValid) {
											// 클라이언트 검증 실패 → 모달 표시
											setValidationModal({
												isOpen: true,
												title: '학습 계획 저장 불가',
												items: validationResult.missingItems
											});
											return;
										}

										// ② 서버 저장 진행
										const saveResult = await studyPlanHandler.saveAll();

										// ③ 서버 에러 처리
										if (!saveResult.success && saveResult.serverErrors) {
											setValidationModal({
												isOpen: true,
												title: '학습 계획 저장 실패',
												items: saveResult.serverErrors
											});
										}
									}}
									disabled={studyPlanHandler.isSaving}
									size="sm"
									className="bg-secondary-600 hover:bg-secondary-700 flex items-center gap-1.5 disabled:opacity-50 transition-all"
								>
									{studyPlanHandler.isSaving ? (
										<>
											<Loader2 className="h-4 w-4 animate-spin" />
											<span className="text-sm">저장 중...</span>
										</>
									) : (
										<>
											<Save className="h-4 w-4" />
											<span className="text-sm">저장</span>
										</>
									)}
								</Button>
							)}

							{/* 학습 계획 추가 버튼 */}
							{isEditMode && (
								<Button
									onClick={() => studyPlanHandler.addItem()}
									className="flex items-center space-x-2"
									size="sm"
								>
									<Plus className="h-4 w-4" />
									<span>학습 계획 추가</span>
								</Button>
							)}
						</div>
					</div>
				</CardHeader>
				<CardContent className="px-0">
					<div className="relative">
						{/* 저장 중 오버레이 */}
						{studyPlanHandler.isSaving && (
							<div className="absolute inset-0 bg-white/50 backdrop-blur-sm z-10 flex items-center justify-center rounded-lg">
								<div className="bg-white rounded-lg shadow-lg p-4 flex items-center gap-3 border">
									<Loader2 className="h-5 w-5 animate-spin text-primary" />
									<span className="text-sm font-medium">저장 중...</span>
								</div>
							</div>
						)}

						<StudyPlanTable
							data={studyPlanHandler.data}
							projectGoals={projectGoalHandler.data}
							isEditMode={isEditMode}
							onUpdate={studyPlanHandler.updateItem}
							onDelete={studyPlanHandler.deleteItem}
						/>
					</div>
				</CardContent>
			</Card>

			{/* 기타 계획 섹션 */}
			<Card>
				<CardHeader>
					<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
						<div className="flex flex-col gap-1">
							<CardTitle className="text-base sm:text-lg font-semibold text-gray-800">
								그밖에 계획
							</CardTitle>
							{/* 미저장 변경사항 표시 */}
							{isEditMode && otherPlanHandler.hasUnsavedChanges && (
								<div className="text-xs text-orange-600 flex items-center gap-1">
									<AlertCircle className="h-3 w-3" />
									저장되지 않은 변경사항이 있습니다
								</div>
							)}
						</div>

						<div className="flex items-center gap-2">
							{/* 저장 버튼 */}
							{isEditMode && (
								<Button
									onClick={async () => {
										// ① 클라이언트 검증 실행
										const validationResult = validateOtherPlans(otherPlanHandler.data);

										if (!validationResult.isValid) {
											// 클라이언트 검증 실패 → 모달 표시
											setValidationModal({
												isOpen: true,
												title: '기타 계획 저장 불가',
												items: validationResult.missingItems
											});
											return;
										}

										// ② 서버 저장 진행
										const saveResult = await otherPlanHandler.saveAll();

										// ③ 서버 에러 처리
										if (!saveResult.success && saveResult.serverErrors) {
											setValidationModal({
												isOpen: true,
												title: '기타 계획 저장 실패',
												items: saveResult.serverErrors
											});
										}
									}}
									disabled={otherPlanHandler.isSaving}
									size="sm"
									className="bg-secondary-600 hover:bg-secondary-700 flex items-center gap-1.5 disabled:opacity-50 transition-all"
								>
									{otherPlanHandler.isSaving ? (
										<>
											<Loader2 className="h-4 w-4 animate-spin" />
											<span className="text-sm">저장 중...</span>
										</>
									) : (
										<>
											<Save className="h-4 w-4" />
											<span className="text-sm">저장</span>
										</>
									)}
								</Button>
							)}

							{/* 기타 계획 추가 버튼 */}
							{isEditMode && (
								<Button
									onClick={() => otherPlanHandler.addItem()}
									className="flex items-center space-x-2"
									size="sm"
								>
									<Plus className="h-4 w-4" />
									<span>기타 계획 추가</span>
								</Button>
							)}
						</div>
					</div>
				</CardHeader>
				<CardContent className="px-0">
					<div className="relative">
						{/* 저장 중 오버레이 */}
						{otherPlanHandler.isSaving && (
							<div className="absolute inset-0 bg-white/50 backdrop-blur-sm z-10 flex items-center justify-center rounded-lg">
								<div className="bg-white rounded-lg shadow-lg p-4 flex items-center gap-3 border">
									<Loader2 className="h-5 w-5 animate-spin text-primary" />
									<span className="text-sm font-medium">저장 중...</span>
								</div>
							</div>
						)}

						<OtherPlanTable
							data={otherPlanHandler.data}
							isEditMode={isEditMode}
							onUpdate={otherPlanHandler.updateItem}
							onDelete={otherPlanHandler.deleteItem}
						/>
					</div>
				</CardContent>
			</Card>

			{/* 검증 모달 */}
			<ValidationModal
				isOpen={validationModal.isOpen}
				onClose={() => setValidationModal(prev => ({ ...prev, isOpen: false }))}
				title={validationModal.title}
				items={validationModal.items}
			/>
		</div>
	);
}